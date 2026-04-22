import { z } from "zod";

export const optionalDateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
  .optional();

export const optionalNumberString = z
  .string()
  .regex(/^\d+$/, "Must be a valid number")
  .optional();

export const commonFilterSchema = z.object({
  startDate: optionalDateString,
  endDate: optionalDateString,
  floor_no: optionalNumberString,
  room_id: z.string().trim().optional(),
  time_block: z.enum(["Night", "Morning", "Afternoon", "Evening"]).optional(),
  occupancy_level: z.enum(["Low", "Medium", "High"]).optional(),
  alert_priority: z.enum(["Normal", "Warning", "Critical"]).optional(),
  waste_risk_level: z.enum(["Low", "Medium", "High"]).optional(),
});
