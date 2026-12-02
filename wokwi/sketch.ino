/*
  AquaSense - Simulación en Wokwi (https://wokwi.com)

  Simula el sistema hidropónico y envía los datos por internet a NUESTRO servidor,
  que los guarda en PostgreSQL y los manda en tiempo real a la app.

    Wokwi (ESP32 simulado) --WiFi/HTTPS--> API AquaSense --> PostgreSQL --> App

  Sensores simulados (puedes cambiar sus valores con clic durante la simulación):
    - DHT22        -> temperatura y humedad ambiente
    - DS18B20      -> temperatura del agua
    - Potenciómetro "pH" -> pH (0 a 14)
    - Potenciómetro "EC" -> conductividad (0 a 4 mS/cm)
    - Relé + LED azul    -> bomba (se controla desde la app)
*/
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <ArduinoJson.h>
#include <DHTesp.h>
#include <OneWire.h>
#include <DallasTemperature.h>

// ---------- Configuración ----------
const char* WIFI_SSID     = "Wokwi-GUEST";   // red WiFi virtual de Wokwi (sin clave)
const char* WIFI_PASSWORD = "";
const char* SERVER_URL    = "https://TU-SERVIDOR.onrender.com";  // <-- URL pública del backend, sin "/" final
const char* DEVICE_ID     = "aquasense-01";
const char* DEVICE_KEY    = "cambia-esta-clave";
const unsigned long SEND_EVERY_MS = 10UL * 1000;  // cada 10 s

// ---------- Pines ----------
#define PIN_DHT     4
#define PIN_DS18B20 5
#define PIN_PH      34
#define PIN_EC      35
#define PIN_RELAY   26
#define PIN_LED     27

DHTesp dht;
OneWire oneWire(PIN_DS18B20);
DallasTemperature waterSensor(&oneWire);

bool pumpOn = false;
unsigned long lastSend = 0;

void setPump(bool on) {
  pumpOn = on;
  digitalWrite(PIN_RELAY, on ? HIGH : LOW);
  digitalWrite(PIN_LED, on ? HIGH : LOW);
}

float mapf(float x, float inMin, float inMax, float outMin, float outMax) {
  return (x - inMin) * (outMax - outMin) / (inMax - inMin) + outMin;
}

void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;
  Serial.print("Conectando a WiFi");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD, 6);
  while (WiFi.status() != WL_CONNECTED) { delay(250); Serial.print("."); }
  Serial.println(" conectado");
}

void sendReadings() {
  TempAndHumidity th = dht.getTempAndHumidity();
  waterSensor.requestTemperatures();
  float waterTemp = waterSensor.getTempCByIndex(0);
  float ph = mapf(analogRead(PIN_PH), 0, 4095, 0, 14);
  float ec = mapf(analogRead(PIN_EC), 0, 4095, 0, 4);

  JsonDocument doc;
  if (!isnan(th.temperature)) doc["temperature"] = round(th.temperature * 10) / 10.0;
  if (!isnan(th.humidity))    doc["humidity"]    = round(th.humidity * 10) / 10.0;
  if (waterTemp != DEVICE_DISCONNECTED_C) doc["water_temp"] = round(waterTemp * 10) / 10.0;
  doc["ph"] = round(ph * 100) / 100.0;
  doc["ec"] = round(ec * 100) / 100.0;
  doc["pump_state"] = pumpOn;

  String body;
  serializeJson(doc, body);

  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient http;
  http.setTimeout(15000);
  http.begin(client, String(SERVER_URL) + "/api/devices/" + DEVICE_ID + "/readings");
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Key", DEVICE_KEY);
  int code = http.POST(body);
  Serial.printf("Enviado %s -> HTTP %d\n", body.c_str(), code);

  if (code == 200) {
    JsonDocument res;
    if (!deserializeJson(res, http.getString()) && res["pump"].is<bool>()) {
      bool wanted = res["pump"];
      if (wanted != pumpOn) {
        setPump(wanted);
        Serial.printf("La app ordenó: bomba %s\n", wanted ? "ENCENDIDA" : "APAGADA");
      }
    }
  }
  http.end();
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_RELAY, OUTPUT);
  pinMode(PIN_LED, OUTPUT);
  setPump(false);
  dht.setup(PIN_DHT, DHTesp::DHT22);
  waterSensor.begin();
  connectWiFi();
  Serial.println("AquaSense (Wokwi) listo");
}

void loop() {
  connectWiFi();
  if (millis() - lastSend >= SEND_EVERY_MS || lastSend == 0) {
    lastSend = millis();
    sendReadings();
  }
  delay(50);
}
