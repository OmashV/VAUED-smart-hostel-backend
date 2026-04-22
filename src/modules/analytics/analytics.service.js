import RoomAnalytics from "../../models/RoomAnalytics.js";

export const getFiltersData = async () => {
  const [rooms, floors, dateRange] = await Promise.all([
    RoomAnalytics.distinct("room_id"),
    RoomAnalytics.distinct("floor_no"),
    RoomAnalytics.aggregate([
      {
        $group: {
          _id: null,
          minDate: { $min: "$date" },
          maxDate: { $max: "$date" },
        },
      },
    ]),
  ]);

  return {
    rooms: rooms.sort(),
    floors: floors.sort((a, b) => a - b),
    dateRange: dateRange[0]
      ? {
          startDate: dateRange[0].minDate,
          endDate: dateRange[0].maxDate,
        }
      : null,
    timeBlocks: ["Night", "Morning", "Afternoon", "Evening"],
    occupancyLevels: ["Low", "Medium", "High"],
    noiseLevels: ["Low", "Medium", "High"],
    maintenanceLevels: ["No", "Routine", "Urgent"],
    cleaningPriorities: ["Low", "Medium", "High"],
    wasteRiskLevels: ["Low", "Medium", "High"],
    alertPriorities: ["Normal", "Warning", "Critical"],
  };
};

export const getRoomsList = async () => {
  const rooms = await RoomAnalytics.aggregate([
    {
      $group: {
        _id: "$room_id",
        floor_no: { $first: "$floor_no" },
      },
    },
    {
      $project: {
        _id: 0,
        room_id: "$_id",
        floor_no: 1,
      },
    },
    {
      $sort: { room_id: 1 },
    },
  ]);

  return rooms;
};

export const getFloorsList = async () => {
  const floors = await RoomAnalytics.distinct("floor_no");
  return floors.sort((a, b) => a - b);
};

export const getDateRangeData = async () => {
  const result = await RoomAnalytics.aggregate([
    {
      $group: {
        _id: null,
        startDate: { $min: "$date" },
        endDate: { $max: "$date" },
        totalRecords: { $sum: 1 },
      },
    },
  ]);

  return result[0] || null;
};
