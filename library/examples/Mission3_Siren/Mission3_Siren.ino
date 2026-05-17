#include <TheLastBeacon.h>

/*
 * MISSION 3: SIREN PROTOCOL
 * Objective: Activate the warning sirens to drive back the shadows.
 * 
 * --- WIRING ---
 * Buzzer: D2
 * LED Red: D1
 * --------------
 */

const char* HOST_ID = "0000"; 
const char* TEAM_KEY = "ALPHA_NODE";

BeaconAria aria(TEAM_KEY, HOST_ID);

void setup() {
  aria.begin();
  pinMode(D2, OUTPUT); // The siren (buzzer)
  pinMode(D1, OUTPUT); // Visual alarm
  
  aria.log("Perimeter compromised. Activating Siren Protocol...");
}

void loop() {
  aria.run();

  // MISSION LOGIC: Generate a rhythmic alarm siren
  for (int hz = 500; hz < 1000; hz += 10) {
    tone(D2, hz);
    digitalWrite(D1, HIGH);
    delay(5);
  }
  
  for (int hz = 1000; hz > 500; hz -= 10) {
    tone(D2, hz);
    digitalWrite(D1, LOW);
    delay(5);
  }

  noTone(D2); // Silence
  
  // AUTO-SYNC: Sync Mission 3
  aria.syncMission(3);
  
  aria.log("DEFENSE GRID ACTIVE. INTRUDERS RETREATING.");
  delay(3000); // Wait before next alarm cycle
}
