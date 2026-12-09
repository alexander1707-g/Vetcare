/**
 * VetCare - API REST (Express + PostgreSQL).
 * Local: npm start -> http://localhost:3000
 */
import express from 'express';
import cors from 'cors';
import config from './config.js';
import { query } from './db.js';
import veterinariansRoutes from './routes/veterinarians.routes.js';
import apiRoutes from './routes/index.js';
import authRoutes from './routes/auth.routes.js';
import { autenticarToken } from './middleware/auth.middleware.js';
import { autorizarRol } from './middleware/roles.middleware.js';
import { crearAdministradorSiNoExiste } from './models/auth.model.js';
import { validarLongitudContrasena } from './validators/contrasena.validator.js';

const app = express();

// CORS: permite que el front (Vercel) llame a esta API
app.use(cors({ origin: config.corsOrigins.includes('*') ? '*' : config.corsOrigins }));
app.use(express.json());

// Login público. El resto de la API queda protegido.
app.use('/api/auth', authRoutes);

// Confirma que el servidor está vivo (no toca la BD)
app.get('/', (_req, res) => res.json({ ok: true, servicio: 'VetCare API' }));

/** GET /api/health - Prueba la conexión a la base de datos. */
app.get('/api/health', async (_req, res) => {
  try {
    const [info] = await query(
      `SELECT current_database() AS base_datos,
              current_user       AS usuario,
              NOW()::text        AS hora_servidor`
    );
    res.json({ ok: true, ...info });
  } catch (err) {
    console.error(' /api/health:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Toda la información y operación del sistema requiere un JWT válido.
app.use('/api/veterinarios', autenticarToken, autorizarRol('admin'), veterinariansRoutes);
app.use('/api', autenticarToken);

/** GET /api/tablas - Lista las tablas existentes (no depende de ningún esquema concreto). */
app.get('/api/tablas', autorizarRol('admin'), async (_req, res) => {
  try {
    const data = await query(
      `SELECT table_schema AS esquema, table_name AS tabla
       FROM information_schema.tables
       WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
       ORDER BY table_schema, table_name`
    );
    res.json({ ok: true, total: data.length, data });
  } catch (err) {
    console.error(' /api/tablas:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.use('/api', autorizarRol('admin'), apiRoutes);

app.use((_req, res) => res.status(404).json({ ok: false, error: 'Endpoint no encontrado' }));

// Manejo de errores: un JSON mal formado en el cuerpo responde 400 en vez de la página HTML por defecto
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, error: 'El cuerpo de la petición no es un JSON válido' });
  }
  console.error(' Error no controlado:', err.message);
  res.status(500).json({ ok: false, error: 'Error interno del servidor' });
});

if (!config.auth.jwtSecret) {
  console.warn('⚠️ Falta JWT_SECRET; el login permanecerá deshabilitado.');
} else if (config.auth.jwtSecret.length < 32) {
  console.warn('⚠️ JWT_SECRET debe tener al menos 32 caracteres.');
}
if (!config.auth.adminEmail || !config.auth.adminPassword) {
  console.warn('⚠️ Faltan ADMIN_EMAIL o ADMIN_PASSWORD; no se sincronizará una cuenta administradora.');
} else if (validarLongitudContrasena(config.auth.adminPassword)) {
  console.warn('⚠️ ADMIN_PASSWORD debe tener entre 8 y 20 caracteres.');
}

if (
  config.auth.adminEmail &&
  !validarLongitudContrasena(config.auth.adminPassword)
) {
  crearAdministradorSiNoExiste({
    email: config.auth.adminEmail,
    password: config.auth.adminPassword,
  }).catch((error) => {
    console.error('Error al crear el administrador inicial:', error);
  });
}

app.listen(config.port, () => {
  console.log(`API VetCare escuchando en el puerto ${config.port}`);
});
