# SSE SQLite Database

A Bun project that continuously listens to the Trafikverket (Swedish Railways) Server-Sent Events (SSE) API and stores train position and announcement data in a SQLite database.

## Features

- 🚂 **Continuous SSE Stream Monitoring**: Connects to Trafikverket API and listens for real-time train position and announcement updates
- 💾 **SQLite Database**: Efficient local storage with indexes for fast queries
- 🔄 **Automatic Reconnection**: Gracefully handles connection errors and reconnects after 5 seconds
- 🧹 **Automatic Cleanup**: Removes records older than 20 hours (configurable)
- 📍 **Coordinate Support**: Stores both WGS84 (lat/lon) and SWEREF99TM coordinates in parsed format
- 📊 **Real-time Statistics**: Track total positions and announcements stored

## Prerequisites

- [Bun](https://bun.sh/) runtime
- Trafikverket API key (set as `TRAFIKVERKET_API_KEY` environment variable)

## Installation

```bash
# Install dependencies
bun install
```

## Configuration

Set your Trafikverket API key as an environment variable:

```bash
export TRAFIKVERKET_API_KEY="your-api-key-here"
```

Or create a `.env` file:

```
TRAFIKVERKET_API_KEY=your-api-key-here
```

## Usage

Start the SSE consumer:

```bash
bun run dev
# or
bun start
```

The service will:
1. Connect to the Trafikverket TrainPosition stream
2. Connect to the Trafikverket TrainAnnouncement stream
3. Continuously listen for updates and save them to the SQLite database
4. Run cleanup every hour to remove old records
5. Automatically reconnect if either stream is disconnected

## Database Schema

### positions table
Stores train position updates with the following fields:
- `operational_train_number`: The train's operational number
- `operational_train_departure_date`: Date of operation
- `journey_plan_number`: Optional journey plan identifier
- `advertised_train_number`: The advertised train number
- `latitude` / `longitude`: WGS84 coordinates
- `sweref99tm_x` / `sweref99tm_y`: SWEREF99TM coordinates
- `timestamp`: Event timestamp from Trafikverket
- `bearing`: Train bearing in degrees
- `speed`: Train speed
- `created_at`: Record creation timestamp

**Indexes**: `idx_positions_train`, `idx_positions_date`

### announcements table
Stores train announcements with fields:
- `activity_type`: Type of activity (e.g., "Canceled")
- `advertised_time_at_location`: Scheduled time at location
- `advertised_train_ident`: Train identifier
- `from_location_name` / `from_location_priority`: Origin station info
- `to_location_name` / `to_location_priority`: Destination station info
- `location_signature`: Station signature code
- `product_code` / `product_description`: Train product information
- `time_at_location_with_seconds`: Time at location with seconds precision
- `created_at`: Record creation timestamp

**Indexes**: `idx_announcements_train`, `idx_announcements_date`

## Viewing Data

### Using TablePlus
1. Open TablePlus
2. Create a new SQLite connection
3. Browse to `sse-data.db`
4. View positions and announcements tables

### Using SQLite CLI
```bash
sqlite3 sse-data.db

# View recent positions
SELECT * FROM positions ORDER BY created_at DESC LIMIT 10;

# View recent announcements
SELECT * FROM announcements ORDER BY created_at DESC LIMIT 10;

# Get statistics
SELECT COUNT(*) FROM positions;
SELECT COUNT(*) FROM announcements;

# Find positions for a specific train
SELECT * FROM positions 
WHERE operational_train_number = '2XXX' 
ORDER BY created_at DESC;
```

## API Functions

The module exports the following functions for programmatic access:

```typescript
// Save a single position record
savePosition(position: PositionRecord): void

// Save a single announcement record
saveAnnouncement(announcement: AnnouncementRecord): void

// Get recent positions for a train
getRecentPositions(trainNumber: string, hoursBack?: number): any[]

// Get recent announcements for a train
getRecentAnnouncements(trainIdent: string, hoursBack?: number): any[]

// Manually trigger cleanup of old records
cleanup(hoursToKeep?: number): { positions: number; announcements: number }

// Get current database statistics
getStats(): { positions: number; announcements: number }
```

## Environment Variables

- `TRAFIKVERKET_API_KEY` (required): Your Trafikverket API authentication key

## Data Retention

By default, the service keeps data for **20 hours**. Cleanup runs automatically every hour.

To change retention period, modify the cleanup interval call in the startup section or call `cleanup()` with a different `hoursToKeep` parameter.

## Troubleshooting

**No data being saved?**
- Verify `TRAFIKVERKET_API_KEY` is set correctly
- Check console logs for connection errors
- Ensure the Trafikverket API is accessible

**Database locked errors?**
- Ensure only one instance of the service is running
- Check for stale database locks: `rm sse-data.db-shm sse-data.db-wal`

**Out of disk space?**
- Adjust retention period by calling `cleanup()` with fewer hours
- Or increase cleanup frequency in the code

## License

MIT