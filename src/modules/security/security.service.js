import RoomAnalytics from "../../models/RoomAnalytics.js";
import { buildCommonFilters } from "../../utils/filterBuilder.js";

export const getSecuritySummaryData = async (query) => {
  const match = buildCommonFilters(query);

  const [summary] = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalSecurityIncidents: {
          $sum: {
            $cond: [{ $eq: ["$security_incident_flag", "Yes"] }, 1, 0],
          },
        },
        criticalAlerts: {
          $sum: {
            $cond: [{ $eq: ["$alert_priority", "Critical"] }, 1, 0],
          },
        },
        warningAlerts: {
          $sum: {
            $cond: [{ $eq: ["$alert_priority", "Warning"] }, 1, 0],
          },
        },
        highNoiseRecords: {
          $sum: {
            $cond: [{ $eq: ["$noise_level_category", "High"] }, 1, 0],
          },
        },
        affectedRoomsSet: { $addToSet: "$room_id" },
      },
    },
    {
      $project: {
        _id: 0,
        totalSecurityIncidents: 1,
        criticalAlerts: 1,
        warningAlerts: 1,
        highNoiseRecords: 1,
        affectedRoomsCount: { $size: "$affectedRoomsSet" },
      },
    },
  ]);

  return (
    summary || {
      totalSecurityIncidents: 0,
      criticalAlerts: 0,
      warningAlerts: 0,
      highNoiseRecords: 0,
      affectedRoomsCount: 0,
    }
  );
};

export const getSecurityIncidentsTrendData = async (query) => {
  const match = buildCommonFilters(query);

  const trend = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$date",
        securityIncidents: {
          $sum: {
            $cond: [{ $eq: ["$security_incident_flag", "Yes"] }, 1, 0],
          },
        },
        criticalAlerts: {
          $sum: {
            $cond: [{ $eq: ["$alert_priority", "Critical"] }, 1, 0],
          },
        },
        warningAlerts: {
          $sum: {
            $cond: [{ $eq: ["$alert_priority", "Warning"] }, 1, 0],
          },
        },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        date: "$_id",
        securityIncidents: 1,
        criticalAlerts: 1,
        warningAlerts: 1,
      },
    },
  ]);

  return trend;
};

export const getSecurityHighRiskRoomsData = async (query) => {
  const match = buildCommonFilters(query);

  const rooms = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          room_id: "$room_id",
          floor_no: "$floor_no",
        },
        securityIncidentCount: {
          $sum: {
            $cond: [{ $eq: ["$security_incident_flag", "Yes"] }, 1, 0],
          },
        },
        criticalAlerts: {
          $sum: {
            $cond: [{ $eq: ["$alert_priority", "Critical"] }, 1, 0],
          },
        },
        warningAlerts: {
          $sum: {
            $cond: [{ $eq: ["$alert_priority", "Warning"] }, 1, 0],
          },
        },
        highNoiseRecords: {
          $sum: {
            $cond: [{ $eq: ["$noise_level_category", "High"] }, 1, 0],
          },
        },
        latestCapturedAt: { $max: "$captured_at" },
      },
    },
    {
      $addFields: {
        riskScore: {
          $add: [
            { $multiply: ["$securityIncidentCount", 5] },
            { $multiply: ["$criticalAlerts", 3] },
            { $multiply: ["$warningAlerts", 2] },
            { $multiply: ["$highNoiseRecords", 1] },
          ],
        },
      },
    },
    { $sort: { riskScore: -1, criticalAlerts: -1, securityIncidentCount: -1 } },
    { $limit: 10 },
    {
      $project: {
        _id: 0,
        room_id: "$_id.room_id",
        floor_no: "$_id.floor_no",
        securityIncidentCount: 1,
        criticalAlerts: 1,
        warningAlerts: 1,
        highNoiseRecords: 1,
        riskScore: 1,
        latestCapturedAt: 1,
      },
    },
  ]);

  return rooms;
};

export const getSecurityAlertTimelineData = async (query) => {
  const match = buildCommonFilters(query);

  const timeline = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          date: "$date",
          time_block: "$time_block",
          alert_priority: "$alert_priority",
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { "_id.date": 1, "_id.time_block": 1 } },
    {
      $project: {
        _id: 0,
        date: "$_id.date",
        time_block: "$_id.time_block",
        alert_priority: "$_id.alert_priority",
        count: 1,
      },
    },
  ]);

  return timeline;
};
