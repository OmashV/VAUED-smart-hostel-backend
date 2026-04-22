import express from "express";
import {
  fetchSecuritySummary,
  fetchSecurityIncidentsTrend,
  fetchSecurityHighRiskRooms,
  fetchSecurityAlertTimeline,
} from "./security.controller.js";
import validateRequest from "../../middlewares/validateRequest.js";
import { securityQuerySchema } from "./security.validators.js";

const router = express.Router();

router.get("/summary", validateRequest(securityQuerySchema, "query"), fetchSecuritySummary);
router.get("/incidents-trend", validateRequest(securityQuerySchema, "query"), fetchSecurityIncidentsTrend);
router.get("/high-risk-rooms", validateRequest(securityQuerySchema, "query"), fetchSecurityHighRiskRooms);
router.get("/alert-timeline", validateRequest(securityQuerySchema, "query"), fetchSecurityAlertTimeline);

export default router;
