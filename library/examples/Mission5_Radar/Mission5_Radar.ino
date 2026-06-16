#include <TheLastBeacon.h>

/*
 * MISSION 5: RADAR CALIBRATION
 * Objective: Guide the rescue drone to the docking bay using ultrasonic radar.
 * 
 * --- WIRING ---
 * Trig Pin: D7
 * Echo Pin: D8
 * --------------
 */

const char* HOST_ID = "0000"; 
const char* TEAM_KEY = "ALPHA_NODE";

BeaconAria aria(TEAM_KEY, HOST_ID);

void setup() {
  aria.begin();
  pinMode(D7, OUTPUT); // Trig
  pinMode(D8, INPUT);  // Echo
  
  aria.log("Radar array online. Awaiting drone approach...");
}

void loop() {
  aria.run();

  // MISSION LOGIC: Calculate distance using pulse timing
  long duration, distance;
  
  digitalWrite(D7, LOW);
  delayMicroseconds(2);
  digitalWrite(D7, HIGH);
  delayMicroseconds(10);
  digitalWrite(D7, LOW);
  
  duration = pulseIn(D8, HIGH);
  distance = (duration / 2) / 29.1; // Convert to cm

  // Verify distance and log
  if (distance > 0 && distance < 200) {
      Serial.print("> RADAR SCAN: ");
      Serial.print(distance);
      Serial.println(" cm");
      
      // AUTO-SYNC: Sync Mission 5 if drone is within 10cm (Docked)
      if (distance < 10) {
          aria.log("DRONE DOCKING INITIATED. RADAR LOCK CONFIRMED.");
          aria.syncMission(5);
          delay(2000);
      }
  }

  delay(500); // Radar scan frequency
}
