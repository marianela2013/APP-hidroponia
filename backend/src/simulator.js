// Simula el ESP32 enviando datos (útil para probar la app sin hardware).
// Uso: node src/simulator.js [url] [deviceId] [deviceKey] [segundos]
const [url = 'http://localhost:3000', id = 'aquasense-01', key = 'cambia-esta-clave', every = '5'] = process.argv.slice(2);
let pump = false;
const jitter = (base, amp) => Math.round((base + (Math.random() - 0.5) * amp) * 100) / 100;

async function send() {
  const body = {
    temperature: jitter(26, 3), humidity: jitter(62, 8), water_temp: jitter(21, 2),
    ph: jitter(6.1, 0.8), ec: jitter(1.6, 0.5), pump_state: pump,
  };
  try {
    const res = await fetch(`${url}/api/devices/${id}/readings`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Device-Key': key }, body: JSON.stringify(body),
    });
    const data = await res.json();
    if (typeof data.pump === 'boolean') pump = data.pump; // aplicar orden de la app
    console.log(new Date().toLocaleTimeString(), res.status, body, '-> bomba', pump ? 'ON' : 'OFF');
  } catch (e) { console.error('Error:', e.message); }
}
send();
setInterval(send, Number(every) * 1000);
