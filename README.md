# Hidropónico 🌱: monitoreo del sistema hidropónico ESPOCH (v2)

Esta es nuestra propia plataforma para reemplazar a Blynk, sin límite de datos por mes.
Hay **una sola base de código** para tres destinos: **APK de Android, iOS y página web** (la "plataforma" para la computadora).

```
 ESP32 real  ─┐
              ├─HTTPS POST──▶  API Node.js  ──▶  PostgreSQL
 Wokwi (sim) ─┘                (servidor en la nube)
                                                 │  WebSocket (tiempo real)
                                                 ▼
                                   App React Native / Expo
                                   (Android APK · iOS · Web)
```

| Carpeta     | Qué es                                                                 |
|-------------|------------------------------------------------------------------------|
| `backend/`  | API REST + WebSocket (Express + Socket.IO) con PostgreSQL               |
| `mobile/`   | App híbrida con Expo (React Native + TypeScript)                       |
| `firmware/` | Programa del ESP32 real que envía los datos y obedece la orden de la bomba |
| `wokwi/`    | El mismo sistema simulado en [Wokwi](https://wokwi.com), para probar sin hardware |
| `docs/`     | Capturas de la app                                                     |

## Tecnologías elegidas y por qué

- **Expo (React Native)**: con React generas el APK de Android, la app de iOS y la versión web desde el mismo código. El APK se compila en la nube con EAS, así que no necesitas Android Studio ni una Mac.
- **PostgreSQL**: es una base de datos profesional y gratuita. Es mejor opción que el "Excel online" para guardar series de tiempo y para consultar historiales.
- **Node.js + Socket.IO**: el ESP32 manda los datos por HTTP (es lo más simple de programar) y el servidor los reenvía al instante a todas las apps abiertas.
- **Hosting sugerido (con plan gratuito para empezar)**: la base de datos en [Neon](https://neon.tech) o Supabase (PostgreSQL administrado) y la API en [Render](https://render.com) o Railway. Así el ESP32 puede estar en cualquier red WiFi con internet.

## Funciones de la app (v2, diseño propio)

| Pantalla | Qué muestra |
|---|---|
| **Inicio** | Anillo de "salud del cultivo" (porcentaje de sensores en rango), una tarjeta por sensor con su valor, estado (Óptimo/Bajo/Alto), zona óptima y tendencia reciente, y el botón de la bomba |
| **Historial** | Gráfica por sensor (6 h, 24 h o 7 días) con la zona óptima sombreada y puntos rojos donde salió de rango; mínimo, promedio, máximo y % de tiempo en rango; descarga a Excel |
| **Alertas** | Cada vez que un parámetro salió de su rango: cuándo empezó, cuándo terminó y el valor pico |
| **Ajustes** | Editar los rangos óptimos, el modo demostración y la conexión al servidor |

Cuando un valor sale de su rango, la tarjeta se pone **en rojo** y aparece un número en la pestaña de Alertas.

![Inicio](docs/v2-inicio.png)

## Simular el sistema en Wokwi (sin hardware)

La carpeta `wokwi/` contiene el proyecto **AquaCycle AI** de la ingeniera, adaptado para enviar los datos a nuestra plataforma **en lugar de a Blynk**. Mantiene los mismos sensores, pines, rangos, pantalla LCD 20x4, LEDs de OK y alarma y zumbador, y suma un relé con un LED azul para la bomba (GPIO26/27).

1. Publica el servidor (sección *Publicar el servidor* más abajo). Wokwi necesita una URL pública; `localhost` no le sirve.
2. En wokwi.com, crea un proyecto **nuevo** de ESP32 y pega los tres archivos de `wokwi/`: `sketch.ino`, `diagram.json` y `libraries.txt`. No modifiques el proyecto original de la ingeniera.
3. En `sketch.ino`, cambia `SERVER_URL` por la URL de tu servidor y `DEVICE_KEY` por la clave del dispositivo.
4. Presiona ▶. En la esquina superior derecha del LCD aparece `*` si el último envío funcionó, `!` si falló y `-` si no hay servidor configurado.
5. Mueve los potenciómetros de pH y EC, o haz clic en el DHT22 o el DS18B20, para cambiar los valores. La app se actualiza en unos 10 segundos y marca en rojo lo que salga de rango.
6. Enciende la bomba desde la app: en el siguiente envío se prende el LED azul y en el LCD aparece `B:ON`.

## Sensores (según los requisitos del ingeniero)

| Variable              | Campo JSON    | Rango por defecto | Sensor sugerido |
|-----------------------|---------------|-------------------|-----------------|
| Temperatura ambiente  | `temperature` | 15–35 °C          | DHT22           |
| Humedad               | `humidity`    | 40–90 %           | DHT22           |
| Temperatura del agua  | `water_temp`  | 18–30 °C          | DS18B20         |
| pH                    | `ph`          | 6.0–7.5           | pH analógico    |
| Conductividad (EC)    | `ec`          | 0.5–2.0 mS/cm     | EC/TDS analógico |

Cuando un valor sale de su rango, la app lo muestra en **rojo** junto con un aviso. Los rangos se guardan en la tabla `thresholds` y se pueden cambiar con `PUT /api/devices/:id/thresholds`. Ajústalos al cultivo.

## Probarlo en tu computadora

**1. Base de datos** (requiere Docker)
```bash
docker compose up -d
```

**2. API**
```bash
cd backend
```
```bash
cp .env.example .env && npm install && npm run migrate && npm run dev
```

**3. Simulador** (lo usas en lugar del ESP32 mientras no tengas el hardware conectado)
```bash
cd backend && npm run simulate
```

**4. App**
```bash
cd mobile && npm install && npx expo start
```
- Para la **web**, presiona `w`.
- Para el **celular**, instala *Expo Go* y escanea el QR. El celular tiene que estar en la misma red WiFi que la computadora.
- En **Ajustes**, pon la URL del servidor (por ejemplo `http://IP-DE-TU-PC:3000`), el token (`APP_TOKEN` del `.env`) y el ID `hidroponico-01`.

## Modo demostración

La app arranca en **modo demostración**: muestra datos simulados sin conectarse a ningún servidor. Sirve para enseñar la interfaz antes de publicar el servidor.
Para usar el sistema real, ve a **Ajustes**, desactiva el modo demostración, escribe la URL del servidor y presiona Guardar.

## Descargar el APK desde GitHub

Cada vez que subes cambios a `main`, GitHub Actions compila el APK automáticamente.
Para descargarlo, entra a la pestaña **Actions** del repositorio, abre el último run de "APK Android" y baja el archivo **hidroponico-apk**, que viene en un zip.

## Generar el APK con EAS (alternativa)

```bash
npm install -g eas-cli
```
```bash
cd mobile && eas login
```
```bash
eas build -p android --profile apk
```
Al terminar, EAS te da un enlace para descargar el `.apk`. Lo compartes, se instala y listo.
Para iOS se necesita una cuenta de Apple Developer (`eas build -p ios --profile preview-ios`).

## Publicar el servidor (para que funcione desde cualquier red)

**Render (servidor) + Neon (base de datos), ambos gratis:**
1. En [neon.tech](https://neon.tech), entra con GitHub y crea un proyecto `hidroponico` en la región **AWS US East (N. Virginia)**. Copia el *connection string* (`postgresql://...`).
2. En [render.com](https://render.com), entra con GitHub y ve a **New → Blueprint**. Elige este repositorio y pega el `DATABASE_URL` de Neon cuando te lo pida.
3. Cuando termine, abre `hidroponico-api`. Su URL (por ejemplo `https://hidroponico-api.onrender.com`) va en `SERVER_URL` del ESP32 o de Wokwi, y en Ajustes de la app.
4. En la pestaña **Environment** del servicio están el `APP_TOKEN` (para la app) y la `DEVICE_KEY` (para el ESP32).

> Las tablas se crean solas al arrancar el servidor. El servidor gratis de Render se duerme tras 15 minutos sin datos; como el ESP32 envía cada 10 segundos, normalmente se mantiene despierto.

## API

| Método | Ruta | Quién | Descripción |
|---|---|---|---|
| POST | `/api/devices/:id/readings` | ESP32 (`X-Device-Key`) | Guarda una lectura y responde `{ "pump": true/false }` |
| GET | `/api/devices/:id` | App (`Bearer`) | Dispositivo, última lectura y rangos |
| GET | `/api/devices/:id/history?hours=24` | App | Promedios para las gráficas |
| GET | `/api/devices/:id/alerts?hours=24` | App | Lecturas fuera de rango |
| POST | `/api/devices/:id/pump` | App | `{ "on": true }` enciende la bomba |
| PUT | `/api/devices/:id/thresholds` | App | Cambia los rangos |
| GET | `/api/devices/:id/export.csv?hours=168&token=...` | App | Descarga los datos para abrirlos en Excel |

## Pendiente para próximas versiones

- [ ] Notificaciones push cuando un valor sale de rango (aunque la app esté cerrada)
- [ ] Usuarios y login (hoy hay un único token compartido)
- [ ] Respuesta inmediata de la bomba con MQTT (hoy tarda hasta 30 s, hasta el siguiente envío del ESP32)
- [ ] Modo automático de la bomba por horario o por sensores
- [ ] Configurar el WiFi del ESP32 desde el celular (WiFiManager)
- [ ] Ícono y pantalla de inicio propios
- [ ] Publicación en la Play Store y en la App Store
