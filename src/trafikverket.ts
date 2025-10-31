import {
  TrafikverketResponse,
  TrafikverketResultItem,
  PositionRecord,
  AnnouncementRecord,
} from "./types";

const TRAFIKVERKET_API_URL =
  "https://api.trafikinfo.trafikverket.se/v2/data.json";
const TRAFIKVERKET_API_KEY = process.env.TRAFIKVERKET_API_KEY;

if (!TRAFIKVERKET_API_KEY) {
  throw new Error("TRAFIKVERKET_API_KEY environment variable is not set");
}

const headers = {
  "Content-Type": "application/xml",
  Accept: "application/json",
};

const minutes = 6e4;

export function buildPositionQuery(): string {
  const since = new Date(Date.now() - 8 * minutes).toISOString();
  return `
<REQUEST>
  <LOGIN authenticationkey='${TRAFIKVERKET_API_KEY}' />
  <QUERY objecttype='TrainPosition' namespace='järnväg.trafikinfo' sseurl='true' schemaversion='1.1'>
    <FILTER>
      <GT name='TimeStamp' value='${since}'/>
      <LIKE name='Train.AdvertisedTrainNumber' value='/^(?:2[2-9]\\d\\d|12[89]\\d\\d|52[2-7]\\d\\d)$/' />
    </FILTER>
    <INCLUDE>Bearing</INCLUDE>
    <INCLUDE>Position</INCLUDE>
    <INCLUDE>Speed</INCLUDE>
    <INCLUDE>TimeStamp</INCLUDE>
    <INCLUDE>Train</INCLUDE>
  </QUERY>
</REQUEST>`;
}

export function buildAnnouncementQuery(): string {
  const since = new Date(Date.now() - 8 * minutes).toISOString();
  return `
<REQUEST>
  <LOGIN authenticationkey='${TRAFIKVERKET_API_KEY}' />
  <QUERY objecttype='TrainAnnouncement' orderby='AdvertisedTimeAtLocation' sseurl='true' schemaversion='1.6'>
    <FILTER>
      <LIKE name='AdvertisedTrainIdent' value='/^(?:2[2-9]\\d\\d|12[89]\\d\\d|52[2-7]\\d\\d)$/' />
      <GT name='TimeAtLocationWithSeconds' value='${since}' />
      <EXISTS name='ToLocation' value='true' />
    </FILTER>
    <INCLUDE>ActivityType</INCLUDE>
    <INCLUDE>AdvertisedTimeAtLocation</INCLUDE>
    <INCLUDE>AdvertisedTrainIdent</INCLUDE>
    <INCLUDE>FromLocation</INCLUDE>
    <INCLUDE>LocationSignature</INCLUDE>
    <INCLUDE>ProductInformation</INCLUDE>
    <INCLUDE>TimeAtLocationWithSeconds</INCLUDE>
    <INCLUDE>ToLocation</INCLUDE>
  </QUERY>
</REQUEST>`;
}

export async function fetchTrafikverket(
  body: string,
): Promise<TrafikverketResponse> {
  const response = await fetch(TRAFIKVERKET_API_URL, {
    method: "POST",
    body,
    headers,
  });

  if (!response.ok) {
    throw new Error(
      `Trafikverket API error: ${response.status} ${response.statusText} ${await response.text()}`,
    );
  }

  const data = await response.json();
  return data as TrafikverketResponse;
}

export async function parseSSEStream(
  reader: any,
  onMessage: (data: any) => void,
): Promise<void> {
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += new TextDecoder().decode(value);
    const lines = buffer.split("\n");
    buffer = lines[lines.length - 1];

    for (let i = 0; i < lines.length - 1; i++) {
      const line = lines[i].trim();
      if (line.startsWith("data: ")) {
        try {
          const jsonString = line.slice(6);
          const data = JSON.parse(jsonString);
          onMessage(data);
        } catch (error) {
          console.error("Error parsing SSE message:", error);
        }
      }
    }
  }
}
