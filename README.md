# SENATI Independencia · Campus 3D v2.4

Proyecto Three.js + Vite para recorrer y revisar el modelo 3D del campus. El repositorio contiene únicamente el proyecto fuente organizado; no hay un ZIP histórico duplicado dentro del repositorio.

## Ejecutar en Windows

Requisitos: Node.js 20.19+ o 22.12+ y npm.

1. Pulsa **Code → Download ZIP** o clona el repositorio:
   ```bash
   git clone https://github.com/xwcamor/campus.git
   cd campus
   ```
2. Ejecuta `INICIAR.bat`, o desde una terminal:
   ```bash
   npm install
   npm run dev
   ```
3. Abre la dirección local que muestre Vite, normalmente http://localhost:5173.

## Mundo virtual ampliado

- La escala horizontal del mundo 3D se amplió para dar más presencia al campus; sigue siendo una escala gráfica y no equivale a metros.
- El terreno que continúa más allá del croquis es provisional y no representa edificios ni ubicaciones reales.
- El botón **Ir a PF** lleva al jugador a un punto despejado junto a las aulas prefabricadas.
- El pabellón modular de referencia académica se adapta a la huella AUL-01; su geometría y ubicación final requieren contraste con fotografías o medidas.

## Estructura del proyecto

- `src/main.js`: escena, geometría de edificios, cámara y controles.
- `src/style.css`: estilos de la interfaz.
- `public/data/campus.json`: 59 registros de elementos y 21 tramos de infraestructura; incluye 225 copas de árboles agrupadas por sector.
- `index.html`: interfaz de entrada.
- `package.json`: dependencias y comandos.
- `INICIAR.bat`: inicio rápido para Windows.

## Correcciones de v1.1

- La comparación del modelo debe utilizar exclusivamente `public/data/croquis-v2.webp`, derivado del nuevo croquis 4K.
- No se conserva ninguna imagen anterior del campus en `public/data/`; el croquis final suministrado por el usuario es la única referencia visual vigente.
- El plano de referencia se alinea con las coordenadas gráficas 2048 × 1462 del inventario `campus.json`.

## Correcciones de v1.0

- Vista inicial más alejada para mostrar el campus completo con más margen.
- Control deslizante de transparencia para comparar el modelo con la imagen de referencia superpuesta.
- Acceso directo a la ubicación de SENATI Independencia en Google Maps. La comparación cartográfica externa se abre aparte; no se incrustan mosaicos de Google Maps dentro del visor.

## Correcciones de v0.9

- Interfaz móvil con panel plegable, barra inferior y controles táctiles de cámara.
- Recorrido en tercera persona en escritorio y móvil: WASD/flechas o cruceta táctil; arrastrar sobre la escena para girar la cámara. Ya no depende de Pointer Lock.
- Modo visual oscuro para el visor y mayor adaptación a pantallas estrechas.
- Pirámide con más lectura arquitectónica: aletas laterales, travesaños de vidrio, marquesina y barandas.

## Correcciones de v0.6

- **Torre C = TOR-01**, en la esquina.
- **Torre B = TOR-02**, la del medio.
- **Torre A = TOR-03**, junto al patio.
- Torres representadas con diez niveles visuales, bandas, montantes, vidrio y puentes de conexión.
- **DEP-01** es la cancha grande de fútbol con césped verde; **DEP-02** conserva su superficie de loza.
- **PAT-01 Patio Oeste** y **PAT-02 Patio Este** son explanadas abiertas, no edificios.
- El perímetro se modela como muro sólido azul alineado con el trazo azul de `croquis-v2.webp`, dividido en nueve tramos para conservar cinco accesos morados. Las dimensiones son gráficas y aproximadas.
- **PIR-01** tiene basamento, frente triangular acristalado, cubierta a dos aguas, nervios, escalinata y coronación escalonada.
- El arbolado se representa con 225 copas instanciadas agrupadas en ocho sectores; las geometrías comparten materiales y mallas para limitar el número de llamadas de dibujo.
- Las cubiertas solares se muestran en `SOL-02` y `SUR-03`; los arcos de `DEP-01` utilizan las coordenadas de la cancha en el lienzo actual.
- **COM-02** sigue dentro de **IND-01**; **COM-01** conserva sus tres puestos separados.

## Criterios de modelado

El croquis ilustrado final de 2048 × 1462 píxeles es la autoridad para la ubicación y proporciones en planta. El modelo 3D se genera desde las huellas identificadas en `public/data/campus.json`, no desde la imagen satelital antigua. Sus coordenadas son unidades gráficas, no metros ni coordenadas georreferenciadas. Las alturas, las fachadas y los cerramientos son aproximados y deben contrastarse con fotografías y medidas del campus. Las referencias de los otros proyectos sirven para orientar la apariencia y los recursos, no para cambiar la posición del croquis.

## Repositorios de referencia e integración

- **Torre Tecnológica:** https://github.com/MarlonCarrasco2009/Torre-Tecnologica — simulador Three.js con selector de personaje, modo Solitario/Espectador, recorrido WASD/flechas, vistas por plantas (pisos 1–11), elevadores y puentes entre torres. Se toma el flujo de personaje y recorrido como referencia, no su servidor ni SQLite.
- **Aulas prefabricadas:** https://github.com/cxrloz-star/trabajo-final — su pabellón modular de dos niveles se adaptó como geometría propia en `src/world/models/modular-pavilion.js` y se vincula con `AUL-01`. Se reutilizan aulas, laboratorios, pasillos, fachadas, escaleras, unidades de aire acondicionado y rótulo SENATI; PHP, MySQL, autenticación y Socket.IO no forman parte de esta integración.
- **Pirámide:** https://github.com/StephanyC-goz/PROYECTO-PIRAMIDE — campus educativo con modo individual, avatares, NPC, interacciones, editor de escenarios, inventario y minijuegos. Se usa como guía de ambientación e interacción futura, no para trasladar PHP/MySQL ni cuentas.
- Se integran patrones visuales, no los sistemas PHP, autenticación, bases de datos ni multijugador de los repositorios de referencia.

## Desarrollo seguro, croquis y publicación

- La rama oficial de trabajo es `main`. Las instrucciones para asistentes de IA están en `AGENTS.md`.
- Antes de modificar el croquis ejecuta `npm run validate:campus`.
- Para comprobar la compilación ejecuta `npm run build`.
- El archivo activo de distribución es `public/data/campus.json`; se conserva el respaldo anterior a este detalle en `public/data/versions/campus-v2.0-before-detail-pass.json`.
- El croquis usa coordenadas gráficas de 2048 × 1462. No representa metros ni está georreferenciado; no se debe inventar una escala métrica.
- El proyecto Vercel oficial es `campus`, pero **no se despliega automáticamente**. Solo se publica cuando el usuario lo solicita expresamente.
- Los cambios locales se prueban en `http://localhost:5173` con `npm run dev`.

Consulta `docs/CROQUIS-Y-ARQUITECTURA.md` para el procedimiento de cambios y validación.

## Croquis de referencia

- Única referencia activa: `public/data/croquis-v2.webp` (2048 × 1462), croquis ilustrado final del usuario.
- Las versiones JSON de `public/data/versions/` son respaldos de datos, no mapas alternativos.
- No se conserva una copia visual alternativa del croquis en `public/data/versions/`.
- Datos anteriores: `public/data/versions/campus-v1.json`.
- Las cuatro pistas interiores mantienen ancho uniforme de 0.82 unidades de escena.


## Mundo virtual v2.4

- Modo Recorrer en tercera persona con cámara que sigue al avatar, WASD/flechas, Shift y cruceta táctil; arrastra para mirar y V alterna primera/tercera persona.
- Coches y trailers de varios colores circulan por las cuatro avenidas exteriores.
- Acceso principal orientado perpendicular al muro oeste, con pórtico azul, caseta acristalada, puerta peatonal abatible, portón vehicular corredizo y pluma; G abre la puerta y H acciona portón/pluma.
- El muro perimetral sigue el trazo azul de `croquis-v2.webp` y conserva cinco aberturas moradas. El acceso principal 3D está centrado en la abertura oeste superior, con caseta, puerta abatible, portón corredizo y pluma.
- Personaje, tráfico y acceso son modelos procedurales. La siguiente mejora es completar colisiones con edificios, animar la pluma y ampliar las interacciones del acceso.


## Instalar el croquis ilustrado v2 y conservar v1

El único recurso de imagen que debe existir para el visor es el archivo final del usuario. Debe guardarse con esta ruta exacta dentro del proyecto (por ejemplo, en `C:\\laragon\\www\\campus`):

- `public/data/croquis-v2.webp`: imagen final de 2048 × 1462. Es el recurso único que carga el visor.
- `public/data/versions/`: únicamente respaldos JSON del inventario; no almacena mapas alternativos.

**Estado de esta rama:** `public/data/croquis-v2.webp` está incorporado en `main` y es la referencia visual activa. El inventario contiene 59 registros, de los cuales ocho representan agrupaciones vegetales con 225 copas estimadas visualmente. Las ubicaciones y radios de las copas están expresados en píxeles; son aproximaciones de lectura visual, no un inventario botánico. No se asignan metros ni georreferenciación.


## Colores y tráfico exterior

- Avenidas y calles exteriores: gris asfalto. Aceras exteriores: amarillo-naranja `#f2b51f`, también en las cuatro superficies poligonales.
- Muros perimetrales: azul SENATI. Superficies peatonales interiores y patios: beige. Circulación vehicular interior: gris.
- El tráfico exterior usa ocho trayectorias (dos por avenida) y 24 vehículos, en grupos de tres por carril con velocidad uniforme y separación estable. El frente de cada vehículo se orienta según la dirección de avance.


## Editor del croquis
- La referencia del editor es la imagen completa `public/data/croquis-v2.webp` en un lienzo exacto de 2048 × 1462, sin máscaras que tapen las avenidas exteriores.
- El editor muestra las huellas de edificios/áreas y la infraestructura; al seleccionar una entidad aparecen sus propiedades.
- Se puede importar un `campus.json` local. Se valida la dimensión de referencia y los identificadores; el archivo importado queda en la sesión del editor hasta exportarlo.


## Mundo virtual 3D independiente · Fase 1

El editor del croquis y el mundo virtual son dos experiencias separadas:

- **Editor:** `/` — mantiene el lienzo, el inventario y las herramientas para corregir la distribución.
- **Mundo virtual:** `/world.html` — carga el mismo `public/data/campus.json`, pero no muestra la imagen del croquis. Construye terreno, circulación, volúmenes de edificios, fachadas, ventanas, puertas, árboles y acceso.
- La escala de visualización del mundo es **0.10 unidades de escena por píxel gráfico**. No equivale a metros: `metricScale` sigue siendo `null` hasta medir una distancia real del campus.
- Se añadieron postes de iluminación en tramos de circulación interior. Sus posiciones se calculan a intervalos desde los ejes de circulación y deben revisarse contra fotografías o indicaciones del usuario. El modo noche enciende sus luminarias y activa las luces locales más cercanas para limitar el coste de renderizado.
- Esta fase es **local y de un solo jugador**. El estado de red muestra que multiplayer está pendiente; todavía no hay servidor ni sincronización entre usuarios.

### Desarrollo

El único comando para levantar el cliente es:

```bash
npm install
npm run dev
```

Abre `http://localhost:5173/` para el editor o `http://localhost:5173/world.html` para el mundo virtual. `npm run build` compila ambas páginas.

### Arquitectura multiplayer prevista

El mundo 3D se renderiza en cada navegador. El servidor multiplayer deberá sincronizar solamente el estado dinámico (jugadores, posiciones, rotación, animaciones, interacciones y eventos), no volver a enviar geometría estática ni el croquis en cada movimiento. La opción propuesta para la siguiente etapa es **Colyseus** con servidor autoritativo y salas; aún no está instalado ni conectado en esta fase.


## Marcadores de postes de luz en el croquis

- El editor permite seleccionar **Poste de luz** y colocar un marcador puntual haciendo clic en el croquis.
- El marcador se guarda como un elemento `category: "lamp"` con su centro y radio en `shape`; el ID se genera con prefijo `POSTE`.
- Los postes no se generan automáticamente ni se dibujan como geometría en el mundo 3D. Primero el usuario decide y registra cada ubicación desde el editor.
- El modo noche actual cambia el ambiente y la apariencia de las ventanas; la iluminación física de luminarias queda para una fase posterior, usando únicamente los postes que el usuario haya colocado y confirmado.
