import path from "path";
import { fileURLToPath } from "url";
import csv from "csvtojson";
import connectDB from "../../config/db.js";
import RoomAnalytics from "../../models/RoomAnalytics.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CSV_FILE_PATH = path.join(
  __dirname,
  "smart_hostel_operations_analytics_hourly.csv"
);

const transformRow = (row) => {
  return {
    record_id: row.record_id,
    room_id: row.room_id,
    floor_no: Number(row.floor_no),
    captured_at: new Date(row.captured_at),
    date: new Date(row.date),
    day_of_week: row.day_of_week,
    time_block: row.time_block,
    occupancy_level: row.occupancy_level,
    energy_usage_kwh: Number(row.energy_usage_kwh),
    noise_level_category: row.noise_level_category,
    complaint_count: Number(row.complaint_count),
    maintenance_need: row.maintenance_need,
    cleaning_priority: row.cleaning_priority,
    security_incident_flag: row.security_incident_flag,
    waste_risk_level: row.waste_risk_level,
    alert_priority: row.alert_priority,
  };
};

const importDataset = async () => {
  try {
    await connectDB();

    console.log("Reading CSV file...");

    const rawRows = await csv().fromFile(CSV_FILE_PATH);
    console.log(`CSV rows found: ${rawRows.length}`);

    const transformedRows = rawRows.map(transformRow);

    let insertedCount = 0;
    let skippedCount = 0;

    for (const row of transformedRows) {
      const exists = await RoomAnalytics.exists({ record_id: row.record_id });

      if (exists) {
        skippedCount++;
        continue;
      }

      await RoomAnalytics.create(row);
      insertedCount++;
    }

    console.log("Import completed.");
    console.log(`Inserted: ${insertedCount}`);
    console.log(`Skipped duplicates: ${skippedCount}`);

    process.exit(0);
  } catch (error) {
    console.error("Dataset import failed:", error.message);
    process.exit(1);
  }
};

importDataset();