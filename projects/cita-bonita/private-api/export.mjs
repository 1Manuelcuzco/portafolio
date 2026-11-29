// Owner-only utility; do not copy into dist/. Token stays in the environment.
import { mkdir, writeFile } from 'node:fs/promises';
const origin = process.argv[2], token = process.env.PIPO_ADMIN_TOKEN;
if (!origin || !token) { console.error('Uso: configurar PIPO_ADMIN_TOKEN y ejecutar node private-api/export.mjs https://TU-RECEPTOR.workers.dev [--test]'); process.exit(1); }
const plansOnly = process.argv.includes('--plans');
const url = new URL(plansOnly ? '/admin/plans' : '/admin/export', origin);
if (url.protocol !== 'https:' && !['localhost','127.0.0.1'].includes(url.hostname)) throw Error('Se requiere HTTPS.');
url.searchParams.set('mode', process.argv.includes('--test') ? 'test' : 'live');
const events = []; let report;
do {
  const response = await fetch(url, { headers: { Authorization: 'Bearer ' + token } });
  if (!response.ok) throw Error('No se pudo exportar: HTTP ' + response.status);
  const page = await response.json(); events.push(...(plansOnly ? page.plans : page.events)); report = page;
  if (page.nextCursor !== null) url.searchParams.set('cursor', String(page.nextCursor)); else break;
} while (true);
const folder = new URL('../private-data/', import.meta.url);
await mkdir(folder, { recursive: true });
const path = new URL('pipo-' + (plansOnly?'planes-':'historial-') + report.mode + '-' + new Date().toISOString().replace(/[:.]/g,'-') + '.json', folder);
await writeFile(path, JSON.stringify({ ...report, ...(plansOnly ? {plans:events} : {events}), nextCursor: null }, null, 2), { flag: 'wx' });
console.log('JSON guardado en ' + decodeURIComponent(path.pathname));
