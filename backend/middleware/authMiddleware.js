const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Session = require("../models/Session");
const crypto = require("crypto");

const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Not authorized. Please login."
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (!decoded.id || !decoded.sessionId) {
            return res.status(401).json({
                message: "Invalid session token"
            });
        }

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const session = await Session.findOne({
            _id: decoded.sessionId,
            userId: decoded.id,
            tokenHash,
            revokedAt: null,
            expiresAt: { $gt: new Date() }
        });

        if (!session) {
            return res.status(401).json({
                message: "Session expired or revoked. Please login."
            });
        }

        const now = new Date();
        const inactiveTime = now - session.lastActivity;

        if (inactiveTime > 30 * 60 * 1000) {
            session.revokedAt = now;
            await session.save();

            return res.status(401).json({
                message: "Session expired due to inactivity. Please login."
            });
        }

        const user = await User.findById(decoded.id);

        if (!user) {
            session.revokedAt = now;
            await session.save();

            return res.status(401).json({
                message: "User not found"
            });
        }

        if (user.accountStatus !== "Active") {
            session.revokedAt = now;
            await session.save();

            return res.status(403).json({
                message: "Your account is inactive"
            });
        }

        session.lastActivity = now;
        await session.save();

        req.user = user;
        req.session = session;

        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};

const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                message: "You do not have permission"
            });
        }

        next();
    };
};

module.exports = {
    protect,
    authorize
};
