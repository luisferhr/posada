'use strict';

const unidadModel = require('../models/unidadModel');
const fotoModel = require('../models/fotoModel');
const promocionModel = require('../models/promocionModel');
const posadaConfig = require('../services/posadaConfig');
const seoService = require('../services/seoService');

async function renderHome(req, res, next) {
  try {
    const [units, promos, heroAndHistory, gallery] = await Promise.all([
      unidadModel.listUnitsWithHierarchy({ onlyActive: true }),
      promocionModel.listActiveValidPromos(),
      fotoModel.getHeroAndHistoryPhotos(),
      fotoModel.listPublicGallery(),
    ]);

    const seo = seoService.buildPublicSeo({
      heroPhoto: heroAndHistory.hero,
      galleryPhotos: gallery,
      units,
    });

    const today = new Date();
    const initialYear = today.getFullYear();
    const initialMonth = today.getMonth() + 1;

    res.render('public/index', {
      posada: posadaConfig,
      seo,
      units,
      promos,
      heroPhoto: heroAndHistory.hero,
      historiaPhoto: heroAndHistory.historia,
      gallery,
      initialYear,
      initialMonth,
      todayIso: today.toISOString().slice(0, 10),
      whatsappGeneralUrl: posadaConfig.buildWhatsAppUrl(
        'Hola Posada Virgen del Valle, quisiera consultar disponibilidad para hospedaje en Río Chico.'
      ),
    });
  } catch (err) {
    next(err);
  }
}

function renderSitemap(_req, res) {
  res.set('Content-Type', 'application/xml; charset=utf-8');
  res.send(seoService.buildSitemapXml());
}

function renderRobots(_req, res) {
  res.set('Content-Type', 'text/plain; charset=utf-8');
  res.send(seoService.buildRobotsTxt());
}

function healthCheck(_req, res) {
  res.json({ ok: true, service: 'posada-virgen-del-valle', timestamp: new Date().toISOString() });
}

module.exports = {
  renderHome,
  renderSitemap,
  renderRobots,
  healthCheck,
};
