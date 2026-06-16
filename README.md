# The Last Beacon: A Gamified IoT Workshop Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Arduino Library](https://img.shields.io/badge/Arduino-BeaconAria_Library-blue?logo=arduino)](https://github.com/SanketSalviNITK/Beacon_ARIA)
[![Platform](https://img.shields.io/badge/Platform-ESP8266%20%7C%20ESP32-orange)](https://www.arduino.cc/)
[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.20254056.svg)](https://doi.org/10.5281/zenodo.20254056)

> **Replication package for:** *The Last Beacon: Narrative, Dependency-Chained Gamification with Hardware-Attested Progress for Hands-On IoT Education.*

---

## Abstract

This repository contains the complete implementation of **The Last Beacon** — a gamified, narrative-driven IoT workshop platform designed for classroom deployment. The system comprises a 7-mission progressive curriculum, a custom Arduino abstraction library (BeaconAria), and a real-time 3D facilitator dashboard. The platform uses a hybrid communication architecture — USB Serial token handshaking for early missions (1-5) and WiFi-based cloud synchronization via Supabase for advanced missions (6-7) — enabling graceful degradation in low-connectivity classroom environments.

**Authors:** Sanket Salvi (MIT-WPU, Pune, India); Geetha V (NIT Karnataka, India); Varadraj Gurupur (University of Central Florida, USA); Lalit Garg (University of Malta, Malta).
**Corresponding author:** Sanket Salvi — sanket.salvi@mitwpu.edu.in | **GitHub:** [SanketSalviNITK](https://github.com/SanketSalviNITK)

---

## Repository Structure

```
LastBeacon_IoT_Platform/
├── missions.json      <- Canonical mission contract (single source of truth)
├── library/           <- BeaconAria Arduino library (src + examples = the 7 missions + bonus)
├── dashboard/         <- Real-time 3D facilitator dashboard
├── instruments/       <- Evaluation instruments
├── docs/              <- Replication & setup guide
├── figures/           <- Architecture figures, UI screenshots, hardware photos
├── data/              <- Session data schema template
├── CITATION.cff       <- Machine-readable citation
└── LICENSE            <- MIT License
```

---

## Quick Start

### Prerequisites
- Arduino IDE 2.x, NodeMCU ESP8266, free Supabase account, Chrome browser
- See [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md) for complete step-by-step instructions

### Configure Dashboard
Open dashboard/app.js and set lines 14-15:
```js
const SUPABASE_URL = "https://your-project-id.supabase.co";
const SUPABASE_ANON_KEY = "your-anon-public-key";
```

### Install Library
Search **BeaconAria** in Arduino IDE Library Manager, or install from:
https://github.com/SanketSalviNITK/Beacon_ARIA

--

## Archive

Permanently archived on Zenodo:
**DOI: [10.5281/zenodo.20254057](https://doi.org/10.5281/zenodo.20254057)**

---

## License

MIT License — see [LICENSE](LICENSE) for details.
