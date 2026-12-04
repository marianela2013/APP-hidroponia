/*
  AquaCycle AI + Hidropónico – Monitoreo de calidad del agua y ambiente (ESP32)
  Simulación Wokwi · Versión que envía los datos a NUESTRA plataforma (sin Blynk)

  Basado en el proyecto "AquaCycle_Blynk_v2" (ESPOCH Sede Morona Santiago).
  Se mantienen los mismos sensores, pines, rangos, LCD, LEDs y zumbador.
  Cambios:
    - Se quitó Blynk.
    - Los datos se envían por HTTPS a la API de Hidropónico, que los guarda en PostgreSQL
      y los muestra en la app (Android / iOS / web) en tiempo real.
    - Se añadió un relé + LED azul para la bomba (GPIO26 / GPIO27), controlada desde la app.

  SENSORES
    - pH del agua ........................ potenciómetro 1 (simula módulo PH-4502C) -> GPIO34
    - Conductividad eléctrica (EC) ....... potenciómetro 2 (simula sensor EC/TDS)   -> GPIO35
    - Temperatura del agua ............... DS18B20 sumergible                       -> GPIO4
    - Temperatura y humedad del ambiente . DHT22                                    -> GPIO15
  INDICADORES
    - LCD 20x4 I2C (SDA 21, SCL 22) · LED verde OK (GPIO25) · LED rojo alarma (GPIO14) · zumbador (GPIO13)
  ACTUADOR
    - Bomba: relé (GPIO26) + LED azul (GPIO27)

  CONFIGURACIÓN: cambia SERVER_URL y DEVICE_KEY (abajo). Con "TU-SERVIDOR" funciona sin conexión.
*/
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <ArduinoJson.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHTesp.h>
#include <OneWire.h>
#include <DallasTemperature.h>

// ------------------------------------------------------------------ Plataforma Hidropónico
const char* SERVER_URL = "https://TU-SERVIDOR.onrender.com";   // URL pública de la API, sin "/" al final
const char* DEVICE_ID  = "hidroponico-01";
const char* DEVICE_KEY = "cambia-esta-clave";                  // la DEVICE_KEY del servidor
const unsigned long ENVIO_MS = 10000UL;                        // cada 10 s (sin límite mensual)

// ------------------------------------------------------------------ Pines
#define PIN_PH          34
#define PIN_EC          35
#define PIN_DS18B20      4
#define PIN_DHT         15
#define PIN_LED_OK      25
#define PIN_LED_ALARMA  14
#define PIN_BUZZER      13
#define PIN_RELE_BOMBA  26
#define PIN_LED_BOMBA   27

// true = simulación en Wokwi (red "Wokwi-GUEST", canal 6).
// false = ESP32 real: pon abajo el nombre y la clave de tu WiFi.
const bool EN_WOKWI = false;
const char* WIFI_SSID = "TU_WIFI";
const char* WIFI_PASS = "TU_CLAVE_WIFI";

// ------------------------------------------------------------------ Rangos de trabajo (ajustables)
const float PH_MIN    = 6.0,  PH_MAX    = 7.5;   // compatible con peces y plantas
const float EC_MIN    = 0.5,  EC_MAX    = 2.0;   // mS/cm a 25 °C
const float TAGUA_MIN = 18.0, TAGUA_MAX = 30.0;  // °C
const float TAIRE_MIN = 15.0, TAIRE_MAX = 35.0;  // °C
const float HR_MIN    = 40.0, HR_MAX    = 90.0;  // %
const float EC_MAX_SENSOR = 5.0;                 // rango del sensor simulado: 0–5 mS/cm
const float COEF_TEMP_EC  = 0.02;                // compensación: 2 % por °C

// ------------------------------------------------------------------ Objetos y estado
LiquidCrystal_I2C lcd(0x27, 20, 4);
DHTesp            dht;
OneWire           oneWire(PIN_DS18B20);
DallasTemperature ds18b20(&oneWire);

float ph = 7.0, ec = 0, tAgua = 25, tAire = 25, hAire = 60;

enum Alarma : uint8_t { AL_PH_BAJO = 1, AL_PH_ALTO = 2, AL_EC_BAJA = 4, AL_EC_ALTA = 8,
                        AL_TAGUA = 16, AL_TAIRE = 32, AL_HR = 64 };
uint8_t alarmas = 0;

bool usarServidor = false;
bool bombaEncendida = false;
int  ultimoHttp = 0;                 // último código HTTP recibido (200 = OK)
unsigned long tRapida = 0, tLenta = 0, tLcd = 0, tSerial = 0, tEnvio = 0, tBuzzer = 0;

// ================================================================== Lecturas
float leerAnalogico(int pin, float minimo, float maximo) {
  long suma = 0;
  for (int i = 0; i < 8; i++) suma += analogRead(pin);    // promedio de 8 muestras
  return minimo + (suma / 8.0f) * (maximo - minimo) / 4095.0f;
}

void leerAgua() {                                          // cada 500 ms
  ph = leerAnalogico(PIN_PH, 0, 14);
  float ecMedida = leerAnalogico(PIN_EC, 0, EC_MAX_SENSOR);
  ec = ecMedida / (1.0f + COEF_TEMP_EC * (tAgua - 25.0f)); // conductividad referida a 25 °C
}

void leerTemperaturas() {                                  // cada 2 s
  TempAndHumidity th = dht.getTempAndHumidity();
  if (!isnan(th.temperature)) { tAire = th.temperature; hAire = th.humidity; }
  float t = ds18b20.getTempCByIndex(0);
  if (t > -100) tAgua = t;
  ds18b20.requestTemperatures();                           // siguiente conversión sin bloquear
}

// ================================================================== Alarmas
void evaluarAlarmas() {
  alarmas = 0;
  if (ph < PH_MIN)                            alarmas |= AL_PH_BAJO;
  if (ph > PH_MAX)                            alarmas |= AL_PH_ALTO;
  if (ec < EC_MIN)                            alarmas |= AL_EC_BAJA;
  if (ec > EC_MAX)                            alarmas |= AL_EC_ALTA;
  if (tAgua < TAGUA_MIN || tAgua > TAGUA_MAX) alarmas |= AL_TAGUA;
  if (tAire < TAIRE_MIN || tAire > TAIRE_MAX) alarmas |= AL_TAIRE;
  if (hAire < HR_MIN    || hAire > HR_MAX)    alarmas |= AL_HR;
}

const char* textoAlarma() {
  if (alarmas & AL_PH_BAJO) return "pH BAJO";
  if (alarmas & AL_PH_ALTO) return "pH ALTO";
  if (alarmas & AL_EC_BAJA) return "EC BAJA-NUTRIENTES";   // máx. 19 caracteres para el LCD
  if (alarmas & AL_EC_ALTA) return "EC ALTA-SALES";
  if (alarmas & AL_TAGUA)   return tAgua < TAGUA_MIN ? "AGUA FRIA" : "AGUA CALIENTE";
  if (alarmas & AL_TAIRE)   return tAire < TAIRE_MIN ? "AMBIENTE FRIO" : "AMBIENTE CALIENTE";
  if (alarmas & AL_HR)      return hAire < HR_MIN ? "HUMEDAD BAJA" : "HUMEDAD ALTA";
  return "Sistema OK";
}

void indicadores(unsigned long ahora) {
  bool hayAlarma = alarmas != 0;
  digitalWrite(PIN_LED_OK, hayAlarma ? LOW : HIGH);
  digitalWrite(PIN_LED_ALARMA, hayAlarma && ((ahora / 400) % 2) ? HIGH : LOW);   // parpadeo
  if (hayAlarma && ahora - tBuzzer >= 3000) { tone(PIN_BUZZER, 2000, 150); tBuzzer = ahora; }
}

void ponerBomba(bool on) {
  bombaEncendida = on;
  digitalWrite(PIN_RELE_BOMBA, on ? HIGH : LOW);
  digitalWrite(PIN_LED_BOMBA, on ? HIGH : LOW);
}

// ================================================================== LCD (una sola pantalla)
void linea(int fila, const char* txt) {
  char buf[21];
  snprintf(buf, sizeof(buf), "%-20s", txt);
  lcd.setCursor(0, fila);
  lcd.print(buf);
}

// Indicador de conexión en la esquina del LCD: '*' enviado OK, '!' error, '-' sin servidor
char simboloRed() {
  if (!usarServidor) return '-';
  return ultimoHttp == 200 ? '*' : '!';
}

void mostrarLCD() {
  char l[32];
  if (alarmas) { snprintf(l, sizeof(l), "!%s", textoAlarma()); l[19] = '\0'; }
  else         snprintf(l, sizeof(l), "AquaCycle %s OK", bombaEncendida ? "B:ON " : "B:OFF");
  char fila0[21];
  snprintf(fila0, sizeof(fila0), "%-19s%c", l, simboloRed());
  linea(0, fila0);
  snprintf(l, sizeof(l), "pH:%5.2f EC:%4.2fmS", ph, ec);            linea(1, l);
  snprintf(l, sizeof(l), "T.agua:    %5.1f C", tAgua);               linea(2, l);
  snprintf(l, sizeof(l), "Amb:%4.1fC  HR:%3d%%", tAire, (int)hAire); linea(3, l);
}

// ================================================================== Telemetría
void enviarSerial() {
  char json[220];
  snprintf(json, sizeof(json),
    "{\"ph\":%.2f,\"ec_mScm\":%.2f,\"t_agua\":%.1f,\"t_aire\":%.1f,\"h_aire\":%.0f,\"alarmas\":%u,\"estado\":\"%s\",\"bomba\":%s}",
    ph, ec, tAgua, tAire, hAire, alarmas, textoAlarma(), bombaEncendida ? "true" : "false");
  Serial.println(json);
}

// Envía las lecturas a la API de Hidropónico. La respuesta trae el estado deseado de la bomba.
void enviarServidor() {
  if (!usarServidor) return;
  if (WiFi.status() != WL_CONNECTED) { WiFi.reconnect(); ultimoHttp = -1; return; }   // reintenta en el próximo envío

  JsonDocument doc;                                  // nombres de campos que espera la API
  doc["ph"]          = round(ph * 100) / 100.0;
  doc["ec"]          = round(ec * 100) / 100.0;
  doc["water_temp"]  = round(tAgua * 10) / 10.0;
  doc["temperature"] = round(tAire * 10) / 10.0;
  doc["humidity"]    = round(hAire * 10) / 10.0;
  doc["pump_state"]  = bombaEncendida;
  String body;
  serializeJson(doc, body);

  WiFiClientSecure cliente;
  cliente.setInsecure();                             // simulación: sin validar certificado
  HTTPClient http;
  http.setTimeout(15000);                            // el plan gratuito puede tardar en "despertar"
  http.begin(cliente, String(SERVER_URL) + "/api/devices/" + DEVICE_ID + "/readings");
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Key", DEVICE_KEY);
  ultimoHttp = http.POST(body);
  Serial.printf("[Hidroponico] POST -> HTTP %d\n", ultimoHttp);

  if (ultimoHttp == 200) {
    JsonDocument res;
    if (!deserializeJson(res, http.getString()) && res["pump"].is<bool>()) {
      bool deseado = res["pump"];
      if (deseado != bombaEncendida) {
        ponerBomba(deseado);
        Serial.printf("[Hidroponico] La app ordenó: bomba %s\n", deseado ? "ENCENDIDA" : "APAGADA");
      }
    }
  } else if (ultimoHttp == 401) {
    Serial.println("[Hidroponico] Clave del dispositivo incorrecta (revisa DEVICE_KEY).");
  }
  http.end();
}

// ================================================================== setup / loop
void setup() {
  Serial.begin(115200);
  pinMode(PIN_LED_OK, OUTPUT);
  pinMode(PIN_LED_ALARMA, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_RELE_BOMBA, OUTPUT);
  pinMode(PIN_LED_BOMBA, OUTPUT);
  ponerBomba(false);

  Wire.begin(21, 22);
  lcd.init();
  lcd.backlight();
  linea(0, "   AquaCycle AI");
  linea(1, " Calidad del agua");
  linea(2, " y ambiente");
  linea(3, " Iniciando...");

  dht.setup(PIN_DHT, DHTesp::DHT22);
  ds18b20.begin();
  ds18b20.setWaitForConversion(false);
  ds18b20.requestTemperatures();

  usarServidor = strstr(SERVER_URL, "TU-SERVIDOR") == nullptr;
  if (usarServidor) {
    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_SSID, WIFI_PASS, EN_WOKWI ? 6 : 0);
    linea(3, " Conectando WiFi...");
    for (int i = 0; i < 40 && WiFi.status() != WL_CONNECTED; i++) delay(250);
    Serial.println(WiFi.status() == WL_CONNECTED ? "[WiFi] Conectado" : "[WiFi] Sin conexión, se reintentará");
  } else {
    Serial.println("[Hidroponico] Sin SERVER_URL: funcionando solo en local (LCD, LEDs y monitor serie).");
  }

  delay(1500);
  leerTemperaturas();
  tEnvio = millis() - ENVIO_MS + 3000UL;             // primer envío a los ~3 s
  Serial.println("AquaCycle AI listo.");
}

void loop() {
  unsigned long ahora = millis();
  if (ahora - tRapida >= 500)  { leerAgua();         tRapida = ahora; }
  if (ahora - tLenta  >= 2000) { leerTemperaturas(); tLenta  = ahora; }
  evaluarAlarmas();
  indicadores(ahora);
  if (ahora - tLcd    >= 500)  { mostrarLCD();       tLcd    = ahora; }
  if (ahora - tSerial >= 2000) { enviarSerial();     tSerial = ahora; }
  if (ahora - tEnvio  >= ENVIO_MS) { enviarServidor(); tEnvio = millis(); }
  delay(10);
}
