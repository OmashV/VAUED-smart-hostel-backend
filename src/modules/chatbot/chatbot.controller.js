import asyncHandler from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/apiResponse.js";
import {
  askChatbotQuestion,
  explainChartContext,
  suggestInsights,
} from "./chatbot.service.js";

export const askChatbot = asyncHandler(async (req, res) => {
  const { question, filters, chartContext } = req.body;

  const data = await askChatbotQuestion({
    question,
    filters,
    chartContext,
  });

  return sendSuccess(res, data, "Chatbot answer generated successfully");
});

export const explainChart = asyncHandler(async (req, res) => {
  const { chartContext, filters } = req.body;

  const data = await explainChartContext({
    chartContext,
    filters,
  });

  return sendSuccess(res, data, "Chart explanation generated successfully");
});

export const getSuggestedInsights = asyncHandler(async (req, res) => {
  const { filters, chartContext } = req.body;

  const data = await suggestInsights({
    filters,
    chartContext,
  });

  return sendSuccess(res, data, "Suggested insights generated successfully");
});
