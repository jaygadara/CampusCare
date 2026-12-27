const OTP = require("../models/OTP");
const { hashOTP } = require("../utils/otpUtils");

const checkOTP = async (userId, enteredOTP, purpose) => {
    const otpRecord = await OTP.findOne({
        userId,
        purpose,
        usedAt: null
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
        return { success: false, message: "OTP not found. Please request a new OTP." };
    }

    if (otpRecord.expiresAt <= new Date()) {
        return { success: false, message: "OTP has expired. Please request a new OTP." };
    }

    if (otpRecord.attempts >= 5) {
        return { success: false, message: "Maximum OTP attempts reached. Please request a new OTP." };
    }

    otpRecord.attempts += 1;

    if (otpRecord.otpHash !== hashOTP(String(enteredOTP))) {
        await otpRecord.save();
        return { success: false, message: "Invalid OTP." };
    }

    await otpRecord.save();

    return { success: true, message: "OTP verified successfully." };
};

const verifyOTP = async (userId, enteredOTP, purpose) => {
    const result = await checkOTP(userId, enteredOTP, purpose);

    if (!result.success) {
        return result;
    }

    const otpRecord = await OTP.findOne({
        userId,
        purpose,
        usedAt: null
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
        return { success: false, message: "OTP not found." };
    }

    otpRecord.usedAt = new Date();
    await otpRecord.save();

    return { success: true, message: "OTP verified successfully." };
};

module.exports = { verifyOTP, checkOTP };
