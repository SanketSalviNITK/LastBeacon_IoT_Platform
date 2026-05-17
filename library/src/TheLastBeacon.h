#ifndef THE_LAST_BEACON_H
#define THE_LAST_BEACON_H

#include <Arduino.h>

#if defined(ESP8266)
  #include <ESP8266WiFi.h>
#elif defined(ESP32)
  #include <WiFi.h>
#endif

class BeaconAria {
  public:
    // Constructor
    BeaconAria(const char* teamKey, const char* hostID);
    
    // Core Methods
    void begin(); // Initializes Serial and basic state
    void connectWiFi(const char* ssid, const char* pass);
    void run(); // Background maintenance
    
    // Mission Sync
    void syncMission(int missionNum, const char* status = "COMPLETED");
    void sendTelemetry(const char* key, float value);
    void log(String message);
    bool isMissionAuthorized(int missionNum);
    
  private:
    const char* _teamKey;
    const char* _hostID;
    void sendSerialToken(int missionNum, const char* status);
};

#endif
