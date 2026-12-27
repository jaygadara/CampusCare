const User = require("../models/User");
const { sendOTP } = require("../services/otpService");
const { verifyOTP } = require("../services/otpVerificationService");

const requestEmailVerificationOTP = async (req, res) => {
    try {
        const { loginId } = req.body;

        if (!loginId) {
            return res.status(400).json({
                message: "Login ID is required"
            });
        }

        const user = await User.findOne({ loginId });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (user.emailVerified) {
            return res.status(400).json({
                message: "Email is already verified"
            });
        }

        await sendOTP(user, "EmailVerification");

        return res.status(200).json({
            message: "Email verification OTP sent successfully"
        });

    } catch (error) {
        console.error("Email verification request error:", error.message);

        return res.status(500).json({
            message: "Unable to send verification OTP"
        });
    }
};

const verifyUserEmail = async (req, res) => {
    try {
        const { loginId, otp } = req.body;

        if (!loginId || !otp || !/^\d{6}$/.test(String(otp))) {
            return res.status(400).json({
                message: "Valid Login ID and 6-digit OTP are required"
            });
        }

        const user = await User.findOne({ loginId });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (user.emailVerified) {
            return res.status(400).json({
                message: "Email is already verified"
            });
        }

        const result = await verifyOTP(
            user._id,
            String(otp),
            "EmailVerification"
        );

        if (!result.success) {
            return res.status(400).json({
                message: result.message
            });
        }

        user.emailVerified = true;
        await user.save();

        return res.status(200).json({
            message: "Email verified successfully. You can now log in."
        });

    } catch (error) {
        console.error("Email verification error:", error.message);

        return res.status(500).json({
            message: "Unable to verify email"
        });
    }
};

module.exports = {
    requestEmailVerificationOTP,
    verifyUserEmail
};
