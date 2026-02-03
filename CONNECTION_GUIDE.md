# 🔌 EEG Car Control System - Complete Connection Guide

## 📋 Table of Contents
1. [System Overview](#system-overview)
2. [Hardware Components Required](#hardware-components-required)
3. [ESP32 to Motor Driver Connections](#esp32-to-motor-driver-connections)
4. [Motor Driver to Motors](#motor-driver-to-motors)
5. [Power Supply Connections](#power-supply-connections)
6. [Network Configuration](#network-configuration)
7. [Software Setup](#software-setup)
8. [Troubleshooting](#troubleshooting)

---

## 🎯 System Overview

This system consists of **3 main components** communicating via MQTT:

```
┌─────────────────┐      ┌──────────────┐      ┌─────────────────┐
│  EEG Simulator  │─────▶│ MQTT Broker  │◀─────│ React Dashboard │
│   (Python)      │      │  (HiveMQ)    │      │   (Browser)     │
└─────────────────┘      └──────┬───────┘      └─────────────────┘
                                │
                                ▼
                         ┌──────────────┐
                         │  ESP32 Car   │
                         │  Controller  │
                         └──────────────┘
```

---

## 🛠️ Hardware Components Required

### Essential Components:
1. **ESP32 Development Board** (any variant with WiFi)
2. **L298N Motor Driver Module** (or similar H-bridge)
3. **2x DC Motors** (6V-12V recommended)
4. **12V Battery** (Li-ion pack or 8x AA batteries)
5. **Jumper Wires** (Male-to-Male and Male-to-Female)
6. **Car Chassis** (with wheels)
7. **Breadboard** (optional, for prototyping)

### Optional Components:
- Switch for power control
- LED indicators
- Voltage regulator (if using higher voltage)
- Capacitors for motor noise reduction

---

## 🔌 ESP32 to Motor Driver Connections

### Pin Mapping Table:

| ESP32 GPIO | Motor Driver Pin | Function | Wire Color (Suggested) |
|------------|------------------|----------|------------------------|
| **GPIO 12** | **IN1** | Motor A Direction 1 | 🟢 Green |
| **GPIO 14** | **IN2** | Motor A Direction 2 | 🟢 Green |
| **GPIO 27** | **IN3** | Motor B Direction 1 | 🟢 Green |
| **GPIO 26** | **IN4** | Motor B Direction 2 | 🟢 Green |
| **GND** | **GND** | Common Ground | ⚫ Black |

### Detailed Connections:

```
ESP32                    L298N Motor Driver
┌──────────┐            ┌─────────────────┐
│          │            │                 │
│  GPIO12  │───────────▶│ IN1             │
│  GPIO14  │───────────▶│ IN2             │
│  GPIO27  │───────────▶│ IN3             │
│  GPIO26  │───────────▶│ IN4             │
│          │            │                 │
│   GND    │───────────▶│ GND             │
│          │            │                 │
└──────────┘            └─────────────────┘
```

### Important Notes:
- ✅ Use **3.3V logic** (ESP32 outputs 3.3V, L298N accepts it)
- ✅ Keep wires **short** to reduce noise
- ✅ Use **different colored wires** for easy debugging
- ⚠️ **DO NOT** connect ESP32 VIN directly to 12V without regulation

---

## ⚙️ Motor Driver to Motors

### L298N Output Connections:

| Motor Driver Output | Connection | Motor |
|---------------------|------------|-------|
| **OUT1** | Red (+) | Motor A (Left Wheel) |
| **OUT2** | Black (-) | Motor A (Left Wheel) |
| **OUT3** | Red (+) | Motor B (Right Wheel) |
| **OUT4** | Black (-) | Motor B (Right Wheel) |

### Motor Wiring Diagram:

```
L298N Motor Driver
┌─────────────────┐
│                 │
│  OUT1  OUT2     │        Motor A (Left)
│   │      │      │         ┌────────┐
│   └──────┼──────┼────────▶│   +    │
│          └──────┼────────▶│   -    │
│                 │         └────────┘
│  OUT3  OUT4     │        Motor B (Right)
│   │      │      │         ┌────────┐
│   └──────┼──────┼────────▶│   +    │
│          └──────┼────────▶│   -    │
│                 │         └────────┘
└─────────────────┘
```

### Motor Direction Logic:

| State | IN1 | IN2 | Motor A | IN3 | IN4 | Motor B | Result |
|-------|-----|-----|---------|-----|-----|---------|--------|
| **FORWARD** | HIGH | LOW | Forward | HIGH | LOW | Forward | 🚗 Car moves forward |
| **STOP** | LOW | LOW | Stop | LOW | LOW | Stop | 🛑 Car stops |

---

## 🔋 Power Supply Connections

### Power Distribution:

```
        12V Battery
            │
            ├─────────────────────┐
            │                     │
            ▼                     ▼
    ┌───────────────┐      ┌──────────┐
    │  L298N 12V    │      │ ESP32    │
    │  Input        │      │ VIN      │
    └───────────────┘      └──────────┘
            │
            ├─── Motors (via OUT1-4)
            │
            └─── 5V Output ──▶ ESP32 (optional)
```

### Detailed Power Connections:

| Component | Connection | Notes |
|-----------|------------|-------|
| **Battery (+)** | L298N **12V** terminal | Main power input |
| **Battery (-)** | L298N **GND** terminal | Common ground |
| **L298N GND** | ESP32 **GND** | **CRITICAL:** Common ground |
| **L298N 5V** | ESP32 **VIN** (optional) | If using L298N regulator |

### Power Supply Options:

#### Option 1: Separate Power (Recommended)
- 12V battery → L298N (for motors)
- USB cable → ESP32 (for development)
- **Advantage:** Safer during testing

#### Option 2: Shared Power
- 12V battery → L298N 12V
- L298N 5V output → ESP32 VIN
- **Advantage:** Single power source
- **Note:** Ensure L298N 5V regulator jumper is in place

### ⚠️ Power Safety:
- ✅ **ALWAYS** connect grounds together
- ✅ Use appropriate wire gauge (18-22 AWG for motors)
- ✅ Add a fuse (2A-5A) for safety
- ❌ **NEVER** connect 12V directly to ESP32 GPIO pins
- ❌ **NEVER** exceed motor driver current rating

---

## 📡 Network Configuration

### WiFi Setup:

#### 1. Mobile Hotspot Configuration:
```cpp
// In EEG_CAR.ino (lines 5-7)
const char* ssid = "dhanush";         // Your hotspot name
const char* password = "12345678";    // Your hotspot password
```

#### 2. Hotspot Requirements:
- ✅ **2.4 GHz** network (ESP32 doesn't support 5GHz)
- ✅ **WPA2** security
- ✅ **Internet connection** required (for MQTT broker)
- ✅ Keep phone **charged** during operation

#### 3. Network Topology:
```
Mobile Phone (Hotspot)
    ├── ESP32 Car (WiFi Client)
    ├── Laptop running EEG Simulator (WiFi Client)
    └── Browser with Dashboard (WiFi Client)
          │
          └── All connect to: broker.hivemq.com via Internet
```

### MQTT Configuration:

| Parameter | Value | Used By |
|-----------|-------|---------|
| **Broker** | broker.hivemq.com | All components |
| **Port (ESP32)** | 1883 (TCP) | ESP32 |
| **Port (Dashboard)** | 8884 (WebSocket) | React Dashboard |
| **Port (Simulator)** | 1883 (TCP) | Python Simulator |

#### MQTT Topics:

| Topic | Publisher | Subscriber | Data |
|-------|-----------|------------|------|
| `/eeg/state` | EEG Simulator | ESP32 + Dashboard | Brain state (ALPHA/BETA) |
| `/eeg/bands` | EEG Simulator | Dashboard | Frequency band powers |
| `/eeg/raw` | EEG Simulator | Dashboard | Raw EEG signal data |

---

## 💻 Software Setup

### Step 1: Arduino IDE Setup (ESP32)

1. **Install ESP32 Board Support:**
   - Open Arduino IDE
   - Go to: File → Preferences
   - Add to "Additional Board Manager URLs":
     ```
     https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
     ```
   - Go to: Tools → Board → Boards Manager
   - Search "ESP32" and install

2. **Install Required Libraries:**
   ```
   Sketch → Include Library → Manage Libraries
   ```
   - Search and install:
     - `PubSubClient` by Nick O'Leary
     - `ArduinoJson` by Benoit Blanchon

3. **Configure Board:**
   - Tools → Board → ESP32 Dev Module (or your specific board)
   - Tools → Port → Select your COM port
   - Tools → Upload Speed → 115200

4. **Upload Code:**
   - Open `EEG_CAR.ino`
   - Update WiFi credentials (lines 6-7)
   - Click Upload button
   - Open Serial Monitor (115200 baud) to see status

### Step 2: Python Simulator Setup

```bash
# Navigate to project directory
cd /Users/dhanushbandi/Desktop/eeg-car-control

# Create virtual environment (if not exists)
python3 -m venv venv

# Activate virtual environment
source venv/bin/activate  # On Mac/Linux
# OR
venv\Scripts\activate  # On Windows

# Install dependencies
pip install -r requirements.txt

# Run simulator
python eeg_simulator.py
```

**Expected Output:**
```
Connected to MQTT broker at broker.hivemq.com:1883
Starting EEG Simulation...
Press Ctrl+C to stop the simulation
Published state: ALPHA
Published state: BETA
...
```

### Step 3: React Dashboard Setup

```bash
# Navigate to dashboard directory
cd eeg-dashboard

# Install dependencies (first time only)
npm install

# Start development server
npm run dev
```

**Expected Output:**
```
VITE v7.2.2  ready in 500 ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

Open browser to `http://localhost:5173/`

---

## 🔧 Complete Wiring Checklist

### Before Powering On:

- [ ] ESP32 GPIO12 → L298N IN1
- [ ] ESP32 GPIO14 → L298N IN2
- [ ] ESP32 GPIO27 → L298N IN3
- [ ] ESP32 GPIO26 → L298N IN4
- [ ] ESP32 GND → L298N GND (CRITICAL!)
- [ ] L298N OUT1 → Motor A (+)
- [ ] L298N OUT2 → Motor A (-)
- [ ] L298N OUT3 → Motor B (+)
- [ ] L298N OUT4 → Motor B (-)
- [ ] Battery (+) → L298N 12V
- [ ] Battery (-) → L298N GND
- [ ] L298N 5V jumper in place (if using internal regulator)
- [ ] All connections are secure
- [ ] No short circuits
- [ ] Motors can spin freely

---

## 🚀 Testing Procedure

### 1. Test Motors (Without ESP32):
```cpp
// Motor test runs automatically on startup
// Check Serial Monitor for:
"Testing LEFT motor (2 seconds)"
"Testing RIGHT motor (2 seconds)"
"✅ Motor test complete"
```

### 2. Test WiFi Connection:
```
Serial Monitor should show:
"✅ HOTSPOT CONNECTED SUCCESSFULLY!"
"📱 IP Address: 192.168.x.x"
"📶 Signal Strength: -XX dBm"
```

### 3. Test MQTT Connection:
```
Serial Monitor should show:
"✅ MQTT CONNECTED!"
"📡 Subscribed to: /eeg/state"
```

### 4. Test Full System:
1. Start Python simulator
2. Open React dashboard
3. Watch for state changes in dashboard
4. Verify car responds:
   - **ALPHA state** → Car stops (blue indicator)
   - **BETA state** → Car moves forward (red indicator)

---

## 🐛 Troubleshooting

### ESP32 Won't Connect to WiFi:

**Problem:** `❌ Hotspot connection FAILED!`

**Solutions:**
- ✅ Verify hotspot is **2.4GHz** (not 5GHz)
- ✅ Check SSID and password are correct
- ✅ Ensure hotspot has internet connection
- ✅ Move ESP32 closer to phone
- ✅ Restart mobile hotspot
- ✅ Check if phone is in battery saver mode (disable it)

### Motors Don't Move:

**Problem:** MQTT connected but motors don't respond

**Solutions:**
- ✅ Check all GPIO connections (12, 14, 27, 26)
- ✅ Verify common ground between ESP32 and L298N
- ✅ Test motors directly with battery
- ✅ Check L298N enable pins (ENA, ENB) are HIGH
- ✅ Verify 12V power supply is connected
- ✅ Check Serial Monitor for state changes

### MQTT Connection Fails:

**Problem:** `❌ MQTT Failed - Check phone's internet connection`

**Solutions:**
- ✅ Verify hotspot has active internet
- ✅ Test internet: ping broker.hivemq.com
- ✅ Check firewall settings
- ✅ Try different MQTT broker (test.mosquitto.org)
- ✅ Restart ESP32

### Dashboard Shows "SYSTEM OFFLINE":

**Problem:** React dashboard can't connect

**Solutions:**
- ✅ Check browser console for errors
- ✅ Verify you're on same network (or any network with internet)
- ✅ Clear browser cache
- ✅ Try different browser
- ✅ Check if port 8884 is blocked

### Motors Run Continuously:

**Problem:** Car doesn't stop when ALPHA state

**Solutions:**
- ✅ Check Serial Monitor for received messages
- ✅ Verify JSON parsing is successful
- ✅ Test safety timeout (should stop after 30 seconds)
- ✅ Check motor control logic in code

### One Motor Works, Other Doesn't:

**Problem:** Asymmetric motor behavior

**Solutions:**
- ✅ Swap motor connections to isolate issue
- ✅ Check specific GPIO pins (27, 26 for Motor B)
- ✅ Test motor directly with battery
- ✅ Verify L298N channel (Motor B uses IN3, IN4)

---

## 📊 Expected Serial Monitor Output

### Successful Boot Sequence:
```
🧠 =========================================
🧠      EEG CAR CONTROL SYSTEM BOOTING     
🧠 =========================================
📶 Hotspot: EEG_Car
🌐 MQTT: broker.hivemq.com
📡 Topic: /eeg/state
==========================================
✅ Motor pins initialized
🔧 TESTING MOTORS...
Testing LEFT motor (2 seconds)
Testing RIGHT motor (2 seconds)
✅ Motor test complete

📶 Connecting to Mobile Hotspot: EEG_Car
✅ HOTSPOT CONNECTED SUCCESSFULLY!
📱 IP Address: 192.168.43.123
📶 Signal Strength: -45 dBm

🔗 Connecting to MQTT broker...✅ MQTT CONNECTED!
📡 Subscribed to: /eeg/state

✅ System Ready!
🎮 BETA = Move, ALPHA = Stop
==========================================

📨 MQTT Message Received: /eeg/state | {"state":"BETA","color":"#EF4444","timestamp":1234567890}
🧠 Brain State: BETA
🚗 COMMAND: Move Forward - BETA State
✅ BOTH MOTORS MOVING FORWARD

📨 MQTT Message Received: /eeg/state | {"state":"ALPHA","color":"#3B82F6","timestamp":1234567895}
🧠 Brain State: ALPHA
🛑 COMMAND: Stop Car - ALPHA State
✅ BOTH MOTORS STOPPED
```

---

## 🎯 Quick Reference

### GPIO Pin Summary:
```
ESP32 Pin    →  L298N Pin  →  Function
─────────────────────────────────────────
GPIO 12      →  IN1        →  Motor A Dir 1
GPIO 14      →  IN2        →  Motor A Dir 2
GPIO 27      →  IN3        →  Motor B Dir 1
GPIO 26      →  IN4        →  Motor B Dir 2
GND          →  GND        →  Common Ground
```

### Brain State Control:
```
ALPHA (8-13 Hz)  →  Blue Color  →  Car STOPS  🛑
BETA (14-30 Hz)  →  Red Color   →  Car MOVES  🚗
```

### Safety Features:
- ⏰ 30-second timeout (auto-stop if no messages)
- 🔄 Auto-reconnect to MQTT
- 🧪 Motor test on startup
- 📊 Real-time status monitoring

---

## 📞 Support

If you encounter issues not covered here:
1. Check Serial Monitor output
2. Verify all connections with multimeter
3. Test each component individually
4. Review code comments in `EEG_CAR.ino`

---

**Happy Building! 🚗🧠⚡**
