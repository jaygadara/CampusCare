const express = require("express");
const router = express.Router();

const {
    requestLoginOTP,
    verifyLoginOTP,
    logout,
    logoutAllDevices,
    changePassword,
    requestPasswordReset,
    verifyResetOTP,
    resetPassword
} = require("../controllers/loginController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

router.post("/request-otp", requestLoginOTP);
router.post("/verify-otp", verifyLoginOTP);

// Protected profile route
router.get("/me", protect, (req, res) => {
    res.status(200).json({
        message: "User profile fetched successfully",
        user: {
            id: req.user._id,
            fullName: req.user.fullName,
            loginId: req.user.loginId,
            email: req.user.email,
            role: req.user.role
        }
    });
});

// Super Admin only route
router.get(
    "/super-admin-check",
    protect,
    authorize("Super Admin"),
    (req, res) => {
        res.status(200).json({
            message: "Super Admin authorization successful"
        });
    }
);

// Logout current device
router.post("/logout", protect, logout);
router.post("/logout-all", protect, logoutAllDevices);
router.post("/change-password", protect, changePassword);
router.post("/forgot-password", requestPasswordReset);
router.post("/verify-reset-otp", verifyResetOTP);
router.post("/reset-password", resetPassword);

module.exports = router;





