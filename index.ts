import { initializeDatabase, cleanup, db } from "./src/db";
import * as streams from "./src/streams";

initializeDatabase();

console.log("✅ Database initialized, Retention: 20 hours");

streams.connectPosition();
streams.connectAnnouncement();

setInterval(
  () => {
    const result = cleanup(20);
    console.info(
      `🧹 Cleanup: removed ${result.positions} old positions and ${result.announcements} old announcements`,
    );
  },
  60 * 60 * 1000,
);

console.info("🚀 SSE consumer started");
