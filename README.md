# SENATI Independencia · Campus 3D v0.6

Modelo 3D interactivo del campus construido con Three.js 0.180 y Vite 7, tomando el croquis v1.7 como autoridad de ubicación.

## Ejecutar en Windows
Requisitos: Node.js 20.19+ o 22.12+ y npm. Descarga o clona el repositorio, abre la carpeta y ejecuta `INICIAR.bat`. Vite indicará la dirección local, normalmente http://localhost:5173.

## Cambios de esta versión
- Torre C = TOR-01 (esquina); Torre B = TOR-02 (centro); Torre A = TOR-03 (junto al Patio Este), según confirmación del usuario.
- Torres modeladas con diez niveles visuales, bandas, montantes, vidrio y pasarelas de conexión. Referencia institucional: tres edificios de 10 y 11 pisos interconectados mediante puentes.
- DEP-01 es la cancha grande de fútbol con césped verde; DEP-02 sigue como pista de loza.
- PAT-01 Patio Oeste y PAT-02 Patio Este son explanadas pavimentadas abiertas, no edificios.
- Perímetro en capa propia: zócalo/muro bajo, malla metálica, postes y accesos. El frente oeste se basa en las fotos de Av. Alfredo Mendiola; otros lados son aproximaciones.
- PIR-01: basamento, frente triangular de vidrio inclinado al sur, cubierta a dos aguas, ocho bandas de niveles, nervios, escalinata y coronación escalonada.
- COM-02 permanece dentro de IND-01. COM-01 son tres puestos; no confundir ninguno con la cafetería de Torre C.

## Ejecutar
```bash
npm install
npm run dev
```

## Estructura
- `src/main.js`: escena, geometría, cámara y controles
- `src/style.css`: interfaz
- `public/data/campus.json`: 44 entidades y huellas del croquis
- `public/data/satellite_v17_clean.webp`: referencia visual limpia
- `index.html`, `package.json`, `INICIAR.bat`: entrada y ejecución

Las alturas, cerramientos y detalles arquitectónicos son aproximaciones visuales. El croquis conserva la posición y proporción de las huellas; las unidades de pantalla no son metros georreferenciados. No se mezclan coordenadas locales de los repositorios de referencia con las del croquis.

## Repositorios de referencia
- https://github.com/xwcamor/aula-3d
- https://github.com/xwcamor/proyecto_grupo1
- https://github.com/StephanyC-goz/PROYECTO-PIRAMIDE (consulta; no se modifica)
