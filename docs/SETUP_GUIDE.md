# Complete Setup & Replication Guide

**Platform:** The Last Beacon IoT Workshop
**Author:** Dr. Sanket Salvi, MIT-WPU Pune

This guide enables any instructor to fully replicate the workshop environment described in the paper.

---

## System Requirements

| Component | Requirement |
|---|---|
| OS | Windows / macOS / Linux |
| Browser | Chrome or Edge (required for Web Serial API) |
| Arduino IDE | Version 2.x |
| Node.js | Not required (dashboard is vanilla HTML/JS) |
| Internet | Required for Supabase cloud features |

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
| Micro-USB Cable | 1 | ₹80 |
| **Total per kit** | | **~₹775 (~USD 9.30)** |

---

## Step 1: Supabase Database Setup

1. Create a free account at [supabase.com](https://supabase.com)
2. Click **New Project** — note your `Project URL` and `anon public` key from **Settings → API**
3. Go to **SQL Editor** and run:

```sql
-- Sessions table
CREATE TABLE sessions (
  host_id TEXT PRIMARY KEY,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Teams progress table
CREATE TABLE teams (
  team_key TEXT,
  session_id TEXT,
  progress INT DEFAULT 0,
  PRIMARY KEY (team_key, session_id)
);

-- Telemetry & sync log table
CREATE TABLE sync_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  team_key TEXT,
  session_id TEXT,
  mission_id INT,
  data_payload JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable real-time
ALTER PUBLICATION supabase_realtime ADD TABLE teams, sync_logs;
```

---

## Step 2: Configure the Dashboard

1. Open `dashboard/app.js`
2. Replace lines 14–15:
```javascript
const SUPABASE_URL = "https://YOUR-PROJECT-ID.supabase.co";
const SUPABASE_ANON_KEY = "YOUR-ANON-KEY";
```
3. Open `dashboard/index.html` in **Chrome or Edge**

---

## Step 3: Install Arduino Library

### Via Arduino Library Manager (Recommended)
1. Open Arduino IDE 2.x
2. Go to `Sketch → Include Library → Manage Libraries`
3. Search: **BeaconAria** → Install

### Via ZIP
1. Download from [github.com/SanketSalviNITK/Beacon_ARIA](https://github.com/SanketSalviNITK/Beacon_ARIA)
2. `Sketch → Include Library → Add .ZIP Library`

---

## Step 4: Configure the Library

In your Arduino sketch, add these lines **before** `#include <TheLastBeacon.h>`:
```cpp
#define BEACON_SUPABASE_URL "https://YOUR-PROJECT-ID.supabase.co"
#define BEACON_SUPABASE_KEY "YOUR-ANON-KEY"
#include <TheLastBeacon.h>
```

---

## Step 5: Running a Workshop Session

### Facilitator (Host)
1. Open `dashboard/index.html` in Chrome
2. Click **INITIATE GLOBAL SYNC (HOST)**
3. Click **GENERATE NEW HOST ID** → a 4-digit code appears (e.g., `5821`)
4. Share this code with all teams
5. Set team count → Click **START GLOBAL SYNC**

### Participants (Teams)
1. Open their mission sketch in Arduino IDE
2. Set `HOST_ID` to the 4-digit code from the facilitator
3. Set `TEAM_KEY` to their assigned team name
4. Upload to NodeMCU → Mission progress auto-syncs to dashboard

---

## Step 6: Data Export (for Research)

After the session:
1. Click the **GLOBAL SYNC** status bar → Opens Live Intel Panel
2. Click **📥 EXPORT** to download `beacon_session_XXXX_data.json`
3. This file contains all team mission timestamps and telemetry readings

---

## Wiring Reference

See `library/WIRING_GUIDE.md` for full pin diagrams.

| Component | NodeMCU Pin | Mission |
|---|---|---|
| Red/Green LED | D1, D2 | Mission 1 |
| Push Button | D0 | Mission 2 |
| Ultrasonic Trig/Echo | D6, D7 | Mission 3 |
| DHT22 Data | D8 | Mission 4 |
| IR Sensor | D5 | Mission 5 |
| Buzzer | D3 | Missions 3, 7 |
