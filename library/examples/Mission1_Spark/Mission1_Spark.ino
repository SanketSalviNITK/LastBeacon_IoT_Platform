#include <TheLastBeacon.h>

/*
 * MISSION 1: THE SPARK
 * Objective: Initialize the emergency beacon's status lights.
 * 
 * --- WIRING ---
 * LED Red: D1
 * --------------
 */

// REPLACE WITH YOUR DETAILS FROM THE DASHBOARD
const char* HOST_ID = "0000"; 
const char* TEAM_KEY = "ALPHA_NODE";

BeaconAria aria(TEAM_KEY, HOST_ID);

void setup() {
  aria.begin();
  pinMode(D1, OUTPUT);
  
  aria.log("Core temperature critical. Awaiting spark...");
}

void loop() {
  aria.run();

  // MISSION LOGIC: A rhythmic blink signaling for help
  digitalWrite(D1, HIGH);
  delay(200);
  digitalWrite(D1, LOW);
  delay(200);

  // AUTO-SYNC: Tell the dashboard Mission 1 is active
  aria.syncMission(1);
  
  delay(1000); // Wait between sync pulses
}
