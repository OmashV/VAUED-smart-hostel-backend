import RoomAnalytics from "../../models/RoomAnalytics.js";
import { buildCommonFilters } from "../../utils/filterBuilder.js";

export const getOwnerSummaryData = async (query) => {
  const match = buildCommonFilters(query);

  const [summary] = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalEnergyUsage: { $sum: "$energy_usage_kwh" },
        totalComplaints: { $sum: "$complaint_count" },
        totalSecurityIncidents: {
          $sum: {
            $cond: [{ $eq: ["$security_incident_flag", "Yes"] }, 1, 0],
          },
        },
        highWasteRecords: {
          $sum: {
            $cond: [{ $eq: ["$waste_risk_level", "High"] }, 1, 0],
          },
        },
        criticalAlerts: {
          $sum: {
            $cond: [{ $eq: ["$alert_priority", "Critical"] }, 1, 0],
          },
        },
        affectedRoomsSet: { $addToSet: "$room_id" },
      },
    },
    {
      $project: {
        _id: 0,
        totalEnergyUsage: { $round: ["$totalEnergyUsage", 3] },
        totalComplaints: 1,
        totalSecurityIncidents: 1,
        highWasteRecords: 1,
        criticalAlerts: 1,
        affectedRoomsCount: { $size: "$affectedRoomsSet" },
      },
    },
  ]);

  return (
    summary || {
      totalEnergyUsage: 0,
      totalComplaints: 0,
      totalSecurityIncidents: 0,
      highWasteRecords: 0,
      criticalAlerts: 0,
      affectedRoomsCount: 0,
    }
  );
};

export const getOwnerEnergyTrendData = async (query) => {
  const match = buildCommonFilters(query);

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

export const getOwnerFloorComparisonData = async (query) => {
  const match = buildCommonFilters(query);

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

  return comparison;
};

export const getOwnerWasteAnalysisData = async (query) => {
  const match = buildCommonFilters(query);

  const [summary, roomBreakdown] = await Promise.all([
    RoomAnalytics.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$waste_risk_level",
          count: { $sum: 1 },
          totalEnergyUsage: { $sum: "$energy_usage_kwh" },
        },
      },
      { $sort: { _id: 1 } },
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
            $sum: {
              $cond: [{ $eq: ["$waste_risk_level", "High"] }, 1, 0],
            },
          },
          avgComplaints: { $avg: "$complaint_count" },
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
          avgComplaints: { $round: ["$avgComplaints", 2] },
        },
      },
    ]),
  ]);

  return {
    summary,
    topWasteRooms: roomBreakdown,
  };
};

export const getOwnerAlertsOverviewData = async (query) => {
  const match = buildCommonFilters(query);

  const [priorityBreakdown, recentCriticalRooms] = await Promise.all([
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
    recentCriticalRooms,
  };
};
