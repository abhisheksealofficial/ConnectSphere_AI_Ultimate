import { Meeting } from "../models/meeting.model.js";
import { User } from "../models/user.model.js";

export const createMeeting = async (req, res) => {

    try {

        const { token, meetingCode } = req.body;

        if (
            typeof token !== "string" ||
            !token ||
            typeof meetingCode !== "string" ||
            !/^[a-zA-Z0-9_-]{3,80}$/.test(meetingCode)
        ) {
            return res.status(400).json({
                message: "Invalid meeting details"
            });
        }

        const user = await User.findOne({ token });

        if (!user) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const meeting = await Meeting.create({

            meetingCode: meetingCode,

            hostId: user._id,

            hostName: user.name

        });

        return res.status(201).json({
            message: "Meeting created successfully",
            meetingCode: meeting.meetingCode,
            hostName: meeting.hostName
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Meeting code already exists"
            });
        }

        console.error(error);

        return res.status(500).json({
            message: "Unable to create meeting"
        });

    }
};