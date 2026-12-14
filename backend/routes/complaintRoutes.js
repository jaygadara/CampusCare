
const express = require("express");

const router = express.Router();

const {
    createComplaint,
    getComplaints,
} = require("../controllers/complaintController");

// Submit complaint
router.post("/", createComplaint);

// Get all complaints
router.get("/", getComplaints);

module.exports = router;
