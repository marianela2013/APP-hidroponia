/*
  AquaSense - Firmware ESP32 (v1)
  Reemplaza a Blynk: envía las lecturas por HTTPS a nuestro propio servidor.

  Sensores:
    - DHT22            -> temperatura y humedad ambiente
    - DS18B20          -> temperatura del agua
    - Sensor pH        -> analógico
    - Sensor EC (TDS)  -> analógico (conductividad)
    - Relé             -> bomba

  Librerías (Gestor de librerías de Arduino IDE):
    - "DHT sensor library" (Adafruit)
    - "OneWire" y "DallasTemperature"
    - "ArduinoJson" (v7)

  IMPORTANTE: ajusta los pines y las fórmulas de calibración de pH/EC a TUS sensores.
*/
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <ArduinoJson.h>
#include <DHT.h>
#include <OneWire.h>
#include <DallasTemperature.h>

// ---------- Configuración ----------
const char* WIFI_SSID     = "TU_WIFI";
const char* WIFI_PASSWORD = "TU_CLAVE_WIFI";
const char* SERVER_URL    = "https://TU-SERVIDOR.onrender.com";  // sin "/" al final
const char* DEVICE_ID     = "aquasense-01";
const char* DEVICE_KEY    = "cambia-esta-clave";                   // igual que en la tabla devices
const unsigned long SEND_EVERY_MS = 30UL * 1000;                   // cada 30 s (sin límite mensual)

// ---------- Pines ----------
#define PIN_DHT     15   // mismos pines que el proyecto AquaCycle AI
#define PIN_DS18B20 4
#define PIN_PH     34   // ADC1 (los ADC2 no funcionan con WiFi activo)
#define PIN_EC     35   // ADC1
#define PIN_RELAY  26
#define RELAY_ACTIVE_LOW true  // muchos módulos de relé se activan con LOW

DHT dht(PIN_DHT, DHT22);
OneWire oneWire(PIN_DS18B20);
DallasTemperature waterSensor(&oneWire);

bool pumpOn = false;
unsigned long lastSend = 0;

void setPump(bool on) {
  pumpOn = on;
  digitalWrite(PIN_RELAY, (on ^ RELAY_ACTIVE_LOW) ? HIGH : LOW);
}

float readVoltage(int pin) {
  long sum = 0;
  for (int i = 0; i < 20; i++) { sum += analogReadMilliVolts(pin); delay(5); }
  return (sum / 20.0) / 1000.0;  // voltios
}

// Calibración típica de sensor pH analógico: ajusta con soluciones buffer pH 4 y 7.
float readPH() {
  float v = readVoltage(PIN_PH);
  return 7.0 + (2.5 - v) / 0.18;
}

// EC con compensación de temperatura (fórmula de sensores tipo DFRobot TDS/EC).
float readEC(float waterTemp) {
  float v = readVoltage(PIN_EC);
  float comp = 1.0 + 0.02 * (waterTemp - 25.0);
  float vc = v / comp;
  float ecUs = (133.42 * vc * vc * vc - 255.86 * vc * vc + 857.39 * vc);  // µS/cm aprox.
  return ecUs / 1000.0;  // mS/cm
}

void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;
  Serial.print("Conectando a WiFi");
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  for (int i = 0; i < 40 && WiFi.status() != WL_CONNECTED; i++) { delay(500); Serial.print("."); }
  Serial.println(WiFi.status() == WL_CONNECTED ? " OK" : " FALLÓ");
}

void sendReadings() {
  waterSensor.requestTemperatures();
  float waterTemp = waterSensor.getTempCByIndex(0);
  float temp = dht.readTemperature();
  float hum  = dht.readHumidity();

  JsonDocument doc;
  if (!isnan(temp)) doc["temperature"] = round(temp * 10) / 10.0;
  if (!isnan(hum))  doc["humidity"]    = round(hum * 10) / 10.0;
  if (waterTemp != DEVICE_DISCONNECTED_C) {
    doc["water_temp"] = round(waterTemp * 10) / 10.0;
    doc["ec"] = round(readEC(waterTemp) * 100) / 100.0;
  }
  doc["ph"] = round(readPH() * 100) / 100.0;
  doc["pump_state"] = pumpOn;

  String body;
  serializeJson(doc, body);

  WiFiClientSecure client;
  client.setInsecure();  // v1: sin validar certificado. En producción, cargar el certificado raíz.
  HTTPClient http;
  String url = String(SERVER_URL) + "/api/devices/" + DEVICE_ID + "/readings";
  http.begin(client, url);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Key", DEVICE_KEY);
  int code = http.POST(body);
  Serial.printf("POST %d  %s\n", code, body.c_str());

  if (code == 200) {
    JsonDocument res;
    if (!deserializeJson(res, http.getString()) && res["pump"].is<bool>()) {
      bool wanted = res["pump"];
      if (wanted != pumpOn) { setPump(wanted); Serial.printf("Bomba -> %s\n", wanted ? "ON" : "OFF"); }
    }
  }
  http.end();
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_RELAY, OUTPUT);
  setPump(false);
  dht.begin();
  waterSensor.begin();
  analogReadResolution(12);
  connectWiFi();
}

void loop() {
  connectWiFi();
  if (WiFi.status() == WL_CONNECTED && millis() - lastSend >= SEND_EVERY_MS) {
    lastSend = millis();
    sendReadings();
  }
  delay(100);
}
