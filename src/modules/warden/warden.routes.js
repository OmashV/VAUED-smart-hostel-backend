import express from "express";
import {
  fetchWardenSummary,
  fetchWardenRoomStatus,
  fetchWardenOccupancyTrend,
  fetchWardenComplaintHotspots,
  fetchWardenCleaningPriority,
  fetchWardenMaintenanceOverview,
} from "./warden.controller.js";
import validateRequest from "../../middlewares/validateRequest.js";
import { wardenQuerySchema } from "./warden.validators.js";

const router = express.Router();

router.get("/summary", validateRequest(wardenQuerySchema, "query"), fetchWardenSummary);
router.get("/room-status", validateRequest(wardenQuerySchema, "query"), fetchWardenRoomStatus);
router.get("/occupancy-trend", validateRequest(wardenQuerySchema, "query"), fetchWardenOccupancyTrend);
router.get("/complaint-hotspots", validateRequest(wardenQuerySchema, "query"), fetchWardenComplaintHotspots);
router.get("/cleaning-priority", validateRequest(wardenQuerySchema, "query"), fetchWardenCleaningPriority);
router.get("/maintenance-overview", validateRequest(wardenQuerySchema, "query"), fetchWardenMaintenanceOverview);

export default router;
