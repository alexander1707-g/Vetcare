export const validarLongitudContrasena = (password) => {
  if (typeof password !== 'string' || password.length < 8 || password.length > 20) {
    return 'La contraseña debe tener entre 8 y 20 caracteres';
  }
  return null;
};
