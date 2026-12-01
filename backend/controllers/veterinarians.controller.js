import { listarVeterinarios } from '../queries/veterinarians.queries.js';

// GET: listar todos los veterinarios
export const obtenerVeterinarios = async (req, res) => {
  try {
    const data = await listarVeterinarios();

    res.status(200).json({
      ok: true,
      total: data.length,
      data
    });

  } catch (err) {
    console.error('Error al obtener veterinarios:', err.message);

    res.status(500).json({
      ok: false,
      error: 'Error al consultar los veterinarios'
    });
  }
};