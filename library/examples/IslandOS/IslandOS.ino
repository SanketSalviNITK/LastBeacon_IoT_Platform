// =============================================================================
// ISLAND OS: preloaded firmware for the ISLAND board (two-board workflow)
//
// The instructor flashes this onto each team's island board BEFORE the workshop.
// Teams then prove each mission on their BENCH board and copy the wiring onto
// the island with the power OFF. After Mission 6 they switch the island on for
// the first time: Island OS wakes every subsystem in mission order, tests it,
// and the island comes alive. Mission 7 (the double-key launch) runs here.
//
// Wiring: the canonical pin map + wire colours in missions.json
//   D1 brown  red LED     D2 orange green LED   D3 yellow button
//   D4 green  DHT22       D5 blue   buzzer      D6 violet IR sensor
//   D7 grey   US Trig     D8 white  US Echo     3V3 red / GND black
// =============================================================================

// ---- INSTRUCTOR: fill these in once per kit before flashing ----
#define BEACON_SUPABASE_URL "https://your-project-id.supabase.co"
#define BEACON_SUPABASE_KEY "your-anon-public-key"

#include <TheLastBeacon.h>
#include <DHT.h>

const char* WIFI_SSID = "YourWiFiName";       // 2.4 GHz classroom network
const char* WIFI_PASS = "YourWiFiPassword";
const char* HOST_ID   = "0000";               // create the session in advance and reuse it (dashboard: Resume)
const char* TEAM_KEY  = "YOUR_TEAM_KEY";      // e.g. VAJRA_VANGUARD; label the island with it

// ---- Pins (do not change: they match every mission sketch and the guide) ----
const uint8_t PIN_RED = D1, PIN_GREEN = D2, PIN_BUTTON = D3, PIN_DHT = D4;
const uint8_t PIN_BUZZER = D5, PIN_IR = D6, PIN_TRIG = D7, PIN_ECHO = D8;

BeaconAria aria(TEAM_KEY, HOST_ID);
DHT dht(PIN_DHT, DHT22);   // change to DHT11 if your kit has the blue DHT11

const char* SUBSYSTEM[] = { "", "Power core", "Airlock gate", "Defense ring", "Perimeter wall",
                            "Landing pad", "Eden dome", "Uplink" };
bool online[8];
int onlineCount = 0;

// ---------- helpers (each reports its state for the digital twin) ----------
bool ledR = false, ledG = false;
void setLeds(bool r, bool g) {
  if (r != ledR) { digitalWrite(PIN_RED, r); ledR = r; aria.reportState("LED_R", r); }
  if (g != ledG) { digitalWrite(PIN_GREEN, g); ledG = g; aria.reportState("LED_G", g); }
}

void beep(int hz, int ms) {
  aria.reportState("BUZZ", hz);
  tone(PIN_BUZZER, hz, ms);
  delay(ms);
  aria.reportState("BUZZ", 0);
}

float readDistanceCm() {
  digitalWrite(PIN_TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);
  long us = pulseIn(PIN_ECHO, HIGH, 30000);
  return us > 0 ? us * 0.034 / 2 : -1;
}

void bootStep(int n, bool pass, const char* hint) {
  online[n] = pass;
  if (pass) onlineCount++;
  Serial.printf("[ISLAND] %d/7 %-14s %s\n", n, SUBSYSTEM[n], pass ? "ONLINE" : "FAULT");
  aria.reportState("BOOT", pass ? n : -n);
  if (!pass) {
    aria.log(String("  -> ") + hint);
    for (int i = 0; i < n; i++) { setLeds(true, false); delay(120); setLeds(false, false); delay(120); }  // blink code = subsystem number
  }
  delay(500);
}

// ---------- boot: the eureka moment ----------
void bootSequence() {
  aria.log("A.R.I.A. ... d-dormant. Power detected. Beginning restoration sequence.");
  delay(800);

  for (int i = 0; i < 3; i++) { setLeds(true, false); delay(180); setLeds(false, true); delay(180); }
  setLeds(false, false);
  bootStep(1, true, "");   // LEDs cannot report themselves: if they did not blink, check brown (D1) / orange (D2)

  bootStep(2, digitalRead(PIN_BUTTON) == HIGH,
           "Button reads as pressed: check the yellow wire on D3 and use diagonally opposite legs.");

  for (int hz = 600; hz <= 1400; hz += 200) beep(hz, 70);
  bootStep(3, true, "");   // if you heard nothing: blue wire on D5, and use a passive buzzer

  bootStep(4, digitalRead(PIN_IR) == HIGH,
           "IR sensor sees an object: clear the corridor, or check the violet wire on D6.");

  float d = readDistanceCm();
  bootStep(5, d > 0,
           "No echo: check grey (D7 Trig) and white (D8 Echo), and that the sensor is the 3.3 V HC-SR04P.");

  float t = dht.readTemperature();
  if (isnan(t)) { delay(2000); t = dht.readTemperature(); }   // DHT needs ~2 s after power-up
  bootStep(6, !isnan(t),
           "No reading: check the green wire on D4 and the DHT type (DHT22 vs DHT11).");

  bool wifi = aria.connectWiFi(WIFI_SSID, WIFI_PASS, 15000);
  bootStep(7, wifi && aria.isCloudConfigured(),
           "Offline: the island still works; link it over USB so the dashboard can see it.");

  aria.reportState("ONLINE", onlineCount);
  aria.sendTelemetry("ISLAND_ONLINE", onlineCount);
  if (onlineCount == 7) {
    aria.log("ALL SUBSYSTEMS ONLINE. I... I can see the whole island. Welcome home, Engineers.");
    int melody[] = { 523, 659, 784, 1047 };
    for (int i = 0; i < 4; i++) { setLeds(i % 2 == 0, i % 2 == 1); beep(melody[i], 160); }
  } else {
    aria.log(String("ISLAND PARTLY ONLINE: ") + onlineCount + "/7. Fix the FAULT lines above, then press RESET.");
  }
  setLeds(false, true);
}

void setup() {
  aria.begin();
  pinMode(PIN_RED, OUTPUT);
  pinMode(PIN_GREEN, OUTPUT);
  pinMode(PIN_BUTTON, INPUT_PULLUP);
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_IR, INPUT);
  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  dht.begin();
  bootSequence();
}

// ---------- live island (non-blocking: every subsystem runs side by side) ----------
unsigned long tIR = 0, tDist = 0, tDht = 0, tCloud = 0, tAuth = 0, tBeacon = 0, tAlarm = 0;
bool intruder = false, button = false, beaconFired = false, waitingLogged = false;
float lastDist = -1, temp = NAN, hum = NAN;
unsigned long pressStart = 0;

void victorySequence() {
  aria.log("FINAL BEACON AUTHORIZED. TRANSMITTING...");
  for (int i = 0; i < 10; i++) { setLeds(i % 2 == 0, i % 2 == 1); beep(1000 + i * 100, 100); delay(60); }
  setLeds(false, true);
  aria.syncMission(7);
  aria.reportState("BEACON", 1);
  aria.log("ALL SYSTEMS SYNCHRONIZED. TRANSMITTING THE LAST BEACON. WE'RE GOING HOME.");
}

void loop() {
  aria.run();
  unsigned long now = millis();

  // Airlock button (state + Mission 7 key)
  bool pressed = digitalRead(PIN_BUTTON) == LOW;
  if (pressed != button) { button = pressed; aria.reportState("BTN", pressed); pressStart = pressed ? now : 0; }

  // Perimeter (IR, active-low): alarm on the siren and red light
  if (now - tIR >= 50) {
    tIR = now;
    bool seen = digitalRead(PIN_IR) == LOW;
    if (seen != intruder) {
      intruder = seen;
      aria.reportState("IR", seen);
      if (seen) aria.log("PERIMETER BREACH IN SECTOR 7!");
    }
  }
  if (intruder && now - tAlarm >= 250) {
    tAlarm = now;
    static bool hi = false; hi = !hi;
    tone(PIN_BUZZER, hi ? 1000 : 700, 200);
    setLeds(hi, false);
  } else if (!intruder && ledR && !beaconFired) {
    noTone(PIN_BUZZER);
    setLeds(false, true);
  }

  // Landing pad (ultrasonic)
  if (now - tDist >= 250) {
    tDist = now;
    float d = readDistanceCm();
    if (d > 0 && fabs(d - lastDist) >= 0.5) { lastDist = d; aria.reportState("DIST", d); }
  }

  // Eden dome (DHT22: at most every 2 s)
  if (now - tDht >= 2000) {
    tDht = now;
    float t = dht.readTemperature(), h = dht.readHumidity();
    if (!isnan(t) && !isnan(h)) { temp = t; hum = h; aria.reportState("TEMP", t); aria.reportState("HUM", h); }
  }
  if (now - tCloud >= 15000 && !isnan(temp)) {   // cloud telemetry at a polite rate
    tCloud = now;
    aria.sendTelemetry("TEMP", temp, 6);
    aria.sendTelemetry("HUM", hum, 6);
  }

  // Mission 7 double-key: hold the launch key (button) with the perimeter clear,
  // while the instructor presses AUTHORIZE FINAL BEACON on the dashboard.
  if (!beaconFired && button && !intruder && now - pressStart >= 1000 && now - tAuth >= 1500) {
    tAuth = now;
    if (!waitingLogged) { aria.log("KEY TURNED. AWAITING COMMANDER AUTHORIZATION..."); waitingLogged = true; }
    if (aria.isMissionAuthorized(7)) { beaconFired = true; victorySequence(); }
  }
  if (!button) waitingLogged = false;

  // After launch: the beacon pulses and keeps reporting for late listeners
  if (beaconFired && now - tBeacon >= 600) {
    tBeacon = now;
    static bool phase = false; phase = !phase;
    if (!intruder) setLeds(phase, !phase);
    static int n = 0;
    if (++n % 8 == 0) aria.syncMission(7);
  }
}
