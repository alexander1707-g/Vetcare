import {
    listarVeterinarios,
    contarVeterinarios,
    obtenerVeterinario,
    crearVeterinario,
    editarVeterinario,
    desactivarVeterinario,
    activarVeterinario,
    listarEspecialidades
} from '../models/veterinarians.model.js';

import { validarVeterinario } from '../utils/validarVeterinario.js';
import { responderError } from '../utils/erroresBD.js';

// Convierte un valor en entero y limita su rango.
const limitarEntero = (valor, valorPorDefecto, minimo, maximo) => {
    const numero = Number(valor);

    if (!Number.isInteger(numero)) {
        return valorPorDefecto;
    }

    return Math.min(Math.max(numero, minimo), maximo);
};

// Devuelve la fecha AAAA-MM-DD si es real; si no, null (se ignora el filtro).
const fechaValida = (valor) => {
    const texto = String(valor ?? '').trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
        return null;
    }

    const fecha = new Date(`${texto}T00:00:00Z`);

    return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === texto
        ? texto
        : null;
};

// Valida el identificador recibido en la ruta.
const validarId = (peticion, respuesta) => {
    const texto = peticion.params.id;
    const identificador = /^\d+$/.test(texto) ? Number(texto) : NaN;

    if (!Number.isSafeInteger(identificador) || identificador <= 0 || identificador > 2147483647) {
        respuesta.status(400).json({
            ok: false,
            error: 'El identificador debe ser un entero positivo'
        });

        return null;
    }

    return identificador;
};

// GET /api/veterinarios?q=ana&campo=veterinario&limite=10&pagina=1
export const obtenerVeterinarios = async (peticion, respuesta) => {
    try {
        const texto = String(peticion.query.q ?? '')
            .trim()
            .slice(0, 60)
            .replace(/[\\%_]/g, '\\$&');

        const campo = ['veterinario', 'cliente'].includes(peticion.query.campo)
            ? peticion.query.campo
            : 'veterinario';

        const estado = {
            activos: true,
            inactivos: false
        }[peticion.query.estado] ?? null;

        const limite = limitarEntero(peticion.query.limite, 10, 1, 50);
        const pagina = limitarEntero(peticion.query.pagina, 1, 1, 100000);

        // Rango de fechas de la cita (ambos extremos incluidos y opcionales).
        const desde = fechaValida(peticion.query.desde);
        const hasta = fechaValida(peticion.query.hasta);

        const total = await contarVeterinarios({ texto, campo, estado, desde, hasta });

        const paginas = Math.max(1, Math.ceil(total / limite));
        const paginaActual = Math.min(pagina, paginas);
        const desplazamiento = (paginaActual - 1) * limite;

        const veterinarios = await listarVeterinarios({
            texto,
            campo,
            estado,
            limite,
            desplazamiento,
            desde,
            hasta
        });

        respuesta.json({
            ok: true,
            total,
            pagina: paginaActual,
            paginas,
            limite,
            data: veterinarios
        });

    } catch (error) {
        responderError(respuesta, error, 'GET /api/veterinarios');
    }
};

// GET /api/veterinarios/:id
export const obtenerVeterinarioPorId = async (peticion, respuesta) => {
    const identificador = validarId(peticion, respuesta);

    if (identificador === null) return;

    try {
        const veterinario = await obtenerVeterinario(identificador);

        if (!veterinario) {
            return respuesta.status(404).json({
                ok: false,
                error: 'Veterinario no encontrado'
            });
        }

        respuesta.json({
            ok: true,
            data: veterinario
        });

    } catch (error) {
        responderError(respuesta, error, 'GET /api/veterinarios/:id');
    }
};

// GET /api/veterinarios/especialidades
export const obtenerEspecialidades = async (_peticion, respuesta) => {
    try {
        const especialidades = await listarEspecialidades();

        respuesta.json({
            ok: true,
            total: especialidades.length,
            data: especialidades
        });

    } catch (error) {
        responderError(respuesta, error, 'GET /api/veterinarios/especialidades');
    }
};

// POST /api/veterinarios
export const registrarVeterinario = async (peticion, respuesta) => {
    const { errores, datos } = validarVeterinario(peticion.body);

    if (Object.keys(errores).length > 0) {
        return respuesta.status(400).json({
            ok: false,
            error: 'Revise los campos marcados',
            errores
        });
    }

    try {
        const identificador = await crearVeterinario(datos);

        respuesta.status(201).json({
            ok: true,
            id: identificador,
            mensaje: 'Veterinario creado correctamente'
        });

    } catch (error) {
        responderError(respuesta, error, 'POST /api/veterinarios');
    }
};

// PUT /api/veterinarios/:id
export const actualizarVeterinario = async (peticion, respuesta) => {
    const identificador = validarId(peticion, respuesta);

    if (identificador === null) return;

    const { errores, datos } = validarVeterinario(peticion.body, {
        preservarEstadoOmitido: true
    });

    if (Object.keys(errores).length > 0) {
        return respuesta.status(400).json({
            ok: false,
            error: 'Revise los campos marcados',
            errores
        });
    }

    try {
        const veterinario = await editarVeterinario(identificador, datos);

        if (!veterinario) {
            return respuesta.status(404).json({
                ok: false,
                error: 'Veterinario no encontrado'
            });
        }

        respuesta.json({
            ok: true,
            id: veterinario.id,
            mensaje: 'Veterinario actualizado correctamente'
        });

    } catch (error) {
        responderError(respuesta, error, 'PUT /api/veterinarios/:id');
    }
};

// DELETE /api/veterinarios/:id
// Desactiva el veterinario sin eliminar su registro.
export const desactivarVeterinarioPorId = async (peticion, respuesta) => {
    const identificador = validarId(peticion, respuesta);

    if (identificador === null) return;

    try {
        const veterinario = await desactivarVeterinario(identificador);

        if (!veterinario) {
            return respuesta.status(404).json({
                ok: false,
                error: 'Veterinario no encontrado'
            });
        }

        respuesta.json({
            ok: true,
            id: veterinario.id,
            mensaje: 'Veterinario desactivado correctamente'
        });

    } catch (error) {
        responderError(respuesta, error, 'DELETE /api/veterinarios/:id');
    }
};

// PATCH /api/veterinarios/:id/activar
export const activarVeterinarioPorId = async (peticion, respuesta) => {
    const identificador = validarId(peticion, respuesta);

    if (identificador === null) return;

    try {
        const veterinario = await activarVeterinario(identificador);

        if (!veterinario) {
            return respuesta.status(404).json({
                ok: false,
                error: 'Veterinario no encontrado'
            });
        }

        respuesta.json({
            ok: true,
            id: veterinario.id,
            mensaje: 'Veterinario activado correctamente'
        });

    } catch (error) {
        responderError(respuesta, error, 'PATCH /api/veterinarios/:id/activar');
    }
};
