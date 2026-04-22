import asyncHandler from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/apiResponse.js";
import {
  getSecuritySummaryData,
  getSecurityIncidentsTrendData,
  getSecurityHighRiskRoomsData,
  getSecurityAlertTimelineData,
} from "./security.service.js";

export const fetchSecuritySummary = asyncHandler(async (req, res) => {
  const data = await getSecuritySummaryData(req.query);
  return sendSuccess(res, data, "Security summary fetched successfully");
});

export const fetchSecurityIncidentsTrend = asyncHandler(async (req, res) => {
  const data = await getSecurityIncidentsTrendData(req.query);
  return sendSuccess(res, data, "Security incidents trend fetched successfully");
});

export const fetchSecurityHighRiskRooms = asyncHandler(async (req, res) => {
  const data = await getSecurityHighRiskRoomsData(req.query);
  return sendSuccess(res, data, "Security high-risk rooms fetched successfully");
});

export const fetchSecurityAlertTimeline = asyncHandler(async (req, res) => {
  const data = await getSecurityAlertTimelineData(req.query);
  return sendSuccess(res, data, "Security alert timeline fetched successfully");
});
