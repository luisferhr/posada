# Posada Eco Turística Virgen del Valle (Río Chico, Miranda, Venezuela)

Aplicación web completa (sitio público + panel de administración `/admin`) construida con **Node.js (Express)**, **PostgreSQL** y **EJS**, siguiendo estrictamente el sistema de diseño *Coastal Organic Editorial* en `posada_virgen_del_valle_design_system.md`.

## Características principales

- **Sitio web público dinámico desde PostgreSQL**:
  - Hero, Historia (fundada en 2015) y servicios (hasta 20 personas, 3 habitaciones, 3 baños, piscina 24h, cocina equipada, parrilla/barbacoa, estacionamiento propio, cerca de las playas, comida y karaoke opcional).
  - **Promociones** filtradas automáticamente por `is_active = true` y rango de vigencia.
  - **Habitaciones y Anexos** con navegación por subcategorías/partes (*Dormitorio, Baño, Patio, Anexo*) y visor **Lightbox** con teclado.
  - **Galería general** filtrable por sección (*Todas, Habitaciones, Baños, Piscina, Cocina, Parrilla, Estacionamiento, Otras*).
  - **Disponibilidad por Habitación** con calendario mensual sincronizado en tiempo real con `fechas_apartadas`.
  - **Formulario de reserva/contacto**: guarda en PostgreSQL, envía correo vía Nodemailer y muestra **"Mensaje enviado"** con botón secundario para continuar por WhatsApp (`+58 412 7035925`).
- **Panel de Administración (`/admin`)**:
  - Protegido con sesión persistente en PostgreSQL y credenciales vía variables de entorno.
  - Dashboard de métricas, CRUD completo de Habitaciones/Anexos + Partes + Fotos (`alt_text`, portada, subida de archivos), Galería por Secciones, Promociones, Calendario con botón **"Bloquear toda la posada"**, Bandeja de Mensajes y **Exportación de respaldo JSON**.
- **SEO Técnico**:
  - Metadatos locales y Open Graph, jerarquía semántica con un único `<h1>`, `alt` dinámico desde `alt_text`, bloque `JSON-LD` (`LodgingBusiness`), `/sitemap.xml` y `/robots.txt`.

## Ejecución en local

1. Crea una base de datos PostgreSQL (ej. `posada_virgen_del_valle`).
2. Copia `.env.example` a `.env` y completa tus credenciales (`DATABASE_URL`, `ADMIN_USER`, `ADMIN_PASS`, `SESSION_SECRET`, SMTP).
3. Instala dependencias:
   ```bash
   npm install
   ```
4. Inicializa el esquema SQL y carga los datos semilla:
   ```bash
   npm run db:init
   ```
5. Inicia el servidor:
   ```bash
   npm run dev
   ```
   - Sitio público: `http://localhost:3000`
   - Panel admin: `http://localhost:3000/admin`

## Despliegue en Render + PostgreSQL

Puedes desplegar automáticamente con el Blueprint `render.yaml` o manualmente:
1. Sube el proyecto a GitHub.
2. En Render crea un **PostgreSQL Database** y un **Web Service** (Node).
3. Build Command: `npm install`
4. Start Command: `npm run db:init && npm start`
5. Configura las variables de entorno de `.env.example` (`DATABASE_URL`, `DATABASE_SSL=true`, `SITE_URL`, `ADMIN_USER`, `ADMIN_PASS`, `SESSION_SECRET`, `SMTP_*`, `MAIL_TO`).
