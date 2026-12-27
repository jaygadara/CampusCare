const mongoose = require("mongoose");
const User = require("../models/User");
const Session = require("../models/Session");
const OTP = require("../models/OTP");

const validRoles = ["Student", "Faculty", "Peon", "Admin"];
const allRoles = ["Student", "Faculty", "Peon", "Admin", "Super Admin"];

const safeUserFields =
    "fullName loginId email role department phoneNumber accountStatus emailVerified createdAt updatedAt";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^(?:[6-9]\d{9})?$/;
const loginIdRegex = /^[A-Za-z0-9_-]+$/;
const strongPasswordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const revokeUserSessions = async (userId) => {
    const result = await Session.updateMany(
        {
            userId,
            revokedAt: null
        },
        {
            $set: { revokedAt: new Date() }
        }
    );
    return result.modifiedCount || 0;
};

const formatUserResponse = (user) => ({
    id: user._id,
    _id: user._id,
    fullName: user.fullName,
    loginId: user.loginId,
    email: user.email,
    role: user.role,
    department: user.department || "",
    phoneNumber: user.phoneNumber || "",
    accountStatus: user.accountStatus,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
});

const createUser = async (req, res) => {
    try {
        const {
            fullName,
            loginId,
            email,
            password,
            role,
            department = "",
            phoneNumber = ""
        } = req.body || {};

        if (
            typeof fullName !== "string" ||
            typeof loginId !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            typeof role !== "string"
        ) {
            return res.status(400).json({
                message: "All required fields must be filled"
            });
        }

        const cleanFullName = fullName.trim();
        const cleanLoginId = loginId.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanDepartment = typeof department === "string" ? department.trim() : "";
        const cleanPhoneNumber = typeof phoneNumber === "string" ? phoneNumber.trim() : "";

        if (!cleanFullName || !cleanLoginId || !cleanEmail || !password || !role) {
            return res.status(400).json({
                message: "All required fields must be filled"
            });
        }

        if (!loginIdRegex.test(cleanLoginId)) {
            return res.status(400).json({
                message: "Login ID can contain only letters, numbers, underscores and hyphens"
            });
        }

        if (!emailRegex.test(cleanEmail)) {
            return res.status(400).json({
                message: "Please enter a valid email address"
            });
        }

        if (!phoneRegex.test(cleanPhoneNumber)) {
            return res.status(400).json({
                message: "Please enter a valid 10-digit mobile number"
            });
        }

        if (!strongPasswordRegex.test(password)) {
            return res.status(400).json({
                message:
                    "Password must contain at least 8 characters, including uppercase, lowercase, number and special character"
            });
        }

        if (!validRoles.includes(role)) {
            return res.status(400).json({
                message:
                    role === "Super Admin"
                        ? "Super Admin account cannot be created here"
                        : "Invalid role"
            });
        }

        if (role === "Admin") {
            const existingAdmin = await User.findOne({ role: "Admin" });
            if (existingAdmin) {
                return res.status(409).json({
                    message: "Only one Admin account is allowed"
                });
            }
        }

        const existingUser = await User.findOne({
            $or: [{ loginId: cleanLoginId }, { email: cleanEmail }]
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Login ID or email already exists"
            });
        }

        const user = await User.create({
            fullName: cleanFullName,
            loginId: cleanLoginId,
            email: cleanEmail,
            password,
            role,
            department: cleanDepartment,
            phoneNumber: cleanPhoneNumber
        });

        return res.status(201).json({
            message: "User created successfully",
            user: formatUserResponse(user)
        });
    } catch (error) {
        console.error("User creation error:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: Object.values(error.errors)
                    .map((item) => item.message)
                    .join(", ")
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Login ID or email already exists"
            });
        }

        return res.status(500).json({
            message: "Failed to create user"
        });
    }
};

// Get user statistics for Super Admin dashboard
const getUserStats = async (req, res) => {
    try {
        const [total, active, inactive, unverified, roleCounts] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ accountStatus: "Active" }),
            User.countDocuments({ accountStatus: "Inactive" }),
            User.countDocuments({ emailVerified: false }),
            User.aggregate([
                {
                    $group: {
                        _id: "$role",
                        count: { $sum: 1 }
                    }
                }
            ])
        ]);

        const byRole = {
            Student: 0,
            Faculty: 0,
            Peon: 0,
            Admin: 0,
            "Super Admin": 0
        };

        for (const item of roleCounts) {
            if (Object.prototype.hasOwnProperty.call(byRole, item._id)) {
                byRole[item._id] = item.count;
            }
        }

        return res.status(200).json({
            message: "User statistics fetched successfully",
            stats: {
                total,
                active,
                inactive,
                unverified,
                byRole
            }
        });
    } catch (error) {
        console.error("Fetch user stats error:", error);
        return res.status(500).json({
            message: "Failed to fetch user statistics"
        });
    }
};

// Get all users with search, role filter, status filter and pagination
const getAllUsers = async (req, res) => {
    try {
        const {
            search = "",
            role = "",
            status = "",
            page = "1",
            limit = "10"
        } = req.query;

        const filter = {};

        const cleanRole = typeof role === "string" ? role.trim() : "";
        if (cleanRole && cleanRole !== "All") {
            if (!allRoles.includes(cleanRole)) {
                return res.status(400).json({
                    message: "Invalid role filter"
                });
            }
            filter.role = cleanRole;
        }

        const cleanStatus = typeof status === "string" ? status.trim() : "";
        if (cleanStatus && cleanStatus !== "All") {
            if (!["Active", "Inactive"].includes(cleanStatus)) {
                return res.status(400).json({
                    message: "Invalid status filter"
                });
            }
            filter.accountStatus = cleanStatus;
        }

        const cleanSearch = typeof search === "string" ? search.trim() : "";
        if (cleanSearch) {
            const safeRegex = new RegExp(escapeRegex(cleanSearch), "i");
            filter.$or = [
                { fullName: safeRegex },
                { loginId: safeRegex },
                { email: safeRegex }
            ];
        }

        const pageNumber = Math.max(1, parseInt(page, 10) || 1);
        const limitNumber = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));

        const [total, users] = await Promise.all([
            User.countDocuments(filter),
            User.find(filter)
                .select(safeUserFields)
                .sort({ createdAt: -1 })
                .skip((pageNumber - 1) * limitNumber)
                .limit(limitNumber)
        ]);

        const totalPages = Math.max(1, Math.ceil(total / limitNumber));

        return res.status(200).json({
            message: "Users fetched successfully",
            count: users.length,
            total,
            page: pageNumber,
            limit: limitNumber,
            totalPages,
            users
        });
    } catch (error) {
        console.error("Fetch users error:", error);
        return res.status(500).json({
            message: "Failed to fetch users"
        });
    }
};

// Get user by ID
const getUserById = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findById(req.params.id).select(safeUserFields);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            message: "User fetched successfully",
            user
        });
    } catch (error) {
        console.error("Fetch user error:", error);
        return res.status(500).json({
            message: "Failed to fetch user"
        });
    }
};

// Update user details
const updateUser = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (user.role === "Super Admin") {
            return res.status(403).json({
                message: "Super Admin account cannot be modified here"
            });
        }

        const allowedFields = [
            "fullName",
            "loginId",
            "email",
            "role",
            "department",
            "phoneNumber"
        ];

        const updates = {};
        const body = req.body || {};

        for (const field of allowedFields) {
            if (body[field] !== undefined) {
                if (typeof body[field] !== "string") {
                    return res.status(400).json({
                        message: `${field} must be a valid string`
                    });
                }
                updates[field] = body[field].trim();
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "No valid fields provided for update"
            });
        }

        if (updates.fullName !== undefined && !updates.fullName) {
            return res.status(400).json({
                message: "Full name cannot be empty"
            });
        }

        if (updates.loginId !== undefined) {
            if (!updates.loginId) {
                return res.status(400).json({
                    message: "Login ID cannot be empty"
                });
            }
            if (!loginIdRegex.test(updates.loginId)) {
                return res.status(400).json({
                    message: "Login ID can contain only letters, numbers, underscores and hyphens"
                });
            }
        }

        if (updates.email !== undefined) {
            if (!updates.email) {
                return res.status(400).json({
                    message: "Email cannot be empty"
                });
            }
            updates.email = updates.email.toLowerCase();
            if (!emailRegex.test(updates.email)) {
                return res.status(400).json({
                    message: "Please enter a valid email address"
                });
            }
        }

        if (updates.phoneNumber !== undefined && !phoneRegex.test(updates.phoneNumber)) {
            return res.status(400).json({
                message: "Please enter a valid 10-digit mobile number"
            });
        }

        if (updates.role !== undefined && !validRoles.includes(updates.role)) {
            return res.status(400).json({
                message:
                    updates.role === "Super Admin"
                        ? "Super Admin role cannot be assigned here"
                        : "Invalid role"
            });
        }

        if (updates.role === "Admin" && user.role !== "Admin") {
            const existingAdmin = await User.findOne({
                role: "Admin",
                _id: { $ne: id }
            });
            if (existingAdmin) {
                return res.status(409).json({
                    message: "Only one Admin account is allowed"
                });
            }
        }

        if (updates.loginId || updates.email) {
            const duplicateConditions = [];

            if (updates.loginId) {
                duplicateConditions.push({ loginId: updates.loginId });
            }

            if (updates.email) {
                duplicateConditions.push({ email: updates.email });
            }

            const duplicateUser = await User.findOne({
                _id: { $ne: id },
                $or: duplicateConditions
            });

            if (duplicateUser) {
                return res.status(409).json({
                    message: "Login ID or email already exists"
                });
            }
        }

        const emailChanged =
            updates.email !== undefined && updates.email !== user.email;
        const roleChanged =
            updates.role !== undefined && updates.role !== user.role;

        Object.assign(user, updates);

        if (emailChanged) {
            user.emailVerified = false;
        }

        await user.save();

        let sessionsRevoked = 0;

        if (emailChanged) {
            await OTP.deleteMany({
                userId: user._id,
                purpose: { $in: ["EmailVerification", "Login"] }
            });
        }

        if (emailChanged || roleChanged) {
            sessionsRevoked = await revokeUserSessions(user._id);
        }

        return res.status(200).json({
            message: emailChanged
                ? "User updated successfully. Email must be verified again and active sessions were ended."
                : roleChanged
                    ? "User updated successfully. Active sessions were ended due to role change."
                    : "User updated successfully",
            user: formatUserResponse(user),
            emailReverificationRequired: emailChanged,
            sessionsRevoked
        });
    } catch (error) {
        console.error("Update user error:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: Object.values(error.errors)
                    .map((item) => item.message)
                    .join(", ")
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Login ID or email already exists"
            });
        }

        return res.status(500).json({
            message: "Failed to update user"
        });
    }
};

// Activate or deactivate user
const updateUserStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { accountStatus } = req.body || {};

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        if (!["Active", "Inactive"].includes(accountStatus)) {
            return res.status(400).json({
                message: "Status must be Active or Inactive"
            });
        }

        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (user.role === "Super Admin") {
            return res.status(403).json({
                message: "Super Admin account status cannot be changed here"
            });
        }

        user.accountStatus = accountStatus;
        await user.save();

        let sessionsRevoked = 0;

        if (accountStatus === "Inactive") {
            sessionsRevoked = await revokeUserSessions(user._id);
        }

        return res.status(200).json({
            message:
                accountStatus === "Inactive"
                    ? "User deactivated successfully. Active sessions were ended."
                    : "User activated successfully",
            user: formatUserResponse(user),
            sessionsRevoked
        });
    } catch (error) {
        console.error("Update user status error:", error);
        return res.status(500).json({
            message: "Failed to update user status"
        });
    }
};

module.exports = {
    createUser,
    getUserStats,
    getAllUsers,
    getUserById,
    updateUser,
    updateUserStatus
};
