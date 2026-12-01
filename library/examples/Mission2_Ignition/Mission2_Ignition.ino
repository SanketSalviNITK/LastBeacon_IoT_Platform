#include <TheLastBeacon.h>

/*
 * MISSION 2: IGNITION  (Engineer Authentication)
 * Objective: Hold the ignition button for a sustained press to prove a human is present.
 * Concepts:  digitalRead, INPUT_PULLUP, debounce, millis
 *
 * --- WIRING ---
 * Push Button : D3 -> GND   (uses the internal pull-up; reads LOW when pressed)
 * Red LED     : D1          (lit while the button is held)
 * Green LED   : D2          (lit once identity is confirmed)
 * --------------
 */

// ---- FILL THESE IN (both are shown on your Team Console) ----
const char* HOST_ID  = "0000";           // 4-digit code on the projector
const char* TEAM_KEY = "YOUR_TEAM_KEY";  // e.g. VAJRA_VANGUARD

const unsigned long HOLD_MS = 1500;      // how long the button must be held

BeaconAria aria(TEAM_KEY, HOST_ID);
unsigned long pressStart = 0;
bool verified = false;

void setup() {
  aria.begin();
  pinMode(D3, INPUT_PULLUP); // The ignition switch
  pinMode(D1, OUTPUT);
  pinMode(D2, OUTPUT);
  aria.log("Identity verification required. Hold the physical override switch.");
}

void loop() {
  aria.run();

  bool pressed = (digitalRead(D3) == LOW);

  if (pressed) {
    if (pressStart == 0) pressStart = millis();   // press just started
    digitalWrite(D1, HIGH);
    if (!verified && millis() - pressStart >= HOLD_MS) {
      verified = true;
      aria.log("IDENTITY VERIFIED: BEACON ENGINEER ONLINE.");
    }
  } else {
    pressStart = 0;                               // released: reset the timer
    digitalWrite(D1, LOW);
  }

  digitalWrite(D2, verified ? HIGH : LOW);

  // AUTO-SYNC: once verified, keep reporting Mission 2
  if (verified) {
    aria.syncMission(2);
    delay(1000);
  }
  delay(20); // simple debounce
}
