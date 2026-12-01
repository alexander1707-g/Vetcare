import express from 'express';
import { obtenerVeterinarios } from '../controllers/veterinarians.controller.js';

const router = express.Router();

// GET: obtener todos los veterinarios
router.get('/', obtenerVeterinarios);

export default router;