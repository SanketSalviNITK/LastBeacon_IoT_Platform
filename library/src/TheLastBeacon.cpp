#include "TheLastBeacon.h"

#if defined(ESP8266)
  #include <ESP8266WiFi.h>
  #include <ESP8266HTTPClient.h>
#elif defined(ESP32)
  #include <WiFi.h>
  #include <HTTPClient.h>
#endif

#include <WiFiClientSecure.h>

// [ CONFIGURATION ]
// Define these in your sketch BEFORE including this library, e.g.:
//   #define BEACON_SUPABASE_URL "https://your-project.supabase.co"
//   #define BEACON_SUPABASE_KEY "your-anon-public-key"
// Get these from your Supabase project: Settings > API

#ifndef BEACON_SUPABASE_URL
  #define BEACON_SUPABASE_URL "https://your-project-id.supabase.co"
#endif

#ifndef BEACON_SUPABASE_KEY
  #define BEACON_SUPABASE_KEY "your-supabase-anon-public-key"
#endif

const char* SB_URL = BEACON_SUPABASE_URL;
const char* SB_KEY = BEACON_SUPABASE_KEY;

BeaconAria::BeaconAria(const char* teamKey, const char* hostID) {
    _teamKey = teamKey;
    _hostID = hostID;
}

void BeaconAria::begin() {
    Serial.begin(115200);
    delay(1000);
    Serial.println("\n\n-----------------------------------------");
    Serial.println("A.R.I.A. v2.0 | PROPRIETARY CORE ONLINE");
    Serial.print("TEAM: "); Serial.println(_teamKey);
    Serial.print("HOST: "); Serial.println(_hostID);
    Serial.println("-----------------------------------------");
}

void BeaconAria::connectWiFi(const char* ssid, const char* pass) {
    WiFi.begin(ssid, pass);
    Serial.print("> INITIALIZING UPLINK TO: "); Serial.println(ssid);
    
    while (WiFi.status() != WL_CONNECTED) {
        delay(500);
        Serial.print(".");
    }
    Serial.println("\n> UPLINK ESTABLISHED. BEACON SIGNAL SYNCHRONIZED.");
}

void BeaconAria::run() {
    // Background maintenance tasks
}

void BeaconAria::syncMission(int missionNum, const char* status) {
    // 1. Local Serial Handshake (Fallback)
    sendSerialToken(missionNum, status);

    // 2. Cloud Synchronization (Primary)
    if (WiFi.status() == WL_CONNECTED) {
        #if defined(ESP8266)
            WiFiClientSecure client;
            client.setInsecure();
        #elif defined(ESP32)
            WiFiClient client; // ESP32 HTTPClient can handle SSL via certificate or by just using WiFiClient if not verifying
        #endif
        
        HTTPClient http;
        String url = String(SB_URL) + "/rest/v1/teams";
        
        #if defined(ESP8266)
            http.begin(client, url);
        #elif defined(ESP32)
            http.begin(url); // ESP32 handles the internal client better
        #endif
        
        http.addHeader("apikey", SB_KEY);
        http.addHeader("Authorization", "Bearer " + String(SB_KEY));
        http.addHeader("Content-Type", "application/json");
        http.addHeader("Prefer", "resolution=merge-duplicates");

        String payload = "{\"team_key\":\"" + String(_teamKey) + "\", \"session_id\":\"" + String(_hostID) + "\", \"progress\":" + String(missionNum) + "}";
        
        int httpCode = http.POST(payload);
        if (httpCode > 0) {
            if (httpCode >= 200 && httpCode < 300) {
                Serial.println("> CLOUD SYNC: SUCCESSFUL");
            } else {
                Serial.printf("> CLOUD SYNC: ERROR %d\n", httpCode);
            }
        }
        http.end();

        // 3. Log to Sync_Logs for Telemetry
        String logUrl = String(SB_URL) + "/rest/v1/sync_logs";
        #if defined(ESP8266)
            http.begin(client, logUrl);
        #elif defined(ESP32)
            http.begin(logUrl);
        #endif
        
        http.addHeader("apikey", SB_KEY);
        http.addHeader("Authorization", "Bearer " + String(SB_KEY));
        http.addHeader("Content-Type", "application/json");

        String logPayload = "{\"team_key\":\"" + String(_teamKey) + "\", \"session_id\":\"" + String(_hostID) + "\", \"mission_id\":" + String(missionNum) + "}";
        http.POST(logPayload);
        http.end();
    }
}

void BeaconAria::log(String message) {
    Serial.print("> LOG: ");
    Serial.println(message);
}

void BeaconAria::sendSerialToken(int missionNum, const char* status) {
    // Format: [BEACON:SYNC:HOST:TEAM:MISSION:STATUS]
    Serial.print("[BEACON:SYNC:");
    Serial.print(_hostID);
    Serial.print(":");
    Serial.print(_teamKey);
    Serial.print(":");
    Serial.print(missionNum);
    Serial.print(":");
    Serial.print(status);
    Serial.println("]");
}

void BeaconAria::sendTelemetry(const char* key, float value) {
    if (WiFi.status() == WL_CONNECTED) {
        #if defined(ESP8266)
            WiFiClientSecure client;
            client.setInsecure();
        #endif
        
        HTTPClient http;
        String url = String(SB_URL) + "/rest/v1/sync_logs";
        
        #if defined(ESP8266)
            http.begin(client, url);
        #elif defined(ESP32)
            http.begin(url);
        #endif
        
        http.addHeader("apikey", SB_KEY);
        http.addHeader("Authorization", "Bearer " + String(SB_KEY));
        http.addHeader("Content-Type", "application/json");

        String payload = "{\"team_key\":\"" + String(_teamKey) + "\", \"session_id\":\"" + String(_hostID) + "\", \"data_payload\":{\"" + String(key) + "\":" + String(value) + "}}";
        http.POST(payload);
        http.end();
    }
}

bool BeaconAria::isMissionAuthorized(int missionNum) {
    if (WiFi.status() == WL_CONNECTED) {
        WiFiClientSecure client;
        client.setInsecure();
        HTTPClient http;

        // Check if progress is set to a "Waiting for Auth" state (e.g., 6.5 or a specific large number)
        // For Mission 7, we'll check if the dashboard has set the progress to exactly 77 (Our secret Auth code)
        String url = String(SB_URL) + "/rest/v1/teams?team_key=eq." + String(_teamKey) + "&session_id=eq." + String(_hostID) + "&select=progress";
        
        http.begin(client, url);
        http.addHeader("apikey", SB_KEY);
        http.addHeader("Authorization", "Bearer " + String(SB_KEY));

        int httpCode = http.GET();
        if (httpCode == 200) {
            String payload = http.getString();
            if (payload.indexOf("\"progress\":77") != -1) {
                return true;
            }
        }
        http.end();
    }
    return false;
}
