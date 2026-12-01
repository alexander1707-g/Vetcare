// Handler genérico: responde { ok, total, data } o un error 500 limpio.
export const responderLista = (nombre, obtenerDatos) => async (_req, res) => {
  try {
    const data = await obtenerDatos();
    res.json({ ok: true, total: data.length, data });
  } catch (err) {
    console.error(`❌ ${nombre}:`, err.message);
    res.status(500).json({ ok: false, error: 'No se pudo generar el reporte' });
  }
};
