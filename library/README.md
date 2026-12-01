# BeaconAria — Arduino Library

[![Arduino Library](https://img.shields.io/badge/Arduino-Library-blue?logo=arduino)](https://www.arduino.cc/reference/en/libraries/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-ESP8266%20%7C%20ESP32-orange)](https://www.arduino.cc/)

> **A gamified IoT workshop library for the *Last Beacon* mission series.**

BeaconAria provides a clean, pedagogical C++ API for the [Last Beacon IoT Workshop](https://github.com/SanketSalviNITK/IoT_Workshop) — enabling NodeMCU (ESP8266) and ESP32 nodes to sync mission progress, stream live sensor telemetry, and participate in instructor-authorized handshakes via a real-time 3D dashboard.

**Developed by:** [Dr. Sanket Salvi](https://github.com/SanketSalviNITK), MIT-WPU Pune

---

## 🚀 Features

| Feature | Description |
|---|---|
| **Mission Sync** | Push mission completion status to the 3D dashboard via Supabase |
| **Live Telemetry** | Stream real-time sensor values (temp, humidity, distance) |
| **Double-Key Handshake** | Instructor-authorized mission unlock for the final beacon |
| **Serial Token** | Offline USB fallback for classrooms with poor WiFi |
| **Board Agnostic** | Native support for both ESP8266 and ESP32 |

---

## 📦 Installation

### Method 1: Arduino IDE Library Manager *(Recommended)*
1. Open **Arduino IDE**
2. Go to `Sketch` → `Include Library` → `Manage Libraries...`
3. Search for **BeaconAria**
4. Click **Install**

### Method 2: ZIP Install
1. Download this repository as a `.ZIP` file
2. In Arduino IDE: `Sketch` → `Include Library` → `Add .ZIP Library...`
3. Select the downloaded ZIP

### Method 3: Manual
Clone this repo into your Arduino `libraries/` folder:
```bash
git clone https://github.com/SanketSalviNITK/Beacon_ARIA.git
```

---

## ⚙️ Configuration

Before including the library in your sketch, define your Supabase credentials:

```cpp
#define BEACON_SUPABASE_URL "https://your-project-id.supabase.co"
#define BEACON_SUPABASE_KEY "your-supabase-anon-public-key"

#include <TheLastBeacon.h>
```

> Get your `URL` and `anon key` from your Supabase project: **Settings → API**

---

## 🛠️ API Reference

### Initialize
```cpp
BeaconAria aria("TEAM_ALPHA", "5821");
// Args: (Team Name/Key, 4-digit Host ID from the dashboard)
```

### Begin & Connect
```cpp
void setup() {
  aria.begin();                         // Init serial + print boot banner
  aria.connectWiFi("MySSID", "MyPass"); // Returns false after a 20 s timeout instead of hanging
}
```

### Sync Mission Progress
```cpp
aria.syncMission(3); // Notify dashboard: Mission 3 complete
```
- Always prints a USB serial token (`[BEACON:SYNC:HOST:TEAM:MISSION:STATUS]`) that the dashboard reads over Web Serial
- When WiFi and the cloud are configured, also writes to Supabase **once per mission** (retrying only if the write failed) and logs to `sync_logs`
- Updates the team's node colour in the 3D dashboard

### Stream Telemetry
```cpp
aria.sendTelemetry("TEMP", 24.5, 6);  // key, value, (optional) mission number
aria.sendTelemetry("HUM", 68.0, 6);
aria.sendTelemetry("DIST", 8.3, 5);   // distance in cm
```
Telemetry is printed as a serial token (`[BEACON:TELEM:...]`) and, when online, sent to the cloud.

### Final Mission Authorization Check
```cpp
if (aria.isMissionAuthorized(7)) {
  // Instructor clicked AUTHORIZE on the dashboard (sets teams.authorized = true)
  // Launch the final beacon sequence!
}
```

### Logging
```cpp
aria.log("Sector 7 clear. Proceeding to uplink.");
// Prints: > LOG: Sector 7 clear. Proceeding to uplink.
```

### Background Loop
```cpp
void loop() {
  aria.run(); // Always call this first in loop()
  // ... your mission logic
}
```

---

## 🎯 Mission Suite (Examples)

All examples are available under `File → Examples → BeaconAria` in Arduino IDE:

| Example | Mission | IoT Concept |
|---|---|---|
| `Mission1_Spark` | LED Blink | GPIO Output |
| `Mission2_Ignition` | Push Button | Digital Input, Pull-up |
| `Mission3_Siren` | Buzzer Alarm | PWM / `tone()` |
| `Mission4_Trace` | IR Sensor | Boolean Logic |
| `Mission5_Radar` | Ultrasonic | Pulse Timing |
| `Mission6_Eden` | DHT22 + Cloud | 1-Wire, Telemetry |
| `Mission7_Beacon` | Final Integration | Double-Key Auth |
| `Mission8_Industrial` | ThingSpeak | Multi-platform IoT *(bonus)* |

---

## 🔌 Hardware Requirements

- **Microcontroller:** NodeMCU ESP8266 or ESP32
- **Sensors:** DHT22, HC-SR04 Ultrasonic, IR Obstacle Sensor
- **Actuators:** LEDs (Red, Green), Active Buzzer
- **Misc:** Push Button, 220Ω resistors, Jumper Wires

See [WIRING_GUIDE.md](WIRING_GUIDE.md) for pin diagrams.

---

## 📋 Dependencies

Install these via Arduino Library Manager before using BeaconAria:
- **DHT sensor library** by Adafruit *(for Mission 6)*
- **ESP8266WiFi** *(included with ESP8266 board package)*

---

## 🌐 The Last Beacon Workshop

This library is part of the **Last Beacon IoT Workshop** — a gamified, narrative-driven workshop where participants act as *Beacon Engineers* restoring a relay station through 7 progressive IoT missions.

🔗 **Workshop Repository:** [github.com/SanketSalviNITK/IoT_Workshop](https://github.com/SanketSalviNITK/IoT_Workshop)

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

*Developed for the Last Beacon IoT Workshop Ecosystem | MIT-WPU Pune*
