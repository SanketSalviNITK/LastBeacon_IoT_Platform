#ifndef THE_LAST_BEACON_H
#define THE_LAST_BEACON_H

#include <Arduino.h>

#if defined(ESP8266)
  #include <ESP8266WiFi.h>
#elif defined(ESP32)
  #include <WiFi.h>
#endif

#define BEACON_ARIA_VERSION "1.3.0"

// ---------------------------------------------------------------------------
// [ CLOUD CONFIGURATION ]
// Define these in your sketch BEFORE including this library:
//
//   #define BEACON_SUPABASE_URL "https://your-project-id.supabase.co"
//   #define BEACON_SUPABASE_KEY "your-anon-public-key"
//   #include <TheLastBeacon.h>
//
// They are picked up as default arguments of the BeaconAria constructor, which
// the compiler evaluates inside YOUR sketch, so the values really do reach the
// library. (Older versions read them inside the library's .cpp file, where the
// sketch's #defines are invisible, so cloud sync silently used a placeholder.)
// Alternatively call aria.configureCloud(url, key) before connectWiFi().
// Leave them undefined for serial-only missions (1-5): cloud calls are skipped.
// ---------------------------------------------------------------------------
#ifndef BEACON_SUPABASE_URL
  #define BEACON_SUPABASE_URL ""
#endif

#ifndef BEACON_SUPABASE_KEY
  #define BEACON_SUPABASE_KEY ""
#endif

class BeaconAria {
  public:
    BeaconAria(const char* teamKey, const char* hostID,
               const char* cloudUrl = BEACON_SUPABASE_URL,
               const char* cloudKey = BEACON_SUPABASE_KEY);

    // Core
    void begin();                       // Starts Serial (115200) and prints the boot banner
    bool connectWiFi(const char* ssid, const char* pass, unsigned long timeoutMs = 20000);
    void configureCloud(const char* url, const char* key);
    bool isCloudConfigured() const;
    void run();                         // Call at the top of loop()

    // Mission sync
    // Prints the serial token every call (the dashboard may connect late) but
    // writes to the cloud only once per mission, retrying if the write failed.
    void syncMission(int missionNum, const char* status = "COMPLETED");
    void sendTelemetry(const char* key, float value, int missionNum = 0);
    // USB-only live state for the digital twin, e.g. reportState("LED_R", 1).
    // Format: [BEACON:STATE:HOST:TEAM:KEY:VALUE]. Cheap enough to call on every change.
    void reportState(const char* key, float value);
    void log(const String& message);
    // Mission 7 double-key: true once the instructor presses AUTHORIZE on the dashboard.
    bool isMissionAuthorized(int missionNum);

  private:
    const char* _teamKey;
    const char* _hostID;
    const char* _cloudUrl;
    const char* _cloudKey;
    int  _lastCloudMission;
    bool _lastCloudOk;

    void sendSerialToken(int missionNum, const char* status);
    int  cloudRequest(const char* method, const String& path, const String& body, String* response);
    static String jsonEscape(const char* s);
    static String urlEncode(const char* s);
};

#endif
