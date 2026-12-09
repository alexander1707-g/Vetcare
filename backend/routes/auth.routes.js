import { Router } from 'express';
import {
  actualizarMiCuenta,
  cambiarEstadoUsuario,
  cerrarSesion,
  iniciarSesion,
  obtenerUsuarioActual,
  obtenerUsuarios,
  registrarAdministrador,
  registrarUsuario,
  reenviarVerificacion,
  verificarCorreo,
} from '../controllers/auth.controller.js';
import { autenticarToken } from '../middleware/auth.middleware.js';
import { autorizarRol } from '../middleware/roles.middleware.js';

const router = Router();

router.post('/login', iniciarSesion);
router.post('/register', registrarUsuario);
router.post('/verify', verificarCorreo);
router.post('/resend-verification', reenviarVerificacion);
router.get('/me', autenticarToken, obtenerUsuarioActual);
router.patch('/account', autenticarToken, actualizarMiCuenta);
router.post('/logout', autenticarToken, cerrarSesion);
router.get('/admin/users', autenticarToken, autorizarRol('admin'), obtenerUsuarios);
router.post('/admin/users', autenticarToken, autorizarRol('admin'), registrarAdministrador);
router.patch('/admin/users/:id/active', autenticarToken, autorizarRol('admin'), cambiarEstadoUsuario);

export default router;
