# Complete Setup & Replication Guide

**Platform:** The Last Beacon IoT Workshop
**Author:** Dr. Sanket Salvi, MIT-WPU Pune

This guide enables any instructor to fully replicate the workshop environment described in the paper.

> **Just want to look around?** Serve the dashboard (Step 2) and click **Try demo mode** on its start screen. Demo mode simulates a classroom of teams, so no hardware or Supabase project is needed.

---

## System Requirements

| Component | Requirement |
|---|---|
| OS | Windows / macOS / Linux |
| Browser | Chrome or Edge (required for Web Serial / USB sync) |
| Arduino IDE | Version 2.x, with the ESP8266 board package |
| Python 3 *or* any static web server | To serve the dashboard (browsers block it when opened as a file) |
| Internet | Required for Supabase cloud features (Missions 6–7) |

---

## Hardware Bill of Materials (Per Team Kit)

| Component | Qty | Approx. Cost (INR) |
|---|---|---|
| NodeMCU ESP8266 with Expansion Board | 1 | ₹350 |
| DHT22 Temperature & Humidity Sensor | 1 | ₹150 |
| HC-SR04 Ultrasonic Sensor | 1 | ₹50 |
| IR Obstacle Sensor Module | 1 | ₹40 |
| Push Button (Tactile) | 1 | ₹5 |
| Red LED | 1 | ₹5 |
| Green LED | 1 | ₹5 |
| Active Buzzer Module | 1 | ₹30 |
| 220Ω Resistors (pack) | 5 | ₹10 |
| Jumper Wires (pack) | 20 | ₹50 |
| Micro-USB Cable (data, not charge-only) | 1 | ₹80 |
| **Total per kit** | | **~₹775 (~USD 9.30)** |

---

## Step 1: Supabase Database Setup

1. Create a free account at [supabase.com](https://supabase.com). Use a **dedicated project** for workshops.
2. Click **New Project**. Note your **Project URL** and **anon / publishable key** from **Settings → API**.
3. Open **SQL Editor**, paste the contents of [`supabase/schema.sql`](../supabase/schema.sql) and click **Run**.

The script is safe to re-run. On a project set up with an older version of this guide it upgrades the tables in place: it adds `teams.display_name` and `teams.authorized`, and keeps existing data.

> **Security note:** in this version every dashboard and board uses the public anon key, so anyone who has it can edit session data. Don't store personal data beyond first names. Row Level Security is planned (see [ROADMAP.md](ROADMAP.md), Phase 1).

---

## Step 2: Serve the Dashboard

From the repository root:

```bash
python3 -m http.server 8000
```

Then open **http://localhost:8000/dashboard/** in Chrome or Edge. (Opening `dashboard/index.html` by double-clicking does not work: browsers block the dashboard from loading `missions.json` from disk. The page tells you this if you try.)

To run a workshop across several laptops, host the repository on any static web host instead (for example GitHub Pages) and share that URL.

## Step 3: Connect the Dashboard to Supabase

Choose one:

- **On screen (easiest):** on the start screen click **Set it up** next to "Cloud not configured", then paste the Project URL and key. They are saved in that browser only, so do this once on every laptop, including the students'.
- **Config file (for a shared deployment):** copy `dashboard/config.example.js` to `dashboard/config.js` and fill in both values. `config.js` is git-ignored, so keys never end up in the repository.

---

## Step 4: Install the Arduino Library

### Via Arduino Library Manager
1. Open Arduino IDE 2.x
2. `Sketch → Include Library → Manage Libraries`
3. Search **BeaconAria** and click **Install** (accept the DHT sensor library dependencies)

### From this repository (newest version, recommended until the registry is updated)
1. Zip the `library/` folder (or download the repository ZIP and extract `library/`)
2. `Sketch → Include Library → Add .ZIP Library`

The mission sketches are then under `File → Examples → BeaconAria`.

---

## Step 5: Configure the Sketches

Every mission sketch starts with two lines that the team copies from its **mission briefing** on the dashboard (there's a **Copy** button):

```cpp
const char* HOST_ID  = "5821";            // the 4-digit code on the projector
const char* TEAM_KEY = "VAJRA_VANGUARD";  // the team's exact key
```

For the cloud missions (6, 7 and the bonus), the facilitator also gives out the Supabase values. These must come **before** the `#include`:

```cpp
#define BEACON_SUPABASE_URL "https://YOUR-PROJECT-ID.supabase.co"
#define BEACON_SUPABASE_KEY "YOUR-ANON-KEY"
#include <TheLastBeacon.h>
```

If they're missing, the board prints `CLOUD: OFF (serial sync only)` at startup and skips cloud calls. Missions 1–5 need only USB.

---

## Step 6: Running a Workshop Session

### Facilitator (Host)
1. Open the dashboard and click **HOST NEW MISSION** → **GENERATE NEW HOST ID**. A 4-digit code appears (e.g. `5821`).
2. Set the number of teams → **START GLOBAL SYNC**. Teams are saved to the database, so if you refresh, use **RESUME SESSION** on the start screen.
3. Put the dashboard on the projector. Your team list shows each team's key.
4. **Mission 7 (double-key):** when a team reaches 6/7, click their row (or their node in 3D) and press **⚡ AUTHORIZE FINAL BEACON**. They then hold their button to fire the beacon.
5. **Overrides:** if a team's hardware fails, open its briefing and use **Mark complete (instructor override)**, or click a progress segment. Both ask for confirmation.

### Participants (Teams)
1. Open the dashboard → **JOIN EXISTING MISSION** → enter names and the 4-digit code → choose your team.
2. In the briefing, **copy your sketch settings** into the mission sketch and upload it.
3. **Close Arduino IDE's Serial Monitor/Plotter**, then click **🔌 ESTABLISH SERIAL LINK** and choose your board. Only one app can use the USB port at a time.
4. Mission reports from the board appear automatically. If the HOST_ID or TEAM_KEY is wrong, the dashboard says exactly what to fix.

---

## Step 7: Data Export (for Research)

1. Click the **GLOBAL SYNC** panel to open **Live Intel**.
2. Click **📥 EXPORT CSV** (instructor only) to download `beacon_session_XXXX_<date>.csv`. Each row has a timestamp, team key and name, mission number, and one column per telemetry key (`DIST`, `TEMP`, `HUM`, …).

---

## Wiring Reference (canonical boot-safe pin map)

This table matches `hardware.pinMap` and `hardware.wireColors` in [`missions.json`](../missions.json), which is the single source of truth. Power is always **red (3V3)** and **black (GND)**. For step-by-step wiring per mission, use the [Mission Guide](../guide/).

| Component | NodeMCU Pin | Wire colour | Missions | Notes |
|---|---|---|---|---|
| Red LED | D1 | Brown | 1, 2, 3, 4, 6, 7 | via 220Ω resistor |
| Green LED | D2 | Orange | 1, 2, 7 | via 220Ω resistor |
| Push Button | D3 | Yellow | 2, 7 | to GND; internal pull-up |
| DHT22 / DHT11 data | D4 | Green | 6, 7 | power at 3.3V |
| Buzzer | D5 | Blue | 3, 7 | PWM-capable, for `tone()` |
| IR Obstacle Sensor | D6 | Violet | 4, 7 | reads LOW when an object is detected |
| HC-SR04 Trig | D7 | Grey | 5, 7 | |
| HC-SR04 Echo | D8 | White | 5, 7 | voltage divider if the sensor runs at 5V |
| Analog in | A0 | White + tape tag | bonus | |

**Why these pins:** D0 (GPIO16) can't use `INPUT_PULLUP`, so it's not used for the button. A buzzer on D3 (GPIO0) can stop the board from booting, so the buzzer is on D5.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| Dashboard shows "ONE MORE STEP" | It was opened as a file. Serve it (Step 2). |
| "Could not open the board" | Close Arduino IDE's Serial Monitor/Plotter, re-plug, try again. Install the CP2102 or CH340 USB driver if no port appears. |
| "Board is set to HOST_ID …" | The sketch's `HOST_ID` doesn't match the projector. Copy it from the briefing and re-upload. |
| "Unknown TEAM_KEY …" | Copy the exact key from the briefing (capitals and underscores, e.g. `AGNI_ARCHERS`). |
| Board prints `CLOUD: OFF` in Mission 6/7 | Add the two `#define` lines **above** `#include <TheLastBeacon.h>`. |
| `UPLINK FAILED` | Check the WiFi name and password. ESP8266 only joins 2.4 GHz networks. |
| Mission 7 never fires | The instructor must press **AUTHORIZE FINAL BEACON** for the team, and the team must hold the button while the IR sensor is clear. |
| "Could not save teams" when starting | Run `supabase/schema.sql` again (it adds the new columns). |
