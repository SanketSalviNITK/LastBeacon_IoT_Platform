#include <TheLastBeacon.h>

/*
 * MISSION 2: MANUAL IGNITION
 * Objective: Use the physical ignition button to verify your presence.
 * 
 * --- WIRING ---
 * Button: D0 (Using internal Pull-up)
 * LED Red: D1
 * --------------
 */

const char* HOST_ID = "0000"; 
const char* TEAM_KEY = "ALPHA_NODE";

BeaconAria aria(TEAM_KEY, HOST_ID);

void setup() {
  aria.begin();
  pinMode(D0, INPUT_PULLUP); // The ignition switch
  pinMode(D1, OUTPUT);       // Feedback LED
  
  aria.log("Identity verification required. Press the physical override switch.");
}

void loop() {
  aria.run();

  // MISSION LOGIC: Only sync if the button is held down
  if (digitalRead(D0) == LOW) {
    digitalWrite(D1, HIGH);
    aria.log("IDENTITY VERIFIED: BEACON ENGINEER ONLINE.");
    
    // AUTO-SYNC: Sync Mission 2
    aria.syncMission(2);
    
    delay(2000); // Debounce and hold status
  } else {
    digitalWrite(D1, LOW);
  }
}
