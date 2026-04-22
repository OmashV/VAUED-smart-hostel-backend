import express from "express";
import {
  fetchFilters,
  fetchRooms,
  fetchFloors,
  fetchDateRange,
} from "./analytics.controller.js";

const router = express.Router();

router.get("/filters", fetchFilters);
router.get("/rooms", fetchRooms);
router.get("/floors", fetchFloors);
router.get("/date-range", fetchDateRange);

export default router;
