/**
 * Acceso a datos del CRUD de mascotas: ejecuta las consultas de queries/mascotas.queries.js.
 */
import { query } from '../db.js';
import {
  LISTAR_MASCOTAS,
  OBTENER_MASCOTA,
  EXISTE_CLIENTE,
  EXISTE_RAZA,
  BUSCAR_ESPECIE,
  INSERTAR_ESPECIE,
  BUSCAR_RAZA,
  INSERTAR_RAZA,
  INSERTAR_MASCOTA,
  ACTUALIZAR_MASCOTA,
  ELIMINAR_MASCOTA,
} from '../queries/mascotas.queries.js';

/**
 * Convierte los datos de una mascota en la lista de parámetros ($1 a $8) que esperan
 * INSERTAR_MASCOTA y ACTUALIZAR_MASCOTA.
 */
const parametrosDe = (datos) => [
  datos.client_id,
  datos.breed_id,
  datos.name,
  datos.sex,
  datos.birth_date,
  datos.weight_kg,
  datos.color,
  datos.is_active,
];

/**
 * Lista todas las mascotas con su cliente, raza y especie.
 * @returns {Promise<object[]>}
 */
export const listarMascotas = () => query(LISTAR_MASCOTAS);

/**
 * Busca una mascota por id.
 * @param {number} id
 * @returns {Promise<object|null>} La mascota, o null si no existe.
 */
export const buscarMascotaPorId = async (id) => {
  const [mascota] = await query(OBTENER_MASCOTA, [id]);
  return mascota || null;
};

/**
 * Indica si existe un cliente.
 * @param {number} id
 * @returns {Promise<boolean>}
 */
export const existeCliente = async (id) => (await query(EXISTE_CLIENTE, [id])).length > 0;

/**
 * Indica si existe una raza.
 * @param {number} id
 * @returns {Promise<boolean>}
 */
export const existeRaza = async (id) => (await query(EXISTE_RAZA, [id])).length > 0;

/**
 * Devuelve el id de la raza a partir de los nombres; crea la especie o la raza si no existen.
 * @param {string} especie
 * @param {string} raza
 * @returns {Promise<number>}
 */
export const obtenerIdDeRaza = async (especie, raza) => {
  const capitalizar = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);
  let [filaEspecie] = await query(BUSCAR_ESPECIE, [especie]);
  if (!filaEspecie) [filaEspecie] = await query(INSERTAR_ESPECIE, [capitalizar(especie)]);
  let [filaRaza] = await query(BUSCAR_RAZA, [filaEspecie.id, raza]);
  if (!filaRaza) [filaRaza] = await query(INSERTAR_RAZA, [filaEspecie.id, capitalizar(raza)]);
  return filaRaza.id;
};

/**
 * Crea una mascota.
 * @param {object} datos - Datos ya validados (ver validarMascota).
 * @returns {Promise<object>} La mascota creada.
 */
export const insertarMascota = async (datos) => {
  const [{ id }] = await query(INSERTAR_MASCOTA, parametrosDe(datos));
  return buscarMascotaPorId(id);
};

/**
 * Actualiza una mascota.
 * @param {number} id
 * @param {object} datos - Datos ya validados (ver validarMascota).
 * @returns {Promise<object|null>} La mascota actualizada, o null si no existe.
 */
export const modificarMascota = async (id, datos) => {
  const [fila] = await query(ACTUALIZAR_MASCOTA, [...parametrosDe(datos), id]);
  return fila ? buscarMascotaPorId(fila.id) : null;
};

/**
 * Elimina una mascota.
 * @param {number} id
 * @returns {Promise<boolean>} true si se eliminó, false si no existía.
 */
export const borrarMascota = async (id) => {
  const [fila] = await query(ELIMINAR_MASCOTA, [id]);
  return Boolean(fila);
};
