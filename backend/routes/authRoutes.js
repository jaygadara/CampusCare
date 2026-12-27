const express = require("express");
const router = express.Router();

const {
    createUser,
    getUserStats,
    getAllUsers,
    getUserById,
    updateUser,
    updateUserStatus
} = require("../controllers/authController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

// Protect all user management routes
router.use(protect, authorize("Super Admin"));

router.post("/create-user", createUser);
router.get("/users/stats", getUserStats);
router.get("/users", getAllUsers);
router.get("/users/:id", getUserById);
router.put("/users/:id", updateUser);
router.patch("/users/:id/status", updateUserStatus);

module.exports = router;
