'use strict';

const express = require('express');
const { requireAdminAuth } = require('../middleware/auth');
const { uploadImage } = require('../config/upload');
const authController = require('../controllers/adminAuthController');
const adminController = require('../controllers/adminController');

const router = express.Router();

// Autenticación
router.get('/login', authController.renderLogin);
router.post('/login', authController.handleLogin);
router.post('/logout', authController.handleLogout);

// Todas las rutas siguientes requieren sesión administrativa
router.use(requireAdminAuth);

// Dashboard
router.get('/', adminController.renderDashboard);

// Exportar respaldo JSON
router.get('/backup/export', adminController.exportBackupJson);

// Habitaciones y Anexos
router.get('/unidades', adminController.renderUnidades);
router.post('/unidades', adminController.createUnidad);
router.get('/unidades/:id', adminController.renderUnidadDetail);
router.post('/unidades/:id/update', adminController.updateUnidad);
router.post('/unidades/:id/toggle', adminController.toggleUnidad);
router.post('/unidades/:id/reorder', adminController.reorderUnidad);
router.post('/unidades/:id/delete', adminController.deleteUnidad);

// Partes / subcategorías y fotos de cada unidad
router.post('/unidades/:unidadId/partes', adminController.createParte);
router.post('/partes/:partId/update', adminController.updateParte);
router.post('/partes/:partId/delete', adminController.deleteParte);
router.post('/partes/:partId/fotos', uploadImage.single('imagen'), adminController.addPartePhoto);

// Galería general y operaciones comunes de fotos
router.get('/galeria', adminController.renderGaleria);
router.post('/galeria', uploadImage.single('imagen'), adminController.addGeneralPhoto);
router.post('/fotos/:photoId/update', uploadImage.single('imagen'), adminController.updatePhoto);
router.post('/fotos/:photoId/portada', adminController.setPhotoCover);
router.post('/fotos/:photoId/delete', adminController.deletePhoto);

// Promociones
router.get('/promociones', adminController.renderPromociones);
router.post('/promociones', uploadImage.single('imagen'), adminController.createPromocion);
router.post('/promociones/:id/update', uploadImage.single('imagen'), adminController.updatePromocion);
router.post('/promociones/:id/toggle', adminController.togglePromocion);
router.post('/promociones/:id/delete', adminController.deletePromocion);

// Calendario y Disponibilidad
router.get('/disponibilidad', adminController.renderDisponibilidad);
router.post('/disponibilidad', adminController.createReservaBloqueo);
router.post('/disponibilidad/bloquear-todo', adminController.blockWholePosada);
router.post('/disponibilidad/:id/update', adminController.updateReservaBloqueo);
router.post('/disponibilidad/:id/delete', adminController.deleteReservaBloqueo);

// Mensajes
router.get('/mensajes', adminController.renderMensajes);
router.post('/mensajes/:id/aprobar', adminController.approveMensajeReserva);
router.post('/mensajes/:id/toggle-leido', adminController.toggleMensajeLeido);
router.post('/mensajes/:id/delete', adminController.deleteMensaje);

module.exports = router;
