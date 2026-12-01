#include <TheLastBeacon.h>

/*
 * MISSION 3: SIREN PROTOCOL
 * Objective: Activate the warning sirens to drive back the shadows.
 * 
 * --- WIRING ---
 * Buzzer: D5
 * LED Red: D1
 * --------------
 */

// ---- FILL THESE IN (both are shown on your Team Console) ----
const char* HOST_ID  = "0000";           // 4-digit code on the projector
const char* TEAM_KEY = "YOUR_TEAM_KEY";  // e.g. VAJRA_VANGUARD

BeaconAria aria(TEAM_KEY, HOST_ID);

void setup() {
  aria.begin();
  pinMode(D5, OUTPUT); // The siren (buzzer)
  pinMode(D1, OUTPUT); // Visual alarm
  
  aria.log("Perimeter compromised. Activating Siren Protocol...");
}

void loop() {
  aria.run();

  // MISSION LOGIC: Generate a rhythmic alarm siren
  for (int hz = 500; hz < 1000; hz += 10) {
    tone(D5, hz);
    digitalWrite(D1, HIGH);
    delay(5);
  }
  
  for (int hz = 1000; hz > 500; hz -= 10) {
    tone(D5, hz);
    digitalWrite(D1, LOW);
    delay(5);
  }

  noTone(D5); // Silence
  
  // AUTO-SYNC: Sync Mission 3
  aria.syncMission(3);
  
  aria.log("DEFENSE GRID ACTIVE. INTRUDERS RETREATING.");
  delay(3000); // Wait before next alarm cycle
}
