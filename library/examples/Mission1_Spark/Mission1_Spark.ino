#include <TheLastBeacon.h>

/*
 * MISSION 1: THE SPARK  (Power Core Awakening)
 * Objective: Blink the Red and Green status LEDs in a steady, alternating rhythm.
 * Concepts:  GPIO, pinMode, digitalWrite, delay
 *
 * --- WIRING ---
 * Red LED   (+220 ohm) : D1
 * Green LED (+220 ohm) : D2
 * --------------
 */

// ---- FILL THESE IN (both are shown on your Team Console) ----
const char* HOST_ID  = "0000";           // 4-digit code on the projector
const char* TEAM_KEY = "YOUR_TEAM_KEY";  // e.g. VAJRA_VANGUARD

BeaconAria aria(TEAM_KEY, HOST_ID);

void setup() {
  aria.begin();
  pinMode(D1, OUTPUT);
  pinMode(D2, OUTPUT);
  aria.log("Core temperature critical. Awaiting spark...");
}

void loop() {
  aria.run();

  // MISSION LOGIC: alternate the two status lights
  digitalWrite(D1, HIGH);
  digitalWrite(D2, LOW);
  delay(400);
  digitalWrite(D1, LOW);
  digitalWrite(D2, HIGH);
  delay(400);

  // AUTO-SYNC: report Mission 1 (keep the board plugged in; the dashboard listens over USB)
  aria.syncMission(1);
}
