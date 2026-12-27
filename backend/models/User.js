const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
            trim: true,
            match: [/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u, "Please enter a valid full name"]
        },

        loginId: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            match: [/^[A-Za-z0-9_-]+$/, "Login ID can contain only letters, numbers, underscores and hyphens"]
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email address"]
        },

        recoveryEmail: {
            type: String,
            required: function () { return this.role === "Super Admin"; },
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true,
            minlength: 8,
            select: false
        },

        role: {
            type: String,
            enum: ["Student", "Faculty", "Peon", "Admin", "Super Admin"],
            required: true
        },

        department: {
            type: String,
            default: ""
        },

        phoneNumber: {
            type: String,
            default: "",
            match: [/^(?:[6-9]\d{9})?$/, "Please enter a valid 10-digit mobile number"]
        },

        accountStatus: {
            type: String,
            enum: ["Active", "Inactive"],
            default: "Active"
        },

        emailVerified: {
            type: Boolean,
            default: false
        },

        failedLoginAttempts: {
            type: Number,
            default: 0
        },

        lockUntil: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;

    this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = async function (enteredPassword) {
    return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);







