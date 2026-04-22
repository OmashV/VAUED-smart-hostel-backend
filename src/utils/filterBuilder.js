export const buildCommonFilters = (query) => {
  const {
    startDate,
    endDate,
    floor_no,
    room_id,
    time_block,
    occupancy_level,
    alert_priority,
    waste_risk_level,
  } = query;

  const match = {};

  if (startDate || endDate) {
    match.date = {};
    if (startDate) {
      match.date.$gte = new Date(startDate);
    }
    if (endDate) {
      match.date.$lte = new Date(endDate);
    }
  }

  if (floor_no) {
    match.floor_no = Number(floor_no);
  }

  if (room_id) {
    match.room_id = room_id;
  }

  if (time_block) {
    match.time_block = time_block;
  }

  if (occupancy_level) {
    match.occupancy_level = occupancy_level;
  }

  if (alert_priority) {
    match.alert_priority = alert_priority;
  }

  if (waste_risk_level) {
    match.waste_risk_level = waste_risk_level;
  }

  return match;
};
