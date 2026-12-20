'use strict';

const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

async function runSchema() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(sql);
  console.log('[DB] Esquema verificado/creado correctamente.');
}

async function seedDatabase({ force = false } = {}) {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS total FROM unidades');
  if (rows[0].total > 0 && !force) {
    console.log('[DB] Seed omitido: ya existen datos en la base de datos.');
    return { seeded: false };
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (force) {
      await client.query(
        'TRUNCATE TABLE fotos, unidad_partes, fechas_apartadas, unidades, promociones, mensajes RESTART IDENTITY CASCADE'
      );
    }

    // 1. Unidades base (3 habitaciones + 1 anexo = capacidad total hasta 20 personas)
    const unidadesData = [
      {
        nombre: 'Habitación Coral Suite',
        tipo: 'habitacion',
        descripcion:
          'Nuestra habitación principal, amplia y luminosa con vista directa al área de la piscina y los jardines tropicales. Ideal para familias o parejas que buscan descanso costero.',
        capacidad: 6,
        amenidades:
          'Aire acondicionado split, Baño privado, TV por cable, Lencería blanca fresca, Vista a la piscina, Wi-Fi',
        is_active: true,
        sort_order: 1,
        partes: [
          {
            nombre: 'Dormitorio',
            descripcion: 'Cama matrimonial + dos literas confortables con ventilación cruzada y aire acondicionado.',
            sort_order: 1,
            fotos: [
              {
                url_o_ruta: '/images/habitacion-principal.jpg',
                titulo: 'Dormitorio Coral Suite',
                alt_text: 'Dormitorio amplio de la Habitación Coral Suite en Posada Virgen del Valle en Río Chico, Miranda',
                es_portada: true,
                sort_order: 1,
              },
            ],
          },
          {
            nombre: 'Baño',
            descripcion: 'Baño privado renovado con ducha tipo lluvia, agua constante y acabados en tonos arena.',
            sort_order: 2,
            fotos: [
              {
                url_o_ruta: '/images/bano-costero.jpg',
                titulo: 'Baño privado Coral Suite',
                alt_text: 'Baño privado luminoso con acabados costeros en Posada Eco Turística Virgen del Valle',
                es_portada: false,
                sort_order: 1,
              },
            ],
          },
        ],
      },
      {
        nombre: 'Habitación Brisa de Río Chico',
        tipo: 'habitacion',
        descripcion:
          'Habitación familiar acogedora pensada para grupos de amigos o familias numerosas. Fresca, silenciosa y a pocos pasos de la cocina y la parrilla.',
        capacidad: 6,
        amenidades:
          'Aire acondicionado, Baño completo, Clóset abierto, Mosquiteros, Lencería incluida, Acceso rápido a piscina 24h',
        is_active: true,
        sort_order: 2,
        partes: [
          {
            nombre: 'Dormitorio',
            descripcion: 'Distribución cómoda con camas matrimonial e individuales y ambiente fresco todo el día.',
            sort_order: 1,
            fotos: [
              {
                url_o_ruta: '/images/habitacion-familiar.jpg',
                titulo: 'Dormitorio Brisa de Río Chico',
                alt_text: 'Habitación familiar Brisa de Río Chico en posada con piscina en Miranda, Venezuela',
                es_portada: true,
                sort_order: 1,
              },
            ],
          },
          {
            nombre: 'Baño',
            descripcion: 'Baño moderno con iluminación natural, toallas limpias y excelente presión de agua.',
            sort_order: 2,
            fotos: [
              {
                url_o_ruta: '/images/bano-costero.jpg',
                titulo: 'Baño Brisa de Río Chico',
                alt_text: 'Baño limpio y equipado de la Habitación Brisa de Río Chico',
                es_portada: false,
                sort_order: 1,
              },
            ],
          },
        ],
      },
      {
        nombre: 'Habitación Palma Real',
        tipo: 'habitacion',
        descripcion:
          'Espacio versátil rodeado de vegetación tropical y palmeras. Perfecta para descansar después de un día de playa en Río Chico y disfrutar la noche junto a la piscina.',
        capacidad: 4,
        amenidades:
          'Aire acondicionado, Baño equipado, Iluminación cálida, Acceso directo al jardín, Estacionamiento privado incluido',
        is_active: true,
        sort_order: 3,
        partes: [
          {
            nombre: 'Dormitorio',
            descripcion: 'Ambiente sereno con mobiliario de madera cálida y ropa de cama de algodón.',
            sort_order: 1,
            fotos: [
              {
                url_o_ruta: '/images/habitacion-principal.jpg',
                titulo: 'Dormitorio Palma Real',
                alt_text: 'Habitación Palma Real para hospedaje en Río Chico, Posada Virgen del Valle',
                es_portada: true,
                sort_order: 1,
              },
            ],
          },
          {
            nombre: 'Patio',
            descripcion: 'Porche sombreado ideal para tomar café en la mañana o compartir en hamaca.',
            sort_order: 2,
            fotos: [
              {
                url_o_ruta: '/images/anexo-jardin.jpg',
                titulo: 'Patio y porche Palma Real',
                alt_text: 'Patio tropical sombreado con hamaca en Posada Eco Turística Virgen del Valle',
                es_portada: false,
                sort_order: 1,
              },
            ],
          },
        ],
      },
      {
        nombre: 'Anexo Jardín del Valle',
        tipo: 'anexo',
        descripcion:
          'Anexo independiente integrado al jardín eco-turístico con terraza privada y acceso directo a la piscina 24h y área de parrilla. Completa la capacidad total de la posada hasta 20 huéspedes.',
        capacidad: 4,
        amenidades:
          'Entrada independiente, Terraza con hamaca, Aire acondicionado, Acceso a cocina equipada y barbacoa, Ideal para grupos',
        is_active: true,
        sort_order: 4,
        partes: [
          {
            nombre: 'Anexo',
            descripcion: 'Espacio privado rodeado de plantas tropicales con acceso directo al patio central.',
            sort_order: 1,
            fotos: [
              {
                url_o_ruta: '/images/anexo-jardin.jpg',
                titulo: 'Anexo Jardín del Valle',
                alt_text: 'Anexo independiente con jardín y hamaca en Posada Virgen del Valle, Río Chico',
                es_portada: true,
                sort_order: 1,
              },
            ],
          },
          {
            nombre: 'Dormitorio',
            descripcion: 'Camas frescas para 4 personas con aire acondicionado y salida directa a la terraza.',
            sort_order: 2,
            fotos: [
              {
                url_o_ruta: '/images/habitacion-familiar.jpg',
                titulo: 'Interior Anexo Jardín del Valle',
                alt_text: 'Interior del Anexo Jardín del Valle en posada familiar de Río Chico, Miranda',
                es_portada: false,
                sort_order: 1,
              },
            ],
          },
        ],
      },
    ];

    const insertedUnitIds = [];

    for (const u of unidadesData) {
      const unitRes = await client.query(
        `INSERT INTO unidades (nombre, tipo, descripcion, capacidad, amenidades, is_active, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [u.nombre, u.tipo, u.descripcion, u.capacidad, u.amenidades, u.is_active, u.sort_order]
      );
      const unidadId = unitRes.rows[0].id;
      insertedUnitIds.push(unidadId);

      for (const p of u.partes) {
        const partRes = await client.query(
          `INSERT INTO unidad_partes (unidad_id, nombre, descripcion, sort_order)
           VALUES ($1, $2, $3, $4)
           RETURNING id`,
          [unidadId, p.nombre, p.descripcion, p.sort_order]
        );
        const parteId = partRes.rows[0].id;

        for (const f of p.fotos) {
          await client.query(
            `INSERT INTO fotos (parte_id, seccion_general, url_o_ruta, titulo, alt_text, es_portada, sort_order)
             VALUES ($1, NULL, $2, $3, $4, $5, $6)`,
            [parteId, f.url_o_ruta, f.titulo, f.alt_text, f.es_portada, f.sort_order]
          );
        }
      }
    }

    // 2. Fotos de secciones generales
    const fotosGenerales = [
      {
        seccion_general: 'hero',
        url_o_ruta: '/images/hero-posada.jpg',
        titulo: 'Patio central y piscina soleada',
        alt_text: 'Piscina turquesa y jardines tropicales de Posada Eco Turística Virgen del Valle en Río Chico, Miranda',
        es_portada: true,
        sort_order: 1,
      },
      {
        seccion_general: 'historia',
        url_o_ruta: '/images/playa-riochico.jpg',
        titulo: 'A minutos de las playas de Río Chico',
        alt_text: 'Playa caribeña de arena dorada cerca de Posada Virgen del Valle en Río Chico, Venezuela',
        es_portada: true,
        sort_order: 1,
      },
      {
        seccion_general: 'piscina',
        url_o_ruta: '/images/piscina-24h.jpg',
        titulo: 'Piscina disponible las 24 horas',
        alt_text: 'Piscina iluminada 24 horas en posada con piscina en Miranda, Río Chico',
        es_portada: true,
        sort_order: 1,
      },
      {
        seccion_general: 'piscina',
        url_o_ruta: '/images/hero-posada.jpg',
        titulo: 'Área de solárium y descanso',
        alt_text: 'Área de piscina diurna con palmeras y tumbonas en Posada Virgen del Valle',
        es_portada: false,
        sort_order: 2,
      },
      {
        seccion_general: 'cocina',
        url_o_ruta: '/images/parrilla-cocina.jpg',
        titulo: 'Cocina equipada para huéspedes',
        alt_text: 'Cocina completamente equipada para grupos y familias en Posada Eco Turística Virgen del Valle',
        es_portada: true,
        sort_order: 1,
      },
      {
        seccion_general: 'parrilla',
        url_o_ruta: '/images/parrilla-cocina.jpg',
        titulo: 'Zona de parrilla y barbacoa techada',
        alt_text: 'Área de parrilla y barbacoa al aire libre para compartir en familia en Río Chico',
        es_portada: true,
        sort_order: 1,
      },
      {
        seccion_general: 'estacionamiento',
        url_o_ruta: '/images/anexo-jardin.jpg',
        titulo: 'Estacionamiento privado y áreas verdes',
        alt_text: 'Acceso privado y estacionamiento propio dentro de Posada Virgen del Valle en Río Chico',
        es_portada: true,
        sort_order: 1,
      },
      {
        seccion_general: 'otras',
        url_o_ruta: '/images/playa-riochico.jpg',
        titulo: 'Entorno costero de Barlovento',
        alt_text: 'Paisaje playero y eco-turismo costero en Río Chico, Miranda, Venezuela',
        es_portada: true,
        sort_order: 1,
      },
    ];

    for (const fg of fotosGenerales) {
      await client.query(
        `INSERT INTO fotos (parte_id, seccion_general, url_o_ruta, titulo, alt_text, es_portada, sort_order)
         VALUES (NULL, $1, $2, $3, $4, $5, $6)`,
        [fg.seccion_general, fg.url_o_ruta, fg.titulo, fg.alt_text, fg.es_portada, fg.sort_order]
      );
    }

    // 3. Promociones vigentes (dinámicas respecto a la fecha actual)
    const today = new Date();
    const toISO = (d) => d.toISOString().slice(0, 10);
    const addDays = (base, days) => {
      const copy = new Date(base);
      copy.setDate(copy.getDate() + days);
      return copy;
    };

    const promos = [
      {
        titulo: 'Escapada Full Posada (Hasta 20 Personas)',
        descripcion:
          'Reserva la posada completa con total privacidad para tu familia o grupo de amigos: 3 habitaciones, 3 baños, piscina 24h, cocina equipada, parrilla y estacionamiento propio.',
        condiciones:
          'Válido para estadías de mínimo 2 noches. Check-in 02:00 PM / Check-out 10:00 AM. Servicio de comida y karaoke disponibles bajo solicitud.',
        badge: 'Más Popular',
        imagen_url: '/images/piscina-24h.jpg',
        fecha_inicio: toISO(addDays(today, -10)),
        fecha_fin: toISO(addDays(today, 90)),
        is_active: true,
        sort_order: 1,
      },
      {
        titulo: 'Fin de Semana Costero + Karaoke Opcional',
        descripcion:
          'Disfruta del sol de Río Chico, playas cercanas y tardes de barbacoa junto a nuestra piscina abierta las 24 horas con tarifa preferencial de temporada.',
        condiciones:
          'Sujeto a disponibilidad en calendario. Consulta tarifas por habitación o grupo completo vía formulario o WhatsApp.',
        badge: 'Temporada Solar',
        imagen_url: '/images/parrilla-cocina.jpg',
        fecha_inicio: toISO(addDays(today, -5)),
        fecha_fin: toISO(addDays(today, 60)),
        is_active: true,
        sort_order: 2,
      },
      {
        titulo: 'Estadía Entre Semana Eco-Relax',
        descripcion:
          'Aprovecha la tranquilidad de lunes a jueves con descuento especial para parejas y familias que buscan descanso cerca de la playa.',
        condiciones: 'Aplica de lunes a jueves (excepto feriados nacionales).',
        badge: 'Entre Semana',
        imagen_url: '/images/playa-riochico.jpg',
        fecha_inicio: toISO(addDays(today, -15)),
        fecha_fin: toISO(addDays(today, 120)),
        is_active: true,
        sort_order: 3,
      },
    ];

    for (const pr of promos) {
      await client.query(
        `INSERT INTO promociones (titulo, descripcion, condiciones, badge, imagen_url, fecha_inicio, fecha_fin, is_active, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          pr.titulo,
          pr.descripcion,
          pr.condiciones,
          pr.badge,
          pr.imagen_url,
          pr.fecha_inicio,
          pr.fecha_fin,
          pr.is_active,
          pr.sort_order,
        ]
      );
    }

    // 4. Fechas apartadas de muestra (para que el calendario en tiempo real luzca vivo)
    if (insertedUnitIds.length >= 2) {
      await client.query(
        `INSERT INTO fechas_apartadas (unidad_id, fecha_inicio, fecha_fin, estado, nota_interna)
         VALUES
           ($1, $3, $4, 'reservada', 'Reserva familiar confirmada'),
           ($2, $5, $6, 'pendiente', 'Consulta en espera de confirmación de pago'),
           ($1, $7, $8, 'mantenimiento', 'Revisión preventiva de instalaciones')`,
        [
          insertedUnitIds[0],
          insertedUnitIds[1],
          toISO(addDays(today, 4)),
          toISO(addDays(today, 6)),
          toISO(addDays(today, 10)),
          toISO(addDays(today, 12)),
          toISO(addDays(today, 18)),
          toISO(addDays(today, 18)),
        ]
      );
    }

    await client.query(
      `INSERT INTO mensajes (nombre, email, telefono, unidad_interes, personas, fecha_checkin, noches, comentarios, leido)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, FALSE)`,
      [
        'María Gabriela Pérez',
        'mariag.perez@ejemplo.com',
        '+58 414 5551234',
        'Posada completa',
        14,
        toISO(addDays(today, 22)),
        2,
        'Hola, estamos interesados en alquilar la posada completa para un fin de semana familiar con servicio de comida opcional.',
      ]
    );

    await client.query('COMMIT');
    console.log('[DB] Seed inicial completado con los datos base de Posada Virgen del Valle.');
    return { seeded: true };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  const force = process.argv.includes('--force');
  runSchema()
    .then(() => seedDatabase({ force }))
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[DB] Error en seed:', err);
      process.exit(1);
    });
}

module.exports = {
  runSchema,
  seedDatabase,
};
