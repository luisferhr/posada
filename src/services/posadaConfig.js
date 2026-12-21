'use strict';

const posadaConfig = {
  nombre: 'Posada Eco Turística Virgen del Valle',
  nombreCorto: 'Posada Virgen del Valle',
  fundacion: 2015,
  ubicacion: 'Río Chico, Miranda, Venezuela',
  ciudad: 'Río Chico',
  estado: 'Miranda',
  pais: 'Venezuela',
  paisCodigo: 'VE',
  capacidadMax: 20,
  habitacionesBase: 3,
  banosBase: 3,
  checkin: '02:00 PM',
  checkout: '10:00 AM',
  checkinIso: '14:00',
  checkoutIso: '10:00',
  email: 'virgendelvalleriochico@gmail.com',
  telefonoDisplay: '+58 (412) 7035925',
  telefonoE164: '+584127035925',
  whatsappNumber: '584127035925',
  mapsUrl: 'https://maps.app.goo.gl/C9seSDfeE1xEgEHH6',
  mapsEmbedUrl: 'https://www.google.com/maps?q=10.3228883,-65.972442&hl=es&z=16&output=embed',
  coordenadas: {
    lat: 10.3228883,
    lng: -65.972442,
  },
  rating: '4.8',
  servicios: [
    {
      icon: 'users',
      titulo: 'Hasta 20 huéspedes',
      detalle: 'Ideal para familias grandes, escapadas en grupo o celebraciones privadas.',
    },
    {
      icon: 'bed',
      titulo: '3 habitaciones y 3 baños',
      detalle: 'Espacios frescos con aire acondicionado, lencería blanca y anexo de jardín.',
    },
    {
      icon: 'pool',
      titulo: 'Piscina abierta 24h',
      detalle: 'Disfruta nuestra piscina iluminada a cualquier hora del día o la noche.',
    },
    {
      icon: 'kitchen',
      titulo: 'Cocina equipada',
      detalle: 'Lista para preparar desayunos y comidas caseras durante toda tu estadía.',
    },
    {
      icon: 'grill',
      titulo: 'Parrilla / Barbacoa',
      detalle: 'Área techada de parrilla y comedor al aire libre rodeada de palmeras.',
    },
    {
      icon: 'parking',
      titulo: 'Estacionamiento propio',
      detalle: 'Estacionamiento privado y seguro dentro de las instalaciones.',
    },
    {
      icon: 'beach',
      titulo: 'Cerca de las playas',
      detalle: 'A pocos minutos de las playas costeras y balnearios de Río Chico, Miranda.',
    },
    {
      icon: 'music',
      titulo: 'Comida y karaoke opcional',
      detalle: 'Solicita servicio de comidas caseras y entretenimiento de karaoke para tu grupo.',
    },
  ],
};

function buildWhatsAppUrl(messageText) {
  const encoded = encodeURIComponent(messageText || 'Hola, deseo consultar disponibilidad en Posada Eco Turística Virgen del Valle.');
  return `https://wa.me/${posadaConfig.whatsappNumber}?text=${encoded}`;
}

function normalizePhoneForWhatsApp(phone) {
  if (!phone) return '';
  let digits = String(phone).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0') && digits.length === 11) {
    digits = '58' + digits.slice(1);
  } else if (digits.length === 10 && digits.startsWith('4')) {
    digits = '58' + digits;
  }
  return digits;
}

module.exports = {
  ...posadaConfig,
  buildWhatsAppUrl,
  normalizePhoneForWhatsApp,
};
