
const express = require("express");

const router = express.Router();

const {
    createComplaint,
    getAssignableStaff,
    getComplaints,
    assignComplaint,
    updateComplaintStatus,
} = require("../controllers/complaintController");

const {
    protect,
    authorize,
} = require("../middleware/authMiddleware");

// Require login for all complaint routes
router.use(protect);

// Get active Faculty and Peon list for assignment (Admin and Super Admin only)
router.get(
    "/assignable-staff",
    authorize("Admin", "Super Admin"),
    getAssignableStaff
);

// Submit complaint (Student, Faculty, Peon only)
router.post("/", authorize("Student", "Faculty", "Peon"), createComplaint);

// Get complaints (Admin/Super Admin: all, Faculty/Peon: own + assigned, Student: own)
router.get("/", getComplaints);

// Assign complaint to Faculty or Peon (Admin and Super Admin only)
router.patch(
    "/:id/assign",
    authorize("Admin", "Super Admin"),
    assignComplaint
);

// Update complaint status (Admin/Super Admin: any, Faculty/Peon: assigned only)
router.patch(
    "/:id/status",
    authorize("Admin", "Super Admin", "Faculty", "Peon"),
    updateComplaintStatus
);

module.exports = router;
