
import { query } from '../db.js';

import {
    LISTAR_VETERINARIOS,
    CONTAR_VETERINARIOS,
    OBTENER_VETERINARIO,
    CREAR_VETERINARIO,
    EDITAR_VETERINARIO,
    DESACTIVAR_VETERINARIO,
    ACTIVAR_VETERINARIO,
    LISTAR_ESPECIALIDADES
} from '../queries/veterinarians.queries.js';

// LISTAR VETERINARIOS
export const listarVeterinarios = ({
    texto,
    campo,
    estado,
    limite,
    desplazamiento,
    desde = null,
    hasta = null
}) => {
    return query(LISTAR_VETERINARIOS, [
        texto,
        campo,
        estado,
        limite,
        desplazamiento,
        desde,
        hasta
    ]);
};

// CONTAR VETERINARIOS
export const contarVeterinarios = async ({ texto, campo, estado, desde = null, hasta = null }) => {
    const filas = await query(CONTAR_VETERINARIOS, [
        texto,
        campo,
        estado,
        desde,
        hasta
    ]);

    return Number(filas[0].total);
};

// OBTENER VETERINARIO POR ID
export const obtenerVeterinario = async (id) => {
    const filas = await query(OBTENER_VETERINARIO, [id]);

    return filas[0] || null;
};

// ORGANIZAR LOS DATOS DEL FORMULARIO
const valoresDelFormulario = (datos) => [
    datos.specialty_id,
    datos.document_number,
    datos.professional_card,
    datos.first_name,
    datos.last_name,
    datos.phone,
    datos.email,
    datos.hire_date,
    datos.is_active
];

// CREAR VETERINARIO
export const crearVeterinario = async (datos) => {
    const filas = await query(
        CREAR_VETERINARIO,
        valoresDelFormulario(datos)
    );

    return filas[0]?.id;
};

// EDITAR VETERINARIO
export const editarVeterinario = async (id, datos) => {
    const filas = await query(
        EDITAR_VETERINARIO,
        [...valoresDelFormulario(datos), id]
    );

    return filas[0] || null;
};

// DESACTIVAR VETERINARIO
export const desactivarVeterinario = async (id) => {
    const filas = await query(DESACTIVAR_VETERINARIO, [id]);

    return filas[0] || null;
};

// ACTIVAR VETERINARIO
export const activarVeterinario = async (id) => {
    const filas = await query(ACTIVAR_VETERINARIO, [id]);

    return filas[0] || null;
};

// LISTAR ESPECIALIDADES
export const listarEspecialidades = () => {
    return query(LISTAR_ESPECIALIDADES);
};
