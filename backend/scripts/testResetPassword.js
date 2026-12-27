const readline = require("readline");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ask = (question) => new Promise(resolve => {
    rl.question(question, answer => resolve(answer.trim()));
});

async function main() {
    try {
        console.log("\n=== CAMPUS CARE PASSWORD RESET ===\n");

        // Step 1: Login ID
        const loginId = await ask("Enter Login ID: ");

        if (!loginId) {
            console.log("Login ID is required.");
            return;
        }

        // Step 2: Request OTP
        console.log("\nRequesting OTP...\n");

        const otpResponse = await fetch(
            "http://127.0.0.1:5000/api/auth/forgot-password",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ loginId })
            }
        );

        const otpResult = await otpResponse.json();

        console.log("Status:", otpResponse.status);
        console.log("Message:", otpResult.message);

        if (!otpResponse.ok) {
            console.log("\nProcess stopped. Login ID is invalid or request failed.");
            return;
        }

        // Step 3: Enter OTP
        const otp = await ask("\nEnter Email OTP: ");

        if (!/^\d{6}$/.test(otp)) {
            console.log("\nInvalid OTP format. Process stopped.");
            return;
        }

        // Step 4: Verify OTP before asking for password
        console.log("\nVerifying OTP...\n");

        const verifyResponse = await fetch(
            "http://127.0.0.1:5000/api/auth/verify-reset-otp",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ loginId, otp })
            }
        );

        const verifyResult = await verifyResponse.json();

        console.log("OTP Verification Status:", verifyResponse.status);
        console.log("Message:", verifyResult.message);

        if (!verifyResponse.ok) {
            console.log("\nIncorrect OTP. Process stopped.");
            return;
        }

        // Step 5: Ask for password only after OTP verification
        console.log("\nOTP verified successfully!\n");

        const newPassword = await ask("Enter New Password: ");
        const confirmNewPassword = await ask("Confirm New Password: ");

        if (!newPassword || !confirmNewPassword) {
            console.log("All fields are required.");
            return;
        }

        if (newPassword !== confirmNewPassword) {
            console.log("Passwords do not match.");
            return;
        }

        // Step 6: Reset password
        console.log("\nUpdating password...\n");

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

        console.log("Reset Password Status:", response.status);
        console.log("Message:", result.message);

    } catch (error) {
        console.log("\nError:", error.message);
    } finally {
        rl.close();
        console.log("\nScript finished.");
    }
}

main();
