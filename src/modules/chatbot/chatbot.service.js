import Groq from "groq-sdk";
import env from "../../config/env.js";
import RoomAnalytics from "../../models/RoomAnalytics.js";
import ChatLog from "../../models/ChatLog.js";
import { buildCommonFilters } from "../../utils/filterBuilder.js";
import { buildSystemPrompt, buildUserPrompt } from "./promptBuilder.js";

const groq = new Groq({
  apiKey: env.groqApiKey,
});

const detectIntent = (question = "") => {
  const q = question.toLowerCase();

  if (q.includes("compare") || q.includes("difference") || q.includes("vs")) {
    return "comparison";
  }

  if (
    q.includes("trend") ||
    q.includes("increase") ||
    q.includes("decrease") ||
    q.includes("over time") ||
    q.includes("changed")
  ) {
    return "trend";
  }

  if (
    q.includes("anomaly") ||
    q.includes("unusual") ||
    q.includes("abnormal") ||
    q.includes("spike")
  ) {
    return "anomaly";
  }

  if (
    q.includes("what should") ||
    q.includes("recommend") ||
    q.includes("priority") ||
    q.includes("prioritize") ||
    q.includes("action")
  ) {
    return "decision_support";
  }

  if (
    q.includes("how do i use") ||
    q.includes("where should i look") ||
    q.includes("guide") ||
    q.includes("what should i check")
  ) {
    return "dashboard_guidance";
  }

  return "summary";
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
          $sum: {
            $cond: [{ $eq: ["$alert_priority", "Critical"] }, 1, 0],
          },
        },
        securityIncidents: {
          $sum: {
            $cond: [{ $eq: ["$security_incident_flag", "Yes"] }, 1, 0],
          },
        },
        highWasteRecords: {
          $sum: {
            $cond: [{ $eq: ["$waste_risk_level", "High"] }, 1, 0],
          },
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
        securityIncidents: 1,
        highWasteRecords: 1,
      },
    },
  ]);

  return summary || {};
};

const getTrendContext = async (match) => {
  const trend = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$date",
        totalEnergyUsage: { $sum: "$energy_usage_kwh" },
        totalComplaints: { $sum: "$complaint_count" },
        criticalAlerts: {
          $sum: {
            $cond: [{ $eq: ["$alert_priority", "Critical"] }, 1, 0],
          },
        },
      },
    },
    { $sort: { _id: 1 } },
    { $limit: 14 },
    {
      $project: {
        _id: 0,
        date: "$_id",
        totalEnergyUsage: { $round: ["$totalEnergyUsage", 3] },
        totalComplaints: 1,
        criticalAlerts: 1,
      },
    },
  ]);

  return { dailyTrend: trend };
};

const getComparisonContext = async (match) => {
  const comparison = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$floor_no",
        totalEnergyUsage: { $sum: "$energy_usage_kwh" },
        totalComplaints: { $sum: "$complaint_count" },
        criticalAlerts: {
          $sum: {
            $cond: [{ $eq: ["$alert_priority", "Critical"] }, 1, 0],
          },
        },
        highWasteRecords: {
          $sum: {
            $cond: [{ $eq: ["$waste_risk_level", "High"] }, 1, 0],
          },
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

  return { floorComparison: comparison };
};

const getAnomalyContext = async (match) => {
  const anomalies = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$room_id",
        totalComplaints: { $sum: "$complaint_count" },
        criticalAlerts: {
          $sum: {
            $cond: [{ $eq: ["$alert_priority", "Critical"] }, 1, 0],
          },
        },
        securityIncidents: {
          $sum: {
            $cond: [{ $eq: ["$security_incident_flag", "Yes"] }, 1, 0],
          },
        },
        highWasteRecords: {
          $sum: {
            $cond: [{ $eq: ["$waste_risk_level", "High"] }, 1, 0],
          },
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

  return { topAnomalies: anomalies };
};

const getDecisionSupportContext = async (match) => {
  const priorities = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$room_id",
        criticalAlerts: {
          $sum: {
            $cond: [{ $eq: ["$alert_priority", "Critical"] }, 1, 0],
          },
        },
        urgentMaintenance: {
          $sum: {
            $cond: [{ $eq: ["$maintenance_need", "Urgent"] }, 1, 0],
          },
        },
        totalComplaints: { $sum: "$complaint_count" },
        securityIncidents: {
          $sum: {
            $cond: [{ $eq: ["$security_incident_flag", "Yes"] }, 1, 0],
          },
        },
        highCleaningPriority: {
          $sum: {
            $cond: [{ $eq: ["$cleaning_priority", "High"] }, 1, 0],
          },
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
        priorityScore: 1,
      },
    },
  ]);

  return { priorityRooms: priorities };
};

const getDashboardGuidanceContext = async (match) => {
  const [summary, comparison] = await Promise.all([
    getSummaryContext(match),
    getComparisonContext(match),
  ]);

  return {
    summary,
    comparison,
    guidanceHints: [
      "Check the summary KPIs first.",
      "Review floor comparison for hotspot differences.",
      "Inspect high-risk rooms when alerts are elevated.",
      "Use trend charts to explain changes over time.",
    ],
  };
};

const buildAnalyticsContext = async (intent, match) => {
  switch (intent) {
    case "trend":
      return getTrendContext(match);
    case "comparison":
      return getComparisonContext(match);
    case "anomaly":
      return getAnomalyContext(match);
    case "decision_support":
      return getDecisionSupportContext(match);
    case "dashboard_guidance":
      return getDashboardGuidanceContext(match);
    case "summary":
    default:
      return getSummaryContext(match);
  }
};

export const askChatbotQuestion = async ({ question, filters, chartContext }) => {
  if (!env.groqApiKey) {
    throw new Error("GROQ_API_KEY is missing in .env");
  }

  const intent = detectIntent(question);
  const match = buildCommonFilters(filters || {});
  const analyticsContext = await buildAnalyticsContext(intent, match);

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
  const summary = await getSummaryContext(match);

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
Explain this dashboard chart in simple English.

Chart context:
${JSON.stringify(chartContext || {}, null, 2)}

Current filters:
${JSON.stringify(filters || {}, null, 2)}

Supporting analytics summary:
${JSON.stringify(summary, null, 2)}

Instructions:
- explain what the chart likely shows
- mention what should be checked next
- do not invent missing chart values
`,
      },
    ],
    temperature: 0.2,
  });

  return {
    summary,
    answer: completion.choices?.[0]?.message?.content || "No response generated.",
  };
};

export const suggestInsights = async ({ filters }) => {
  const match = buildCommonFilters(filters || {});

  const [summary, comparison, anomalies] = await Promise.all([
    getSummaryContext(match),
    getComparisonContext(match),
    getAnomalyContext(match),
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
Generate 3 to 5 useful dashboard insights.

Current filters:
${JSON.stringify(filters || {}, null, 2)}

Summary:
${JSON.stringify(summary, null, 2)}

Comparison:
${JSON.stringify(comparison, null, 2)}

Anomalies:
${JSON.stringify(anomalies, null, 2)}

Instructions:
- give short practical insights
- prioritize what matters most
- include management-friendly wording
`,
      },
    ],
    temperature: 0.3,
  });

  return {
    summary,
    comparison,
    anomalies,
    answer: completion.choices?.[0]?.message?.content || "No response generated.",
  };
};
