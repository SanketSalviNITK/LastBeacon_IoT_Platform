#include <TheLastBeacon.h>

/*
 * MISSION 4: THE TRACE
 * Objective: Use the proximity sensors to detect intruders in Sector 7.
 * 
 * --- WIRING ---
 * IR Sensor: D6
 * LED Red: D1
 * --------------
 */

// ---- FILL THESE IN (both are shown on your Team Console) ----
const char* HOST_ID  = "0000";           // 4-digit code on the projector
const char* TEAM_KEY = "YOUR_TEAM_KEY";  // e.g. VAJRA_VANGUARD

BeaconAria aria(TEAM_KEY, HOST_ID);

void setup() {
  aria.begin();
  pinMode(D6, INPUT); // IR Proximity Sensor
  pinMode(D1, OUTPUT); // Alarm LED
  
  aria.log("Motion tracking online. Monitoring Sector 7 for signatures...");
}

void loop() {
  aria.run();

  // MISSION LOGIC: Detect objects via infrared
  bool intruderDetected = (digitalRead(D6) == LOW); // Usually IR sensors pull LOW on detection

  if (intruderDetected) {
    digitalWrite(D1, HIGH);
    aria.log("CRITICAL: MOVEMENT DETECTED IN SECTOR 7!");
    
    // AUTO-SYNC: Sync Mission 4
    aria.syncMission(4);
    
    delay(1000); // Alert duration
  } else {
    digitalWrite(D1, LOW);
  }
}
