
const Complaint = require("../models/Complaint");

// Submit new complaint
const createComplaint = async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            location,
        } = req.body;

        // Validate required fields
        if (!title || !description || !category || !location) {
            return res.status(400).json({
                message: "All fields are required",
            });
        }

        // Create complaint
        const complaint = await Complaint.create({
            title,
            description,
            category,
            location,
        });

        res.status(201).json({
            message: "Complaint submitted successfully",
            complaint,
        });

    } catch (error) {
        console.error("Complaint creation error:", error);

        res.status(500).json({
            message: "Failed to submit complaint",
        });
    }
};

// Get all complaints
const getComplaints = async (req, res) => {
    try {
        const complaints = await Complaint.find().sort({
            createdAt: -1,
        });

        res.status(200).json(complaints);

    } catch (error) {
        console.error("Complaint fetching error:", error);

        res.status(500).json({
            message: "Failed to fetch complaints",
        });
    }
};

module.exports = {
    createComplaint,
    getComplaints,
};
