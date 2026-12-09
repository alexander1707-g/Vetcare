export const autorizarRol = (...roles) => (req, res, next) => {
  if (!req.usuario || !roles.includes(req.usuario.role)) {
    return res.status(403).json({ ok: false, error: 'No tienes permiso para realizar esta acción' });
  }
  return next();
};
