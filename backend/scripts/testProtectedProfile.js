require("dotenv").config();

const readline = require("readline");
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ask = (q) => new Promise(resolve => rl.question(q, resolve));

async function main() {
    try {
        const loginId = await ask("Enter Admin ID: ");
        const password = await ask("Enter password: ");

        const loginResponse = await fetch("http://127.0.0.1:5000/api/auth/request-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ loginId, password })
        });

        const loginData = await loginResponse.json();
        console.log("OTP Request:", loginResponse.status, loginData.message);

        if (!loginResponse.ok) return;

        const otp = await ask("Enter 6-digit email OTP: ");

        const verifyResponse = await fetch("http://127.0.0.1:5000/api/auth/verify-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ loginId, otp })
        });

        const verifyData = await verifyResponse.json();
        console.log("OTP Verification:", verifyResponse.status, verifyData.message);

        if (!verifyResponse.ok) return;

        const profileResponse = await fetch("http://127.0.0.1:5000/api/auth/me", {
            headers: {
                Authorization: `Bearer ${verifyData.token}`
            }
        });

        console.log("Profile Response:", profileResponse.status);
        console.log(await profileResponse.text());

    } catch (error) {
        console.log("Test Error:", error.message);
    } finally {
        rl.close();
    }
}

main();
