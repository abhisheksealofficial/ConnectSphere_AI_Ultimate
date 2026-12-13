import { createMeeting } from "../controllers/meeting.controller.js";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import {
    login,
    register,
    getUserHistory,
    addToHistory,
    forgotPassword,
    resetPassword
} from "../controllers/user.controller.js";

const router = Router();

const recoveryLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: {
        message: "Too many requests. Try again later."
    }
});

router.post("/login", login);
router.post("/register", register);

router.post(
    "/forgot-password",
    recoveryLimit,
    forgotPassword
);

router.post(
    "/reset-password",
    recoveryLimit,
    resetPassword
);

router.post("/add_to_activity", addToHistory);
router.get("/get_all_activity", getUserHistory);
router.post("/create-meeting", createMeeting);
export default router;