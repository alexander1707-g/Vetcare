/* =====================================================================
   VetCare - Configuración general
   URL base de la API (local o Render).
   ===================================================================== */

const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

window.API_URL = isLocal
  ? 'http://localhost:3000'
  : 'https://vetcare-k3uk.onrender.com';

// URL base sin barra final; la usan todas las peticiones del archivo api.js.
const URL_BASE_DE_LA_API = (window.API_URL || '').replace(/\/$/, '');
