
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

const connectDB = require("./config/db");
const complaintRoutes = require("./routes/complaintRoutes");

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Home route
app.get("/", (req, res) => {
    res.send("CampusCare Backend is Running!");
});

// Complaint API
app.use("/api/complaints", complaintRoutes);

// Invalid route handler
app.use((req, res) => {
    res.status(404).json({
        message: "Route not found",
    });
});

// Server configuration
const PORT = process.env.PORT || 5001;

// Connect database and start server
const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, "127.0.0.1", () => {
            console.log(
                `CampusCare Server running on port ${PORT}`
            );

            console.log(
                `Backend URL: http://127.0.0.1:${PORT}`
            );
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
