# 🧠 NeuroDrive: EEG-Controlled Car System

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Python](https://img.shields.io/badge/python-3.8%2B-blue)
![React](https://img.shields.io/badge/react-18.0.0-61DAFB)
![ESP32](https://img.shields.io/badge/hardware-ESP32-red)
![MQTT](https://img.shields.io/badge/protocol-MQTT-orange)

> A futuristic prototype that translates brainwave patterns (simulated) into physical motion. Control a robotic car using the power of focus and relaxation.

---

## 📖 Overview

**NeuroDrive** is an experimental interface connecting neuroscience conceptualization with robotics. It demonstrates a complete BCI (Brain-Computer Interface) loop where:
1.  **Brain Data** is analyzed (Alpha vs Beta waves).
2.  **Commands** are transmitted via the cloud (MQTT).
3.  **Physical Action** is taken by an ESP32-powered vehicle.
4.  **Visual Feedback** is provided via a real-time reactive dashboard.

---

## 🏗️ System Architecture

The system operates on a low-latency MQTT network connecting three operational nodes:

```mermaid
graph TD
    A[🧠 EEG Simulator] -->|Publishes: /eeg/state| B(☁️ MQTT Broker)
    B -->|Subscribes| C[🏎️ ESP32 Car]
    B -->|Subscribes| D[💻 React Dashboard]
    D -->|Visualizes| A
    style A fill:#f9f,stroke:#333,stroke-width:2px
    style C fill:#96ceb4,stroke:#333,stroke-width:2px
    style D fill:#88d8b0,stroke:#333,stroke-width:2px
```

---

## ✨ Features

*   **Real-time Neural Simulation**: Generates realistic EEG wave patterns (Alpha/Beta).
*   **Dual-State Control Logic**:
    *   🧘 **Alpha Mode (Relaxed)**: Car stops / Idles.
    *   ⚡ **Beta Mode (Focused)**: Car moves forward.
*   **Live Telemetry Dashboard**:
    *   Beautiful, glassmorphism UI.
    *   Real-time spectral analysis visualization.
    *   Connection capability status.
*   **IoT Connectivity**: Robust remote control via MQTT over Wi-Fi.

---

## 🛠️ Hardware Stack

*   **Microcontroller**: ESP32 Development Board.
*   **Actuation**: L298N Motor Driver Module.
*   **Locomotion**: 2x DC Gear Motors + Chassis.
*   **Power**: 12V Li-ion Battery configuration.

## 💻 Software Stack

*   **Firmware**: C++ (Arduino Framework).
*   **Simulation**: Python 3 (NumPy, SciPy).
*   **Frontend**: React, TypeScript, Vite, Chart.js.
*   **Protocol**: MQTT over WebSockets/TCP.

---

## 🚀 Getting Started

Follow these steps to launch the full system.

### 1. Hardware Setup (The Car)
*Flash the firmware to your ESP32.*

1.  Open `EEG_CAR.ino` in Arduino IDE.
2.  Install required libraries: `PubSubClient`, `ArduinoJson`.
3.  Modify the Wi-Fi credentials in the code:
    ```cpp
    const char* ssid = "YOUR_HOTSPOT_NAME";
    const char* password = "YOUR_HOTSPOT_PASSWORD";
    ```
4.  Upload to your ESP32.
5.  *Power on the car.* It will wait for MQTT commands.

### 2. The Neural Engine (Simulator)
*Start the brainwave simulation.*

```bash
# Clone the repository
git clone https://github.com/bandidhanush/Car-Controlled-by-Brain-Waves-
cd Car-Controlled-by-Brain-Waves-

# Set up environment
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Launch Simulation
python eeg_simulator.py
```
*You should see logs indicating "Published state: ALPHA/BETA".*

### 3. Mission Control (Dashboard)
*Launch the visualization interface.*

```bash
# Open a new terminal
cd eeg-dashboard

# Install dependencies
npm install

# Start the dashboard
npm run dev
```
Open **http://localhost:5173** in your browser.

---

## 🎮 How to Use

1.  **Ensure all systems are running**: The Car, The Python Script, and The Dashboard.
2.  **Monitor the Dashboard**:
    *   When the simulator enters **BETA (Focus)** state (Red indicator), the car will physically move forward.
    *   When the simulator enters **ALPHA (Relax)** state (Blue indicator), the car will stop.
3.  **Visual Feedback**: Watch the dashboard for a real-time graph of the "brainwaves" triggering the motion.

---

## 📂 Project Structure

```text
├── EEG_CAR.ino          # 🤖 Firmware for ESP32
├── eeg_simulator.py     # 🧠 Python script generating brain data
├── requirements.txt     # 📋 Python dependencies
├── CONNECTION_GUIDE.md  # 🔌 Detailed wiring guide
└── eeg-dashboard/       # 💻 React Web Application
    ├── src/
    └── public/
```

---

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

<p align="center">
  Made with 🧠 and 💻 by Dhanush Bandi
</p>
