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

const app = express();

// CORS: permite que el front (Vercel) llame a esta API
app.use(cors({ origin: config.corsOrigins.includes('*') ? '*' : config.corsOrigins }));
app.use(express.json());

// Rutas del módulo de veterinarios
app.use('/api/veterinarios', veterinariansRoutes);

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

/** GET /api/tablas - Lista las tablas existentes (no depende de ningún esquema concreto). */
app.get('/api/tablas', async (_req, res) => {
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

// Mascotas (CRUD y reportes) y demás módulos agrupados en routes/index.js
app.use('/api', apiRoutes);

app.use((_req, res) => res.status(404).json({ ok: false, error: 'Endpoint no encontrado' }));

// Manejo de errores: un JSON mal formado en el cuerpo responde 400 en vez de la página HTML por defecto
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, error: 'El cuerpo de la petición no es un JSON válido' });
  }
  console.error(' Error no controlado:', err.message);
  res.status(500).json({ ok: false, error: 'Error interno del servidor' });
});

app.listen(config.port, () => console.log(` API VetCare escuchando en el puerto ${config.port}`));
