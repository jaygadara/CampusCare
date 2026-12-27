const mongoose = require("mongoose");
const Complaint = require("../models/Complaint");
const User = require("../models/User");

const ALLOWED_STATUSES = ["Pending", "In Progress", "Resolved"];
const ASSIGNABLE_ROLES = ["Faculty", "Peon"];

const populateComplaint = (query) =>
    query
        .populate("createdBy", "fullName loginId role")
        .populate("assignedTo", "fullName loginId role")
        .populate("assignedBy", "fullName loginId role");

const createComplaint = async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            location,
        } = req.body || {};

        if (
            typeof title !== "string" ||
            typeof description !== "string" ||
            typeof category !== "string" ||
            typeof location !== "string" ||
            !title.trim() ||
            !description.trim() ||
            !category.trim() ||
            !location.trim()
        ) {
            return res.status(400).json({
                message: "All fields are required",
            });
        }

        const complaint = await Complaint.create({
            title: title.trim(),
            description: description.trim(),
            category: category.trim(),
            location: location.trim(),
            createdBy: req.user._id,
        });

        await complaint.populate("createdBy", "fullName loginId role");
        await complaint.populate("assignedTo", "fullName loginId role");
        await complaint.populate("assignedBy", "fullName loginId role");

        res.status(201).json({
            message: "Complaint submitted successfully",
            complaint,
        });
    } catch (error) {
        console.error("Complaint creation error:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: Object.values(error.errors)
                    .map((item) => item.message)
                    .join(", "),
            });
        }

        res.status(500).json({
            message: "Failed to submit complaint",
        });
    }
};

const getAssignableStaff = async (req, res) => {
    try {
        const staff = await User.find({
            role: { $in: ASSIGNABLE_ROLES },
            accountStatus: "Active",
        })
            .select("fullName loginId role department")
            .sort({ role: 1, fullName: 1 });

        res.status(200).json({
            message: "Assignable staff fetched successfully",
            staff,
        });
    } catch (error) {
        console.error("Fetch assignable staff error:", error);

        res.status(500).json({
            message: "Failed to fetch assignable staff",
        });
    }
};

const getComplaints = async (req, res) => {
    try {
        let filter = { createdBy: req.user._id };

        if (["Admin", "Super Admin"].includes(req.user.role)) {
            filter = {};
        } else if (ASSIGNABLE_ROLES.includes(req.user.role)) {
            filter = {
                $or: [
                    { createdBy: req.user._id },
                    { assignedTo: req.user._id },
                ],
            };
        }

        const complaints = await populateComplaint(
            Complaint.find(filter)
        ).sort({ createdAt: -1 });

        res.status(200).json(complaints);
    } catch (error) {
        console.error("Complaint fetching error:", error);

        res.status(500).json({
            message: "Failed to fetch complaints",
        });
    }
};

const assignComplaint = async (req, res) => {
    try {
        const { id } = req.params;
        const { assignedTo } = req.body || {};

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid complaint ID",
            });
        }

        const existingComplaint = await Complaint.findById(id).select("_id");
        if (!existingComplaint) {
            return res.status(404).json({
                message: "Complaint not found",
            });
        }

        // Unassign when assignedTo is null or empty string
        if (assignedTo === null || assignedTo === "") {
            const complaint = await populateComplaint(
                Complaint.findByIdAndUpdate(
                    id,
                    {
                        $set: {
                            assignedTo: null,
                            assignedBy: null,
                            assignedAt: null,
                        },
                    },
                    { returnDocument: "after" }
                )
            );

            return res.status(200).json({
                message: "Complaint unassigned successfully",
                complaint,
            });
        }

        if (
            typeof assignedTo !== "string" ||
            !mongoose.Types.ObjectId.isValid(assignedTo)
        ) {
            return res.status(400).json({
                message: "Please select a valid Faculty or Peon member",
            });
        }

        const staffMember = await User.findById(assignedTo).select(
            "fullName loginId role accountStatus"
        );

        if (!staffMember) {
            return res.status(404).json({
                message: "Selected staff member not found",
            });
        }

        if (!ASSIGNABLE_ROLES.includes(staffMember.role)) {
            return res.status(400).json({
                message: "Complaints can only be assigned to Faculty or Peon",
            });
        }

        if (staffMember.accountStatus !== "Active") {
            return res.status(400).json({
                message: "Cannot assign complaint to an inactive user",
            });
        }

        const complaint = await populateComplaint(
            Complaint.findByIdAndUpdate(
                id,
                {
                    $set: {
                        assignedTo: staffMember._id,
                        assignedBy: req.user._id,
                        assignedAt: new Date(),
                    },
                },
                { returnDocument: "after" }
            )
        );

        res.status(200).json({
            message: `Assigned to ${staffMember.fullName} (${staffMember.role})`,
            complaint,
        });
    } catch (error) {
        console.error("Complaint assignment error:", error);

        res.status(500).json({
            message: "Failed to assign complaint",
        });
    }
};

const updateComplaintStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body || {};

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid complaint ID",
            });
        }

        if (!ALLOWED_STATUSES.includes(status)) {
            return res.status(400).json({
                message: "Status must be Pending, In Progress, or Resolved",
            });
        }

        const existingComplaint = await Complaint.findById(id).select(
            "_id assignedTo"
        );

        if (!existingComplaint) {
            return res.status(404).json({
                message: "Complaint not found",
            });
        }

        // Faculty and Peon can update status ONLY for complaints assigned to them
        if (ASSIGNABLE_ROLES.includes(req.user.role)) {
            const isAssignedToUser =
                existingComplaint.assignedTo &&
                existingComplaint.assignedTo.toString() ===
                    req.user._id.toString();

            if (!isAssignedToUser) {
                return res.status(403).json({
                    message:
                        "You can only update status for complaints assigned to you",
                });
            }
        }

        const complaint = await populateComplaint(
            Complaint.findByIdAndUpdate(
                id,
                { $set: { status } },
                { returnDocument: "after" }
            )
        );

        res.status(200).json({
            message: "Complaint status updated successfully",
            complaint,
        });
    } catch (error) {
        console.error("Complaint status update error:", error);

        res.status(500).json({
            message: "Failed to update complaint status",
        });
    }
};

module.exports = {
    createComplaint,
    getAssignableStaff,
    getComplaints,
    assignComplaint,
    updateComplaintStatus,
};
