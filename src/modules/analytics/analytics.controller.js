import asyncHandler from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/apiResponse.js";
import {
  getFiltersData,
  getRoomsList,
  getFloorsList,
  getDateRangeData,
} from "./analytics.service.js";

export const fetchFilters = asyncHandler(async (req, res) => {
  const data = await getFiltersData();
  return sendSuccess(res, data, "Filters fetched successfully");
});

export const fetchRooms = asyncHandler(async (req, res) => {
  const data = await getRoomsList();
  return sendSuccess(res, data, "Rooms fetched successfully");
});

export const fetchFloors = asyncHandler(async (req, res) => {
  const data = await getFloorsList();
  return sendSuccess(res, data, "Floors fetched successfully");
});

export const fetchDateRange = asyncHandler(async (req, res) => {
  const data = await getDateRangeData();
  return sendSuccess(res, data, "Date range fetched successfully");
});
