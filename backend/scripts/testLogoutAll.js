const readline = require("readline");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ask = (question) =>
    new Promise((resolve) => rl.question(question, resolve));

const BASE_URL = "http://127.0.0.1:5000/api/auth";

async function main() {
    try {
        const loginId = await ask("Enter Login ID: ");
        const password = await ask("Enter Password: ");

        const loginResponse = await fetch(`${BASE_URL}/request-otp`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ loginId, password })
        });

        console.log("OTP Request:", loginResponse.status);
        console.log(await loginResponse.text());

        const otp = await ask("Enter email OTP: ");

        const verifyResponse = await fetch(`${BASE_URL}/verify-otp`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ loginId, otp })
        });

        const verifyData = await verifyResponse.json();
        console.log("Login:", verifyResponse.status);

        if (!verifyResponse.ok || !verifyData.token) {
            console.log(verifyData);
            return;
        }

        const token = verifyData.token;

        const logoutResponse = await fetch(`${BASE_URL}/logout-all`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` }
        });

        console.log("Logout All:", logoutResponse.status);
        console.log(await logoutResponse.text());

        const profileResponse = await fetch(`${BASE_URL}/me`, {
            headers: { Authorization: `Bearer ${token}` }
        });

        console.log("Old Token Test:", profileResponse.status);
        console.log(await profileResponse.text());

    } catch (error) {
        console.error("Test Error:", error.message);
    } finally {
        rl.close();
    }
}

main();
