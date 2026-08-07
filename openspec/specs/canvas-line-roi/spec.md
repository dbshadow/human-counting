## ADDED Requirements

### Requirement: Interactive Line Drawing on Canvas
The frontend component SHALL provide an interactive HTML5 Canvas allowing users to draw a directional counting line over the first frame of the video or stream preview.

#### Scenario: User draws a directional counting line
- **WHEN** user clicks and drags from Start Point (P1) to End Point (P2) on the Canvas
- **THEN** Canvas renders the line segment with a perpendicular direction arrow indicating IN (A->B) direction and label.

### Requirement: Direction Inversion
The frontend component SHALL provide a control to flip the IN/OUT direction of the existing counting line.

#### Scenario: User flips direction
- **WHEN** user clicks the "Invert Direction" button
- **THEN** the direction arrow flips 180 degrees and the IN/OUT labels swap positions on the Canvas.
