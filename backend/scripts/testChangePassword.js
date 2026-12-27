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
        const loginId = await ask("Login ID: ");
        const password = await ask("Current password: ");

        const loginResponse = await fetch(`${BASE_URL}/request-otp`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ loginId, password })
        });

        console.log("OTP Request:", loginResponse.status);

        if (!loginResponse.ok) {
            console.log(await loginResponse.text());
            return;
        }

        const otp = await ask("Email OTP: ");

        const verifyResponse = await fetch(`${BASE_URL}/verify-otp`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ loginId, otp })
        });

        const loginData = await verifyResponse.json();

        console.log("Login:", verifyResponse.status);

        if (!verifyResponse.ok || !loginData.token) {
            console.log(loginData);
            return;
        }

        const newPassword = await ask("New password: ");
        const confirmNewPassword = await ask("Confirm new password: ");

        const changeResponse = await fetch(
            `${BASE_URL}/change-password`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${loginData.token}`
                },
                body: JSON.stringify({
                    currentPassword: password,
                    newPassword,
                    confirmNewPassword
                })
            }
        );

        console.log("Change Password:", changeResponse.status);
        console.log(await changeResponse.text());

        const profileResponse = await fetch(`${BASE_URL}/me`, {
            headers: {
                Authorization: `Bearer ${loginData.token}`
            }
        });

        console.log("Current Session Test:", profileResponse.status);

    } catch (error) {
        console.error("Test Error:", error.message);
    } finally {
        rl.close();
    }
}

main();
