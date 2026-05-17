# Academic Visual Assets: The Last Beacon

This document provides structured diagrams for publication, revised to accurately represent the **Hybrid Local-Cloud architecture** of the workshop.

> [!TIP]
> **Publication Tip**: When exporting these for a journal (SoftwareX, IEEE, etc.), use the **Mermaid Live Editor** to export as **SVG** or **PDF**. These vector formats ensure zero pixelation at any zoom level, which is a key requirement for high-impact journals.

## 1. System Architecture Diagram
This diagram illustrates the hybrid "Local USB Serial" (Missions 1-5) and "Blynk IoT Cloud" (Missions 6-7) paths.

```mermaid
graph TD
    subgraph "Physical Layer (Edge Node)"
        H1[NodeMCU / ESP8266]
        Sensors[DHT22, Ultrasonic, IR, Buzzer, LEDs]
        H1 --- Sensors
    end

    subgraph "Hybrid Communication Layer"
        H1 -- "Missions 1-5: USB Debug" --> Serial[Web Serial API / USB]
        H1 -- "Missions 6-7: Wi-Fi MQTT" --> C1((Blynk IoT Cloud))
    end

    subgraph "Presentation & Persistence"
        Serial --> D1[3D Cyberpunk Dashboard]
        C1 -- "API / JSON" --> D1
        D1 -- "Supabase Sync" --> S1[(Supabase Database)]
        S1 -- "Real-time Update" --> Host[Host Dashboard]
    end

    style H1 fill:#2d3436,stroke:#00cec9,stroke-width:2px,color:#fff
    style C1 fill:#6c5ce7,stroke:#a29bfe,stroke-width:2px,color:#fff
    style D1 fill:#2d3436,stroke:#fdcb6e,stroke-width:2px,color:#fff
    style Serial fill:#ffeaa7,stroke:#fdcb6e,stroke-width:2px,color:#2d3436
    style S1 fill:#00b894,stroke:#55efc4,stroke-width:2px,color:#fff
    style Host fill:#e17055,stroke:#d63031,stroke-width:2px,color:#fff
```

---

## 2. Mission Workflow (Functional Sequence)
Shows the sequence of operations transitioning from local compilation and USB verification to wireless cloud sync.

```mermaid
sequenceDiagram
    participant Engineer as Participant (User)
    participant HW as Hardware (NodeMCU)
    participant DB as 3D Dashboard
    participant Cloud as Blynk Cloud
    participant Supabase as Supabase Database

    Note over Engineer, DB: Phase 1: Local Hardware & USB Diagnostics (Missions 1-5)
    Engineer->>HW: Upload Firmware (e.g. Blink LED)
    HW->>DB: Send Diagnostic String (via USB Web Serial)
    Note over DB: Dashboard verifies Serial signature<br/>OR performs Regex IDE validation
    DB->>Supabase: Log Progress (Missions 1-5 Completed)

    Note over Engineer, Cloud: Phase 2: Cloud Telemetry & Activation (Missions 6-7)
    Engineer->>HW: Upload IoT Firmware (WiFi + Blynk Library)
    HW->>Cloud: Publish Sensor Data (MQTT/WebSockets)
    Cloud->>DB: Telemetry Stream (Virtual Pins)
    DB->>Supabase: Update Team Score & Sync Leaderboard
```

---

## 3. Data Flow Model (DFD Level 0)
Details the data paths for local environmental telemetry and cloud telemetry.

```mermaid
graph LR
    subgraph "Missions 1-5 (Offline Validation)"
        E1((Environment)) --> S1[Sensors]
        S1 --> MCU1[NodeMCU]
        MCU1 -- "USB Serial" --> DB1[3D Dashboard]
    end

    subgraph "Missions 6-7 (Cloud Telemetry)"
        E2((Environment)) --> S2[Sensors]
        S2 --> MCU2[NodeMCU]
        MCU2 -- "Wi-Fi" --> BC[Blynk Cloud]
        BC -- "API Stream" --> DB2[3D Dashboard]
    end

    DB1 --> SE[Supabase DB]
    DB2 --> SE
    SE --> XP[XP / Badges / Leaderboard]

    style MCU1 fill:#ffeaa7,stroke:#333
    style MCU2 fill:#fab1a0,stroke:#333
    style XP fill:#00ff00,stroke:#333,stroke-width:2px
```

---

## 4. Hardware Pin Mapping (Academic Reference)

| Component | Pin (NodeMCU) | Mission | IoT Concept |
| :--- | :--- | :--- | :--- |
| **Power LED** | D4 (Built-in) | 1: The Spark | GPIO Output |
| **Override Button** | D1 | 2: Authentication | Pull-up Input |
| **Alarm Buzzer** | D2 | 3: Siren | PWM / Tone |
| **IR Sensor** | D5 | 4: Ghost Hunter | Boolean Logic |
| **Ultrasonic (Trig/Echo)**| D6 / D7 | 5: Radar | Pulse Timing |
| **DHT22 Data** | D8 | 6: Life Support | 1-Wire Protocol |

---

## 5. Recommended Export Strategy for Publication

1.  **Format**: Use **SVG** for the main manuscript (LaTeX handles these well via `svg` package).
2.  **Color Profile**: Journals often require **CMYK**. If using Mermaid, export to PNG/TIFF at **300 DPI** minimum if vector is not allowed.
3.  **Labels**: Use **Sans-Serif** (Helvetica/Arial) for clarity.
4.  **Tool Recommendation**: For complex architectural diagrams that require specific IEEE/ACM symbols, I highly recommend using **Lucidchart** or **Draw.io** with the "Cisco" or "AWS" icon sets for networking components.
