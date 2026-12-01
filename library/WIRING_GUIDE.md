# 🔌 THE LAST BEACON: MASTER WIRING GUIDE

The **single canonical pin map** for the NodeMCU (ESP8266 / ESP32) Command Station, used across all 7 missions of the *Last Beacon* workshop. This map is **boot-safe** — it differs from older drafts to fix two real ESP8266 defects (see *Boot-Safety Notes*). Ensure all ground (GND) lines are common.

## 📌 Standard Pin Mapping

| NodeMCU Pin | GPIO | Component | Mission(s) | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **D1** | GPIO5  | **Red LED**            | 1–4, 6, 7 | Primary alert light. 220Ω resistor in series. |
| **D2** | GPIO4  | **Green LED**          | 1, 2, 7 | System-ready light. 220Ω resistor in series. |
| **D3** | GPIO0  | **Push Button**        | 2, 7    | `INPUT_PULLUP`. Wire between D3 and GND. |
| **D4** | GPIO2  | **DHT22 / DHT11**      | 6, 7    | Atmosphere sensor (data). Idles HIGH. |
| **D5** | GPIO14 | **Buzzer**             | 3, 7    | PWM-capable, needed for `tone()`. |
| **D6** | GPIO12 | **IR Obstacle Sensor** | 4, 7    | Digital out, **active-low** (LOW = detected). |
| **D7** | GPIO13 | **Ultrasonic Trig**    | 5, 7    | HC-SR04 trigger. |
| **D8** | GPIO15 | **Ultrasonic Echo**    | 5, 7    | HC-SR04 echo. **See 5V warning below.** |
| **A0** | —      | *Analog In (bonus)*    | Bonus   | Free for the optional Industrial Bridge. |

---

## ⚡ Power & Ground
*   **VCC / 3V3**: positive rail for the DHT22, IR Sensor, and Ultrasonic Sensor.
*   **GND**: every component ground returns to a common NodeMCU GND pin (a breadboard power rail is recommended).
*   **LED resistors**: 220Ω in series with the positive leg of each LED.
*   **Button**: no external resistor needed — the code uses `INPUT_PULLUP`, so the pin reads `LOW` when pressed.
*   ⚠️ Do **not** power components from **Vin** while running on USB.

---

## ⚠️ Boot-Safety Notes (why these exact pins)
The ESP8266 samples certain pins at boot; wiring the wrong device to them can stop the board from starting.

1.  **Button on D3 (GPIO0), not D0.** D0/GPIO16 **cannot** do `INPUT_PULLUP` on the ESP8266 (it only supports pull-*down*), which makes a pull-up button unreliable. D3/GPIO0 idles HIGH through an onboard pull-up and is the recommended button pin.
2.  **Buzzer on D5 (GPIO14), not D3.** A buzzer on GPIO0 can pull that boot-strapping pin LOW at power-on and force the board into flash mode. D5 is PWM-capable and boot-safe.
3.  **Echo on D8 (GPIO15).** GPIO15 must be LOW at boot; the HC-SR04 Echo line idles LOW and only pulses, so it is safe here.

> 🔧 **5V Echo warning:** if the HC-SR04 is powered at 5V, its Echo pin outputs 5V into a 3.3V GPIO. Use a voltage divider (e.g. 1kΩ + 2kΩ) on the Echo line, or power the sensor at 3.3V.

---

## 🏗️ Mission-Specific Wiring

### Missions 1–3: Core Alert System
LEDs via a **220Ω resistor**: LED(+) → resistor → D1/D2, LED(–) → GND. Button between **D3** and GND. Buzzer on **D5**.

### Mission 4: The Trace (IR Perimeter)
IR sensor: VCC → 3V3, GND → GND, **OUT → D6**. Output is active-low.

### Mission 5: The Radar (Ultrasonic)
**Trig → D7**, **Echo → D8** (use a divider if powering the sensor at 5V).

### Mission 6: Eden (DHT)
**Data → D4.** Power at 3V3. The data line idles HIGH (built-in pull-up recommended).

---

*Signal integrity is the only thing standing between us and The Great Dark.*
