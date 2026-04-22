import Groq from "groq-sdk";
import env from "../../config/env.js";
import RoomAnalytics from "../../models/RoomAnalytics.js";
import ChatLog from "../../models/ChatLog.js";
import { buildCommonFilters } from "../../utils/filterBuilder.js";
import { buildSystemPrompt, buildUserPrompt } from "./promptBuilder.js";

const groq = new Groq({
  apiKey: env.groqApiKey,
});

const INTENTS = [
  "summary",
  "trend",
  "comparison",
  "anomaly",
  "waste_analysis",
  "alerts_analysis",
  "decision_support",
  "dashboard_guidance",
  "chart_explanation",
];

const safeJsonParse = (value, fallback = {}) => {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const detectResponseStyle = (question = "") => {
  const q = question.toLowerCase().trim();

  if (
    q.startsWith("which") ||
    q.startsWith("what") ||
    q.startsWith("who") ||
    q.includes("top") ||
    q.includes("highest")
  ) {
    return "direct";
  }

  if (q.includes("explain") || q.includes("why")) {
    return "explanatory";
  }

  if (q.includes("should") || q.includes("recommend") || q.includes("prioritize")) {
    return "decision";
  }

  return "standard";
};

const classifyIntent = async (question, chartContext = {}) => {
  const q = (question || "").toLowerCase().trim();

  // Strong direct overrides first
  if (
    q.includes("top waste") ||
    q.includes("waste room") ||
    q.includes("waste rooms") ||
    q.includes("highest waste") ||
    q.includes("most waste")
  ) {
    return "waste_analysis";
  }

  if (
    q.includes("alert") ||
    q.includes("critical room") ||
    q.includes("high alert") ||
    q.includes("alert priority")
  ) {
    return "alerts_analysis";
  }

  if (chartContext?.selectedChart === "waste_breakdown" || chartContext?.selectedChart === "top_waste_rooms") {
    return "waste_analysis";
  }

  if (chartContext?.selectedChart === "alerts_overview" || chartContext?.selectedChart === "critical_rooms") {
    return "alerts_analysis";
  }

  const completion = await groq.chat.completions.create({
    model: env.groqModel,
    messages: [
      {
        role: "system",
        content: `
You classify hostel analytics questions into exactly one intent.

Allowed intents:
${INTENTS.join("\n")}

Rules:
- Return only valid JSON
- JSON format: {"intent":"one_label"}
- Choose the single best intent
- Do not explain
        `.trim(),
      },
      {
        role: "user",
        content: `
Question:
${question}

Chart context:
${JSON.stringify(chartContext || {}, null, 2)}
        `.trim(),
      },
    ],
    temperature: 0,
  });

  const raw = completion.choices?.[0]?.message?.content || '{"intent":"summary"}';
  const parsed = safeJsonParse(raw, { intent: "summary" });

  if (!INTENTS.includes(parsed.intent)) {
    return "summary";
  }

  return parsed.intent;
};

const getSummaryContext = async (match) => {
  const [summary] = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalRecords: { $sum: 1 },
        totalEnergyUsage: { $sum: "$energy_usage_kwh" },
        totalComplaints: { $sum: "$complaint_count" },
        criticalAlerts: {
          $sum: { $cond: [{ $eq: ["$alert_priority", "Critical"] }, 1, 0] },
        },
        warningAlerts: {
          $sum: { $cond: [{ $eq: ["$alert_priority", "Warning"] }, 1, 0] },
        },
        securityIncidents: {
          $sum: { $cond: [{ $eq: ["$security_incident_flag", "Yes"] }, 1, 0] },
        },
        highWasteRecords: {
          $sum: { $cond: [{ $eq: ["$waste_risk_level", "High"] }, 1, 0] },
        },
      },
    },
    {
      $project: {
        _id: 0,
        totalRecords: 1,
        totalEnergyUsage: { $round: ["$totalEnergyUsage", 3] },
        totalComplaints: 1,
        criticalAlerts: 1,
        warningAlerts: 1,
        securityIncidents: 1,
        highWasteRecords: 1,
      },
    },
  ]);

  return summary || {};
};

const getTrendContext = async (match) => {
  const dailyTrend = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$date",
        totalEnergyUsage: { $sum: "$energy_usage_kwh" },
        totalComplaints: { $sum: "$complaint_count" },
        criticalAlerts: {
          $sum: { $cond: [{ $eq: ["$alert_priority", "Critical"] }, 1, 0] },
        },
        highWasteRecords: {
          $sum: { $cond: [{ $eq: ["$waste_risk_level", "High"] }, 1, 0] },
        },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        date: "$_id",
        totalEnergyUsage: { $round: ["$totalEnergyUsage", 3] },
        totalComplaints: 1,
        criticalAlerts: 1,
        highWasteRecords: 1,
      },
    },
  ]);

  return { dailyTrend };
};

const getComparisonContext = async (match) => {
  const floorComparison = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$floor_no",
        totalEnergyUsage: { $sum: "$energy_usage_kwh" },
        totalComplaints: { $sum: "$complaint_count" },
        criticalAlerts: {
          $sum: { $cond: [{ $eq: ["$alert_priority", "Critical"] }, 1, 0] },
        },
        highWasteRecords: {
          $sum: { $cond: [{ $eq: ["$waste_risk_level", "High"] }, 1, 0] },
        },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        floor_no: "$_id",
        totalEnergyUsage: { $round: ["$totalEnergyUsage", 3] },
        totalComplaints: 1,
        criticalAlerts: 1,
        highWasteRecords: 1,
      },
    },
  ]);

  return { floorComparison };
};

const getAnomalyContext = async (match) => {
  const topAnomalies = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$room_id",
        totalComplaints: { $sum: "$complaint_count" },
        criticalAlerts: {
          $sum: { $cond: [{ $eq: ["$alert_priority", "Critical"] }, 1, 0] },
        },
        securityIncidents: {
          $sum: { $cond: [{ $eq: ["$security_incident_flag", "Yes"] }, 1, 0] },
        },
        highWasteRecords: {
          $sum: { $cond: [{ $eq: ["$waste_risk_level", "High"] }, 1, 0] },
        },
        totalEnergyUsage: { $sum: "$energy_usage_kwh" },
      },
    },
    {
      $addFields: {
        anomalyScore: {
          $add: [
            { $multiply: ["$criticalAlerts", 4] },
            { $multiply: ["$securityIncidents", 5] },
            { $multiply: ["$highWasteRecords", 2] },
            { $multiply: ["$totalComplaints", 1] },
          ],
        },
      },
    },
    { $sort: { anomalyScore: -1 } },
    { $limit: 10 },
    {
      $project: {
        _id: 0,
        room_id: "$_id",
        totalComplaints: 1,
        criticalAlerts: 1,
        securityIncidents: 1,
        highWasteRecords: 1,
        totalEnergyUsage: { $round: ["$totalEnergyUsage", 3] },
        anomalyScore: 1,
      },
    },
  ]);

  return { topAnomalies };
};

const getWasteAnalysisContext = async (match) => {
  const [wasteSummary, topWasteRooms] = await Promise.all([
    RoomAnalytics.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$waste_risk_level",
          count: { $sum: 1 },
          totalEnergyUsage: { $sum: "$energy_usage_kwh" },
        },
      },
      { $sort: { count: -1 } },
      {
        $project: {
          _id: 0,
          waste_risk_level: "$_id",
          count: 1,
          totalEnergyUsage: { $round: ["$totalEnergyUsage", 3] },
        },
      },
    ]),
    RoomAnalytics.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$room_id",
          totalEnergyUsage: { $sum: "$energy_usage_kwh" },
          highWasteRecords: {
            $sum: { $cond: [{ $eq: ["$waste_risk_level", "High"] }, 1, 0] },
          },
          mediumWasteRecords: {
            $sum: { $cond: [{ $eq: ["$waste_risk_level", "Medium"] }, 1, 0] },
          },
          totalComplaints: { $sum: "$complaint_count" },
        },
      },
      { $sort: { highWasteRecords: -1, totalEnergyUsage: -1 } },
      { $limit: 10 },
      {
        $project: {
          _id: 0,
          room_id: "$_id",
          totalEnergyUsage: { $round: ["$totalEnergyUsage", 3] },
          highWasteRecords: 1,
          mediumWasteRecords: 1,
          totalComplaints: 1,
        },
      },
    ]),
  ]);

  return {
    wasteSummary,
    topWasteRooms,
  };
};

const getAlertsAnalysisContext = async (match) => {
  const [priorityBreakdown, criticalRooms] = await Promise.all([
    RoomAnalytics.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$alert_priority",
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      {
        $project: {
          _id: 0,
          alert_priority: "$_id",
          count: 1,
        },
      },
    ]),
    RoomAnalytics.aggregate([
      {
        $match: {
          ...match,
          alert_priority: "Critical",
        },
      },
      {
        $group: {
          _id: "$room_id",
          criticalCount: { $sum: 1 },
          latestDate: { $max: "$date" },
        },
      },
      { $sort: { criticalCount: -1, latestDate: -1 } },
      { $limit: 10 },
      {
        $project: {
          _id: 0,
          room_id: "$_id",
          criticalCount: 1,
          latestDate: 1,
        },
      },
    ]),
  ]);

  return {
    priorityBreakdown,
    criticalRooms,
  };
};

const getDecisionSupportContext = async (match) => {
  const priorityRooms = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$room_id",
        criticalAlerts: {
          $sum: { $cond: [{ $eq: ["$alert_priority", "Critical"] }, 1, 0] },
        },
        urgentMaintenance: {
          $sum: { $cond: [{ $eq: ["$maintenance_need", "Urgent"] }, 1, 0] },
        },
        totalComplaints: { $sum: "$complaint_count" },
        securityIncidents: {
          $sum: { $cond: [{ $eq: ["$security_incident_flag", "Yes"] }, 1, 0] },
        },
        highCleaningPriority: {
          $sum: { $cond: [{ $eq: ["$cleaning_priority", "High"] }, 1, 0] },
        },
        highWasteRecords: {
          $sum: { $cond: [{ $eq: ["$waste_risk_level", "High"] }, 1, 0] },
        },
      },
    },
    {
      $addFields: {
        priorityScore: {
          $add: [
            { $multiply: ["$criticalAlerts", 5] },
            { $multiply: ["$urgentMaintenance", 4] },
            { $multiply: ["$securityIncidents", 5] },
            { $multiply: ["$highCleaningPriority", 2] },
            { $multiply: ["$highWasteRecords", 2] },
            { $multiply: ["$totalComplaints", 1] },
          ],
        },
      },
    },
    { $sort: { priorityScore: -1 } },
    { $limit: 10 },
    {
      $project: {
        _id: 0,
        room_id: "$_id",
        criticalAlerts: 1,
        urgentMaintenance: 1,
        totalComplaints: 1,
        securityIncidents: 1,
        highCleaningPriority: 1,
        highWasteRecords: 1,
        priorityScore: 1,
      },
    },
  ]);

  return { priorityRooms };
};

const getDashboardGuidanceContext = async (match, chartContext = {}) => {
  const summary = await getSummaryContext(match);

  return {
    summary,
    activeView: chartContext?.activeView || "owner_dashboard",
    selectedChart: chartContext?.selectedChart || null,
    availableAreas: [
      "summary_kpis",
      "energy_trend",
      "floor_comparison",
      "waste_breakdown",
      "alert_priority_overview",
      "top_waste_rooms",
      "critical_rooms",
    ],
  };
};

const getChartExplanationContext = async (match, chartContext = {}) => {
  const selectedChart = chartContext?.selectedChart || "unknown";

  if (selectedChart === "energy_trend") {
    return {
      selectedChart,
      ...(await getTrendContext(match)),
    };
  }

  if (selectedChart === "floor_comparison") {
    return {
      selectedChart,
      ...(await getComparisonContext(match)),
    };
  }

  if (selectedChart === "waste_breakdown" || selectedChart === "top_waste_rooms") {
    return {
      selectedChart,
      ...(await getWasteAnalysisContext(match)),
    };
  }

  if (selectedChart === "alerts_overview" || selectedChart === "critical_rooms") {
    return {
      selectedChart,
      ...(await getAlertsAnalysisContext(match)),
    };
  }

  return {
    selectedChart,
    ...(await getSummaryContext(match)),
  };
};

const buildAnalyticsContext = async (intent, match, chartContext = {}) => {
  switch (intent) {
    case "trend":
      return getTrendContext(match);
    case "comparison":
      return getComparisonContext(match);
    case "anomaly":
      return getAnomalyContext(match);
    case "waste_analysis":
      return getWasteAnalysisContext(match);
    case "alerts_analysis":
      return getAlertsAnalysisContext(match);
    case "decision_support":
      return getDecisionSupportContext(match);
    case "dashboard_guidance":
      return getDashboardGuidanceContext(match, chartContext);
    case "chart_explanation":
      return getChartExplanationContext(match, chartContext);
    case "summary":
    default:
      return getSummaryContext(match);
  }
};

export const askChatbotQuestion = async ({ question, filters, chartContext }) => {
  if (!env.groqApiKey) {
    throw new Error("GROQ_API_KEY is missing in .env");
  }

  const intent = await classifyIntent(question, chartContext);
  const responseStyle = detectResponseStyle(question);
  const match = buildCommonFilters(filters || {});
  const analyticsContext = await buildAnalyticsContext(intent, match, chartContext);

  const completion = await groq.chat.completions.create({
    model: env.groqModel,
    messages: [
      {
        role: "system",
        content: buildSystemPrompt(),
      },
      {
        role: "user",
        content: buildUserPrompt({
          question,
          intent,
          filters,
          chartContext,
          analyticsContext,
          responseStyle,
        }),
      },
    ],
    temperature: 0.2,
  });

  const answer = completion.choices?.[0]?.message?.content || "No response generated.";

  await ChatLog.create({
    question,
    intent,
    filters: filters || {},
    chartContext: chartContext || {},
    analyticsContext,
    answer,
  });

  return {
    intent,
    filters: filters || {},
    chartContext: chartContext || {},
    analyticsContext,
    answer,
  };
};

export const explainChartContext = async ({ chartContext, filters }) => {
  const match = buildCommonFilters(filters || {});
  const analyticsContext = await getChartExplanationContext(match, chartContext);

  const completion = await groq.chat.completions.create({
    model: env.groqModel,
    messages: [
      {
        role: "system",
        content: buildSystemPrompt(),
      },
      {
        role: "user",
        content: `
Explain this chart in simple English.

Chart context:
${JSON.stringify(chartContext || {}, null, 2)}

Analytics context:
${JSON.stringify(analyticsContext, null, 2)}

Instructions:
- explain what the chart shows
- explain the most important takeaway
- suggest one useful next thing to check on the dashboard
- do not invent values that are not in the analytics context
        `.trim(),
      },
    ],
    temperature: 0.2,
  });

  return {
    analyticsContext,
    answer: completion.choices?.[0]?.message?.content || "No response generated.",
  };
};

export const suggestInsights = async ({ filters, chartContext }) => {
  const match = buildCommonFilters(filters || {});

  const [summary, comparison, anomalies, waste] = await Promise.all([
    getSummaryContext(match),
    getComparisonContext(match),
    getAnomalyContext(match),
    getWasteAnalysisContext(match),
  ]);

  const completion = await groq.chat.completions.create({
    model: env.groqModel,
    messages: [
      {
        role: "system",
        content: buildSystemPrompt(),
      },
      {
        role: "user",
        content: `
Generate 3 to 5 useful management insights for the current dashboard.

Filters:
${JSON.stringify(filters || {}, null, 2)}

Chart context:
${JSON.stringify(chartContext || {}, null, 2)}

Summary:
${JSON.stringify(summary, null, 2)}

Comparison:
${JSON.stringify(comparison, null, 2)}

Anomalies:
${JSON.stringify(anomalies, null, 2)}

Waste:
${JSON.stringify(waste, null, 2)}

Instructions:
- be specific
- be short but useful
- prioritize risks and actions
- avoid generic statements
        `.trim(),
      },
    ],
    temperature: 0.3,
  });

  const answer = completion.choices?.[0]?.message?.content || "No response generated.";

  return {
    summary,
    comparison,
    anomalies,
    waste,
    answer,
  };
};
