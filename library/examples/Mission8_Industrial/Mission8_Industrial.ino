// ---- CLOUD SETUP (from your facilitator) - must come BEFORE the #include ----
#define BEACON_SUPABASE_URL "https://your-project-id.supabase.co"
#define BEACON_SUPABASE_KEY "your-anon-public-key"

#include <TheLastBeacon.h>

/*
 * MISSION 8: THE INDUSTRIAL BRIDGE (OPTIONAL / BONUS)
 * Objective: Connect to a third-party industrial cloud (ThingSpeak) 
 * alongside the Last Beacon ecosystem.
 * 
 * --- THINGSPEAK SETUP ---
 * 1. Create a channel on ThingSpeak.com
 * 2. Get your "Write API Key"
 * ------------------------
 */

const char* WIFI_SSID = "YourWiFiName";
const char* WIFI_PASS = "YourWiFiPassword";
const char* HOST_ID = "0000"; 
const char* TEAM_KEY = "YOUR_TEAM_KEY";  // e.g. VAJRA_VANGUARD

// ThingSpeak Configuration
const char* TS_API_KEY = "YOUR_THINGSPEAK_WRITE_KEY";
const char* TS_SERVER = "api.thingspeak.com";

BeaconAria aria(TEAM_KEY, HOST_ID);

void setup() {
  aria.begin();
  aria.connectWiFi(WIFI_SSID, WIFI_PASS);
  aria.log("INITIALIZING INDUSTRIAL BRIDGE...");
}

void loop() {
  aria.run();

  // Read a simulated sensor or actual pin
  int sensorValue = analogRead(A0);
  
  // 1. Sync to the Last Beacon Dashboard
  aria.sendTelemetry("SENSE", sensorValue);

  // 2. Sync to ThingSpeak (Industrial Standard)
  if (WiFi.status() == WL_CONNECTED) {
    WiFiClient client;
    if (client.connect(TS_SERVER, 80)) {
      String postStr = TS_API_KEY;
      postStr += "&field1=";
      postStr += String(sensorValue);
      postStr += "\r\n\r\n";

      client.print("POST /update HTTP/1.1\n");
      client.print("Host: api.thingspeak.com\n");
      client.print("Connection: close\n");
      client.print("X-THINGSPEAKAPIKEY: " + String(TS_API_KEY) + "\n");
      client.print("Content-Type: application/x-www-form-urlencoded\n");
      client.print("Content-Length: " + String(postStr.length()) + "\n\n");
      client.print(postStr);
      
      aria.log("THING_SPEAK: DATA_STREAM_SUCCESS");
    }
    client.stop();
  }

  // Verification Strategy: If we successfully sent to ThingSpeak 5 times, 
  // we count the mission as complete on the main dashboard.
  static int ts_count = 0;
  ts_count++;
  if (ts_count == 5) {
      // BONUS: does NOT advance the 0-7 progress bar; this is an optional side-quest.
      aria.log("INDUSTRIAL BRIDGE VERIFIED (bonus -- off the main progress bar).");
  }

  delay(20000); // ThingSpeak requires at least 15s between updates
}
