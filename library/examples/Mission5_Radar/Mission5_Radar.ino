#include <TheLastBeacon.h>

/*
 * MISSION 5: THE RADAR  (Drone Docking)
 * Objective: Measure the drone's distance with the ultrasonic sensor, stream it,
 *            and confirm a safe dock under the threshold.
 * Concepts:  pulseIn, speed of sound, distance = duration * 0.034 / 2
 *
 * --- WIRING ---
 * HC-SR04 Trig : D7
 * HC-SR04 Echo : D8   (use a voltage divider if the sensor is powered at 5V)
 * --------------
 */

// ---- FILL THESE IN (both are shown on your Team Console) ----
const char* HOST_ID  = "0000";           // 4-digit code on the projector
const char* TEAM_KEY = "YOUR_TEAM_KEY";  // e.g. VAJRA_VANGUARD

const float DOCK_DISTANCE_CM = 10.0;     // drone counts as docked below this

BeaconAria aria(TEAM_KEY, HOST_ID);
bool docked = false;

void setup() {
  aria.begin();
  pinMode(D7, OUTPUT); // Trig
  pinMode(D8, INPUT);  // Echo
  aria.log("Radar array online. Awaiting drone approach...");
}

void loop() {
  aria.run();

  // MISSION LOGIC: send a 10us ping and time the echo
  digitalWrite(D7, LOW);
  delayMicroseconds(2);
  digitalWrite(D7, HIGH);
  delayMicroseconds(10);
  digitalWrite(D7, LOW);

  long duration = pulseIn(D8, HIGH, 30000); // 30 ms timeout (~5 m) so loop() never stalls
  float distance = duration * 0.034 / 2;    // cm

  if (duration > 0 && distance < 400) {
    aria.sendTelemetry("DIST", distance, 5); // live reading for the dashboard

    if (distance < DOCK_DISTANCE_CM && !docked) {
      docked = true;
      aria.log("DRONE DOCKING INITIATED. RADAR LOCK CONFIRMED.");
    }
  }

  if (docked) aria.syncMission(5);
  delay(500); // radar scan rate
}
