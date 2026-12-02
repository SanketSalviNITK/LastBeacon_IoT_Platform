# The Last Beacon: A Gamified IoT Workshop Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Arduino Library](https://img.shields.io/badge/Arduino-BeaconAria_Library-blue?logo=arduino)](https://github.com/SanketSalviNITK/Beacon_ARIA)
[![Platform](https://img.shields.io/badge/Platform-ESP8266%20%7C%20ESP32-orange)](https://www.arduino.cc/)
[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.20254056.svg)](https://doi.org/10.5281/zenodo.20254056)

> **Replication package for:** *The Last Beacon: Narrative, Dependency-Chained Gamification with Hardware-Attested Progress for Hands-On IoT Education.*

---

## Abstract

This repository contains the complete implementation of **The Last Beacon** — a gamified, narrative-driven IoT workshop platform designed for classroom deployment. The system comprises a 7-mission progressive curriculum (plus an optional bonus side-quest), a custom Arduino abstraction library (BeaconAria), and a real-time 3D facilitator dashboard. The platform uses a hybrid communication architecture — USB Serial token handshaking for early missions (1-5) and WiFi-based cloud synchronization via Supabase for advanced missions (6-7) — enabling graceful degradation in low-connectivity classroom environments.

**Authors:** Sanket Salvi (MIT-WPU, Pune, India); Geetha V (NIT Karnataka, India); Varadraj Gurupur (University of Central Florida, USA); Lalit Garg (University of Malta, Malta).
**Corresponding author:** Sanket Salvi — sanket.salvi@mitwpu.edu.in | **GitHub:** [SanketSalviNITK](https://github.com/SanketSalviNITK)

---

## Repository Structure

```
LastBeacon_IoT_Platform/
├── missions.json      <- Canonical mission contract (single source of truth)
├── library/           <- BeaconAria Arduino library (src + examples = the 7 missions + bonus)
├── dashboard/         <- Real-time 3D facilitator dashboard (includes an offline Demo mode)
├── guide/             <- Step-by-step Mission Guide (bench board -> island board), generated from missions.json
├── supabase/          <- Database schema (schema.sql, safe to re-run)
├── tests/             <- Dashboard smoke test (Playwright, runs in Demo mode)
├── instruments/       <- Evaluation instruments
├── docs/              <- Replication & setup guide
├── figures/           <- Architecture figures, UI screenshots, hardware photos
├── data/              <- Session data schema template
├── CITATION.cff       <- Machine-readable citation
└── LICENSE            <- MIT License
```

---

## Quick Start

### 1. Try it in two minutes (no hardware, no cloud)
```bash
python3 -m http.server 8000
```
Open **http://localhost:8000/dashboard/** in Chrome or Edge and click **Try demo mode**.

### 2. Run a real workshop
1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in its SQL Editor.
2. Serve the dashboard as above (or from any static host) and paste the Supabase URL and anon key on its start screen, or put them in `dashboard/config.js` (see `config.example.js`).
3. Install the **BeaconAria** library from this repo's `library/` folder (ZIP install) and open `File → Examples → BeaconAria`.

Prerequisites: Arduino IDE 2.x, NodeMCU ESP8266, a free Supabase account, Chrome or Edge.
See [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md) for complete step-by-step instructions, the wiring map and troubleshooting.

### 3. Build the island, mission by mission
Open **http://localhost:8000/guide/** for the Mission Guide. Each team proves every mission on a *bench* board, then copies the wiring (same pins, same colour-coded wires) onto its *island* board with the power off. After Mission 6 the island is switched on for the first time and runs the preloaded **Island OS** firmware (`library/examples/IslandOS`).

---

## Archive

Permanently archived on Zenodo:
**DOI: [10.5281/zenodo.20254056](https://doi.org/10.5281/zenodo.20254056)**

---

## License

MIT License — see [LICENSE](LICENSE) for details.
