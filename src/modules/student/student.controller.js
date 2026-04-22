import asyncHandler from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/apiResponse.js";
import {
  getStudentSummaryData,
  getStudentEnergyTrendData,
  getStudentNoiseHistoryData,
  getStudentAlertsData,
} from "./student.service.js";

export const fetchStudentSummary = asyncHandler(async (req, res) => {
  const data = await getStudentSummaryData(req.params.roomId, req.query);
  return sendSuccess(res, data, "Student summary fetched successfully");
});

export const fetchStudentEnergyTrend = asyncHandler(async (req, res) => {
  const data = await getStudentEnergyTrendData(req.params.roomId, req.query);
  return sendSuccess(res, data, "Student energy trend fetched successfully");
});

export const fetchStudentNoiseHistory = asyncHandler(async (req, res) => {
  const data = await getStudentNoiseHistoryData(req.params.roomId, req.query);
  return sendSuccess(res, data, "Student noise history fetched successfully");
});

export const fetchStudentAlerts = asyncHandler(async (req, res) => {
  const data = await getStudentAlertsData(req.params.roomId, req.query);
  return sendSuccess(res, data, "Student alerts fetched successfully");
});
