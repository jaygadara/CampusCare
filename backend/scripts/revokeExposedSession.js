require("dotenv").config();
const mongoose = require("mongoose");
const Session = require("../models/Session");

async function main() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const result = await Session.updateOne(
            {
                _id: "6b301b0c2f99c48265cb1231",
                revokedAt: null
            },
            {
                $set: { revokedAt: new Date() }
            }
        );

        console.log("Session revoked:", result.modifiedCount === 1);
    } catch (error) {
        console.log("Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

main();
