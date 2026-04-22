import mongoose from "mongoose";

const chatLogSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: true,
      trim: true,
    },
    intent: {
      type: String,
      required: true,
      trim: true,
    },
    filters: {
      type: Object,
      default: {},
    },
    chartContext: {
      type: Object,
      default: {},
    },
    analyticsContext: {
      type: Object,
      default: {},
    },
    answer: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const ChatLog = mongoose.model("ChatLog", chatLogSchema);

export default ChatLog;
