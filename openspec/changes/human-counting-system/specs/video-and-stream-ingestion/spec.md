## ADDED Requirements

### Requirement: Video File Upload
The backend system SHALL provide an API to receive uploaded MP4 video files and store them in a temporary workspace for processing.

#### Scenario: Successful video upload
- **WHEN** user uploads a valid MP4 file via the API
- **THEN** backend saves the file and returns a unique stream ID with video metadata (width, height, total frames).

### Requirement: RTSP Stream Connection
The backend system SHALL support connecting to external RTSP/Webcam video streams given a valid URI.

#### Scenario: Connecting to RTSP stream
- **WHEN** user submits an RTSP stream URL
- **THEN** backend validates the stream connection and returns a stream session ID.
