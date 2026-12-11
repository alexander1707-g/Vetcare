/**
 * Controladores del CRUD de mascotas: reciben la petición HTTP, validan, llaman al
 * modelo y responden en JSON con { ok, ... }.
 */
import { validarMascota } from '../validators/mascotas.validator.js';
import {
  listarMascotas,
  buscarMascotaPorId,
  existeCliente,
  existeRaza,
  obtenerIdDeRaza,
  insertarMascota,
  modificarMascota,
  borrarMascota,
} from '../models/mascotas.model.js';

/**
 * Responde un error inesperado sin exponer detalles internos.
 * @param {import('express').Response} res
 * @param {string} accion - Qué se intentaba hacer, para el mensaje (ej: "crear la mascota").
 * @param {Error} err
 */
const responderError = (res, accion, err) => {
  console.error(`Error al ${accion}:`, err.message);

  // 23514 = el dato incumple un CHECK de la base de datos
  if (err.code === '23514') {
    return res.status(400).json({ ok: false, error: 'Los datos incumplen una restricción de la base de datos' });
  }
  res.status(500).json({ ok: false, error: `No se pudo ${accion}` });
};

/**
 * Valida el cuerpo de la petición, comprueba que existan el cliente y la raza (o la crea
 * a partir de species + breed).
 * @param {*} body - req.body
 * @returns {Promise<{ errores: string[], datos: object|null }>}
 */
const prepararDatos = async (body) => {
  const { errores, datos } = validarMascota(body);
  if (errores.length > 0) return { errores, datos: null };

  if (!(await existeCliente(datos.client_id))) {
    errores.push(`El cliente con id ${datos.client_id} no existe`);
  }
  if (datos.breed_id !== null && !(await existeRaza(datos.breed_id))) {
    errores.push(`La raza con id ${datos.breed_id} no existe`);
  }
  // La especie y la raza por nombre solo se crean si todo lo demás es válido.
  if (errores.length === 0 && datos.breed_id === null) {
    datos.breed_id = await obtenerIdDeRaza(datos.species, datos.breed);
  }
  return { errores, datos };
};

/** GET /api/mascotas - Lista todas las mascotas. */
export const obtenerMascotas = async (_req, res) => {
  try {
    const data = await listarMascotas();
    res.status(200).json({ ok: true, total: data.length, data });
  } catch (err) {
    responderError(res, 'consultar las mascotas', err);
  }
};

/** GET /api/mascotas/:id - Devuelve una mascota (404 si no existe). */
export const obtenerMascotaPorId = async (req, res) => {
  try {
    const mascota = await buscarMascotaPorId(req.mascotaId);
    if (!mascota) {
      return res.status(404).json({ ok: false, error: 'Mascota no encontrada' });
    }
    res.status(200).json({ ok: true, data: mascota });
  } catch (err) {
    responderError(res, 'consultar la mascota', err);
  }
};

/** POST /api/mascotas - Crea una mascota (201 si se crea, 400 si los datos no son válidos). */
export const crearMascota = async (req, res) => {
  try {
    const { errores, datos } = await prepararDatos(req.body);
    if (errores.length > 0) {
      return res.status(400).json({ ok: false, error: 'Datos no válidos', errores });
    }

    const mascota = await insertarMascota(datos);
    res.status(201).json({ ok: true, data: mascota });
  } catch (err) {
    responderError(res, 'crear la mascota', err);
  }
};

/** PUT /api/mascotas/:id - Actualiza una mascota (400 si los datos no son válidos, 404 si no existe). */
export const actualizarMascota = async (req, res) => {
  try {
    const { errores, datos } = await prepararDatos(req.body);
    if (errores.length > 0) {
      return res.status(400).json({ ok: false, error: 'Datos no válidos', errores });
    }

    const mascota = await modificarMascota(req.mascotaId, datos);
    if (!mascota) {
      return res.status(404).json({ ok: false, error: 'Mascota no encontrada' });
    }
    res.status(200).json({ ok: true, data: mascota });
  } catch (err) {
    responderError(res, 'actualizar la mascota', err);
  }
};

/**
 * DELETE /api/mascotas/:id - Elimina una mascota.
 * Responde 404 si no existe y 409 si tiene citas o vacunaciones registradas.
 */
export const eliminarMascota = async (req, res) => {
  try {
    const eliminada = await borrarMascota(req.mascotaId);
    if (!eliminada) {
      return res.status(404).json({ ok: false, error: 'Mascota no encontrada' });
    }
    res.status(200).json({ ok: true, mensaje: 'Mascota eliminada' });
  } catch (err) {
    // 23503 = otras tablas (citas, vacunaciones) todavía apuntan a esta mascota
    if (err.code === '23503') {
      return res.status(409).json({
        ok: false,
        error: 'No se puede eliminar: la mascota tiene citas o vacunaciones registradas. Puedes desactivarla con PUT enviando is_active: false',
      });
    }
    responderError(res, 'eliminar la mascota', err);
  }
};
