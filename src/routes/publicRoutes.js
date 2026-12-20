'use strict';

const express = require('express');
const publicController = require('../controllers/publicController');

const router = express.Router();

router.get('/', publicController.renderHome);
router.get('/sitemap.xml', publicController.renderSitemap);
router.get('/robots.txt', publicController.renderRobots);
router.get('/health', publicController.healthCheck);

module.exports = router;
