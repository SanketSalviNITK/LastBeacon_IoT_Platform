#include "TheLastBeacon.h"

#if defined(ESP8266)
  #include <ESP8266WiFi.h>
  #include <ESP8266HTTPClient.h>
#elif defined(ESP32)
  #include <WiFi.h>
  #include <HTTPClient.h>
#endif

#include <WiFiClientSecure.h>

BeaconAria::BeaconAria(const char* teamKey, const char* hostID,
                       const char* cloudUrl, const char* cloudKey)
    : _teamKey(teamKey), _hostID(hostID),
      _cloudUrl(cloudUrl), _cloudKey(cloudKey),
      _lastCloudMission(-1), _lastCloudOk(false) {}

void BeaconAria::begin() {
    Serial.begin(115200);
    delay(1000);
    Serial.println("\n\n-----------------------------------------");
    Serial.print("A.R.I.A. | BeaconAria v"); Serial.println(BEACON_ARIA_VERSION);
    Serial.print("TEAM: "); Serial.println(_teamKey);
    Serial.print("HOST: "); Serial.println(_hostID);
    Serial.print("CLOUD: "); Serial.println(isCloudConfigured() ? "CONFIGURED" : "OFF (serial sync only)");
    Serial.println("-----------------------------------------");
}

bool BeaconAria::connectWiFi(const char* ssid, const char* pass, unsigned long timeoutMs) {
    WiFi.mode(WIFI_STA);
    WiFi.begin(ssid, pass);
    Serial.print("> INITIALIZING UPLINK TO: "); Serial.println(ssid);

    unsigned long start = millis();
    while (WiFi.status() != WL_CONNECTED) {
        if (millis() - start > timeoutMs) {
            Serial.println("\n> UPLINK FAILED: check the WiFi name/password (2.4 GHz networks only).");
            Serial.println("> Continuing in serial-only mode; the dashboard can still sync over USB.");
            return false;
        }
        delay(500);
        Serial.print(".");
    }
    Serial.println("\n> UPLINK ESTABLISHED. BEACON SIGNAL SYNCHRONIZED.");
    if (!isCloudConfigured()) {
        Serial.println("> NOTE: cloud is not configured. #define BEACON_SUPABASE_URL / BEACON_SUPABASE_KEY");
        Serial.println(">       before #include <TheLastBeacon.h>, or call aria.configureCloud(url, key).");
    }
    return true;
}

void BeaconAria::configureCloud(const char* url, const char* key) {
    _cloudUrl = url;
    _cloudKey = key;
    _lastCloudMission = -1;
}

bool BeaconAria::isCloudConfigured() const {
    return _cloudUrl && _cloudKey && _cloudUrl[0] != '\0' && _cloudKey[0] != '\0'
        && strstr(_cloudUrl, "your-project") == nullptr;
}

void BeaconAria::run() {
    // Reserved for background maintenance (heartbeat, command handling) in later versions.
    yield();
}

void BeaconAria::syncMission(int missionNum, const char* status) {
    // 1. Serial token: repeated every call so a dashboard that connects late still sees it.
    sendSerialToken(missionNum, status);

    // 2. Cloud write: once per mission (or again if the previous attempt failed).
    if (WiFi.status() != WL_CONNECTED || !isCloudConfigured()) return;
    if (missionNum == _lastCloudMission && _lastCloudOk) return;

    String body = "{\"team_key\":\"" + jsonEscape(_teamKey) + "\",\"session_id\":\"" + jsonEscape(_hostID) +
                  "\",\"progress\":" + String(missionNum) + "}";
    int code = cloudRequest("UPSERT", "/rest/v1/teams", body, nullptr);
    _lastCloudMission = missionNum;
    _lastCloudOk = (code >= 200 && code < 300);
    if (_lastCloudOk) {
        Serial.println("> CLOUD SYNC: SUCCESSFUL");
        String logBody = "{\"team_key\":\"" + jsonEscape(_teamKey) + "\",\"session_id\":\"" + jsonEscape(_hostID) +
                         "\",\"mission_id\":" + String(missionNum) + "}";
        cloudRequest("POST", "/rest/v1/sync_logs", logBody, nullptr);
    } else {
        Serial.printf("> CLOUD SYNC: ERROR %d (will retry)\n", code);
    }
}

void BeaconAria::sendTelemetry(const char* key, float value, int missionNum) {
    // Serial token: lets the dashboard show readings even without WiFi.
    // Format: [BEACON:TELEM:HOST:TEAM:KEY:VALUE]
    Serial.print("[BEACON:TELEM:");
    Serial.print(_hostID); Serial.print(":");
    Serial.print(_teamKey); Serial.print(":");
    Serial.print(key); Serial.print(":");
    Serial.print(value, 2);
    Serial.println("]");

    if (WiFi.status() != WL_CONNECTED || !isCloudConfigured()) return;
    String body = "{\"team_key\":\"" + jsonEscape(_teamKey) + "\",\"session_id\":\"" + jsonEscape(_hostID) + "\",";
    if (missionNum > 0) body += "\"mission_id\":" + String(missionNum) + ",";
    body += "\"data_payload\":{\"" + jsonEscape(key) + "\":" + String(value, 2) + "}}";
    cloudRequest("POST", "/rest/v1/sync_logs", body, nullptr);
}

void BeaconAria::reportState(const char* key, float value) {
    Serial.print("[BEACON:STATE:");
    Serial.print(_hostID); Serial.print(":");
    Serial.print(_teamKey); Serial.print(":");
    Serial.print(key); Serial.print(":");
    Serial.print(value, 2);
    Serial.println("]");
}

void BeaconAria::log(const String& message) {
    Serial.print("> LOG: ");
    Serial.println(message);
}

bool BeaconAria::isMissionAuthorized(int missionNum) {
    (void)missionNum; // Only Mission 7 uses the double-key today.
    if (WiFi.status() != WL_CONNECTED || !isCloudConfigured()) return false;

    // The dashboard's AUTHORIZE button sets teams.authorized = true for this team.
    String path = "/rest/v1/teams?team_key=eq." + urlEncode(_teamKey) +
                  "&session_id=eq." + urlEncode(_hostID) + "&select=authorized";
    String response;
    int code = cloudRequest("GET", path, "", &response);
    return code == 200 && response.indexOf("\"authorized\":true") != -1;
}

void BeaconAria::sendSerialToken(int missionNum, const char* status) {
    // Format: [BEACON:SYNC:HOST:TEAM:MISSION:STATUS]
    Serial.print("[BEACON:SYNC:");
    Serial.print(_hostID);   Serial.print(":");
    Serial.print(_teamKey);  Serial.print(":");
    Serial.print(missionNum); Serial.print(":");
    Serial.print(status);
    Serial.println("]");
}

// method: "GET", "POST", or "UPSERT" (POST with merge-duplicates).
int BeaconAria::cloudRequest(const char* method, const String& path, const String& body, String* response) {
    WiFiClientSecure client;
    client.setInsecure(); // Classroom simplicity: no certificate pinning.
    HTTPClient http;
    if (!http.begin(client, String(_cloudUrl) + path)) return -1;

    http.addHeader("apikey", _cloudKey);
    http.addHeader("Authorization", String("Bearer ") + _cloudKey);

    int code;
    if (strcmp(method, "GET") == 0) {
        code = http.GET();
    } else {
        http.addHeader("Content-Type", "application/json");
        if (strcmp(method, "UPSERT") == 0) http.addHeader("Prefer", "resolution=merge-duplicates");
        code = http.POST(body);
    }
    if (response && code > 0) *response = http.getString();
    http.end();
    return code;
}

String BeaconAria::jsonEscape(const char* s) {
    String out;
    for (const char* p = s; p && *p; ++p) {
        char c = *p;
        if (c == '"' || c == '\\') { out += '\\'; out += c; }
        else if ((unsigned char)c < 0x20) { out += ' '; }
        else out += c;
    }
    return out;
}

String BeaconAria::urlEncode(const char* s) {
    const char* hex = "0123456789ABCDEF";
    String out;
    for (const char* p = s; p && *p; ++p) {
        unsigned char c = (unsigned char)*p;
        if (isalnum(c) || c == '-' || c == '_' || c == '.' || c == '~') out += (char)c;
        else { out += '%'; out += hex[c >> 4]; out += hex[c & 15]; }
    }
    return out;
}
