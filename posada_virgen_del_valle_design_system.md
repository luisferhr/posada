---
name: "Posada Eco Turística Virgen del Valle"
description: "Luminous coastal eco-tourism design system rooted in the posada's logo palette, editorial serif headings, and airy tropical surfaces."
---

## Overview

Posada Eco Turística Virgen del Valle is a family-run coastal retreat in Río Chico, Miranda, Venezuela (founded in 2015, welcoming up to 20 guests across 3 rooms and 3 baths). The visual language is **Coastal Organic Editorial**: sun-washed ivory and soft sea-breeze surfaces create open breathing room, paired with warm golden amber for primary actions, turquoise for live room availability, and tropical forest green for eco-tourism confirmations and high-contrast typography. Both the public direct-booking website and the `/admin` management panel share this palette, with `/admin` adopting slightly cooler, calmer surface tiers (`brisa-suave`) for comfortable day-to-day operations.

## Colors

The palette is extracted strictly from the Posada Virgen del Valle logo (`uploads/image-8bf800.png`) and expanded with contrast-compliant tonal spreads for accessible text, subtle borders, and container tints.

- **Ámbar Dorado (`#B4741D`):** Primary brand anchor and main CTAs ("Reservar", "Consulta Disponibilidad"). Paired with deep espresso (`#2B1700`) for accessible text on amber fills.
- **Oro Solar (`#F2B718`):** Solar highlights, active promotion badges, and 4.8/5 star ratings.
- **Turquesa (`#12B3A6`) & Aguamarina (`#38C9C4`):** Coastal accents and available calendar dates.
- **Verde Tropical (`#2E8B46`) & Hoja (`#77B82A`):** Eco-tourism identity, active status indicators, and booking/message confirmations.
- **Arena/Marfil (`#FCFBF7`), Brisa Suave (`#F3F6F4`), & Verde Bosque Oscuro (`#1D352E`):** Sunlit grounds, soft card surfaces, and high-contrast editorial typography.

```yaml
colors:
  ambar-dorado: "#B4741D"
  on-ambar-dorado: "#291600"
  oro-solar: "#F2B718"
  on-oro-solar: "#261A00"
  turquesa: "#12B3A6"
  on-turquesa: "#00201D"
  aguamarina: "#38C9C4"
  on-aguamarina: "#00201F"
  verde-tropical: "#2E8B46"
  on-verde-tropical: "#0E0E0E"
  hoja: "#77B82A"
  on-hoja: "#0F2000"
  arena-marfil: "#FCFBF7"
  brisa-suave: "#F3F6F4"
  verde-bosque: "#1D352E"
  primary-95: "#FFEEDF"
  primary-30: "#673D00"
  secondary-95: "#B3FFF4"
  secondary-99: "#F2FFFC"
  secondary-30: "#00504A"
  tertiary-95: "#C6FFC8"
  tertiary-20: "#003914"
  oro-solar-95: "#FFEFD4"
  oro-solar-30: "#5C4300"
  neutral-30: "#334C44"
  neutral-40: "#4B635B"
  neutral-60: "#7C968D"
  neutral-80: "#B1CCC2"
  neutral-90: "#CDE9DE"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#410002"
  light:
    primary: "#B4741D"
    on-primary: "#291600"
    primary-container: "#FFEEDF"
    on-primary-container: "#482900"
    secondary: "#12B3A6"
    on-secondary: "#00201D"
    secondary-container: "#B3FFF4"
    on-secondary-container: "#003733"
    tertiary: "#2E8B46"
    on-tertiary: "#0E0E0E"
    tertiary-container: "#C6FFC8"
    on-tertiary-container: "#003914"
    surface: "#FCFBF7"
    on-surface: "#1D352E"
    surface-container-low: "#F3F6F4"
    surface-container: "#EEF1EF"
    surface-container-high: "#E0E3E1"
    on-surface-variant: "#4B635B"
    outline: "#7C968D"
    outline-variant: "#B1CCC2"
```

## Typography

An editorial pairing that balances tropical hospitality warmth with crisp operational clarity: **Crimson Pro** brings literary elegance to display and section headings, **Commissioner** delivers open, legible sans-serif proportions for body copy, navigation, and booking forms, and **Spline Sans Mono** anchors tabular dates, room capacities, and check-in/out times.

```yaml
typography:
  display-lg:
    fontFamily: "Crimson Pro"
    fontSize: 52px
    fontWeight: 600
    lineHeight: 58px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Crimson Pro"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Crimson Pro"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.3px
  headline-lg-mobile:
    fontFamily: "Crimson Pro"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Crimson Pro"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Commissioner"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Commissioner"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 27px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 23px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Commissioner"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.15px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

The public site uses a **12-column Fixed-Max-Width Grid** (`max-w-7xl`, 1280px) on desktop with generous section breathing room (`64px`–`80px` vertical rhythm) and collapses cleanly to a **Fluid Single-Column Grid** with `16px`–`20px` page margins on mobile (`390px`). The `/admin` workspace uses a persistent `256px` left sidebar on desktop (collapsing behind a top menu drawer on mobile) paired with a `brisa-suave` content canvas for low-fatigue daily management.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **tonal surface layering** (`arena-marfil` ground -> `brisa-suave` section bands -> `white` elevated cards) combined with crisp `1px` `outline-variant` borders and ultra-soft ambient shadows (`0 8px 24px -6px rgba(29, 53, 46, 0.08)`). Avoid heavy drop shadows or harsh dark outlines.

## Shapes

Soft, organic coastal radii: buttons and form inputs use `12px` (`md`), photo cards and admin panels use `16px` (`lg`), featured hero/promo containers use `24px` (`xl`), and status pills/availability chips use `9999px` (`full`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is unhurried and breezy—like coastal water. Interactive state changes (tab switches, filter chips, toggle switches) respond in `120ms`, while modals, lightboxes, and drawer transitions glide in over `240ms` with smooth deceleration. Only `transform`, `opacity`, and color properties animate.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, welcoming, transparent, and rooted in Venezuelan coastal hospitality—never corporate or generic.
- **Capitalisation:** Sentence case for headings, buttons, and navigation labels; proper nouns capitalized (Río Chico, Miranda, Virgen del Valle).
- **Terminology:** Use "habitaciones y anexos", "huéspedes", "disponibilidad", "estadía", and "consulta de reserva". Keep check-in (`02:00 PM`) and check-out (`10:00 AM`) consistent everywhere.
- **Button labels:** Action-oriented Spanish verbs ("Consulta Disponibilidad", "Consultar Promo", "Enviar Consulta", "Bloquear toda la posada").
- **Numbers & dates:** 12-hour format with AM/PM for check-in/out; tabular numerals for capacities (`1–20 personas`), ratings (`4.8/5`), and calendar days.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
