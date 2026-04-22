import { z } from "zod";
import { commonFilterSchema } from "../../utils/validatorHelpers.js";

export const chatbotAskBodySchema = z.object({
  question: z.string().trim().min(3, "Question must be at least 3 characters"),
  filters: commonFilterSchema.optional(),
  chartContext: z.record(z.string(), z.any()).optional(),
});

export const chatbotExplainChartBodySchema = z.object({
  filters: commonFilterSchema.optional(),
  chartContext: z.record(z.string(), z.any()).optional(),
});

export const chatbotSuggestInsightsBodySchema = z.object({
  filters: commonFilterSchema.optional(),
  chartContext: z.record(z.string(), z.any()).optional(),
});
