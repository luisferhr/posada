-- ============================================================================
-- Esquema PostgreSQL: Posada Eco Turística Virgen del Valle
-- Ubicación: Río Chico, Miranda, Venezuela
-- ============================================================================

-- 1. Unidades (Habitaciones y Anexos)
CREATE TABLE IF NOT EXISTS unidades (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(140) NOT NULL,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('habitacion', 'anexo')),
  descripcion TEXT NOT NULL DEFAULT '',
  capacidad INTEGER NOT NULL DEFAULT 2 CHECK (capacidad > 0 AND capacidad <= 30),
  amenidades TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_unidades_active_order
  ON unidades (is_active, sort_order, id);

-- 2. Partes / Subcategorías dentro de cada habitación o anexo
CREATE TABLE IF NOT EXISTS unidad_partes (
  id SERIAL PRIMARY KEY,
  unidad_id INTEGER NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  nombre VARCHAR(120) NOT NULL,
  descripcion TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_unidad_partes_unidad
  ON unidad_partes (unidad_id, sort_order, id);

-- 3. Fotos (de partes de unidades o de secciones generales del sitio)
CREATE TABLE IF NOT EXISTS fotos (
  id SERIAL PRIMARY KEY,
  parte_id INTEGER NULL REFERENCES unidad_partes(id) ON DELETE CASCADE,
  seccion_general VARCHAR(40) NULL CHECK (
    seccion_general IS NULL OR seccion_general IN (
      'hero',
      'historia',
      'piscina',
      'cocina',
      'parrilla',
      'estacionamiento',
      'otras'
    )
  ),
  url_o_ruta TEXT NOT NULL,
  titulo VARCHAR(160) NOT NULL DEFAULT '',
  alt_text VARCHAR(255) NOT NULL DEFAULT '',
  es_portada BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_fotos_target CHECK (
    (parte_id IS NOT NULL AND seccion_general IS NULL)
    OR (parte_id IS NULL AND seccion_general IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_fotos_parte
  ON fotos (parte_id, sort_order, id);

CREATE INDEX IF NOT EXISTS idx_fotos_seccion
  ON fotos (seccion_general, sort_order, id);

-- 4. Promociones
CREATE TABLE IF NOT EXISTS promociones (
  id SERIAL PRIMARY KEY,
  titulo VARCHAR(160) NOT NULL,
  descripcion TEXT NOT NULL DEFAULT '',
  condiciones TEXT NOT NULL DEFAULT '',
  badge VARCHAR(80) NOT NULL DEFAULT 'Promo Especial',
  imagen_url TEXT NOT NULL DEFAULT '',
  fecha_inicio DATE NULL,
  fecha_fin DATE NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_promociones_fechas CHECK (
    fecha_inicio IS NULL OR fecha_fin IS NULL OR fecha_fin >= fecha_inicio
  )
);

CREATE INDEX IF NOT EXISTS idx_promociones_active_vigencia
  ON promociones (is_active, fecha_inicio, fecha_fin, sort_order);

-- 5. Fechas Apartadas (Reservas / Bloqueos / Mantenimiento)
CREATE TABLE IF NOT EXISTS fechas_apartadas (
  id SERIAL PRIMARY KEY,
  unidad_id INTEGER NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  fecha_inicio DATE NOT NULL,
  fecha_fin DATE NOT NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'reservada' CHECK (
    estado IN ('reservada', 'pendiente', 'mantenimiento')
  ),
  nota_interna TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_fechas_apartadas_rango CHECK (fecha_fin >= fecha_inicio)
);

CREATE INDEX IF NOT EXISTS idx_fechas_apartadas_unidad_rango
  ON fechas_apartadas (unidad_id, fecha_inicio, fecha_fin);

-- 6. Mensajes / Consultas de Reserva desde la Web
CREATE TABLE IF NOT EXISTS mensajes (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(140) NOT NULL,
  email VARCHAR(180) NOT NULL,
  telefono VARCHAR(60) NOT NULL DEFAULT '',
  medio_contacto VARCHAR(30) NOT NULL DEFAULT 'mail',
  unidad_interes VARCHAR(160) NOT NULL DEFAULT 'Posada completa',
  personas INTEGER NOT NULL DEFAULT 2 CHECK (personas > 0 AND personas <= 50),
  fecha_checkin DATE NULL,
  fecha_checkout DATE NULL,
  noches INTEGER NULL CHECK (noches IS NULL OR noches > 0),
  comentarios TEXT NOT NULL DEFAULT '',
  leido BOOLEAN NOT NULL DEFAULT FALSE,
  reserva_aprobada BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE mensajes ADD COLUMN IF NOT EXISTS fecha_checkout DATE NULL;
ALTER TABLE mensajes ADD COLUMN IF NOT EXISTS medio_contacto VARCHAR(30) NOT NULL DEFAULT 'mail';
ALTER TABLE mensajes ADD COLUMN IF NOT EXISTS reserva_aprobada BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_mensajes_leido_fecha
  ON mensajes (leido, created_at DESC);

-- 7. Sesiones de Express (connect-pg-simple) para persistencia en producción / Render
CREATE TABLE IF NOT EXISTS user_sessions (
  sid VARCHAR NOT NULL COLLATE "default" PRIMARY KEY,
  sess JSON NOT NULL,
  expire TIMESTAMP(6) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_expire
  ON user_sessions (expire);
