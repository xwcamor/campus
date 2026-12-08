# Croquis, escala y arquitectura modular

## Estado de referencia

- Croquis activo: **v1.7**.
- Entidades registradas: **44**.
- Estado actual: 20 confirmadas por el usuario, 21 identificadas en imágenes y 3 por verificar.
- Lienzo del croquis: **835 × 645 unidades gráficas**.
- Escala métrica: no definida.
- Georreferenciación: no realizada.

El archivo `public/data/versions/campus-v1.7.json` conserva una copia exacta del archivo activo recibido en el commit anterior a la implantación de estas reglas. Es un respaldo de referencia, no un archivo que deba cargar la aplicación.

## Archivos y responsabilidades

| Ruta | Responsabilidad |
| --- | --- |
| `public/data/campus.json` | Inventario, nombres, categorías, huellas y estados de los espacios |
| `public/data/satellite_v17_clean.webp` | Imagen de referencia visual para comparar la distribución |
| `src/main.js` | Escena Three.js, construcción de volúmenes y controles |
| `src/style.css` | Interfaz y adaptación a pantallas |
| `scripts/validate-campus-data.mjs` | Validación estática del archivo de distribución |
| `public/data/versions/` | Copias históricas inmutables de distribuciones aprobadas |

## Regla de coordenadas

El croquis expresa coordenadas de dibujo, no metros. La transformación a coordenadas Three.js está centralizada actualmente en `VIEW` y `world()` dentro de `src/main.js`. La escala visual actual del código no es una escala topográfica ni una medida física comprobada.

Hasta contar con una medida real de referencia:

- no asignar metros a las coordenadas del SVG;
- no cambiar `metricScale: null`;
- no cambiar `georeferenced: false`;
- no ensanchar o desplazar edificios para que “se vean mejor” si ello contradice el croquis;
- ajustar cámara y encuadre por separado de la geometría.

## Versionamiento del croquis

1. Mantener el respaldo histórico de cada versión aprobada sin editarlo.
2. Antes de cambiar la geometría activa, copiar el archivo vigente a `public/data/versions/campus-vX.Y.json`.
3. Editar únicamente `public/data/campus.json`.
4. Actualizar `sourceVersion` solo cuando cambie la versión real del croquis de origen; un arreglo de software no equivale a un nuevo croquis.
5. Mantener IDs estables y registrar el estado de cada entidad.
6. Ejecutar `npm run validate:campus` y `npm run build` antes de publicar.

Los estados actuales son:

- `Confirmado por usuario`: ubicación o identidad indicada explícitamente por el usuario.
- `Identificado en imagen`: interpretación visual pendiente de confirmación.
- `Por verificar`: información incompleta o todavía no corroborada.

Las entidades pendientes no deben impedir que el campus funcione, pero sí deben permanecer identificadas como pendientes.

## Separación entre ubicación y modelo 3D

El diseño objetivo es que cada edificio tenga:

- un identificador estable compartido con el croquis;
- una ubicación y orientación procedentes del inventario espacial;
- un modelo 3D independiente;
- un origen y crédito del modelo;
- parámetros propios de altura, materiales y nivel de detalle.

Mover un edificio debe cambiar su transformación, no reconstruir su geometría. Reemplazar un modelo debe conservar su identificador y su ubicación.

Para integrar los proyectos de alumnos, primero revisar y aislar el edificio, sus dependencias y sus controles. Se prefiere exportar geometría reutilizable a glTF/GLB cuando sea viable. No mezclar a ciegas escenas completas, cámaras, sistemas de navegación, bases de datos o autenticación de proyectos distintos.

## Verificación mínima de cada avance

- La distribución JSON es válida y no tiene IDs duplicados.
- Las huellas y sus límites están dentro del lienzo.
- Las entidades sin geometría tienen estado `Por verificar`.
- La escena sigue cargando el JSON desde `/data/campus.json`.
- La compilación Vite termina sin errores.
- El commit publicado corresponde a `main` y Vercel informa `READY`.

## Frente norte: Av. Pablo de Olavide

La corrección del 8 de diciembre de 2026 representa el frente norte de forma separada del croquis de edificios:

- **Muro:** tramo continuo entre las coordenadas gráficas `(43,52)` y `(810,52)`, como muro sólido de concreto; reemplaza el zócalo bajo con malla del modelo anterior.
- **Calzada:** avenida longitudinal exterior, desde `(12,22)` hasta `(823,22)`, más ancha que la vía esquemática anterior y con marcas centrales discontinuas.
- **Vereda exterior:** tramo preliminar paralelo al muro entre `(43,47)` y `(245,47)`. Sus extremos son aproximados a partir de las referencias aportadas y deben afinarse si el usuario indica otro inicio o final.

Estos valores pertenecen al lienzo gráfico de 835 × 645; no son metros. La corrección está en la capa de entorno de `src/main.js`, no modifica `public/data/campus.json` ni la versión histórica v1.7. El muro, la avenida y la vereda pueden reajustarse sin desplazar los edificios.

