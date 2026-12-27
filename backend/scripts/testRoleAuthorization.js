const readline = require("readline");

const ask = (question, hidden = false) =>
    new Promise(resolve => {
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });

        if (!hidden) {
            rl.question(question, answer => {
                rl.close();
                resolve(answer);
            });
            return;
        }

        const stdin = process.stdin;
        stdin.setRawMode(true);
        stdin.resume();
        process.stdout.write(question);

        let answer = "";

        const onData = key => {
            if (key.toString() === "\u0003") {
                process.exit();
            }

            if (key.toString() === "\r" || key.toString() === "\n") {
                stdin.setRawMode(false);
                stdin.pause();
                stdin.removeListener("data", onData);
                rl.close();
                process.stdout.write("\n");
                resolve(answer);
            } else if (key.toString() === "\u007f") {
                answer = answer.slice(0, -1);
            } else {
                answer += key.toString();
            }
        };

        stdin.on("data", onData);
    });

async function main() {
    try {
        const loginId = await ask("Enter Admin ID: ");
        const password = await ask("Enter Admin Password: ", true);

        const login = await fetch("http://127.0.0.1:5000/api/auth/request-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ loginId, password })
        });

        const loginData = await login.json();
        console.log("OTP request:", login.status, loginData.message);

        if (!login.ok) return;

        const otp = await ask("Enter 6-digit email OTP: ");

        const verification = await fetch("http://127.0.0.1:5000/api/auth/verify-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ loginId, otp })
        });

        const data = await verification.json();
        console.log("OTP verification:", verification.status, data.message);

        if (!verification.ok) return;

        const response = await fetch("http://127.0.0.1:5000/api/auth/super-admin-check", {
            headers: { Authorization: `Bearer ${data.token}` }
        });

        console.log("Authorization:", response.status, await response.text());

    } catch (error) {
        console.log("Error:", error.message);
    }
}

main();
