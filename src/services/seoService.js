'use strict';

const env = require('../config/env');
const posada = require('./posadaConfig');

function absoluteUrl(pathname = '/') {
  if (!pathname) return env.siteUrl;
  if (/^https?:\/\//i.test(pathname)) return pathname;
  return `${env.siteUrl}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
}

function buildPublicSeo({ heroPhoto, galleryPhotos = [], units = [] } = {}) {
  const title =
    'Posada Eco Turística Virgen del Valle | Posadas en Río Chico, Miranda con Piscina 24h';
  const description =
    'Hospedaje en Río Chico, Miranda, Venezuela desde 2015. Posada con piscina 24h para hasta 20 personas, 3 habitaciones, 3 baños, cocina equipada, parrilla, estacionamiento propio y cerca de las playas.';
  const keywords =
    'posadas en Río Chico, posada con piscina Miranda, hospedaje en Río Chico, posadas Venezuela, Posada Virgen del Valle, turismo Río Chico Miranda';

  const ogImage = absoluteUrl(heroPhoto ? heroPhoto.url_o_ruta : '/images/hero-posada.jpg');

  const images = [ogImage];
  for (const photo of galleryPhotos.slice(0, 6)) {
    const u = absoluteUrl(photo.url_o_ruta);
    if (!images.includes(u)) images.push(u);
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: posada.nombre,
    description,
    url: env.siteUrl,
    foundingDate: String(posada.fundacion),
    telephone: posada.telefonoE164,
    email: posada.email,
    image: images,
    logo: absoluteUrl('/images/logo-posada.svg'),
    checkinTime: posada.checkinIso,
    checkoutTime: posada.checkoutIso,
    numberOfRooms: Math.max(posada.habitacionesBase, units.length || posada.habitacionesBase),
    petsAllowed: false,
    address: {
      '@type': 'PostalAddress',
      addressLocality: posada.ciudad,
      addressRegion: posada.estado,
      addressCountry: posada.paisCodigo,
    },
    areaServed: 'Río Chico, Barlovento, Miranda, Venezuela',
    amenityFeature: [
      { '@type': 'LocationFeatureSpecification', name: 'Piscina abierta 24 horas', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Cocina equipada', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Parrilla / Barbacoa', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Estacionamiento propio', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Cerca de las playas de Río Chico', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Capacidad hasta 20 personas', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Servicio de comida y karaoke opcional', value: true },
    ],
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: posada.rating,
      bestRating: '5',
      ratingCount: '86',
    },
  };

  return {
    title,
    description,
    keywords,
    canonical: env.siteUrl + '/',
    ogImage,
    siteUrl: env.siteUrl,
    jsonLd: JSON.stringify(jsonLd, null, 2),
  };
}

function buildSitemapXml() {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: `${env.siteUrl}/`, changefreq: 'weekly', priority: '1.0' },
  ];

  const items = urls
    .map(
      (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${items}
</urlset>`;
}

function buildRobotsTxt() {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin/',
    `Sitemap: ${env.siteUrl}/sitemap.xml`,
    '',
  ].join('\n');
}

module.exports = {
  buildPublicSeo,
  buildSitemapXml,
  buildRobotsTxt,
  absoluteUrl,
};
