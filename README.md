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