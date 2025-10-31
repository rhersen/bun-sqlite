# Project Structure

This project has been modularized into separate, focused files for better maintainability and organization.

## File Organization

```
bun-sqlite/
├── index.ts              # Main entry point - initializes database and starts SSE streams
├── src/
│   ├── types.ts         # TypeScript type definitions for all data structures
│   ├── db.ts            # Database initialization and query functions
│   ├── trafikverket.ts  # Trafikverket API and SSE parsing logic
│   └── streams.ts       # SSE stream connection handlers
├── package.json         # Project dependencies and scripts
├── tsconfig.json        # TypeScript configuration
└── sse-data.db          # SQLite database file (created at runtime)
```

## Module Descriptions

### `src/types.ts`
Centralized location for all TypeScript interfaces and type definitions.

**Exports:**
- `Train` - Train identification data
- `Position` - Geographic position data (WGS84 and SWEREF99TM)
- `PositionRecord` - Complete train position record
- `AnnouncementRecord` - Train announcement data
- `LocationData` - Station location information
- `ProductInfo` - Train product details
- `TrafikverketResponse` - API response envelope
- `TrafikverketResultItem` - Individual result from API
- `TrafikverketInfo` - SSE URL information

### `src/db.ts`
Database initialization, schema creation, and all query operations.

**Exports:**
- `db` - SQLite Database instance
- `initializeDatabase()` - Creates tables and indexes
- `savePosition(position)` - Insert a position record
- `saveAnnouncement(announcement)` - Insert an announcement record
- `getRecentPositions(trainNumber, hoursBack)` - Query positions by train
- `getRecentAnnouncements(trainIdent, hoursBack)` - Query announcements by train
- `cleanup(hoursToKeep)` - Remove old records
- `getStats()` - Get database statistics

**Helper Functions:**
- `parseWKTPoint(wkt)` - Parse WKT coordinate format to x,y coordinates

### `src/trafikverket.ts`
Trafikverket API integration and Server-Sent Events (SSE) stream parsing.

**Exports:**
- `buildPositionQuery()` - Generate XML query for train positions
- `buildAnnouncementQuery()` - Generate XML query for train announcements
- `fetchTrafikverket(body)` - POST request to Trafikverket API
- `parseSSEStream(reader, onMessage)` - Parse SSE stream from response body

**Configuration:**
- `TRAFIKVERKET_API_URL` - API endpoint
- `TRAFIKVERKET_API_KEY` - API authentication key (from environment)
- `headers` - HTTP headers for API requests
- `minutes` - Time constant (6e4 = 600000ms = 10 minutes)

### `src/streams.ts`
SSE stream connection and event handling for both position and announcement streams.

**Exports:**
- `connectToPositionStream()` - Connect to and listen for train positions
- `connectToAnnouncementStream()` - Connect to and listen for train announcements

**Behavior:**
- Fetches SSE URL from Trafikverket API
- Opens persistent connection to SSE stream
- Parses incoming JSON messages
- Saves data to database
- Logs transaction details

### `index.ts`
Application entry point - orchestrates database initialization and stream setup.

**Responsibilities:**
- Imports and initializes database
- Starts both SSE stream connections
- Sets up hourly cleanup interval
- Exports public API for external use

## Data Flow

```
Trafikverket API
     ↓
Fetch Request (XML query)
     ↓
API Response with SSE URL
     ↓
SSE Stream Connection
     ↓
Parse SSE Messages (JSON)
     ↓
Save to SQLite Database
     ↓
Query Results (available for export)
```

## Key Concepts

### Types Module
- Single source of truth for all TypeScript interfaces
- Ensures type consistency across modules
- Easy to update and maintain

### Database Module
- Encapsulates all database operations
- Prepared statements for security
- Indexed queries for performance
- Automatic coordinate parsing from WKT format

### Trafikverket Module
- API communication isolated from business logic
- Configurable query builders
- Generic SSE parsing (not coupled to specific data format)
- Error handling and response validation

### Streams Module
- High-level stream management
- Integration with database module
- Logging for debugging and monitoring

## Extending the Project

### Adding a New Query Type
1. Add interface to `src/types.ts`
2. Add query builder to `src/trafikverket.ts`
3. Add stream handler to `src/streams.ts`
4. Add database functions to `src/db.ts`
5. Wire up in `index.ts`

### Adding Database Functionality
1. Add function to `src/db.ts`
2. Export from module
3. Import in `index.ts` or other modules as needed

### Modifying API Queries
1. Edit query builders in `src/trafikverket.ts`
2. Update types if response structure changes
3. Test with actual API responses

## Testing Tips

- Run with `bun run dev` or `bun start`
- Database file created automatically at `sse-data.db`
- View data with TablePlus or SQLite CLI
- Check logs for stream status and errors
- Use `getStats()` to verify data is being saved