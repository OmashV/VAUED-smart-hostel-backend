import express from "express";
import {
  fetchOwnerSummary,
  fetchOwnerEnergyTrend,
  fetchOwnerFloorComparison,
  fetchOwnerWasteAnalysis,
  fetchOwnerAlertsOverview,
} from "./owner.controller.js";
import validateRequest from "../../middlewares/validateRequest.js";
import { ownerQuerySchema } from "./owner.validators.js";

const router = express.Router();

router.get("/summary", validateRequest(ownerQuerySchema, "query"), fetchOwnerSummary);
router.get("/energy-trend", validateRequest(ownerQuerySchema, "query"), fetchOwnerEnergyTrend);
router.get("/floor-comparison", validateRequest(ownerQuerySchema, "query"), fetchOwnerFloorComparison);
router.get("/waste-analysis", validateRequest(ownerQuerySchema, "query"), fetchOwnerWasteAnalysis);
router.get("/alerts-overview", validateRequest(ownerQuerySchema, "query"), fetchOwnerAlertsOverview);

export default router;
