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
            const value = key.toString();

            if (value === "\u0003") process.exit();

            if (value === "\r" || value === "\n") {
                stdin.setRawMode(false);
                stdin.pause();
                stdin.removeListener("data", onData);
                rl.close();
                process.stdout.write("\n");
                resolve(answer);
            } else if (value === "\u007f") {
                answer = answer.slice(0, -1);
            } else {
                answer += value;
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
        console.log("OTP Request:", login.status, loginData.message);

        if (!login.ok) return;

        const otp = await ask("Enter email OTP: ");

        const verification = await fetch("http://127.0.0.1:5000/api/auth/verify-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ loginId, otp })
        });

        const data = await verification.json();
        console.log("Login:", verification.status, data.message);

        if (!verification.ok) return;

        const token = data.token;

        const logoutResponse = await fetch("http://127.0.0.1:5000/api/auth/logout", {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` }
        });

        console.log("Logout:", logoutResponse.status, await logoutResponse.text());

        const oldTokenResponse = await fetch("http://127.0.0.1:5000/api/auth/me", {
            headers: { Authorization: `Bearer ${token}` }
        });

        console.log("Old Token Test:", oldTokenResponse.status, await oldTokenResponse.text());

    } catch (error) {
        console.log("Test Error:", error.message);
    }
}

main();
