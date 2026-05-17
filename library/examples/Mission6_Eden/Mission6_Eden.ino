#include <TheLastBeacon.h>
#include <DHT.h>

/*
 * MISSION 6: THE GARDEN OF EDEN
 * Objective: Stabilize the atmosphere by monitoring temperature and humidity.
 * 
 * --- WIRING ---
 * DHT Sensor: D4
 * LED Red: D1
 * --------------
 */

#define DHTPIN D4
#define DHTTYPE DHT11 // Change to DHT22 if using that sensor

DHT dht(DHTPIN, DHTTYPE);

const char* WIFI_SSID = "YourWiFiName";
const char* WIFI_PASS = "YourWiFiPassword";
const char* HOST_ID = "0000"; 
const char* TEAM_KEY = "ALPHA_NODE";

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
    aria.log("FAILED TO READ ATMOSPHERE SENSORS!");
    delay(2000);
    return;
  }

  // LOG DATA TO SERIAL
  Serial.print("> TEMP: "); Serial.print(t); Serial.print("C | HUMIDITY: "); Serial.print(h); Serial.println("%");

  // SEND REAL-TIME TELEMETRY TO CLOUD
  aria.sendTelemetry("TEMP", t);
  aria.sendTelemetry("HUMIDITY", h);

  // MISSION SUCCESS CONDITION: If readings are stable and within range
  if (t > 0 && t < 50) {
      aria.log("ATMOSPHERE STABILIZED. LIFE SUPPORT RECOVERED.");
      aria.syncMission(6);
      digitalWrite(D1, HIGH); // Success indicator
  }

  delay(10000); // 10-second sync interval for environmental data
}
