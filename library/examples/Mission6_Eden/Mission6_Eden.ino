// ---- CLOUD SETUP (from your facilitator) - must come BEFORE the #include ----
#define BEACON_SUPABASE_URL "https://your-project-id.supabase.co"
#define BEACON_SUPABASE_KEY "your-anon-public-key"

#include <TheLastBeacon.h>
#include <DHT.h>

/*
 * MISSION 6: EDEN  (Life Support and Cloud Uplink)
 * Objective: Monitor temperature and humidity and stream both to the cloud.
 * Concepts:  DHT 1-Wire, float, isnan, WiFi, cloud telemetry
 *
 * --- WIRING ---
 * DHT22 (or DHT11) data : D4   (power at 3.3V)
 * Red LED               : D1   (lit once life support is stable)
 * --------------
 */

#define DHTPIN  D4
#define DHTTYPE DHT22   // change to DHT11 if your kit has the blue DHT11 sensor

// ---- FILL THESE IN ----
const char* WIFI_SSID = "YourWiFiName";      // 2.4 GHz network
const char* WIFI_PASS = "YourWiFiPassword";
const char* HOST_ID   = "0000";              // 4-digit code on the projector
const char* TEAM_KEY  = "YOUR_TEAM_KEY";     // e.g. VAJRA_VANGUARD

DHT dht(DHTPIN, DHTTYPE);
BeaconAria aria(TEAM_KEY, HOST_ID);

void setup() {
  aria.begin();
  aria.connectWiFi(WIFI_SSID, WIFI_PASS);
  dht.begin();
  pinMode(D1, OUTPUT);
  aria.log("Life support offline. Atmosphere toxicity rising. Calibrate sensors...");
}

void loop() {
  aria.run();

  float h = dht.readHumidity();
  float t = dht.readTemperature();

  if (isnan(h) || isnan(t)) {
    aria.log("FAILED TO READ ATMOSPHERE SENSORS! Check the DHT wiring and DHTTYPE.");
    delay(2000);
    return;
  }

  Serial.print("> TEMP: "); Serial.print(t); Serial.print(" C | HUMIDITY: "); Serial.print(h); Serial.println(" %");

  // SEND LIVE TELEMETRY (keys must match the mission contract: TEMP, HUM)
  aria.sendTelemetry("TEMP", t, 6);
  aria.sendTelemetry("HUM", h, 6);

  // MISSION SUCCESS: plausible, stable readings
  if (t > 0 && t < 50 && h > 0 && h <= 100) {
    aria.log("ATMOSPHERE STABILIZED. LIFE SUPPORT RECOVERED.");
    aria.syncMission(6);
    digitalWrite(D1, HIGH);
  }

  delay(10000); // 10-second telemetry interval
}
