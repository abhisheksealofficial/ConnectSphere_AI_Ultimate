
import mongoose, { Schema } from "mongoose";

const meetingSchema = new Schema(
    {
        user_id: {
            type: String
        },

        meetingCode: {
            type: String,
            required: true
        },

        date: {
            type: Date,
            default: Date.now,
            required: true
        },

        hostId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        hostName: {
            type: String,
            default: null
        }
    }
);

const Meeting = mongoose.model("Meeting", meetingSchema);

export { Meeting };
