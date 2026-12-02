# AquaSense 🌱: monitoreo de un sistema hidropónico (v1)

Esta es nuestra propia plataforma para reemplazar a Blynk, sin límite de datos por mes.
Hay **una sola base de código** para tres destinos: **APK de Android, iOS y página web** (la "plataforma" para la computadora).

```
 ESP32 + sensores ──HTTPS POST cada 30 s──▶  API Node.js  ──▶  PostgreSQL
 (cualquier WiFi con internet)               (servidor en la nube)
                                                 │  WebSocket (tiempo real)
                                                 ▼
                                   App React Native / Expo
                                   (Android APK · iOS · Web)
```

| Carpeta     | Qué es                                                                 |
|-------------|------------------------------------------------------------------------|
| `backend/`  | API REST + WebSocket (Express + Socket.IO) con PostgreSQL               |
| `mobile/`   | App híbrida con Expo (React Native + TypeScript)                       |
| `firmware/` | Programa del ESP32 que envía los datos y obedece la orden de la bomba   |
| `docs/`     | Capturas de la v1                                                      |

## Tecnologías elegidas y por qué

- **Expo (React Native)**: con React generas el APK de Android, la app de iOS y la versión web desde el mismo código. El APK se compila en la nube con EAS, así que no necesitas Android Studio ni una Mac.
- **PostgreSQL**: es una base de datos profesional y gratuita. Es mejor opción que el "Excel online" para guardar series de tiempo y para consultar historiales.
- **Node.js + Socket.IO**: el ESP32 manda los datos por HTTP (es lo más simple de programar) y el servidor los reenvía al instante a todas las apps abiertas.
- **Hosting sugerido (con plan gratuito para empezar)**: la base de datos en [Neon](https://neon.tech) o Supabase (PostgreSQL administrado) y la API en [Render](https://render.com) o Railway. Así el ESP32 puede estar en cualquier red WiFi con internet.

## Sensores (según los requisitos del ingeniero)

| Variable              | Campo JSON    | Rango por defecto | Sensor sugerido |
|-----------------------|---------------|-------------------|-----------------|
| Temperatura ambiente  | `temperature` | 18–30 °C          | DHT22           |
| Humedad               | `humidity`    | 50–80 %           | DHT22           |
| Temperatura del agua  | `water_temp`  | 18–24 °C          | DS18B20         |
| pH                    | `ph`          | 5.5–6.5           | pH analógico    |
| Conductividad (EC)    | `ec`          | 1.2–2.4 mS/cm     | EC/TDS analógico |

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
- En **Ajustes**, pon la URL del servidor (por ejemplo `http://IP-DE-TU-PC:3000`), el token (`APP_TOKEN` del `.env`) y el ID `aquasense-01`.

## Modo demostración

La app arranca en **modo demostración**: muestra datos simulados sin conectarse a ningún servidor. Sirve para enseñar la interfaz antes de publicar el servidor.
Para usar el sistema real, ve a **Ajustes**, desactiva el modo demostración, escribe la URL del servidor y presiona Guardar.

## Descargar el APK desde GitHub

Cada vez que subes cambios a `main`, GitHub Actions compila el APK automáticamente.
Para descargarlo, entra a la pestaña **Actions** del repositorio, abre el último run de "APK Android" y baja el archivo **aquasense-apk**, que viene en un zip.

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

1. Crea una base de datos en Neon y copia la `DATABASE_URL`.
2. En Render, crea un *Web Service* apuntando a la carpeta `backend/`. El comando de build es `npm install && npm run migrate` y el de inicio es `npm start`. Variables de entorno: `DATABASE_URL`, `DATABASE_SSL=true` y `APP_TOKEN`.
3. Pon esa URL en `SERVER_URL` del firmware y en Ajustes de la app.
4. **Cambia** la `device_key` del dispositivo (tabla `devices`) y el `APP_TOKEN`.

## API

| Método | Ruta | Quién | Descripción |
|---|---|---|---|
| POST | `/api/devices/:id/readings` | ESP32 (`X-Device-Key`) | Guarda una lectura y responde `{ "pump": true/false }` |
| GET | `/api/devices/:id` | App (`Bearer`) | Dispositivo, última lectura y rangos |
| GET | `/api/devices/:id/history?hours=24` | App | Promedios para las gráficas |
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
