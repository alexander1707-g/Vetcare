/**
 * VetCare - Genera frontend/js/env.js a partir de variables de entorno.
 *
 * El frontend es HTML/JS estático (sin bundler), así que el navegador no puede
 * leer process.env. Este script corre en el BUILD (Vercel o tu PC), lee las
 * variables y escribe js/env.js, que config.js usa después.
 *
 * Orden de lectura: variables del sistema (Vercel) > frontend/.env.local > frontend/.env
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Carga un archivo .env sin pisar variables que ya existan (las de Vercel mandan).
function cargarArchivoEnv(nombre) {
  const ruta = path.join(raiz, nombre);
  if (!fs.existsSync(ruta)) return;
  for (const linea of fs.readFileSync(ruta, 'utf8').split(/\r?\n/)) {
    const m = linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m || linea.trim().startsWith('#')) continue;
    const valor = m[2].replace(/^(['"])(.*)\1$/, '$2');
    if (process.env[m[1]] === undefined) process.env[m[1]] = valor;
  }
}
cargarArchivoEnv('.env.local');
cargarArchivoEnv('.env');

const apiUrl = (process.env.API_URL || '').trim().replace(/\/+$/, '');
const enVercel = Boolean(process.env.VERCEL);

if (!apiUrl) {
  const mensaje = '❌ Falta la variable API_URL (ver frontend/.env.example).';
  if (enVercel) {
    console.error(`${mensaje} Defínela en Vercel > Settings > Environment Variables.`);
    process.exit(1);
  }
  console.warn(`${mensaje} En local se usará http://localhost:3000.`);
}

if (apiUrl && !/^https?:\/\//.test(apiUrl)) {
  console.error('❌ API_URL debe empezar por http:// o https://');
  process.exit(1);
}

const contenido = `/* Archivo GENERADO por scripts/generar-env.js. No lo edites ni lo subas a git. */
window.ENV = ${JSON.stringify({ API_URL: apiUrl })};
`;

fs.writeFileSync(path.join(raiz, 'js', 'env.js'), contenido);
console.log(`✅ js/env.js generado (API_URL = ${apiUrl || '(vacía, se usará localhost)'})`);
