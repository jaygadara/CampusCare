const transporter = require("../config/email");

const sendOTPEmail = async (email, otp, purpose) => {
    let subject = "Campus Care OTP Verification";

    if (purpose === "Login") {
        subject = "Campus Care Login OTP";
    } else if (purpose === "EmailVerification") {
        subject = "Campus Care Email Verification OTP";
    } else if (purpose === "PasswordReset") {
        subject = "Campus Care Password Reset OTP";
    }

    const mailOptions = {
        from: `"Campus Care" <${process.env.SMTP_EMAIL}>`,
        to: email,
        subject,
        text: `Your Campus Care OTP is ${otp}. It is valid for 5 minutes. Do not share this OTP with anyone.`
    };

    return await transporter.sendMail(mailOptions);
};

module.exports = sendOTPEmail;
