import express from "express";
import {
  askChatbot,
  explainChart,
  getSuggestedInsights,
} from "./chatbot.controller.js";
import validateRequest from "../../middlewares/validateRequest.js";
import { chatbotRateLimiter } from "../../middlewares/rateLimiter.js";
import {
  chatbotAskBodySchema,
  chatbotExplainChartBodySchema,
  chatbotSuggestInsightsBodySchema,
} from "./chatbot.validators.js";

const router = express.Router();

router.post("/ask", chatbotRateLimiter, validateRequest(chatbotAskBodySchema), askChatbot);
router.post("/explain-chart", chatbotRateLimiter, validateRequest(chatbotExplainChartBodySchema), explainChart);
router.post("/suggest-insights", chatbotRateLimiter, validateRequest(chatbotSuggestInsightsBodySchema), getSuggestedInsights);

export default router;
