/* =====================================================================
   VetCare - Configuración general
   La URL de la API NO está escrita aquí: viene de la variable de entorno
   API_URL (Vercel o frontend/.env.local), que scripts/generar-env.js
   vuelca en js/env.js durante el build.
   ===================================================================== */

const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

// Solo en desarrollo hay un valor de respaldo; en producción API_URL es obligatoria.
window.API_URL = (window.ENV && window.ENV.API_URL) || (isLocal ? 'http://localhost:3000' : '');

if (!window.API_URL) {
  console.error('VetCare: falta API_URL. Defínela en las variables de entorno de Vercel y vuelve a desplegar.');
}

// URL base sin barra final; la usan todas las peticiones del archivo api.js.
const URL_BASE_DE_LA_API = (window.API_URL || '').replace(/\/$/, '');
