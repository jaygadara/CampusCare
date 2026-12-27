require("dotenv").config();
const transporter = require("../config/email");

async function testSMTP() {
    try {
        await transporter.verify();
        console.log("SMTP CONNECTION SUCCESSFUL");

        const result = await transporter.sendMail({
            from: `"Campus Care" <${process.env.SMTP_EMAIL}>`,
            to: process.env.SMTP_EMAIL,
            subject: "Campus Care SMTP Test",
            text: "This is a test email from Campus Care."
        });

        console.log("Email accepted:", result.accepted);
        console.log("Rejected:", result.rejected);
        console.log("Message ID:", result.messageId);

    } catch (error) {
        console.log("SMTP ERROR:", error.message);
        console.log("Error Code:", error.code);
    }
}

testSMTP();
