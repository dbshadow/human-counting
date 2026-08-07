## ADDED Requirements

### Requirement: WebSocket Frame and Metric Transmission
The backend system SHALL push annotated JPEG frames and updated IN/OUT metrics to connected WebSocket client in real-time.

#### Scenario: Realtime frame stream update
- **WHEN** backend processes a video frame
- **THEN** it sends a JSON payload containing the Base64 image payload (or binary payload) along with current IN count, OUT count, and present count to the WebSocket client.

### Requirement: Realtime Chart Data Display
The frontend system SHALL update real-time statistics cards and time-series line chart whenever new metric payloads arrive over WebSocket.

#### Scenario: Metric payload received
- **WHEN** frontend receives a WebSocket message with new counts
- **THEN** frontend updates the IN/OUT counter metrics and pushes a data point to the time-series chart.
