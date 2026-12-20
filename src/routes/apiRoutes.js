'use strict';

const express = require('express');
const apiController = require('../controllers/apiController');

const router = express.Router();

router.get('/disponibilidad', apiController.getAvailability);
router.post('/mensajes', apiController.submitInquiry);

module.exports = router;
