-- Hidropónico - esquema PostgreSQL (v1)

CREATE TABLE IF NOT EXISTS devices (
  id            TEXT PRIMARY KEY,              -- p.ej. 'invernadero-01'
  name          TEXT NOT NULL,
  device_key    TEXT NOT NULL,                 -- clave secreta que usa el ESP32
  pump_on       BOOLEAN NOT NULL DEFAULT FALSE, -- estado DESEADO de la bomba (lo manda la app)
  pump_mode     TEXT NOT NULL DEFAULT 'manual' CHECK (pump_mode IN ('manual','auto')),
  last_seen_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Lecturas de sensores. Columnas opcionales: el ESP32 envía las que tenga.
CREATE TABLE IF NOT EXISTS readings (
  id           BIGSERIAL PRIMARY KEY,
  device_id    TEXT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  recorded_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  temperature  REAL,   -- °C ambiente
  humidity     REAL,   -- % humedad relativa
  water_temp   REAL,   -- °C solución nutritiva
  ph           REAL,
  ec           REAL,   -- conductividad eléctrica, mS/cm
  tds          REAL,   -- ppm (opcional, derivado de EC)
  water_level  REAL,   -- % del tanque
  light        REAL,   -- lux
  pump_state   BOOLEAN -- estado REAL de la bomba reportado por el ESP32
);
-- Migración para bases creadas antes de añadir EC
ALTER TABLE readings ADD COLUMN IF NOT EXISTS ec REAL;

CREATE INDEX IF NOT EXISTS readings_device_time_idx ON readings (device_id, recorded_at DESC);

-- Rangos aceptables por sensor (para alertas en la app)
CREATE TABLE IF NOT EXISTS thresholds (
  device_id  TEXT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  metric     TEXT NOT NULL,
  min_value  REAL,
  max_value  REAL,
  PRIMARY KEY (device_id, metric)
);

-- Dispositivo de ejemplo (cambia la clave en producción)
INSERT INTO devices (id, name, device_key)
VALUES ('hidroponico-01', 'HIDROPÓNICO', 'cambia-esta-clave')
ON CONFLICT (id) DO NOTHING;

-- Rangos del proyecto AquaCycle AI (compatibles con peces y plantas)
INSERT INTO thresholds (device_id, metric, min_value, max_value) VALUES
  ('hidroponico-01', 'temperature', 15, 35),
  ('hidroponico-01', 'humidity',    40, 90),
  ('hidroponico-01', 'water_temp',  18, 30),
  ('hidroponico-01', 'ph',          6.0, 7.5),
  ('hidroponico-01', 'ec',          0.5, 2.0)
ON CONFLICT DO NOTHING;
