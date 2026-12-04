import { readFile } from 'node:fs/promises';
import { pool } from './db.js';

const sql = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
await pool.query(sql);
// Si se define DEVICE_KEY, se usa como clave del dispositivo de ejemplo
if (process.env.DEVICE_KEY) {
  await pool.query('UPDATE devices SET device_key = $1 WHERE id = $2', [process.env.DEVICE_KEY, 'hidroponico-01']);
}
console.log('✔ Esquema aplicado');
await pool.end();
