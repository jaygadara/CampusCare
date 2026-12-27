const readline = require("readline");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ask = (q) => new Promise(resolve => rl.question(q, resolve));

async function main() {
    try {
        const loginId = await ask("Enter Login ID: ");

        const response = await fetch(
            "http://127.0.0.1:5000/api/auth/forgot-password",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ loginId })
            }
        );

        console.log("Forgot Password:", response.status);
        console.log(await response.text());
        console.log("Check your registered email for the OTP.");

    } catch (error) {
        console.log("Error:", error.message);
    } finally {
        rl.close();
    }
}

main();
