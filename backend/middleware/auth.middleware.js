import jwt from 'jsonwebtoken';
import config from '../config.js';
import { buscarUsuarioActivoPorId } from '../models/auth.model.js';

export const autenticarToken = async (req, res, next) => {
  const encabezado = req.headers.authorization || '';
  const [tipo, token] = encabezado.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ ok: false, error: 'Debes iniciar sesión' });
  }

  if (!config.auth.jwtSecret || config.auth.jwtSecret.length < 32) {
    return res.status(503).json({
      ok: false,
      error: 'La autenticación no está configurada correctamente en el servidor',
    });
  }

  let payload;
  try {
    payload = jwt.verify(token, config.auth.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ ok: false, error: 'Tu sesión expiró. Inicia sesión nuevamente' });
  }

  const id = Number(payload.sub);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(401).json({ ok: false, error: 'El token no identifica una cuenta válida' });
  }

  try {
    const usuario = await buscarUsuarioActivoPorId(id);
    if (!usuario) {
      return res.status(401).json({ ok: false, error: 'La cuenta está inactiva o ya no existe' });
    }
    if (Number(payload.ver) !== Number(usuario.token_version)) {
      return res.status(401).json({ ok: false, error: 'La sesión ya no es válida; inicia sesión nuevamente' });
    }
    req.usuario = usuario;
    return next();
  } catch (error) {
    return next(error);
  }
};
