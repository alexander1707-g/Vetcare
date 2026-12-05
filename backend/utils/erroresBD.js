const CAMPO_POR_RESTRICCION = {
    veterinarians_document_number_key: [
        'document_number',
        'Ya existe un veterinario con ese documento'
    ],
    veterinarians_professional_card_key: [
        'professional_card',
        'Ya existe un veterinario con esa tarjeta profesional'
    ],
    veterinarians_email_key: [
        'email',
        'Ya existe un veterinario con ese correo'
    ]
};

// Traduce los errores de PostgreSQL.
export const traducirError = (error) => {
    switch (error.code) {

        // Dato duplicado.
        case '23505': {
            const [campo, mensaje] =
                CAMPO_POR_RESTRICCION[error.constraint] ??
                [null, 'Ya existe un registro con esos datos'];

            return {
                status: 409,
                error: mensaje,
                ...(campo && {
                    errores: { [campo]: mensaje }
                })
            };
        }

        // Llave foránea.
        case '23503':
            return {
                status: 409,
                error: 'La especialidad seleccionada no existe',
                errores: {
                    specialty_id: 'La especialidad seleccionada no existe'
                }
            };

        // Campo obligatorio o restricción.
        case '23502':
        case '23514':
        case '22P02':
        case '22007':
        case '22001':
            return {
                status: 400,
                error: 'Los datos enviados no son válidos'
            };

        // Error no reconocido.
        default:
            return null;
    }
};

// Envía la respuesta correspondiente al error.
export const responderError = (respuesta, error, nombre) => {
    const traducido = traducirError(error);

    if (traducido) {
        return respuesta.status(traducido.status).json({
            ok: false,
            error: traducido.error,
            ...(traducido.errores && {
                errores: traducido.errores
            })
        });
    }

    console.error(`Error en ${nombre}:`, error.message);

    return respuesta.status(500).json({
        ok: false,
        error: 'Error interno del servidor'
    });
};
