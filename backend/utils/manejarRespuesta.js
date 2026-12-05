// Maneja las respuestas de los reportes
export const responderLista = (nombre, obtenerDatos) => async (_req, res) => {
  try {
    const data = await obtenerDatos();

    if (!Array.isArray(data)) {
      throw new Error('El resultado no es una lista');
    }

    res.json({
      ok: true,
      total: data.length,
      data
    });

  } catch (err) {
    console.error(`${nombre}:`, err.message);

    res.status(500).json({
      ok: false,
      error: 'No se pudo generar el reporte'
    });
  }
};
