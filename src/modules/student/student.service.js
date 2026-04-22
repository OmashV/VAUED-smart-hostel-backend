import RoomAnalytics from "../../models/RoomAnalytics.js";
import { buildCommonFilters } from "../../utils/filterBuilder.js";

export const getStudentSummaryData = async (roomId, query) => {
  const match = {
    ...buildCommonFilters(query),
    room_id: roomId,
  };

  const [summary] = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalEnergyUsage: { $sum: "$energy_usage_kwh" },
        totalComplaints: { $sum: "$complaint_count" },
        highNoiseRecords: {
          $sum: {
            $cond: [{ $eq: ["$noise_level_category", "High"] }, 1, 0],
          },
        },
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
    {
      $project: {
        _id: 0,
        totalEnergyUsage: { $round: ["$totalEnergyUsage", 3] },
        totalComplaints: 1,
        highNoiseRecords: 1,
        criticalAlerts: 1,
        highWasteRecords: 1,
      },
    },
  ]);

  return (
    summary || {
      totalEnergyUsage: 0,
      totalComplaints: 0,
      highNoiseRecords: 0,
      criticalAlerts: 0,
      highWasteRecords: 0,
    }
  );
};

export const getStudentEnergyTrendData = async (roomId, query) => {
  const match = {
    ...buildCommonFilters(query),
    room_id: roomId,
  };

  const trend = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$date",
        totalEnergyUsage: { $sum: "$energy_usage_kwh" },
        avgEnergyUsage: { $avg: "$energy_usage_kwh" },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        date: "$_id",
        totalEnergyUsage: { $round: ["$totalEnergyUsage", 3] },
        avgEnergyUsage: { $round: ["$avgEnergyUsage", 3] },
      },
    },
  ]);

  return trend;
};

export const getStudentNoiseHistoryData = async (roomId, query) => {
  const match = {
    ...buildCommonFilters(query),
    room_id: roomId,
  };

  const history = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          date: "$date",
          noise_level_category: "$noise_level_category",
        },
        count: { $sum: 1 },
        complaints: { $sum: "$complaint_count" },
      },
    },
    {
      $group: {
        _id: "$_id.date",
        noiseBreakdown: {
          $push: {
            noise_level_category: "$_id.noise_level_category",
            count: "$count",
            complaints: "$complaints",
          },
        },
        totalComplaints: { $sum: "$complaints" },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        date: "$_id",
        totalComplaints: 1,
        noiseBreakdown: 1,
      },
    },
  ]);

  return history;
};

export const getStudentAlertsData = async (roomId, query) => {
  const match = {
    ...buildCommonFilters(query),
    room_id: roomId,
  };

  const [prioritySummary, recentAlerts] = await Promise.all([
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
      { $match: match },
      { $sort: { captured_at: -1 } },
      { $limit: 20 },
      {
        $project: {
          _id: 0,
          captured_at: 1,
          room_id: 1,
          alert_priority: 1,
          noise_level_category: 1,
          complaint_count: 1,
          waste_risk_level: 1,
          maintenance_need: 1,
          security_incident_flag: 1,
        },
      },
    ]),
  ]);

  return {
    prioritySummary,
    recentAlerts,
  };
};
