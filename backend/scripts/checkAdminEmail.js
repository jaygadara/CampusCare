require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");

async function main() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const user = await User.findOne({ loginId: "ADMIN123" })
            .select("loginId email role accountStatus");

        if (!user) {
            console.log("ADMIN123 account not found.");
            return;
        }

        const parts = user.email.split("@");
        const masked = parts[0].slice(0, 2) + "***@" + parts[1];

        console.log("Login ID:", user.loginId);
        console.log("Registered Email:", masked);
        console.log("Role:", user.role);
        console.log("Account Status:", user.accountStatus);

    } catch (error) {
        console.log("Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

main();
