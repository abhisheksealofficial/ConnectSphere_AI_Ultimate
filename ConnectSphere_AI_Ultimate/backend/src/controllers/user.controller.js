import nodemailer from "nodemailer";
import httpStatus from "http-status";
import { User } from "../models/user.model.js";
import bcrypt, { hash } from "bcrypt"

import crypto from "crypto"
import { Meeting } from "../models/meeting.model.js";
const login = async (req, res) => {

    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ message: "Please Provide" })
    }

    try {
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(httpStatus.NOT_FOUND).json({ message: "User Not Found" })
        }


        let isPasswordCorrect = await bcrypt.compare(password, user.password)

        if (isPasswordCorrect) {
            let token = crypto.randomBytes(20).toString("hex");

            user.token = token;
            await user.save();
            return res.status(httpStatus.OK).json({ token: token })
        } else {
            return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid Username or password" })
        }

    } catch (e) {
        return res.status(500).json({ message: `Something went wrong ${e}` })
    }
}


const register = async (req, res) => {
    const { name, username, email, password } = req.body;

    if (
        typeof name !== "string" || !name.trim() ||
        typeof username !== "string" || !username.trim() ||
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof password !== "string" ||
        password.length < 8 ||
        Buffer.byteLength(password) > 72
    ) {
        return res.status(400).json({
            message: "Enter valid details and a password of at least 8 characters."
        });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 12);

        await User.create({
            name: name.trim(),
            username: username.trim(),
            email: email.trim().toLowerCase(),
            password: hashedPassword
        });

        return res.status(201).json({
            message: "Account created successfully. Please sign in."
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Username or email already registered."
            });
        }

        return res.status(500).json({
            message: "Registration failed."
        });
    }
};
const forgotPassword = async (req, res) => {
    const { email } = req.body;

    if (
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        return res.status(400).json({
            message: "Enter a valid email address."
        });
    }

    if (
        !process.env.SMTP_USER ||
        !process.env.SMTP_PASS ||
        !process.env.FRONTEND_URL
    ) {
        return res.status(503).json({
            message: "Email service is not configured."
        });
    }

    const message =
        "If an account exists, a password reset link will be sent.";

    try {
        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.json({ message });
        }

        const token = crypto.randomBytes(32).toString("hex");

        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        await User.updateOne(
            { _id: user._id },
            {
                $set: {
                    resetPasswordToken: hashedToken,
                    resetPasswordExpires: new Date(
                        Date.now() + 15 * 60 * 1000
                    )
                }
            }
        );

        const resetLink = new URL(
            "/auth",
            process.env.FRONTEND_URL
        );

        resetLink.searchParams.set("reset", token);

        const transporter = nodemailer.createTransport({
            host: "smtp.gmail.com",
            port: 465,
            secure: true,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        });

        try {
            await transporter.sendMail({
                from: process.env.SMTP_USER,
                to: user.email,
                subject: "ConnectSphere AI - Password Reset",
                text: `
You requested a password reset.

Open this link to reset your password:

${resetLink.href}

This link expires in 15 minutes.

If you did not request this, ignore this email.
                `
            });
        } catch (error) {
            await User.updateOne(
                {
                    _id: user._id,
                    resetPasswordToken: hashedToken
                },
                {
                    $unset: {
                        resetPasswordToken: 1,
                        resetPasswordExpires: 1
                    }
                }
            );

            console.error("Email delivery failed:", error.code);
        }

        return res.json({ message });

    } catch (error) {
        return res.status(500).json({
            message: "Unable to process password reset request."
        });
    }
};
const resetPassword = async (req, res) => {
    const { token, password } = req.body;

    if (
        typeof token !== "string" ||
        !/^[a-f0-9]{64}$/.test(token) ||
        typeof password !== "string" ||
        password.length < 8 ||
        Buffer.byteLength(password) > 72
    ) {
        return res.status(400).json({
            message: "Invalid reset link or password."
        });
    }

    try {
        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const filter = {
            resetPasswordToken: hashedToken,
            resetPasswordExpires: {
                $gt: new Date()
            }
        };

        if (!await User.exists(filter)) {
            return res.status(400).json({
                message: "Reset link is invalid or expired."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.findOneAndUpdate(
            filter,
            {
                $set: {
                    password: hashedPassword
                },
                $unset: {
                    resetPasswordToken: 1,
                    resetPasswordExpires: 1,
                    token: 1
                }
            }
        );

        if (!user) {
            return res.status(400).json({
                message: "Reset link has expired or already been used."
            });
        }

        return res.json({
            message: "Password updated successfully. Please sign in."
        });

    } catch (error) {
        return res.status(500).json({
            message: "Password reset failed."
        });
    }
};

const getUserHistory = async (req, res) => {
    const { token } = req.query;

    try {
        const user = await User.findOne({ token: token });
        const meetings = await Meeting.find({ user_id: user.username })
        res.json(meetings)
    } catch (e) {
        res.json({ message: `Something went wrong ${e}` })
    }
}

const addToHistory = async (req, res) => {
    const { token, meeting_code } = req.body;

    try {
        const user = await User.findOne({ token: token });

        const newMeeting = new Meeting({
            user_id: user.username,
            meetingCode: meeting_code
        })

        await newMeeting.save();

        res.status(httpStatus.CREATED).json({ message: "Added code to history" })
    } catch (e) {
        res.json({ message: `Something went wrong ${e}` })
    }
}


export {
    login,
    register,
    getUserHistory,
    addToHistory,
    forgotPassword,
    resetPassword
};