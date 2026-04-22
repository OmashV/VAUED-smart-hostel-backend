import express from "express";
import {
  fetchStudentSummary,
  fetchStudentEnergyTrend,
  fetchStudentNoiseHistory,
  fetchStudentAlerts,
} from "./student.controller.js";
import validateRequest from "../../middlewares/validateRequest.js";
import { studentParamsSchema, studentQuerySchema } from "./student.validators.js";

const router = express.Router();

router.get("/summary/:roomId", validateRequest(studentParamsSchema, "params"), validateRequest(studentQuerySchema, "query"), fetchStudentSummary);
router.get("/energy-trend/:roomId", validateRequest(studentParamsSchema, "params"), validateRequest(studentQuerySchema, "query"), fetchStudentEnergyTrend);
router.get("/noise-history/:roomId", validateRequest(studentParamsSchema, "params"), validateRequest(studentQuerySchema, "query"), fetchStudentNoiseHistory);
router.get("/alerts/:roomId", validateRequest(studentParamsSchema, "params"), validateRequest(studentQuerySchema, "query"), fetchStudentAlerts);

export default router;
