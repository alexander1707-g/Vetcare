import { listarVeterinarios, contarVeterinarios } from '../queries/veterinarians.queries.js';

const CAMPOS_VALIDOS = ['veterinario', 'cliente'];

// Convierte a entero y lo mantiene dentro de [min, max]
const entero = (valor, porDefecto, min, max) => {
  const n = Number.parseInt(valor, 10);
  return Number.isNaN(n) ? porDefecto : Math.min(Math.max(n, min), max);
};

// GET /api/veterinarios?q=ana&campo=cliente&limite=10&pagina=2
export const obtenerVeterinarios = async (req, res) => {
  try {
    // Se escapan \ % _ para que el usuario no use comodines de ILIKE
    const texto = String(req.query.q ?? '').trim().slice(0, 60).replace(/[\\%_]/g, '\\$&');
    const campo = CAMPOS_VALIDOS.includes(req.query.campo) ? req.query.campo : 'veterinario';
    const limite = entero(req.query.limite, 10, 1, 100);
    const pagina = entero(req.query.pagina, 1, 1, 100000);

    const total = await contarVeterinarios({ texto, campo });
    const paginas = Math.max(1, Math.ceil(total / limite));
    const paginaActual = Math.min(pagina, paginas);
    const desplazamiento = (paginaActual - 1) * limite;

    const data = await listarVeterinarios({ texto, campo, limite, desplazamiento });

    res.status(200).json({ ok: true, total, pagina: paginaActual, paginas, limite, data });
  } catch (err) {
    console.error('Error al obtener veterinarios:', err.message);
    res.status(500).json({ ok: false, error: 'Error al consultar los veterinarios' });
  }
};
