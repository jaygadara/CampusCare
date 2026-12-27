const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const connectDB = require("./config/db");
const complaintRoutes = require("./routes/complaintRoutes");
const loginRoutes = require("./routes/loginRoutes");
const authRoutes = require("./routes/authRoutes");
const emailVerificationRoutes = require("./routes/emailVerificationRoutes");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
    console.log("REQUEST:", req.method, req.url);
    next();
});

// Health check
app.get("/", (req, res) => {
    res.status(200).send("CampusCare Backend is Running!");
});

// API routes
app.use("/api/complaints", complaintRoutes);
app.use("/api/auth", loginRoutes);
app.use("/api/auth/email", emailVerificationRoutes);
app.use("/api/auth", authRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        message: "Route not found"
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error("Server Error:", err.message);

    res.status(500).json({
        message: "Internal Server Error"
    });
});

const PORT = process.env.PORT || 5001;

const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, "127.0.0.1", () => {
            console.log("--------------------------------");
            console.log("CampusCare Backend Started");
            console.log(`Backend URL: http://127.0.0.1:${PORT}`);
            console.log("MongoDB Connected Successfully!");
            console.log("--------------------------------");
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();



