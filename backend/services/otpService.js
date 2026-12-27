const OTP = require("../models/OTP");
const sendOTPEmail = require("./emailService");
const { generateOTP, hashOTP } = require("../utils/otpUtils");

const sendOTP = async (user, purpose) => {
    try {
        console.log("OTP request started");
        console.log("Purpose:", purpose);
        console.log("Recipient:", user.email);

        const existingOTP = await OTP.findOne({
            userId: user._id,
            purpose,
            usedAt: null,
            expiresAt: { $gt: new Date() }
        });

        if (existingOTP) {
            const secondsPassed =
                (Date.now() - existingOTP.lastSentAt.getTime()) / 1000;

            if (secondsPassed < 60) {
                throw new Error("Please wait before requesting another OTP.");
            }
        }

        const otp = generateOTP();
        const otpHash = hashOTP(otp);

        await OTP.deleteMany({
            userId: user._id,
            purpose
        });

        await OTP.create({
            userId: user._id,
            otpHash,
            purpose,
            expiresAt: new Date(Date.now() + 5 * 60 * 1000),
            lastSentAt: new Date()
        });

        try {
            const mailResult = await sendOTPEmail(
                user.email,
                otp,
                purpose
            );

            console.log("OTP email sent successfully");
            console.log("Accepted:", mailResult.accepted);
            console.log("Rejected:", mailResult.rejected);
            console.log("Message ID:", mailResult.messageId);

        } catch (error) {
            await OTP.deleteMany({
                userId: user._id,
                purpose,
                otpHash
            });

            console.error("SMTP Error:", error.message);
            console.error("SMTP Error Code:", error.code);

            throw new Error("Failed to send OTP email. Please try again.");
        }

        return true;

    } catch (error) {
        console.error("OTP Service Error:", error.message);
        throw error;
    }
};

module.exports = { sendOTP };
