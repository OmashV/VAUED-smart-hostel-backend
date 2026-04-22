import { z } from "zod";
import { commonFilterSchema } from "../../utils/validatorHelpers.js";

export const studentParamsSchema = z.object({
  roomId: z.string().trim().min(1, "roomId is required"),
});

export const studentQuerySchema = commonFilterSchema;
