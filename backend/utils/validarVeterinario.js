
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const DOCUMENTO = /^[A-Za-z0-9-]{5,20}$/;
const TARJETA = /^[A-Za-z0-9-]{3,20}$/;
const TELEFONO = /^[0-9+()\s-]{7,20}$/;
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NOMBRE = /^[\p{L}][\p{L}\s'.-]*$/u;

// Convierte un valor en entero positivo.
export const entero = (valor) => {
    return typeof valor === 'number' &&
        Number.isSafeInteger(valor) &&
        valor > 0 &&
        valor <= 2147483647
        ? valor
        : null;
};

// Obtiene la fecha actual en formato AAAA-MM-DD.
const fechaActual = () => {
    const fecha = new Date();

    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');

    return `${anio}-${mes}-${dia}`;
};

// Comprueba que la fecha exista realmente.
const fechaReal = (texto) => {
    if (!FECHA.test(texto)) return false;

    const fecha = new Date(`${texto}T00:00:00Z`);

    return !Number.isNaN(fecha.getTime()) &&
        fecha.toISOString().slice(0, 10) === texto;
};

// Valida y organiza los datos del veterinario.
export const validarVeterinario = (
    body = {},
    { preservarEstadoOmitido = false } = {}
) => {
    const errores = {};
    const cuerpoValido =
        body !== null &&
        typeof body === 'object' &&
        !Array.isArray(body);
    const entrada = cuerpoValido ? body : {};

    if (!cuerpoValido) {
        errores.cuerpo = 'Los datos enviados deben ser un objeto válido';
    }

    const texto = (campo) =>
        String(entrada[campo] ?? '').trim();

    const estadoValido =
        entrada.is_active === undefined ||
        entrada.is_active === true ||
        entrada.is_active === false ||
        entrada.is_active === 'true' ||
        entrada.is_active === 'false';

    const datos = {
        specialty_id: entero(entrada.specialty_id),
        document_number: texto('document_number'),
        professional_card: texto('professional_card'),
        first_name: texto('first_name'),
        last_name: texto('last_name'),
        phone: texto('phone'),
        email: texto('email').toLowerCase(),
        hire_date: texto('hire_date'),
        is_active: entrada.is_active === undefined
            ? (preservarEstadoOmitido ? null : true)
            : entrada.is_active === true || entrada.is_active === 'true'
    };

    // ESPECIALIDAD
    if (!datos.specialty_id) {
        errores.specialty_id = 'Seleccione una especialidad';
    }

    // DOCUMENTO
    if (!datos.document_number) {
        errores.document_number = 'El documento es obligatorio';
    } else if (!DOCUMENTO.test(datos.document_number)) {
        errores.document_number = 'Documento de 5 a 20 letras, números o guiones';
    }

    // TARJETA PROFESIONAL
    if (!datos.professional_card) {
        errores.professional_card = 'La tarjeta profesional es obligatoria';
    } else if (!TARJETA.test(datos.professional_card)) {
        errores.professional_card = 'Tarjeta de 3 a 20 letras, números o guiones';
    }

    // NOMBRE Y APELLIDO
    for (const [campo, etiqueta] of [
        ['first_name', 'El nombre'],
        ['last_name', 'El apellido']
    ]) {
        if (!datos[campo]) {
            errores[campo] = `${etiqueta} es obligatorio`;
        } else if (datos[campo].length > 60) {
            errores[campo] = `${etiqueta} admite máximo 60 caracteres`;
        } else if (!NOMBRE.test(datos[campo])) {
            errores[campo] = `${etiqueta} solo admite letras`;
        }
    }

    // TELÉFONO
    if (!datos.phone) {
        errores.phone = 'El teléfono es obligatorio';
    } else if (
        !TELEFONO.test(datos.phone) ||
        datos.phone.replace(/\D/g, '').length < 7
    ) {
        errores.phone = 'Teléfono de 7 a 20 caracteres y mínimo 7 dígitos';
    }

    // CORREO
    if (!datos.email) {
        errores.email = 'El correo es obligatorio';
    } else if (datos.email.length > 120 || !CORREO.test(datos.email)) {
        errores.email = 'Correo no válido';
    }

    // FECHA DE CONTRATACIÓN
    if (!datos.hire_date) {
        errores.hire_date = 'La fecha de contratación es obligatoria';
    } else if (!fechaReal(datos.hire_date)) {
        errores.hire_date = 'Fecha no válida (use AAAA-MM-DD)';
    } else if (datos.hire_date < '1900-01-01') {
        errores.hire_date = 'La fecha no puede ser anterior a 1900';
    } else if (datos.hire_date > fechaActual()) {
        errores.hire_date = 'La fecha no puede ser futura';
    }

    // ESTADO
    if (!estadoValido) {
        errores.is_active = 'El estado del veterinario no es válido';
    }

    return { errores, datos };
};
