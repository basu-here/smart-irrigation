/*
 * KisanJal Smart Irrigation - Arduino / ESP32 / ESP8266 Starter Sketch
 * -------------------------------------------------------------------
 * This example connects over Wi-Fi (ESP32) to your KisanJal Python server:
 *   1. Polls GET  /api/arduino/command   to read the farmer's selected crop,
 *      field water target (litres), temperature range, and pump ON/OFF command.
 *   2. Posts POST /api/arduino/telemetry with delivered litres, soil moisture,
 *      temperature, flow rate, and pump state so the website shows live progress.
 *
 * NOTE: If you use an Arduino UNO / Mega (without Wi-Fi), connect it to your
 *       laptop via USB Serial and use a tiny Python pyserial bridge that forwards
 *       the same JSON fields to the two endpoints above.
 */

#if defined(ESP32)
  #include <WiFi.h>
  #include <HTTPClient.h>
#else
  // For ESP8266, replace with <ESP8266WiFi.h> and <ESP8266HTTPClient.h>
  #include <WiFi.h>
  #include <HTTPClient.h>
#endif

// ---- Configure these 3 lines for your Wi-Fi & computer IP ----
const char* WIFI_SSID   = "YOUR_WIFI_NAME";
const char* WIFI_PASS   = "YOUR_WIFI_PASSWORD";
const char* SERVER_BASE = "http://192.168.1.100:8000"; // Replace with your PC's local IP

// ---- Pin assignments (match your Arduino kit wiring) ----
const int RELAY_PUMP_PIN    = 7;   // Active HIGH or LOW depending on your relay module
const int SOIL_MOISTURE_PIN = A0;  // Analog soil moisture sensor
const float FLOW_CALIBRATION_FACTOR = 4.5; // Pulses per second per L/min (YF-S201 example)

float deliveredLitres = 0.0;
unsigned long lastSyncMs = 0;
const unsigned long SYNC_INTERVAL_MS = 10000; // Matches check_interval_seconds in crop JSON

bool parsePumpOn(const String& json) {
  return json.indexOf("\"pump_command\": \"ON\"") >= 0 ||
         json.indexOf("\"pump_command\":\"ON\"") >= 0;
}

float readSoilMoisturePercent() {
  int raw = analogRead(SOIL_MOISTURE_PIN);
  // Adjust 1023 (dry) / 300 (wet) to match your sensor calibration
  float pct = map(raw, 1023, 300, 0, 100);
  if (pct < 0) pct = 0;
  if (pct > 100) pct = 100;
  return pct;
}

float readTemperatureC() {
  // Replace with your DHT11/DHT22 or DS18B20 sensor reading
  return 26.5;
}

void setup() {
  Serial.begin(115200);
  pinMode(RELAY_PUMP_PIN, OUTPUT);
  digitalWrite(RELAY_PUMP_PIN, LOW);

  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Connecting to Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nConnected! IP: " + WiFi.localIP().toString());
}

void loop() {
  if (millis() - lastSyncMs < SYNC_INTERVAL_MS) return;
  lastSyncMs = millis();

  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  String cmdUrl = String(SERVER_BASE) + "/api/arduino/command";
  http.begin(cmdUrl);
  int httpCode = http.GET();

  bool pumpShouldRun = false;
  if (httpCode == 200) {
    String payload = http.getString();
    Serial.println("Command from server: " + payload);
    pumpShouldRun = parsePumpOn(payload);
    digitalWrite(RELAY_PUMP_PIN, pumpShouldRun ? HIGH : LOW);
  }
  http.end();

  // Read live sensors from your kit
  float soilMoisture = readSoilMoisturePercent();
  float tempC = readTemperatureC();
  float flowRateLpm = pumpShouldRun ? 120.0 : 0.0; // Replace with real flow sensor calculation
  if (pumpShouldRun) {
    deliveredLitres += flowRateLpm * (SYNC_INTERVAL_MS / 60000.0);
  }

  // Send progress back to the website
  String telemetryUrl = String(SERVER_BASE) + "/api/arduino/telemetry";
  http.begin(telemetryUrl);
  http.addHeader("Content-Type", "application/json");
  String body = String("{") +
    "\"device_id\":\"arduino-kit-01\"," +
    "\"pump_on\":" + (pumpShouldRun ? "true" : "false") + "," +
    "\"soil_moisture_pct\":" + String(soilMoisture, 1) + "," +
    "\"temperature_c\":" + String(tempC, 1) + "," +
    "\"flow_rate_lpm\":" + String(flowRateLpm, 1) + "," +
    "\"delivered_litres\":" + String(deliveredLitres, 1) +
  "}";
  int postCode = http.POST(body);
  Serial.println("Telemetry POST status: " + String(postCode));
  http.end();
}
