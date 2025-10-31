import { savePosition, saveAnnouncement } from "./db";
import {
  buildPositionQuery,
  buildAnnouncementQuery,
  fetchTrafikverket,
  parseSSEStream,
} from "./trafikverket";
import {
  TrafikverketResponse,
  TrafikverketResultItem,
  PositionRecord,
  AnnouncementRecord,
} from "./types";

export async function connectPosition(): Promise<void> {
  try {
    console.info("🚂 Connecting to Trafikverket TrainPosition stream...");
    const result = await fetchTrafikverket(buildPositionQuery());
    const sseUrl = result?.RESPONSE?.RESULT?.[0]?.INFO?.SSEURL;

    if (!sseUrl) {
      throw new Error("No SSE URL returned from Trafikverket");
    }

    const response = await fetch(sseUrl);
    if (!response.ok) {
      throw new Error(
        `SSE stream error: ${response.status} ${response.statusText}`,
      );
    }

    if (!response.body) {
      throw new Error("No response body from SSE stream");
    }

    const reader = response.body.getReader() as any;
    console.info("✅ Position stream connected");

    await parseSSEStream(reader, (data: TrafikverketResponse) => {
      try {
        if (data.RESPONSE?.RESULT) {
          data.RESPONSE.RESULT.forEach((resultItem: TrafikverketResultItem) => {
            if (resultItem.TrainPosition) {
              console.info(`${resultItem.TrainPosition.length} positions`);
              resultItem.TrainPosition.forEach((position: PositionRecord) => {
                savePosition(position);
              });
            }
          });
        }
      } catch (error) {
        console.error("Error processing position message:", error);
      }
    });
  } catch (error) {
    console.error("❌ Position stream error:", error);
  }
}

export async function connectAnnouncement(): Promise<void> {
  try {
    console.info("📢 Connecting to Trafikverket TrainAnnouncement stream...");
    const result = await fetchTrafikverket(buildAnnouncementQuery());
    const sseUrl = result?.RESPONSE?.RESULT?.[0]?.INFO?.SSEURL;

    if (!sseUrl) {
      throw new Error("No SSE URL returned from Trafikverket");
    }

    const response = await fetch(sseUrl);
    if (!response.ok) {
      throw new Error(
        `SSE stream error: ${response.status} ${response.statusText}`,
      );
    }

    if (!response.body) {
      throw new Error("No response body from SSE stream");
    }

    const reader = response.body.getReader() as any;
    console.info("✅ Announcement stream connected");

    await parseSSEStream(reader, (data: TrafikverketResponse) => {
      try {
        if (data.RESPONSE?.RESULT) {
          data.RESPONSE.RESULT.forEach((resultItem: TrafikverketResultItem) => {
            if (resultItem.TrainAnnouncement) {
              console.info(
                `${resultItem.TrainAnnouncement.length} announcements`,
              );
              resultItem.TrainAnnouncement.forEach(
                (announcement: AnnouncementRecord) => {
                  saveAnnouncement(announcement);
                },
              );
            }
          });
        }
      } catch (error) {
        console.error("Error processing announcement message:", error);
      }
    });
  } catch (error) {
    console.error("❌ Announcement stream error:", error);
  }
}
