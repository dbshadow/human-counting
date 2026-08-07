## ADDED Requirements

### Requirement: Person Detection and Tracking
The backend system SHALL run YOLOv8 object detection (class 0: person) and ByteTrack algorithm to assign persistent IDs to people across video frames.

#### Scenario: Persistent ID assignment
- **WHEN** a person enters the camera frame
- **THEN** backend detects the person bounding box and assigns a unique, persistent Track ID.

### Requirement: Line Crossing Count Determination
The backend system SHALL use vector cross product of person trajectory points against the baseline to detect crossing direction (IN vs OUT).

#### Scenario: Person crosses baseline from A to B
- **WHEN** person trajectory vector changes side relative to baseline vector from A to B
- **THEN** backend increments the IN count by 1 and emits a crossing log event.

#### Scenario: Person crosses baseline from B to A
- **WHEN** person trajectory vector changes side relative to baseline vector from B to A
- **THEN** backend increments the OUT count by 1 and emits a crossing log event.

### Requirement: Debounce Buffer Zone
The backend system SHALL enforce a spatial buffer zone around the baseline to prevent double-counting when a person lingers near the line.

#### Scenario: Lingering near baseline
- **WHEN** a counted Track ID stays within the buffer zone
- **THEN** backend ignores further crossing triggers until the Track ID exits the buffer zone distance.
