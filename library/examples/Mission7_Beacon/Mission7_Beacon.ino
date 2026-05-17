#include <TheLastBeacon.h>
#include <DHT.h>

/*
 * MISSION 7: THE FINAL BEACON
 * Objective: Integrated launch sequence requiring local sensors and remote host authorization.
 * 
 * --- WIRING ---
 * All previous sensors required.
 * Button: D0, LED: D1, Buzzer: D2, IR: D5, Ultrasonic: D6/D7, DHT: D4
 * --------------
 */

const char* WIFI_SSID = "YourWiFiName";
const char* WIFI_PASS = "YourWiFiPassword";
const char* HOST_ID = "0000"; 
const char* TEAM_KEY = "ALPHA_NODE";

BeaconAria aria(TEAM_KEY, HOST_ID);
DHT dht(D4, DHT11);

void setup() {
  aria.begin();
  aria.connectWiFi(WIFI_SSID, WIFI_PASS);
  dht.begin();
  pinMode(D0, INPUT_PULLUP); // Button
  pinMode(D1, OUTPUT);       // LED
  pinMode(D5, INPUT);        // IR
  pinMode(D6, OUTPUT);       // Trig
  pinMode(D7, INPUT);        // Echo
}

void loop() {
  aria.run();

  // STAGE 1: Manual Ignition
  if (digitalRead(D0) == LOW) {
      aria.log("STAGE 1: IGNITION MANUAL OVERRIDE DETECTED.");
      
      // STAGE 2: Security Check (IR)
      if (digitalRead(D5) == HIGH) { // Check if perimeter is clear
          aria.log("STAGE 2: PERIMETER SECURE.");

          // STAGE 3: Environment Check (DHT)
          float t = dht.readTemperature();
          if (t < 40) {
              aria.log("STAGE 3: THERMAL CORE STABLE.");

              // STAGE 4: Remote Handshake
              aria.log("AWAITING COMMANDER AUTHORIZATION...");
              
              // Poll the dashboard for the "Double-Key" Auth
              if (aria.isMissionAuthorized(7)) {
                  aria.log("FINAL BEACON AUTHORIZED. TRANSMITTING...");
                  
                  // SUCCESS: Pulse everything!
                  for(int i=0; i<10; i++) {
                      digitalWrite(D1, HIGH);
                      tone(D2, 1000 + (i*100));
                      delay(100);
                      digitalWrite(D1, LOW);
                      noTone(D2);
                      delay(100);
                  }
                  
                  aria.syncMission(7);
                  aria.log("MISSION ACCOMPLISHED. THE DARK HAS RETREATED.");
                  while(true) delay(1000); // End of mission
              }
          }
      }
  }

  delay(2000); // Check cycle
}
