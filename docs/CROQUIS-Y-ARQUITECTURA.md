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
- Los cambios quedan registrados en `main`.
- Vercel no se publica ni se comprueba como paso de rutina; requiere solicitud expresa del usuario.

## Frente norte: Av. Pablo de Olavide

Diseño actual según las referencias del usuario:

- **Avenida:** calzada exterior pavimentada, paralela al lindero norte y situada fuera del campus. Se modela como una franja de asfalto sin demarcación central inventada.
- **Acera:** franja peatonal estrecha entre la calzada y el muro. Es una aproximación visual; su ancho y los extremos se pueden afinar con nuevas referencias.
- **Muro:** tramo sólido continuo azul SENATI entre las coordenadas gráficas aproximadas `(43,18)` y `(810,20)`. Los laterales se prolongan hasta conectar con este frente.
- La corrección solo modifica la capa de entorno de `src/main.js`. No altera los 44 elementos del inventario del croquis ni la copia histórica v1.7.

Las coordenadas son unidades gráficas del lienzo 835 × 645; no son metros ni un levantamiento topográfico. No publicar en Vercel salvo petición expresa del usuario.

## Interfaz y avenida Pablo de Olavide

- La barra lateral puede ocultarse y volver a abrirse tanto en escritorio como en móvil.
- La lista de elementos permanece plegada al iniciar; se abre a demanda y conserva búsqueda y enfoque de cámara.
- Las capas visibles incluyen una acción para marcar o desmarcar todas de una vez.
- Se retiró la tarjeta de ficha del elemento seleccionado para despejar la interfaz.
- La avenida Pablo de Olavide conserva la calzada exterior y la acera aprobadas; se añadieron marcas viales discontinuas y el rótulo de la avenida. Todo permanece en la capa de circulación.
- No se publica en Vercel sin solicitud expresa del usuario.
