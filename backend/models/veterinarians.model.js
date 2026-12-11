
import { query } from '../db.js';

import {
    LISTAR_VETERINARIOS,
    CONTAR_VETERINARIOS,
    OBTENER_VETERINARIO,
    CREAR_VETERINARIO,
    EDITAR_VETERINARIO,
    DESACTIVAR_VETERINARIO,
    ACTIVAR_VETERINARIO,
    LISTAR_ESPECIALIDADES,
    RESUMEN_VETERINARIOS,
    VETERINARIOS_POR_ESPECIALIDAD
} from '../queries/veterinarians.queries.js';

// LISTAR VETERINARIOS
export const listarVeterinarios = ({ texto, estado, limite, desplazamiento }) => {
    return query(LISTAR_VETERINARIOS, [texto, estado, limite, desplazamiento]);
};

// CONTAR VETERINARIOS
export const contarVeterinarios = async ({ texto, estado }) => {
    const filas = await query(CONTAR_VETERINARIOS, [texto, estado]);

    return Number(filas[0].total);
};

// RESUMEN PARA LAS ESTADÍSTICAS (totales y veterinarios por especialidad)
export const resumirVeterinarios = async () => {
    const [[totales], porEspecialidad] = await Promise.all([
        query(RESUMEN_VETERINARIOS),
        query(VETERINARIOS_POR_ESPECIALIDAD)
    ]);

    return { ...totales, por_especialidad: porEspecialidad };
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
