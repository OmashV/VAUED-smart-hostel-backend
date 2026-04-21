import mongoose from "mongoose";
import {
  TIME_BLOCKS,
  OCCUPANCY_LEVELS,
  NOISE_LEVELS,
  MAINTENANCE_LEVELS,
  CLEANING_PRIORITIES,
  SECURITY_INCIDENT_FLAGS,
  WASTE_RISK_LEVELS,
  ALERT_PRIORITIES,
} from "../config/constants.js";

const roomAnalyticsSchema = new mongoose.Schema(
  {
    record_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    room_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    floor_no: {
      type: Number,
      required: true,
      index: true,
    },
    captured_at: {
      type: Date,
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    day_of_week: {
      type: String,
      required: true,
      trim: true,
    },
    time_block: {
      type: String,
      enum: TIME_BLOCKS,
      required: true,
    },
    occupancy_level: {
      type: String,
      enum: OCCUPANCY_LEVELS,
      required: true,
    },
    energy_usage_kwh: {
      type: Number,
      required: true,
      min: 0,
    },
    noise_level_category: {
      type: String,
      enum: NOISE_LEVELS,
      required: true,
    },
    complaint_count: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    maintenance_need: {
      type: String,
      enum: MAINTENANCE_LEVELS,
      required: true,
    },
    cleaning_priority: {
      type: String,
      enum: CLEANING_PRIORITIES,
      required: true,
    },
    security_incident_flag: {
      type: String,
      enum: SECURITY_INCIDENT_FLAGS,
      required: true,
    },
    waste_risk_level: {
      type: String,
      enum: WASTE_RISK_LEVELS,
      required: true,
    },
    alert_priority: {
      type: String,
      enum: ALERT_PRIORITIES,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

roomAnalyticsSchema.index({ floor_no: 1, date: 1 });
roomAnalyticsSchema.index({ room_id: 1, date: 1 });
roomAnalyticsSchema.index({ alert_priority: 1, date: 1 });
roomAnalyticsSchema.index({ waste_risk_level: 1, date: 1 });

const RoomAnalytics = mongoose.model("RoomAnalytics", roomAnalyticsSchema);

export default RoomAnalytics;