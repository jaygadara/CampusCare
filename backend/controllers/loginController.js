const User = require("../models/User");
const Session = require("../models/Session");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { sendOTP } = require("../services/otpService");
const { verifyOTP, checkOTP } = require("../services/otpVerificationService");

const requestLoginOTP = async (req, res) => {
    try {
        const { loginId, password, role } = req.body;

        if (!loginId || !password || !role) {
            return res.status(400).json({
                message: "Role, Login ID and password are required"
            });
        }

        const user = await User.findOne({ loginId }).select("+password");

        if (!user) {
            return res.status(401).json({
                message: "Invalid Login ID or password"
            });
        }

        if (user.accountStatus !== "Active") {
            return res.status(403).json({
                message: "Your account is inactive"
            });
        }

        if (user.lockUntil && user.lockUntil > new Date()) {
            return res.status(423).json({
                message: "Account temporarily locked. Please try again later."
            });
        }

        if (user.lockUntil && user.lockUntil <= new Date()) {
            user.failedLoginAttempts = 0;
            user.lockUntil = null;
        }

        const isPasswordCorrect = await user.comparePassword(password);

        if (!isPasswordCorrect) {
            user.failedLoginAttempts += 1;

            if (user.failedLoginAttempts >= 5) {
                user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
            }

            await user.save();

            return res.status(401).json({
                message: user.lockUntil
                    ? "Too many incorrect attempts. Account locked for 15 minutes."
                    : "Invalid Login ID or password"
            });
        }

        if (user.role !== role) {
            return res.status(403).json({
                message: "Selected role does not match your account role."
            });
        }

        user.failedLoginAttempts = 0;
        user.lockUntil = null;
        await user.save();

        await sendOTP(user, "Login");

        return res.status(200).json({
            message: "Login OTP sent to your registered email."
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            message: "Unable to login. Please try again."
        });
    }
};

const verifyLoginOTP = async (req, res) => {
    try {
        const { loginId, otp, role } = req.body;

        if (!loginId || !otp || !role) {
            return res.status(400).json({
                message: "Role, Login ID and OTP are required"
            });
        }

        if (!/^\d{6}$/.test(String(otp))) {
            return res.status(400).json({
                message: "Enter a valid 6-digit OTP"
            });
        }

        const user = await User.findOne({ loginId });

        if (!user || user.accountStatus !== "Active" || user.role !== role) {
            return res.status(401).json({
                message: "Login verification failed"
            });
        }

        const result = await verifyOTP(user._id, String(otp), "Login");

        if (!result.success) {
            return res.status(400).json({
                message: result.message
            });
        }

        if (!user.emailVerified) {
            user.emailVerified = true;
            await user.save();
        }

        const now = new Date();
        const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

        const session = await Session.create({
            userId: user._id,
            tokenHash: crypto.randomBytes(32).toString("hex"),
            deviceInfo: req.headers["user-agent"] || "Unknown",
            lastActivity: now,
            expiresAt
        });

        const token = jwt.sign(
            {
                id: user._id,
                sessionId: session._id
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "24h"
            }
        );

        session.tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        await session.save();

        return res.status(200).json({
            message: "Login successful",
            token,
            user: {
                id: user._id,
                fullName: user.fullName,
                loginId: user.loginId,
                role: user.role
            }
        });

    } catch (error) {
        console.error("OTP verification error:", error.message);

        return res.status(500).json({
            message: "Unable to verify OTP. Please try again."
        });
    }
};

// Logout from current device
const logout = async (req, res) => {
    try {
        req.session.revokedAt = new Date();
        await req.session.save();

        return res.status(200).json({
            message: "Logout successful"
        });

    } catch (error) {
        console.error("Logout error:", error.message);

        return res.status(500).json({
            message: "Unable to logout. Please try again."
        });
    }
};


// Logout from all devices
const logoutAllDevices = async (req, res) => {
    try {
        const result = await Session.updateMany(
            {
                userId: req.user._id,
                revokedAt: null
            },
            {
                $set: { revokedAt: new Date() }
            }
        );

        return res.status(200).json({
            message: "Logged out from all devices successfully",
            sessionsRevoked: result.modifiedCount
        });

    } catch (error) {
        console.error("Logout all devices error:", error.message);

        return res.status(500).json({
            message: "Unable to logout from all devices"
        });
    }
};

// Change Password
const changePassword = async (req, res) => {
    try {
        const {
            currentPassword,
            newPassword,
            confirmNewPassword
        } = req.body;

        if (!currentPassword || !newPassword || !confirmNewPassword) {
            return res.status(400).json({
                message: "All password fields are required"
            });
        }

        if (
            newPassword.length < 8 ||
            !/[A-Z]/.test(newPassword) ||
            !/[a-z]/.test(newPassword) ||
            !/[0-9]/.test(newPassword) ||
            !/[^A-Za-z0-9]/.test(newPassword)
        ) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters, including uppercase, lowercase, number and special character"
            });
        }

        if (newPassword !== confirmNewPassword) {
            return res.status(400).json({
                message: "New passwords do not match"
            });
        }

        const user = await User.findById(req.user._id)
            .select("+password");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const isPasswordCorrect =
            await user.comparePassword(currentPassword);

        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: "Current password is incorrect"
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                message: "New password must be different"
            });
        }

        user.password = newPassword;
        await user.save();

        const result = await Session.updateMany(
            {
                userId: req.user._id,
                _id: { $ne: req.session._id },
                revokedAt: null
            },
            {
                $set: { revokedAt: new Date() }
            }
        );

        return res.status(200).json({
            message: "Password changed successfully",
            otherSessionsRevoked: result.modifiedCount
        });

    } catch (error) {
        console.error("Change password error:", error.message);

        return res.status(500).json({
            message: "Unable to change password"
        });
    }
};

// Request Password Reset OTP

const verifyResetOTP = async (req, res) => {
    try {
        const { loginId, otp } = req.body;

        if (!loginId || !otp) {
            return res.status(400).json({
                message: "Login ID and OTP are required"
            });
        }

        if (!/^\d{6}$/.test(String(otp))) {
            return res.status(400).json({
                message: "OTP must contain exactly 6 digits"
            });
        }

        const user = await User.findOne({
            loginId,
            accountStatus: "Active"
        });

        if (!user) {
            return res.status(404).json({
                message: "Account not found"
            });
        }

        const result = await checkOTP(
            user._id,
            String(otp),
            "PasswordReset"
        );

        if (!result.success) {
            return res.status(400).json({
                message: result.message
            });
        }

        return res.status(200).json({
            message: "OTP verified successfully."
        });

    } catch (error) {
        console.error("Reset OTP verification error:", error.message);

        return res.status(500).json({
            message: "Unable to verify OTP"
        });
    }
};
const requestPasswordReset = async (req, res) => {
    try {
        const { loginId } = req.body;

        if (!loginId) {
            return res.status(400).json({
                message: "Login ID is required"
            });
        }

        const user = await User.findOne({
            loginId,
            accountStatus: "Active"
        });

        if (!user) {
            return res.status(404).json({
                message: "Account not found"
            });
        }

        await sendOTP(user, "PasswordReset");

        return res.status(200).json({
            message: "Password reset OTP sent successfully."
        });

    } catch (error) {
        console.error("Password reset OTP error:", error.message);

        return res.status(400).json({
            message: error.message
        });
    }
};


// Reset Password
const resetPassword = async (req, res) => {
    try {
        const {
            loginId,
            otp,
            newPassword,
            confirmNewPassword
        } = req.body;

        if (!loginId || !otp || !newPassword || !confirmNewPassword) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (!/^\d{6}$/.test(String(otp))) {
            return res.status(400).json({
                message: "OTP must contain exactly 6 digits"
            });
        }

        if (
            newPassword.length < 8 ||
            !/[A-Z]/.test(newPassword) ||
            !/[a-z]/.test(newPassword) ||
            !/[0-9]/.test(newPassword) ||
            !/[^A-Za-z0-9]/.test(newPassword)
        ) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters, including uppercase, lowercase, number and special character"
            });
        }

        if (newPassword !== confirmNewPassword) {
            return res.status(400).json({
                message: "New passwords do not match"
            });
        }

        const user = await User.findOne({
            loginId,
            accountStatus: "Active"
        }).select("+password");

        if (!user) {
            return res.status(400).json({
                message: "Invalid password reset request"
            });
        }

        // Check new password before consuming OTP
        const samePassword = await user.comparePassword(newPassword);

        if (samePassword) {
            return res.status(400).json({
                message: "New password must be different from the current password"
            });
        }

        // Verify OTP
        const verification = await verifyOTP(
            user._id,
            String(otp),
            "PasswordReset"
        );

        if (!verification.success) {
            return res.status(400).json({
                message: verification.message
            });
        }

        // Update password only after successful OTP verification
        user.password = newPassword;
        await user.save();

        // Revoke all active sessions
        const result = await Session.updateMany(
            {
                userId: user._id,
                revokedAt: null
            },
            {
                $set: {
                    revokedAt: new Date()
                }
            }
        );

        return res.status(200).json({
            message: "Password reset successfully. Please login again.",
            sessionsRevoked: result.modifiedCount
        });

    } catch (error) {
        console.error("Reset password error:", error.message);

        return res.status(500).json({
            message: "Unable to reset password"
        });
    }
};
module.exports = {
    requestLoginOTP,
    verifyLoginOTP,
    logout,
    logoutAllDevices,
    changePassword,
    requestPasswordReset,
    verifyResetOTP,
    resetPassword
};












