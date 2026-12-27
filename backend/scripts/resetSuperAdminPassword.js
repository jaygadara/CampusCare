require("dotenv").config();

const mongoose = require("mongoose");
const readline = require("readline");
const User = require("../models/User");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ask = (question) =>
    new Promise((resolve) => rl.question(question, resolve));

const askHidden = (question) =>
    new Promise((resolve) => {
        rl.stdoutMuted = true;
        rl._writeToOutput = function (text) {
            if (!rl.stdoutMuted) this.output.write(text);
        };

        rl.question(question, (answer) => {
            rl.stdoutMuted = false;
            console.log();
            resolve(answer);
        });
    });

const main = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const admins = await User.find({ role: "Super Admin" });

        if (admins.length !== 1) {
            console.log("Exactly one Super Admin must exist. Reset stopped.");
            return;
        }

        const admin = admins[0];

        console.log("Super Admin account found:", admin.loginId);

        const password = await askHidden("Enter new password (hidden): ");
        const confirmPassword = await askHidden("Confirm new password: ");

        const strongPassword =
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

        if (!strongPassword.test(password)) {
            console.log("Password must contain uppercase, lowercase, number, special character and at least 8 characters.");
            return;
        }

        if (password !== confirmPassword) {
            console.log("Passwords do not match.");
            return;
        }

        admin.password = password;
        await admin.save();

        console.log("Super Admin password reset successfully!");
        console.log("Login ID:", admin.loginId);

    } catch (error) {
        console.error("Password reset failed:", error.message);
    } finally {
        rl.close();
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    }
};

main();
