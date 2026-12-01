// ---- CLOUD SETUP (from your facilitator) - must come BEFORE the #include ----
#define BEACON_SUPABASE_URL "https://your-project-id.supabase.co"
#define BEACON_SUPABASE_KEY "your-anon-public-key"

#include <TheLastBeacon.h>
#include <DHT.h>

/*
 * MISSION 7: THE BEACON  (Final Integration and Double-Key Handshake)
 * Objective: Verify every subsystem, then fire the beacon only while BOTH keys are active:
 *            your hand on the local button AND the commander's AUTHORIZE on the dashboard.
 * Concepts:  integration, state checks, remote authorization
 *
 * --- WIRING (canonical boot-safe pin map) ---
 * Red LED D1 | Green LED D2 | Button D3 | DHT D4 | Buzzer D5 | IR D6 | Trig D7 | Echo D8
 * --------------------------------------------
 *
 * HOW TO FIRE: ask your instructor to press "AUTHORIZE FINAL BEACON" for your team,
 * then press and hold the button while the perimeter (IR) is clear.
 */

// ---- FILL THESE IN ----
const char* WIFI_SSID = "YourWiFiName";      // 2.4 GHz network
const char* WIFI_PASS = "YourWiFiPassword";
const char* HOST_ID   = "0000";              // 4-digit code on the projector
const char* TEAM_KEY  = "YOUR_TEAM_KEY";     // e.g. VAJRA_VANGUARD

BeaconAria aria(TEAM_KEY, HOST_ID);
DHT dht(D4, DHT22);  // change to DHT11 if needed

float readDistanceCm() {
  digitalWrite(D7, LOW);  delayMicroseconds(2);
  digitalWrite(D7, HIGH); delayMicroseconds(10);
  digitalWrite(D7, LOW);
  long duration = pulseIn(D8, HIGH, 30000);
  return duration > 0 ? duration * 0.034 / 2 : -1;
}

void victorySequence() {
  for (int i = 0; i < 10; i++) {
    digitalWrite(D1, HIGH); digitalWrite(D2, LOW);
    tone(D5, 1000 + (i * 100));
    delay(100);
    digitalWrite(D1, LOW); digitalWrite(D2, HIGH);
    noTone(D5);
    delay(100);
  }
  digitalWrite(D2, HIGH);
}

void setup() {
  aria.begin();
  aria.connectWiFi(WIFI_SSID, WIFI_PASS);
  dht.begin();
  pinMode(D1, OUTPUT);       // Red LED
  pinMode(D2, OUTPUT);       // Green LED
  pinMode(D3, INPUT_PULLUP); // Button
  pinMode(D5, OUTPUT);       // Buzzer
  pinMode(D6, INPUT);        // IR (LOW = object detected)
  pinMode(D7, OUTPUT);       // Trig
  pinMode(D8, INPUT);        // Echo
  aria.log("Final sequence armed. Hold the ignition button to begin checks.");
}

void loop() {
  aria.run();

  if (digitalRead(D3) != LOW) { delay(100); return; }      // KEY 1: hand on the button
  aria.log("STAGE 1: IGNITION MANUAL OVERRIDE DETECTED.");

  if (digitalRead(D6) == LOW) {                             // perimeter must be clear
    aria.log("STAGE 2 FAILED: object in the perimeter. Clear the IR sensor.");
    tone(D5, 300, 200);
    delay(1000);
    return;
  }
  aria.log("STAGE 2: PERIMETER SECURE.");

  float d = readDistanceCm();
  if (d < 0) {
    aria.log("STAGE 3 FAILED: radar not responding. Check Trig/Echo wiring.");
    delay(1000);
    return;
  }
  aria.log("STAGE 3: RADAR ONLINE (" + String(d, 1) + " cm).");

  float t = dht.readTemperature();
  if (isnan(t) || t >= 40) {
    aria.log("STAGE 4 FAILED: life support reading invalid or too hot.");
    delay(1000);
    return;
  }
  aria.log("STAGE 4: THERMAL CORE STABLE.");

  aria.log("STAGE 5: AWAITING COMMANDER AUTHORIZATION...");
  digitalWrite(D1, HIGH);
  if (aria.isMissionAuthorized(7)) {                        // KEY 2: instructor authorization
    aria.log("FINAL BEACON AUTHORIZED. TRANSMITTING...");
    victorySequence();
    aria.syncMission(7);
    aria.log("MISSION ACCOMPLISHED. THE DARK HAS RETREATED.");
    while (true) { aria.syncMission(7); delay(3000); }      // keep reporting for late listeners
  }
  digitalWrite(D1, LOW);
  delay(1500); // poll the dashboard at a polite rate
}
