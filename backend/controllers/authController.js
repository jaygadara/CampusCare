const mongoose = require("mongoose");
const User = require("../models/User");

const validRoles = ["Student", "Faculty", "Peon", "Admin"];

const safeUserFields = "fullName loginId email role department phoneNumber accountStatus emailVerified createdAt updatedAt";

const createUser = async (req, res) => {
    try {
        const {
            fullName,
            loginId,
            email,
            password,
            role,
            department,
            phoneNumber
        } = req.body;

        if (!fullName || !loginId || !email || !password || !role) {
            return res.status(400).json({
                message: "All required fields must be filled"
            });
        }

        if (typeof password !== "string" || password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters"
            });
        }

        if (!validRoles.includes(role)) {
            return res.status(400).json({
                message: "Invalid role"
            });
        }

        const existingUser = await User.findOne({
            $or: [
                { loginId },
                { email: email.toLowerCase() }
            ]
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Login ID or email already exists"
            });
        }

        const user = await User.create({
            fullName,
            loginId,
            email,
            password,
            role,
            department,
            phoneNumber
        });

        res.status(201).json({
            message: "User created successfully",
            user: {
                id: user._id,
                fullName: user.fullName,
                loginId: user.loginId,
                email: user.email,
                role: user.role,
                accountStatus: user.accountStatus
            }
        });

    } catch (error) {
        console.error("User creation error:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: Object.values(error.errors).map(item => item.message).join(", ")
            });
        }

        res.status(500).json({
            message: "Failed to create user"
        });
    }
};

// Get all users
const getAllUsers = async (req, res) => {
    try {
        const users = await User.find()
            .select(safeUserFields)
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "Users fetched successfully",
            count: users.length,
            users
        });

    } catch (error) {
        console.error("Fetch users error:", error);
        res.status(500).json({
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

        const user = await User.findById(req.params.id)
            .select(safeUserFields);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({
            message: "User fetched successfully",
            user
        });

    } catch (error) {
        console.error("Fetch user error:", error);
        res.status(500).json({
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

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "No valid fields provided for update"
            });
        }

        if (updates.fullName !== undefined && !updates.fullName.trim()) {
            return res.status(400).json({
                message: "Full name cannot be empty"
            });
        }

        if (updates.loginId !== undefined && !updates.loginId.trim()) {
            return res.status(400).json({
                message: "Login ID cannot be empty"
            });
        }

        if (updates.email !== undefined) {
            if (!updates.email.trim()) {
                return res.status(400).json({
                    message: "Email cannot be empty"
                });
            }

            updates.email = updates.email.trim().toLowerCase();

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)) {
                return res.status(400).json({
                    message: "Please enter a valid email address"
                });
            }
        }

        if (updates.role !== undefined && !validRoles.includes(updates.role)) {
            return res.status(400).json({
                message: "Invalid role"
            });
        }

        if (updates.loginId || updates.email) {
            const duplicateConditions = [];

            if (updates.loginId) {
                duplicateConditions.push({
                    loginId: updates.loginId
                });
            }

            if (updates.email) {
                duplicateConditions.push({
                    email: updates.email
                });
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

        Object.assign(user, updates);
        await user.save();

        res.status(200).json({
            message: "User updated successfully",
            user: {
                id: user._id,
                fullName: user.fullName,
                loginId: user.loginId,
                email: user.email,
                role: user.role,
                department: user.department,
                phoneNumber: user.phoneNumber,
                accountStatus: user.accountStatus
            }
        });

    } catch (error) {
        console.error("Update user error:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: Object.values(error.errors).map(item => item.message).join(", ")
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Login ID or email already exists"
            });
        }

        res.status(500).json({
            message: "Failed to update user"
        });
    }
};

// Activate or deactivate user
const updateUserStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { accountStatus } = req.body;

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

        res.status(200).json({
            message: `User ${accountStatus.toLowerCase()} successfully`,
            user: {
                id: user._id,
                fullName: user.fullName,
                loginId: user.loginId,
                accountStatus: user.accountStatus
            }
        });

    } catch (error) {
        console.error("Update user status error:", error);
        res.status(500).json({
            message: "Failed to update user status"
        });
    }
};

module.exports = {
    createUser,
    getAllUsers,
    getUserById,
    updateUser,
    updateUserStatus
};


