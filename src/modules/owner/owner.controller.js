import asyncHandler from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/apiResponse.js";
import {
  getOwnerSummaryData,
  getOwnerEnergyTrendData,
  getOwnerFloorComparisonData,
  getOwnerWasteAnalysisData,
  getOwnerAlertsOverviewData,
} from "./owner.service.js";

export const fetchOwnerSummary = asyncHandler(async (req, res) => {
  const data = await getOwnerSummaryData(req.query);
  return sendSuccess(res, data, "Owner summary fetched successfully");
});

export const fetchOwnerEnergyTrend = asyncHandler(async (req, res) => {
  const data = await getOwnerEnergyTrendData(req.query);
  return sendSuccess(res, data, "Owner energy trend fetched successfully");
});

export const fetchOwnerFloorComparison = asyncHandler(async (req, res) => {
  const data = await getOwnerFloorComparisonData(req.query);
  return sendSuccess(res, data, "Owner floor comparison fetched successfully");
});

export const fetchOwnerWasteAnalysis = asyncHandler(async (req, res) => {
  const data = await getOwnerWasteAnalysisData(req.query);
  return sendSuccess(res, data, "Owner waste analysis fetched successfully");
});

export const fetchOwnerAlertsOverview = asyncHandler(async (req, res) => {
  const data = await getOwnerAlertsOverviewData(req.query);
  return sendSuccess(res, data, "Owner alerts overview fetched successfully");
});
