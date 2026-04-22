import asyncHandler from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/apiResponse.js";
import {
  getWardenSummaryData,
  getWardenRoomStatusData,
  getWardenOccupancyTrendData,
  getWardenComplaintHotspotsData,
  getWardenCleaningPriorityData,
  getWardenMaintenanceOverviewData,
} from "./warden.service.js";

export const fetchWardenSummary = asyncHandler(async (req, res) => {
  const data = await getWardenSummaryData(req.query);
  return sendSuccess(res, data, "Warden summary fetched successfully");
});

export const fetchWardenRoomStatus = asyncHandler(async (req, res) => {
  const data = await getWardenRoomStatusData(req.query);
  return sendSuccess(res, data, "Warden room status fetched successfully");
});

export const fetchWardenOccupancyTrend = asyncHandler(async (req, res) => {
  const data = await getWardenOccupancyTrendData(req.query);
  return sendSuccess(res, data, "Warden occupancy trend fetched successfully");
});

export const fetchWardenComplaintHotspots = asyncHandler(async (req, res) => {
  const data = await getWardenComplaintHotspotsData(req.query);
  return sendSuccess(res, data, "Warden complaint hotspots fetched successfully");
});

export const fetchWardenCleaningPriority = asyncHandler(async (req, res) => {
  const data = await getWardenCleaningPriorityData(req.query);
  return sendSuccess(res, data, "Warden cleaning priority fetched successfully");
});

export const fetchWardenMaintenanceOverview = asyncHandler(async (req, res) => {
  const data = await getWardenMaintenanceOverviewData(req.query);
  return sendSuccess(res, data, "Warden maintenance overview fetched successfully");
});
