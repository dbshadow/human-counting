# AI Human Counting & Tracking Platform

A modern, high-performance web platform for real-time human counting and tracking. The system supports uploading MP4 videos or connecting to RTSP streams, allows users to draw custom vector baselines for directional counting (IN/OUT), and leverages **Intel hardware acceleration (GPU / NPU / CPU)** via OpenVINO.

## Features

- **Directional Counting**: Interactive HTML5 Canvas baseline drawing to track IN (A -> B) and OUT (B -> A) counts with wandering debounce zone support.
- **Intel Hardware Acceleration**: Accelerated YOLOv8 and ByteTrack tracking inference on **Intel Arc GPU** (`intel:gpu`) and **Intel NPU** (`intel:npu`) via OpenVINO.
- **Model Selection**: Switch dynamically between **YOLOv8 Nano** (fastest), **Small** (balanced), and **Medium** (highest accuracy).
- **Detection Interval Control**: Optimize processing speed by running object detection every $N$ frames and reusing tracking boundaries for intermediate frames.
- **Real-time Dashboard**: WebSocket-based streaming of annotated frames, metrics, time-series charts, and event logs.

---

## Tech Stack

- **Backend**: FastAPI, Python 3.11 (managed via `uv`), Uvicorn, Ultralytics YOLOv8, OpenVINO, OpenCV.
- **Frontend**: React, Vite, TypeScript, Recharts, Lucide Icons.

---

## Getting Started

### Prerequisites

- **Windows Environment** with latest Intel Graphics Drivers & NPU Drivers installed.
- [uv](https://github.com/astral-sh/uv) (Fast Python Package Manager) installed.
- [Node.js](https://nodejs.org/) (version 18+) installed.

---

### Running the Backend

1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```

2. Create the virtual environment using `uv` with Python 3.11:
   ```bash
   uv venv --python 3.11
   ```

3. Activate the virtual environment:
   - **Command Prompt (cmd)**:
     ```cmd
     .venv\Scripts\activate.bat
     ```
   - **PowerShell**:
     ```powershell
     .venv\Scripts\Activate.ps1
     ```

4. Install the backend dependencies:
   ```bash
   uv pip install -r requirements.txt
   ```

5. Start the FastAPI backend server:
   ```bash
   uvicorn app.main:app --host 127.0.0.1 --port 8000
   ```

---

### Running the Frontend

1. Navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```

2. Install Node dependencies:
   ```bash
   npm install
   ```

3. Start the Vite React development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to the local address (typically [http://localhost:5173/](http://localhost:5173/)).

---

## How to Use

1. **Select Inference Settings**: Choose your preferred **Inference Device** (GPU / NPU / CPU), **Model Size**, and **Detection Interval** from the top header bar.
2. **Load Media**: Upload an MP4 video or connect to an RTSP live stream.
3. **Draw Baseline**: Draw a directional line on the first frame preview.
4. **Start Stream**: Confirm the baseline to start real-time tracking and metrics reporting.
