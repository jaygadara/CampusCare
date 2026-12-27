require("dotenv").config();

const mongoose = require("mongoose");
const User = require("./models/User");

async function testPassword() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const user = await User.findOne({
            loginId: "VALIDEMAIL01"
        }).select("+password");

        console.log("Password exists:", !!user.password);
        console.log("Hash prefix:", user.password.substring(0, 4));
        console.log(
            "Bcrypt comparison:",
            await user.comparePassword("Student@123")
        );
    } catch (error) {
        console.log("Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

testPassword();
