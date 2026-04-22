import RoomAnalytics from "../../models/RoomAnalytics.js";
import { buildCommonFilters } from "../../utils/filterBuilder.js";

export const getWardenSummaryData = async (query) => {
  const match = buildCommonFilters(query);

  const [summary] = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalComplaints: { $sum: "$complaint_count" },
        urgentMaintenanceCount: {
          $sum: {
            $cond: [{ $eq: ["$maintenance_need", "Urgent"] }, 1, 0],
          },
        },
        highCleaningPriorityCount: {
          $sum: {
            $cond: [{ $eq: ["$cleaning_priority", "High"] }, 1, 0],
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
        totalComplaints: 1,
        urgentMaintenanceCount: 1,
        highCleaningPriorityCount: 1,
        criticalAlerts: 1,
        affectedRoomsCount: { $size: "$affectedRoomsSet" },
      },
    },
  ]);

  return (
    summary || {
      totalComplaints: 0,
      urgentMaintenanceCount: 0,
      highCleaningPriorityCount: 0,
      criticalAlerts: 0,
      affectedRoomsCount: 0,
    }
  );
};

export const getWardenRoomStatusData = async (query) => {
  const match = buildCommonFilters(query);

  const latestPerRoom = await RoomAnalytics.aggregate([
    { $match: match },
    { $sort: { captured_at: -1 } },
    {
      $group: {
        _id: "$room_id",
        floor_no: { $first: "$floor_no" },
        captured_at: { $first: "$captured_at" },
        occupancy_level: { $first: "$occupancy_level" },
        noise_level_category: { $first: "$noise_level_category" },
        complaint_count: { $first: "$complaint_count" },
        maintenance_need: { $first: "$maintenance_need" },
        cleaning_priority: { $first: "$cleaning_priority" },
        security_incident_flag: { $first: "$security_incident_flag" },
        waste_risk_level: { $first: "$waste_risk_level" },
        alert_priority: { $first: "$alert_priority" },
      },
    },
    { $sort: { floor_no: 1, _id: 1 } },
    {
      $project: {
        _id: 0,
        room_id: "$_id",
        floor_no: 1,
        captured_at: 1,
        occupancy_level: 1,
        noise_level_category: 1,
        complaint_count: 1,
        maintenance_need: 1,
        cleaning_priority: 1,
        security_incident_flag: 1,
        waste_risk_level: 1,
        alert_priority: 1,
      },
    },
  ]);

  return latestPerRoom;
};

export const getWardenOccupancyTrendData = async (query) => {
  const match = buildCommonFilters(query);

  const trend = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          date: "$date",
          occupancy_level: "$occupancy_level",
        },
        count: { $sum: 1 },
      },
    },
    {
      $group: {
        _id: "$_id.date",
        occupancyBreakdown: {
          $push: {
            occupancy_level: "$_id.occupancy_level",
            count: "$count",
          },
        },
        totalRecords: { $sum: "$count" },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        date: "$_id",
        totalRecords: 1,
        occupancyBreakdown: 1,
      },
    },
  ]);

  return trend;
};

export const getWardenComplaintHotspotsData = async (query) => {
  const match = buildCommonFilters(query);

  const hotspots = await RoomAnalytics.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          room_id: "$room_id",
          floor_no: "$floor_no",
        },
        totalComplaints: { $sum: "$complaint_count" },
        avgNoiseLevelScore: {
          $avg: {
            $switch: {
              branches: [
                { case: { $eq: ["$noise_level_category", "Low"] }, then: 1 },
                { case: { $eq: ["$noise_level_category", "Medium"] }, then: 2 },
                { case: { $eq: ["$noise_level_category", "High"] }, then: 3 },
              ],
              default: 0,
            },
          },
        },
        criticalAlerts: {
          $sum: {
            $cond: [{ $eq: ["$alert_priority", "Critical"] }, 1, 0],
          },
        },
      },
    },
    { $sort: { totalComplaints: -1, criticalAlerts: -1 } },
    { $limit: 10 },
    {
      $project: {
        _id: 0,
        room_id: "$_id.room_id",
        floor_no: "$_id.floor_no",
        totalComplaints: 1,
        avgNoiseLevelScore: { $round: ["$avgNoiseLevelScore", 2] },
        criticalAlerts: 1,
      },
    },
  ]);

  return hotspots;
};

export const getWardenCleaningPriorityData = async (query) => {
  const match = buildCommonFilters(query);

  const data = await RoomAnalytics.aggregate([
    { $match: match },
    { $sort: { captured_at: 1 } },
    {
      $group: {
        _id: {
          room_id: "$room_id",
          floor_no: "$floor_no",
        },
        latestCapturedAt: { $max: "$captured_at" },
        highPriorityCount: {
          $sum: {
            $cond: [{ $eq: ["$cleaning_priority", "High"] }, 1, 0],
          },
        },
        avgComplaints: { $avg: "$complaint_count" },
        latestOccupancy: { $last: "$occupancy_level" },
      },
    },
    { $sort: { highPriorityCount: -1, avgComplaints: -1 } },
    { $limit: 15 },
    {
      $project: {
        _id: 0,
        room_id: "$_id.room_id",
        floor_no: "$_id.floor_no",
        latestCapturedAt: 1,
        highPriorityCount: 1,
        avgComplaints: { $round: ["$avgComplaints", 2] },
        latestOccupancy: 1,
      },
    },
  ]);

  return data;
};

export const getWardenMaintenanceOverviewData = async (query) => {
  const match = buildCommonFilters(query);

  const [summary, roomBreakdown] = await Promise.all([
    RoomAnalytics.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$maintenance_need",
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      {
        $project: {
          _id: 0,
          maintenance_need: "$_id",
          count: 1,
        },
      },
    ]),
    RoomAnalytics.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            room_id: "$room_id",
            floor_no: "$floor_no",
          },
          urgentCount: {
            $sum: {
              $cond: [{ $eq: ["$maintenance_need", "Urgent"] }, 1, 0],
            },
          },
          routineCount: {
            $sum: {
              $cond: [{ $eq: ["$maintenance_need", "Routine"] }, 1, 0],
            },
          },
          criticalAlerts: {
            $sum: {
              $cond: [{ $eq: ["$alert_priority", "Critical"] }, 1, 0],
            },
          },
        },
      },
      { $sort: { urgentCount: -1, criticalAlerts: -1, routineCount: -1 } },
      { $limit: 10 },
      {
        $project: {
          _id: 0,
          room_id: "$_id.room_id",
          floor_no: "$_id.floor_no",
          urgentCount: 1,
          routineCount: 1,
          criticalAlerts: 1,
        },
      },
    ]),
  ]);

  return {
    summary,
    topMaintenanceRooms: roomBreakdown,
  };
};
