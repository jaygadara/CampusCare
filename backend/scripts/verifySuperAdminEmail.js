require("dotenv").config();

const mongoose = require("mongoose");
const readline = require("readline");

const User = require("../models/User");
const { sendOTP } = require("../services/otpService");
const { verifyOTP } = require("../services/otpVerificationService");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ask = (question) =>
    new Promise((resolve) => rl.question(question, resolve));

const main = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const admins = await User.find({ role: "Super Admin" });

        if (admins.length !== 1) {
            console.log("Expected exactly one Super Admin. Verification stopped.");
            return;
        }

        const admin = admins[0];

        if (admin.emailVerified) {
            console.log("Super Admin email is already verified.");
            return;
        }

        console.log("Requesting verification OTP...");

        await sendOTP(admin, "EmailVerification");

        console.log("OTP sent successfully. Check your registered email.");

        const otp = (await ask("Enter the 6-digit OTP: ")).trim();

        if (!/^\d{6}$/.test(otp)) {
            console.log("Invalid OTP format.");
            return;
        }

        const result = await verifyOTP(
            admin._id,
            otp,
            "EmailVerification"
        );

        if (!result.success) {
            console.log(result.message);
            return;
        }

        admin.emailVerified = true;
        await admin.save();

        console.log("Super Admin email verified successfully!");
        console.log("You can now use the login OTP flow.");

    } catch (error) {
        console.error("Verification failed:", error.message);
    } finally {
        rl.close();
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    }
};

main();
