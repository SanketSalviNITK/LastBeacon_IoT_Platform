# The Last Beacon: Platform Roadmap

Goal: make The Last Beacon a professional yet fun platform that facilitators trust and students find easy to use.

## Target experience

| Surface | Who | Purpose |
|---|---|---|
| **Mission Control** (projector) | Room | Cinematic 3D station that comes alive as subsystems are restored, leaderboard rail, event ticker, large join code with a QR code. Read-only and readable from the back row. |
| **Team Console** (student laptop) | Team | One-click "connect board", mission stepper, interactive wiring diagram, copyable starter code, tiered hints, live serial monitor, board health check. |
| **Facilitator Console** (instructor) | Instructor | Team health (last seen, link type, minutes stuck), authorize, override with a reason, undo, reset, pause, broadcast, timer. Real instructor login. |
| **BeaconAria v2** (Arduino) | Students | Pair the board with the Team Console over USB, so sketches contain only mission logic and no credentials. |

---

## Phase 0: Make it trustworthy ✅ (BeaconAria 1.2.0)

- [x] Cloud `#define`s now reach the library (they were silently ignored before; verified by inspecting the compiled binary)
- [x] Mission 7 double-key uses a real `teams.authorized` flag instead of `progress = 77`
- [x] Dashboard listens to device inserts *and* updates; rejects out-of-range progress
- [x] Exact team keys (`VAJRA_VANGUARD`) shown in every briefing with a **Copy** button; no fuzzy matching
- [x] Teams saved to the database; joining no longer needs the host tab; **Resume session** after a host refresh
- [x] `ADM` keyboard backdoor removed; instructor powers belong to the host, with confirmations
- [x] Supabase keys moved out of the source into `config.js` (git-ignored) or an on-screen setup panel
- [x] HTML escaping for data from the database
- [x] Roadmap generated from `missions.json` (old Shield/Climate/Uplink names gone)
- [x] Clear message when opened from `file://`
- [x] Clear fix-it messages for wrong HOST_ID, unknown TEAM_KEY and a busy serial port
- [x] Real CSV export (one column per telemetry key)
- [x] A.R.I.A. voice queue (no pile-ups) and a mute button
- [x] **Demo mode** with simulated teams, for rehearsals, screenshots and tests
- [x] Library: once-per-mission cloud writes, Wi-Fi timeout, serial telemetry token, JSON escaping, consistent HTTPS on ESP8266/ESP32, `http.end()` leak fixed, `depends=`
- [x] Sketches: Mission 1 alternates LEDs, Mission 2 needs a sustained hold, Mission 5 streams `DIST`, Mission 6 uses `HUM`, Mission 7 checks every subsystem
- [x] `supabase/schema.sql` (fresh install + in-place upgrade), setup guide rewrite, troubleshooting table
- [x] Automated checks: all 8 sketches compile for NodeMCU; Playwright smoke test of the dashboard

**Still open from Phase 0:** rotate the Supabase key that was previously committed in `dashboard/app.js` (it remains in git history); publish 1.2.0 to the Beacon_ARIA registry repo.

## Phase 1: Backend v2

- Sessions with 6-character join codes and an instructor login (Supabase Auth)
- Row Level Security on every table; writes go through server functions: `claim_team`, `report_mission` (only progress + 1), `authorize_beacon`, `override` (instructor role, logged reason)
- Append-only `events` table as the source of truth (rebuilds state; feeds research export and replay)
- Evidence-based completion: each mission in `missions.json` declares the evidence it needs and the server checks it (e.g. Mission 5 needs a stream of `DIST` readings that varies)

## Phase 2: BeaconAria v2.0 (Arduino registry)

- USB pairing: the Team Console sends HOST_ID, TEAM_KEY and Wi-Fi to the board, which stores them in flash
- `aria.run()` heartbeat, command handling and authorization polling
- New examples: `Mission0_Diagnostics` (hardware self-test), starter version of each mission (with `// TODO`s) alongside the full solution
- Optional Wokwi simulator files for each mission
- CI: `arduino-cli compile` for ESP8266 and ESP32, `arduino-lint`, before registry releases

## Phase 3: UI/UX redesign

- Design system: Orbitron only for headings and numbers, readable body font, sentence case, WCAG AA contrast, shared tokens and components, reduced-motion support
- Mission Control: unobstructed scene; team nodes orbit at a radius that scales with team count, names on hover or numbered pins (30 teams stay readable); tower gains each subsystem as the room progresses
- Team Console: wiring diagrams generated from `pinMap`, board/driver/port helper, per-mission success checks
- Facilitator Console: sortable team table, "stuck > 10 min" alert, bulk actions
- Vite build, GitHub Pages hosting

## Phase 4: Fun layer

- A.R.I.A.'s arc: glitchy text and audio that clear up as subsystems come back; `ariaLine` spoken on completion
- Achievements (First Spark, Speedrunner, No-Hints, Helping Hand, Industrial Bridge)
- Facilitator-triggered sector events (e.g. a storm cuts Wi-Fi → teams fall back to serial)
- Group climax: the room's beacon fires when a set share of teams finish
- Debrief quizzes per mission from a question bank in `missions.json`
- Verifiable certificates (unique ID, QR code, mission times)

## Phase 5: Research tooling

- CSV export that fills in `data/session_results_template.csv` from events
- Anonymisation option and consent note
- Session replay timeline for paper figures

## Phase 6: Content and docs

- Import the slide deck, campaign guide and certificate from IoT_Workshop, relabelled to the current missions
- Facilitator Runbook (one page) and printable Student Quick Card
- Redraw architecture figures without Blynk
- Release BeaconAria to the registry; point IoT_Workshop's README here
