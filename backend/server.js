// =====================================================================
//  VetCare - API mínima para probar la conexión front -> back -> BD
//  Local:  npm start  ->  http://localhost:3000
// =====================================================================
import dotenv from 'dotenv';
dotenv.config({ path: ['.env.local', '.env'] }); // en Render se usan las variables del panel
import express from 'express';
import cors from 'cors';
import { query } from './db.js';
import veterinariansRoutes from './routes/veterinarians.routes.js';
import apiRoutes from './routes/index.js';

const app = express();
const PORT = process.env.PORT || 3000;

// CORS: permite que el front (Vercel) llame a esta API
const origenes = (process.env.CORS_ORIGIN || '*').split(',').map((s) => s.trim());
app.use(cors({ origin: origenes.includes('*') ? '*' : origenes }));
app.use(express.json({ strict: false }));

// Rutas del módulo de veterinarios
app.use('/api/veterinarios', veterinariansRoutes);

// Raíz: confirma que el servidor está vivo (no toca la BD)
app.get('/', (_req, res) => res.json({ ok: true, servicio: 'VetCare API' }));

// 1) Prueba de conexión a la base de datos
app.get('/api/health', async (_req, res) => {
  try {
    const [info] = await query(
      `SELECT current_database() AS base_datos,
              current_user       AS usuario,
              NOW()::text        AS hora_servidor`
    );
    res.json({ ok: true, ...info });
  } catch (err) {
    console.error('❌ /api/health:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// 2) Lista las tablas existentes (no depende de ningún esquema concreto)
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
    console.error('❌ /api/tablas:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// 3) Consulta simple de datos reales: 10 mascotas
app.get('/api/mascotas', async (_req, res) => {
  try {
    const data = await query('SELECT id, name FROM vetcare.pets ORDER BY id LIMIT 10');
    res.json({ ok: true, total: data.length, data });
  } catch (err) {
    console.error('❌ /api/mascotas:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Rutas modulares (reportes, etc.)
app.use('/api', apiRoutes);

app.use((_req, res) => res.status(404).json({ ok: false, error: 'Endpoint no encontrado' }));

app.listen(PORT, () => console.log(`✅ API VetCare escuchando en el puerto ${PORT}`));
