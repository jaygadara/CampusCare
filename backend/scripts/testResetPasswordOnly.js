const readline = require("readline");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ask = (q) => new Promise(resolve =>
    rl.question(q, answer => resolve(answer.trim()))
);

async function main() {
    try {
        console.log("\n=== CAMPUS CARE PASSWORD RESET ===\n");

        const loginId = await ask("Enter Login ID: ");

        const otpResponse = await fetch(
            "http://127.0.0.1:5000/api/auth/forgot-password",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ loginId })
            }
        );

        const otpResult = await otpResponse.json();

        console.log("\nOTP Request:", otpResponse.status);
        console.log("Message:", otpResult.message);

        if (!otpResponse.ok) return;

        console.log("\nCheck your registered email for OTP.");

        const otp = await ask("\nEnter OTP: ");

        const verifyResponse = await fetch(
            "http://127.0.0.1:5000/api/auth/verify-reset-otp",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ loginId, otp })
            }
        );

        const verifyResult = await verifyResponse.json();

        console.log("\nOTP Verification:", verifyResponse.status);
        console.log("Message:", verifyResult.message);

        if (!verifyResponse.ok) {
            console.log("\nIncorrect OTP. Process stopped.");
            return;
        }

        const newPassword = await ask("\nEnter New Password: ");
        const confirmNewPassword = await ask("Confirm New Password: ");

        if (newPassword !== confirmNewPassword) {
            console.log("\nPasswords do not match.");
            return;
        }

        const response = await fetch(
            "http://127.0.0.1:5000/api/auth/reset-password",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    loginId,
                    otp,
                    newPassword,
                    confirmNewPassword
                })
            }
        );

        const result = await response.json();

        console.log("\nReset Status:", response.status);
        console.log("Message:", result.message);

    } catch (error) {
        console.log("\nError:", error.message);
    } finally {
        rl.close();
    }
}

main();
