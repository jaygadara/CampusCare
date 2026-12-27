require("dotenv").config();

const transporter = require("./config/email");

async function testEmail() {
    try {
        await transporter.verify();
        console.log("SUCCESS: Gmail SMTP connection verified.");
    } catch (error) {
        console.log("FAILED: Gmail SMTP connection.");
        console.log(error.message);
    } finally {
        transporter.close();
    }
}

testEmail();
