/**
 * Validaciones de los datos de una mascota (tabla vetcare.pets).
 * Los límites son los mismos que definen las restricciones de database/01_schema.sql.
 */

const ID_MAXIMO = 2147483647; // máximo de una columna INT en PostgreSQL
const SEXOS_VALIDOS = ['Macho', 'Hembra'];
const FECHA_MINIMA = '1900-01-01';

const estaVacio = (valor) => valor === undefined || valor === null || valor === '';

/**
 * Convierte un valor en un entero positivo.
 * @param {*} valor - Número o texto con solo dígitos (por ejemplo 5 o "5").
 * @returns {number|null} El entero, o null si no es un entero positivo válido.
 */
export const aEnteroPositivo = (valor) => {
  const esNumero = typeof valor === 'number';
  const esTextoNumerico = typeof valor === 'string' && /^\d+$/.test(valor);
  if (!esNumero && !esTextoNumerico) return null;

  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero < 1 || numero > ID_MAXIMO) return null;
  return numero;
};

/**
 * Indica si un texto es una fecha real con formato AAAA-MM-DD (rechaza, por ejemplo, 2024-02-31).
 * @param {string} texto
 * @returns {boolean}
 */
const esFechaReal = (texto) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const fecha = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === texto;
};

/**
 * Valida y limpia los datos que llegan en el cuerpo de un POST o un PUT de mascotas.
 *
 * Obligatorios: name, client_id, sex y la raza. La raza se indica de una de dos formas:
 *   - breed_id: id de una raza que ya existe (lo que envía el formulario), o
 *   - species + breed: nombres en texto (se crean si todavía no existen).
 * Opcionales: birth_date (AAAA-MM-DD), weight_kg, color e is_active.
 * Los opcionales que no lleguen quedan en null. Con is_active en null, al crear la
 * mascota queda activa y al actualizar conserva su valor actual.
 *
 * @param {*} body - Cuerpo de la petición (req.body).
 * @returns {{ errores: string[], datos: object|null }} Lista de errores (vacía si todo
 *   está bien) y los datos limpios, listos para guardar en la base de datos.
 */
export const validarMascota = (body) => {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { errores: ['El cuerpo de la petición debe ser un objeto JSON'], datos: null };
  }

  const errores = [];

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) {
    errores.push('name es obligatorio y debe ser texto');
  } else if (name.length > 60) {
    errores.push('name no puede superar los 60 caracteres');
  }

  const client_id = aEnteroPositivo(body.client_id);
  if (client_id === null) errores.push('client_id es obligatorio y debe ser un entero positivo');

  // Raza: por id (breed_id) o por nombres (species + breed). Si llega breed_id, manda el id.
  let breed_id = null;
  let species = '';
  let breed = '';
  if (!estaVacio(body.breed_id)) {
    breed_id = aEnteroPositivo(body.breed_id);
    if (breed_id === null) errores.push('breed_id debe ser un entero positivo');
  } else {
    species = typeof body.species === 'string' ? body.species.trim() : '';
    if (!species || species.length > 40) {
      errores.push('species es obligatorio y debe ser un texto de máximo 40 caracteres (o envía breed_id)');
    }
    breed = typeof body.breed === 'string' ? body.breed.trim() : '';
    if (!breed || breed.length > 60) {
      errores.push('breed es obligatorio y debe ser un texto de máximo 60 caracteres (o envía breed_id)');
    }
  }

  const sex = body.sex;
  if (!SEXOS_VALIDOS.includes(sex)) {
    errores.push(`sex es obligatorio y debe ser uno de: ${SEXOS_VALIDOS.join(', ')}`);
  }

  let birth_date = null;
  if (!estaVacio(body.birth_date)) {
    if (typeof body.birth_date !== 'string' || !esFechaReal(body.birth_date)) {
      errores.push('birth_date debe ser una fecha real con formato AAAA-MM-DD');
    } else if (body.birth_date < FECHA_MINIMA) {
      errores.push(`birth_date no puede ser anterior a ${FECHA_MINIMA}`);
    } else if (body.birth_date > new Date().toISOString().slice(0, 10)) {
      errores.push('birth_date no puede ser una fecha futura');
    } else {
      birth_date = body.birth_date;
    }
  }

  let weight_kg = null;
  if (!estaVacio(body.weight_kg)) {
    const peso = typeof body.weight_kg === 'string' ? Number(body.weight_kg) : body.weight_kg;
    if (typeof peso !== 'number' || !Number.isFinite(peso) || peso < 0.01 || peso > 999.99) {
      errores.push('weight_kg debe ser un número entre 0.01 y 999.99');
    } else {
      weight_kg = peso;
    }
  }

  let color = null;
  if (!estaVacio(body.color)) {
    if (typeof body.color !== 'string') {
      errores.push('color debe ser texto');
    } else if (body.color.trim().length > 40) {
      errores.push('color no puede superar los 40 caracteres');
    } else {
      color = body.color.trim() || null;
    }
  }

  let is_active = null;
  if (body.is_active !== undefined && body.is_active !== null) {
    if (typeof body.is_active !== 'boolean') {
      errores.push('is_active debe ser true o false');
    } else {
      is_active = body.is_active;
    }
  }

  if (errores.length > 0) return { errores, datos: null };

  return {
    errores,
    datos: { client_id, breed_id, species, breed, name, sex, birth_date, weight_kg, color, is_active },
  };
};

/**
 * Middleware para las rutas con /:id. Si el id es válido lo guarda en req.mascotaId
 * (como número); si no, responde 400 y no sigue a la ruta.
 */
export const validarIdMascota = (req, res, next) => {
  const id = aEnteroPositivo(req.params.id);
  if (id === null) {
    return res.status(400).json({ ok: false, error: 'El id debe ser un entero positivo' });
  }
  req.mascotaId = id;
  next();
};
