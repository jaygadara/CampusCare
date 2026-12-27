const express = require("express");
const router = express.Router();

const {
    requestEmailVerificationOTP,
    verifyUserEmail
} = require("../controllers/emailVerificationController");

router.post("/request-otp", requestEmailVerificationOTP);
router.post("/verify-otp", verifyUserEmail);

module.exports = router;
