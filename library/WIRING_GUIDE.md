# 🛠️ THE LAST BEACON: MASTER WIRING GUIDE

Welcome to Sector 7, Engineer. To rebuild the Beacon Network, you must interface various sensors with your **NodeMCU (ESP8266)**. Use this guide to ensure signal integrity across all 7 missions.

## 📌 Standard Pin Mapping
| Component | Pin (NodeMCU) | Mission | Description |
|-----------|---------------|---------|-------------|
| **Red LED** | D1 (GPIO5) | 1, 7 | Primary Alert Light |
| **Green LED** | D2 (GPIO4) | 1, 7 | System Ready Light |
| **Buzzer** | D3 (GPIO0) | 3, 7 | Acoustic Pulse Generator |
| **Button** | D0 (GPIO16)| 2, 7 | Ignition Override (Input Pullup) |
| **IR Sensor** | D5 (GPIO14)| 4, 7 | Perimeter Detection |
| **DHT11/22** | D4 (GPIO2) | 6, 7 | Atmosphere Monitor |
| **Ultrasonic (Trig)** | D6 (GPIO12)| 5, 7 | Distance Calculation |
| **Ultrasonic (Echo)** | D7 (GPIO13)| 5, 7 | Distance Calculation |

---

## ⚡ Power & Ground
*   **VCC (Sensors)** -> Connect to **3V3** on NodeMCU.
*   **GND (Sensors)** -> Connect to **GND** on NodeMCU.
*   *Note: Using a Breadboard Power Rail is highly recommended.*

---

## 🏗️ Mission-Specific Wiring

### Mission 1-3: The Core Alert System
Connect LEDs via a **220Ω Resistor** to prevent thermal runaway.
*   LED (+) -> Resistor -> D1/D2
*   LED (-) -> GND

### Mission 4: The IR Perimeter
The IR sensor has 3 pins: VCC, GND, and OUT.
*   OUT -> **D5**

### Mission 5: The Ultrasonic Radar
*   Trig -> **D6**
*   Echo -> **D7**

### Mission 6: The Garden of Eden (DHT)
The DHT sensor requires a stable connection.
*   Data -> **D4** (Note: Built-in pull-up recommended).

---

## ⚠️ Integrity Warning
*   **NEVER** connect components to the **Vin** pin if you are powering via USB.
*   **ALWAYS** verify your Ground (GND) connections before powering up.
*   If the NodeMCU blue light flashes rapidly and the Serial Monitor shows gibberish, check for a short circuit on the **D0** or **D3** pins.

---
*Signal integrity is the only thing standing between us and The Great Dark.*
