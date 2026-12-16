# CareSense · Tour 3D

Maqueta 3D interactiva de **CareSense**, un ecosistema de monitoreo pasivo y alerta temprana para el hogar del adulto mayor: sin cámaras ni micrófonos, con sensores discretos que aprenden la rutina y avisan a la familia cuando algo se sale de lo normal.

## Qué se puede hacer

- **Explorar la casa en 3D:** arrastra para girar y usa el scroll para acercarte.
- **Conocer cada dispositivo:** al pasar el mouse (o tocar) sobre un punto aparece una tarjeta con su función: hub central, sensor del refrigerador, sensor de temperatura de la cocina, puerta del baño, sensor de movimiento y pastillero inteligente.
- **Ver la app de la familia:** al hacer clic en el celular, la cámara viaja hasta su pantalla y se abre la app con el resumen del día, las alertas escalonadas y la rutina aprendida (datos de ejemplo).
- Funciona en modo claro y oscuro, en celular y respeta «reducir movimiento».

## Tecnologías

Three.js · Vite · JavaScript · CSS

## Cómo correrlo

    yarn install
    yarn vite        # desarrollo en http://localhost:5173
    yarn build       # producción en dist/

## Personalizar

- Textos de las tarjetas: `info` en `src/main.js`
- Pantalla de la app: `.phone-screen` en `index.html`
- Estilos: `src/style.css`

> Proyecto académico. Los datos de la app son ejemplos.

## Plano técnico por dispositivo (novedad)

- `src/models.js`: modelos 3D de los seis dispositivos con el diseño de las láminas (casa con corazón, escudo, sol, reloj de cocina, hub con fotos y pastillero 7×3).
- `src/blueprints/*.html` + `src/blueprints.js`: las láminas blueprint, importadas como texto (`?raw`).
- Al hacer clic en un dispositivo (o en su punto, o un segundo toque en celular) la cámara viaja hasta él, queda a la izquierda y aparece la lámina a la derecha (arriba/abajo en pantallas angostas). `Esc` o «Volver a la maqueta» regresa.
- En el plano: botones − / Ajustar / +, arrastrar para recorrer, doble clic para acercar, pellizco en celular.
- Las láminas cargan sus fuentes desde Google Fonts (requiere internet).
