# Croquis, escala y arquitectura modular

## Estado de referencia

- Fuente visual vigente: imagen final suministrada por el usuario, con lienzo **2048 × 1462 píxeles**.
- Ruta única esperada para el recurso del visor: `public/data/croquis-v2.webp`.
- Inventario de esta rama: **59 registros de elementos** y **21 tramos de infraestructura**.
- Estados: 17 confirmados por el usuario, 40 identificados en la imagen y 2 por verificar.
- El detalle vegetal contiene **225 copas aproximadas**, agrupadas en ocho registros para facilitar su edición por sector.
- Escala métrica: no definida (`metricScale: null`).
- Georreferenciación: no realizada (`georeferenced: false`).

Los respaldos de `public/data/versions/` son archivos JSON históricos, no mapas alternativos. La imagen `public/data/croquis-v2.webp` ya está incorporada a `main` y es la referencia visual activa. Es un croquis ilustrado de vista superior, no una fotografía satelital ni un levantamiento topográfico.

## Archivos y responsabilidades

| Ruta | Responsabilidad |
| --- | --- |
| `public/data/campus.json` | Inventario, nombres, categorías, huellas, árboles y estados de los espacios |
| `public/data/croquis-v2.webp` | Croquis ilustrado activo de 2048 × 1462 píxeles, incorporado a `main` |
| `src/main.js` | Escena Three.js, construcción de volúmenes y controles |
| `src/style.css` | Interfaz y adaptación a pantallas |
| `scripts/validate-campus-data.mjs` | Validación estática del archivo de distribución |
| `public/data/versions/` | Copias históricas inmutables de distribuciones aprobadas |


## Alineación del pabellón prefabricado AUL-01

- La referencia arquitectónica es el pabellón de dos niveles de `cxrloz-star/trabajo-final`, adaptado en `src/world/models/modular-pavilion.js`.
- La huella del croquis AUL-01 pasó de cuatro rectángulos separados a un único polígono continuo con dos extensiones centradas para las escaleras de los extremos.
- La geometría fuente tiene un cuerpo de 66.6 unidades locales de largo por 16.8 de fondo; con las escaleras de extremos, la envolvente es 70.8 × 16.8. Son unidades internas del modelo académico, no metros verificados.
- Se activaron también las escaleras de extremo e intermedias del segundo piso que están definidas en el proyecto fuente.
- Se incorporaron las unidades interiores y condensadoras de aire acondicionado por aula, más el rótulo SENATI de la fachada, siguiendo `js/04e-aires.js` y `js/03-edificio.js` del repositorio fuente.
- La ubicación se centra en la huella AUL-01 y se aplica escala uniforme. El croquis mantiene sus coordenadas gráficas; los demás sectores y sus IDs no se alteraron.
- La apariencia del pabellón se toma como referencia del alumno; su dimensión física definitiva debe contrastarse con fotografías o mediciones del campus.

## Detalle vegetal y objetos digitalizados

La actualización de detalle conserva los 51 registros base y agrega ocho agrupaciones vegetales, para un total de 59 registros y 225 copas circulares aproximadas. Los árboles se distribuyen en los linderos norte, oeste, este y sur, los pabellones del norte, el sector deportivo, la plaza este y los patios/talleres del sur.

Cada copa usa una geometría circular con radio gráfico de aproximadamente **7–10 píxeles** (diámetro gráfico de 14–20 píxeles). Las posiciones X/Y y radios proceden de lectura visual de la ilustración y permanecen marcadas como **Identificado en imagen**. No se deben interpretar como conteo botánico certificado ni como diámetros reales de árboles.

| Agrupación | Copas | Extensión de la agrupación (px) |
| --- | ---: | ---: |
| ARB-NORTE | 29 | 1832 × 57 |
| ARB-OESTE | 19 | 20 × 1157 |
| ARB-ESTE | 23 | 20 × 1156 |
| ARB-SUR | 36 | 1825 × 16 |
| ARB-PABELLONES | 60 | 761 × 392 |
| ARB-DEPORTES | 18 | 463 × 294 |
| ARB-PLAZA-ESTE | 17 | 286 × 144 |
| ARB-SUR-INTERIOR | 23 | 1717 × 25 |

Las agrupaciones son objetos editables en el editor 2D; en Three.js las copas y troncos se dibujan mediante instancias compartidas para reducir llamadas de renderizado. También se habilitó la representación de paneles solares en SOL-02 y SUR-03 y se reubicaron los arcos de fútbol de DEP-01 según la huella actual de la cancha. Se añadió además una superficie beige de base para los espacios peatonales interiores; queda por debajo de la imagen de referencia y las pistas, jardines, patios y edificios se dibujan por encima.

Se conservó el estado anterior en public/data/versions/campus-v2.0-before-detail-pass.json antes de actualizar la distribución activa.


## Corrección de terreno y circulación exterior

- El plano base del terreno tiene exactamente las dimensiones del lienzo del croquis (2048 × 1462 px); no añade un margen de 5 unidades que aparezca como una franja gris.
- El material del terreno usa el mismo color que el fondo de escena, de modo que el exterior del plano no forme un rectángulo de color distinto.
- El tráfico exterior se define por ocho trayectorias de carril separadas, con tres vehículos por trayectoria. El sentido de cada ruta sigue las flechas del croquis: dos sentidos opuestos en cada avenida.
- La orientación del vehículo se calcula desde la tangente de su ruta y el eje longitudinal local X de su carrocería. No se asigna aleatoriamente el sentido dentro de una misma trayectoria.
- Los vehículos se redujeron ligeramente para mantenerlos dentro de la anchura visual de los carriles. Las trayectorias son aproximaciones gráficas del plano, no datos de tránsito real.
- Se retiró el pequeño conjunto de árboles heredado de coordenadas del croquis anterior; el arbolado activo procede únicamente de las ocho agrupaciones registradas en `campus.json`.


## Convención cromática y circulación revisada

| Zona | Color de referencia | Material / capa 3D |
| --- | --- | --- |
| Avenidas y calles exteriores | Gris asfalto | `matPabloOlavide` / `roadsExterior` |
| Aceras exteriores | Amarillo-naranja | `matSidewalkExterior` (`#f2b51f`), incluidas las superficies poligonales `surfaceArea` |
| Muros perimetrales | Azul SENATI | `matSenatiBlue` / `perimeter` |
| Superficies peatonales interiores y patios | Beige | `matCampusGround` y `matPaving` (`#e7d5b3`) |
| Circulación vehicular interior | Gris | `matRoad` / `roadsInterior` |

Las cuatro aceras exteriores usan el mismo material amarillo-naranja tanto en sus tramos lineales como en sus polígonos de superficie. Las pistas internas conservan su gris y las superficies peatonales interiores y patios se distinguen en beige.

## Tráfico y orientación de vehículos

- Se mantienen ocho trayectorias independientes, dos por avenida, con sentido definido por las flechas del croquis.
- Los 24 vehículos se distribuyen en grupos de tres por carril. Cada vehículo de un mismo carril usa la misma velocidad y un desfase inicial regular de un tercio de vuelta; así conservan la separación y no se adelantan ni se alcanzan entre sí.
- Las carrocerías tienen el frente modelado hacia su eje local X negativo: cabina y faros delante, remolque y luces traseras detrás. La rotación alinea ese frente con la dirección de desplazamiento, sin invertir la trayectoria.
- Las rutas y separaciones se interpretan como trazados visuales del croquis, no como una simulación de tráfico real ni como medidas físicas.


## Ajuste geométrico de aceras perimetrales

Las cuatro aceras exteriores se dibujan ahora como franjas lineales centradas en los puntos de referencia ya registrados en `campus.json`, usando su ancho de **0.58 unidades Three.js** (aproximadamente 11.6 píxeles gráficos en el lienzo 2048 × 1462). Se eliminaron los polígonos rectangulares heredados que se extendían sobre la calzada y sobre la línea azul del muro.

- `ACE-AV-PABLO`: eje en Y=94, desde X=110 hasta X=1935.
- `ACE-AV-INDUSTRIAL`: eje en X=1967, desde Y=106 hasta Y=1308.
- `ACE-CA-ISIDRO`: eje en Y=1356, desde X=110 hasta X=1935.
- `ACE-AV-ALFREDO`: eje en X=105, desde Y=106 hasta Y=1308.

El color de acera queda definido como amarillo-naranja `#f2b51f`, separado del gris de las avenidas y del azul del muro SENATI. En el editor, las aceras también se muestran como líneas con el mismo ancho, en lugar de polígonos amplios.


## Alineación del muro azul con el croquis activo

Se midió directamente `croquis_q78.webp` (2048 × 1462), que es la imagen activa renombrada como `public/data/croquis-v2.webp`. La franja azul del muro está alrededor de estas líneas centrales gráficas: norte Y≈122, oeste X≈134, este X≈1937 y sur Y≈1330. Las coordenadas anteriores (95,95), (1952,95), (1952,1318) y (95,1318) estaban desplazadas respecto al trazo azul visible.

Se alinearon los muros con ese trazo y se conservaron los cinco accesos morados como interrupciones: dos en el oeste (Y≈539–597 y 1064–1122), dos en el este (los mismos intervalos) y uno en el sur (X≈590–648). El muro este se dividió en tres elementos para respetar sus dos accesos.

El acceso principal 3D existente se centró en la apertura oeste superior (X≈134, Y≈568) y se redujo a la mitad en su eje longitudinal para ajustarlo al vano ilustrado. El modo Recorrer limita el centro del jugador al interior del perímetro completo; las aberturas dibujadas de los portones no permiten salir a las avenidas exteriores.

El perfil visual del muro (azul SENATI, altura y espesor modelados existentes) se mantiene; este ajuste corrige ubicación y continuidad de los tramos, no afirma dimensiones físicas en metros.


## Editor del croquis: imagen, selección e importación

- El lienzo SVG del editor utiliza el `viewBox` exacto `0 0 2048 1462`, igual a las dimensiones de `croquis-v2.webp`; la imagen se escala manteniendo su proporción (`xMidYMid meet`).
- El editor no cubre la referencia con una máscara gris exterior ni calcula un contorno a partir de cuatro segmentos parciales del muro. La imagen contiene las avenidas, flechas, cruces, veredas y rótulos, y se conserva íntegra como fondo.
- Las huellas de `elements` y los tramos de `infrastructure` se dibujan en capas seleccionables. La lista permite seleccionar ambos tipos.
- Las propiedades de un edificio o área se muestran solo después de seleccionarlo. Las propiedades de infraestructura se muestran solo después de seleccionar un tramo.
- La importación acepta un `campus.json` con `elements` e `infrastructure`; valida IDs, puntos y la referencia de lienzo 2048 × 1462. Si el JSON referencia otra imagen o dimensiones, se rechaza para evitar desalineaciones.
- Importar reemplaza la distribución de trabajo dentro del editor; no modifica GitHub ni el archivo de la aplicación hasta exportar el JSON. La acción se puede deshacer.


## Editor: desplazamiento, volteo, herramientas y uniones

- Las flechas del teclado desplazan el elemento seleccionado 1 píxel gráfico por pulsación; `Shift` + flecha desplaza 10 píxeles y `Alt` permite ajuste fino de 0.25 píxeles.
- Voltear horizontal/vertical refleja todos los componentes. Los carros y puertas guardan orientación y muestran una punta de dirección en el editor; al voltearlos, también cambia el sentido. Un único rectángulo o círculo simétrico conserva naturalmente su silueta.
- El selector de dibujo incluye carro, pista exterior, pista interior, pared/muro, puerta, reja, edificio y vereda. Las pistas, paredes, rejas y veredas se trazan como líneas; carros, puertas y edificios se dibujan como áreas rectangulares.
- Los nuevos tramos lineales ajustan sus extremos a puntos finales cercanos. Los objetos permanecen independientes y editables; no se fusionan en el JSON.
- En 3D, los encuentros entre pistas conectadas reciben remates cilíndricos bajos y los muros conectados reciben conectores redondeados. Cada tramo sigue siendo independiente en el editor.


## Rotación de elementos desde el editor

- Los antiguos controles de volteo horizontal y vertical se sustituyen por `Girar −90°` y `Girar +90°`.
- Ambos botones rotan la geometría seleccionada un cuarto de vuelta alrededor de su centro geométrico, manteniendo ese centro en las mismas coordenadas del croquis.
- La rotación aplica a la huella completa de edificios y áreas, y a todos los puntos de un tramo de infraestructura. En carros y puertas también actualiza su orientación cardinal para que el modelo 3D apunte correctamente.
- Cada giro se registra en el historial para permitir deshacer y rehacer.

## Regla de coordenadas

El croquis expresa coordenadas de dibujo, no metros. La transformación a coordenadas Three.js está centralizada actualmente en `VIEW` y `world()` dentro de `src/main.js`. El mapa superpuesto y las huellas 3D deben compartir exactamente el lienzo 2048 × 1462 del nuevo croquis. La escala visual actual del código no es una escala topográfica ni una medida física comprobada.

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

## Perímetro azul alineado a croquis-v2

- La geometría activa del muro sigue el centro de la franja azul medida sobre la imagen `croquis-v2.webp` (2048 × 1462): norte Y≈122, oeste X≈134, este X≈1937 y sur Y≈1330.
- El perímetro queda dividido en tramos para respetar los cinco accesos morados: dos aberturas al oeste, dos al este y una al sur. El muro este ya no cruza por encima de sus dos puertas.
- El acceso principal 3D se ubica en la abertura oeste superior (X≈134, Y≈568), alineado con el centro del marcador morado.
- El contorno de la calzada exterior se deriva de los extremos de todos los tramos de muro perimetral; no depende de que exista una sola entidad continua por lado.
- El perfil visual azul SENATI se conserva. Las coordenadas, alturas y espesores son proporciones gráficas, no metros ni mediciones topográficas verificadas.
- Se conserva la Avenida Pablo de Olavide fuera del muro norte, con calzada asfaltada y acera exterior estrecha.

No publicar en Vercel salvo petición expresa del usuario.

## Nota histórica v1.7: corrección del lindero este

La línea amarilla y las coordenadas de este apartado pertenecen al lienzo antiguo 835 × 645. La geometría descrita aquí fue sustituida por la medición del trazo azul en `croquis-v2.webp`; no debe usarse para la distribución activa. El muro este vigente se divide en tres tramos para respetar las dos aberturas moradas del croquis actual. Ninguna de estas coordenadas históricas representa metros ni un levantamiento topográfico.

## Ajuste del frente este y alineación de torres

- El muro azul este y sus uniones norte/sur se acercan ligeramente a la Av. Industrial: de `x=835` a `x=843`. El perímetro permanece cerrado y sólido.
- Las huellas activas de TOR-01, TOR-02 y TOR-03 se desplazan 8 unidades gráficas hacia el este para acercarlas al conjunto del lindero y la Av. Industrial. Sus separaciones relativas y alturas no cambian.
- La distribución anterior se conserva en `public/data/versions/campus-v1.7-before-tower-adjustment.json`.
- La Av. Pablo de Olavide y la Av. Industrial tienen calzadas exteriores asfaltadas, líneas centrales discontinuas, bordes continuos y rótulos grandes tipo cartografía. Se conserva la acera aprobada.
- Se amplía únicamente el terreno base al este para que la Av. Industrial tenga soporte visual. La imagen satelital/croquis mantiene su tamaño original.
- Son ajustes de visualización basados en la referencia proporcionada, no un levantamiento topográfico. Vercel no se publica sin petición expresa.

## Editor visual del croquis

- El botón **Editar croquis** abre un editor 2D sobre la imagen satelital de referencia.
- Los elementos con geometría rectangular, poligonal o circular se pueden seleccionar y transformar en conjunto.
- Arrastrar el objeto lo mueve; los ocho tiradores permiten redimensionar; el tirador circular superior rota la selección.
- El editor permite deshacer/rehacer y descargar un nuevo `campus.json`.
- La descarga no escribe directamente en el repositorio ni en el servidor. Para incorporar los cambios al modelo local, reemplazar `public/data/campus.json` por el archivo descargado y recargar la aplicación.
- Antes de aceptar una distribución editada, conservar una copia versionada del JSON anterior, ejecutar `npm run validate:campus` y revisar la correspondencia con la imagen.
- La geometría editada sigue expresándose en coordenadas gráficas del croquis; no equivale a medidas en metros.
- No publicar en Vercel sin solicitud expresa del usuario.

### Tipos de geometría en el editor

El editor incluye huellas rectangulares y poligonales, círculos, árboles, senderos y geometrías auxiliares de pabellones (`gl`, `grs`, `saw`, `sol`). Las piezas auxiliares se transforman junto con su elemento principal. Los elementos sin huella, como `NO-02` mientras siga sin geometría confirmada, aparecen en la lista pero no se pueden arrastrar hasta que se dibuje su huella.

## Infraestructura editable

La infraestructura (pistas, avenidas, veredas, circulaciones, muros y rejas) está separada de `elements` en el arreglo superior `infrastructure` de `public/data/campus.json`.

Cada tramo contiene un ID, tipo, nombre, puntos de coordenadas y propiedades de ancho, espesor, altura, material y demarcación. La escena 3D debe leer estos datos; no se deben volver a codificar tramos fijos de vías o cerramientos en `src/main.js`.

El editor permite mover, redimensionar, girar, dibujar nuevos tramos, cambiar un muro por reja o viceversa, modificar medidas y descargar un `campus.json`. Los edificios permanecen en `elements` y no se desplazan al corregir la infraestructura.

### Respaldo base del editor de infraestructura

Antes de iniciar los ajustes visuales se guardó una copia completa de la distribución actual (44 elementos y 16 tramos iniciales de infraestructura) en `public/data/versions/campus-infrastructure-baseline.json`. Esta versión es el punto de retorno previo a las correcciones manuales de avenidas, circulación, muros y rejas.

## Nota histórica v1.7: perímetro y calles exteriores según la referencia marcada por el usuario

Este apartado describe una iteración anterior y está sustituido por “Alineación del muro azul con el croquis activo” y “Perímetro azul alineado a croquis-v2”, que definen la geometría vigente de 2048 × 1462. Las coordenadas siguientes son históricas y no deben reutilizarse.

- El muro azul se alinea con el rectángulo interior señalado: oeste `x=63`, este `x=807`, norte `y=43`, sur `y=614`. Se mantiene la abertura peatonal oeste entre `y=242` y `y=274`.
- La pista exterior se representa como calzada asfaltada continua con eje central discontinuo y líneas de borde.
- Se agregan aceras entre el muro y las pistas en los cuatro frentes; la acera oeste se divide para conservar el ingreso peatonal.
- Las vías se identifican con los nombres de referencia: `Calle Pablo de Olavide` al norte, `Av. Industrial` al este, `Calle Isidro Bonifaz` al sur y `Av. Alfredo Mendiola` al oeste. Las etiquetas se muestran en tamaño cartográfico grande.
- El editor de infraestructura representa los anchos en proporción a la escala Three.js (0.12 unidades de mundo por unidad del croquis), de modo que la calzada y las aceras se puedan seleccionar y ajustar de forma visual.

La Municipalidad de Independencia identifica el frontis de SENATI sobre Av. Alfredo Mendiola entre Calle Isidro Bonifaz y Calle Pablo de Olavide. Una referencia de SENATI Independencia también sitúa el campus entre Pablo de Olavide e Isidro Bonifaz, junto a la Panamericana Norte. Fuentes: https://www.muniindependencia.gob.pe/sgma/pdf/ubicacion.pdf y https://www.youtube.com/watch?v=YPyjyPirh_g.

### Ajuste de la vista de edición

Se amplió el `viewBox` del editor para incluir el borde exterior de las cuatro pistas, sus aceras y sus líneas de demarcación. El fondo exterior a la imagen satelital es gris claro para distinguir las calzadas y aceras del mapa de referencia. La etiqueta superior usa `Calle Pablo de Olavide`, denominación que figura en la documentación municipal consultada.

## Nota histórica v1.7: límite SENATI y calles exteriores según imagen anterior

La geometría de este apartado pertenece a una versión anterior del croquis. Fue sustituida por la medición del muro azul sobre `croquis-v2.webp`; no debe tomarse como límite vigente.

- Norte: `(28,33) → (808,60)`
- Este: `(808,60) → (806,642)`
- Sur: `(806,642) → (13,620)`
- Oeste: `(13,620) → (28,33)`

Las cuatro paredes forman un perímetro continuo; ya no se conservan los dos tramos cortados del antiguo muro oeste.

Fuera de este contorno hay una acera peatonal continua y una calzada gris de mayor anchura en cada lado. Las calzadas tienen línea central discontinua y dos líneas de borde. Los rótulos son grandes y se ubican sobre la vía:

- Norte: `AV. PABLO DE OLAVIDE`
- Este: `AV. INDUSTRIAL`
- Sur: `CALLE ISIDRO BONIFAZ`
- Oeste: `AV. ALFREDO MENDIOLA`

Las cuatro calles y aceras se definen en `public/data/campus.json → infrastructure`, por lo que se pueden ajustar en el editor. Las cuatro circulaciones internas existentes se conservan. Las ubicaciones son aproximaciones trazadas sobre la imagen del usuario y deben revisarse visualmente en el modelo 3D; no representan un levantamiento topográfico.

El ZIP histórico `SENATI_Campus_3D_v0.5.zip` fue eliminado del repositorio porque no participa en el build ni es requerido por Vite.

## Nota histórica v1.7: calles exteriores y calzada según una vista superior anterior

Esta descripción corresponde a la distribución histórica anterior a `croquis-v2.webp`. El perímetro y las calles activos se describen en las secciones de alineación y convención cromática actuales.

- Se mantiene el muro en el contorno aproximado `(28,33) → (808,60) → (806,642) → (13,620)`.
- En el exterior inmediato del muro se coloca una acera de `0.9` unidades Three.js.
- A partir del borde exterior de esa acera, cada franja pavimentada gris ocupa el margen exterior visible del terreno: norte `14.2`, este `14.1`, sur `10.6` y oeste `12.4` unidades Three.js.
- Se amplía la base del terreno en el eje vertical a `124 × 100` unidades para incluir la calzada sur completa, sin ampliar ni deformar la imagen satelital.
- Las cuatro calzadas llevan línea central discontinua, líneas continuas de borde y nombres cartográficos grandes. Se aumentó también el grosor de las demarcaciones blancas.
- Las anchuras de vías y aceras están expresadas en unidades Three.js; la relación con el croquis es `0.12` unidades de mundo por cada unidad gráfica.

Las geometrías son una reconstrucción visual de la referencia del usuario y deben verificarse en la vista superior 3D. No equivalen a un levantamiento vial topográfico.

## Superficie vial exterior continua

La captura superior del usuario muestra que las cuatro franjas exteriores deben verse como calzada completa, no como barras estrechas.

- Three.js crea una superficie asfaltada gris continua entre el límite de SENATI y los bordes del terreno.
- El contorno interior de esa superficie se calcula a partir de las coordenadas extremas de todos los elementos `category: perimeter` y `type: wall`; admite varios tramos por lado para conservar las aberturas moradas.
- Las cuatro aceras se renderizan como polígonos independientes inmediatamente por fuera del muro.
- Las cuatro avenidas mantienen sus ejes de circulación, bordes pintados y rótulos grandes.
- El editor 2D muestra la calzada gris exterior y permite seleccionar aceras, muros y líneas viales. La geometría exterior se mantiene dentro del terreno base ampliado a `124 × 100` unidades.

## Croquis ilustrado final del usuario (2048 × 1462)

- Mapa maestro: `public/data/croquis-v2.webp`, única imagen activa. No se mantiene una imagen anterior del campus en el repositorio.
- La distribución previa se respalda en `public/data/versions/campus-v1.json`.
- Sistema gráfico: `2048 × 1462`; escala de escena Three.js: `0.05` unidades por píxel del croquis.
- El inventario contiene 51 IDs y nombres de entidades distribuidos en siete sectores: norte, noreste, deportes central, servicios oeste, talleres este, talleres sur y áreas verdes.
- Se actualizan las cuatro paredes perimetrales, las calles exteriores y sus aceras; se mantienen cuatro recorridos internos.
- Las capas de pista exterior, pista interior y aceras tienen visibilidad independiente.
- El modo Recorrer mueve cámara y objetivo de OrbitControls juntos para que el desplazamiento funcione en navegador de escritorio y móvil.
- El croquis es una referencia ilustrada, no un levantamiento topográfico ni una escala métrica certificada.

## Recorrido v2.4 y acceso principal

- El modo Recorrer ya no depende de Pointer Lock. Inicia en tercera persona, centra la cámara detrás del avatar y sigue su desplazamiento.
- Escritorio: WASD/flechas para moverse, Shift para correr, arrastrar con el mouse para girar la cámara y V para alternar primera/tercera persona.
- Móvil: cruceta táctil para moverse, arrastrar sobre el escenario para mirar y botón de cámara para cambiar perspectiva.
- El avatar utiliza las huellas de edificios ya identificadas como obstáculos aproximados y permanece dentro de los límites calculados desde el muro azul actual. Los cinco pasos morados se conservan visualmente, pero no permiten salir caminando hacia las avenidas.
- El ingreso principal 3D se centra en la abertura oeste superior (X≈134, Y≈568), perpendicular al muro. Incluye caseta, puerta peatonal abatible (G), portón vehicular corredizo y pluma (H); su anchura se ajustó al marcador morado.
- Las cuatro circulaciones interiores comparten ancho `0.82` en unidades de escena; el validador comprueba que ese valor sea uniforme.
- La imagen final del usuario debe agregarse en `public/data/croquis-v2.webp`; los mapas antiguos no deben restaurarse ni configurarse como fallback.


## Referencia visual única y coordenadas finales

La imagen final suministrada por el usuario es la única referencia visual del campus. Su lienzo es de **2048 × 1462 píxeles**. El inventario `public/data/campus.json` usa coordenadas gráficas en ese mismo lienzo; `metricScale` permanece en `null` y `georeferenced` en `false`. Por tanto, las coordenadas no son metros ni equivalen a un levantamiento topográfico.

La leyenda visual define: gris oscuro para vías exteriores, naranja para vereda exterior, azul para muro perimetral, morado para puertas, gris para pistas internas, beige para caminos peatonales, verde para jardines y cancha de fútbol, beige/marrón para edificaciones, gris para losa deportiva y gris con vehículos para estacionamiento.

Los bloques que no cuentan con identificación nominal confirmada se describen por sector o posición y mantienen el estado `Identificado en imagen` o `Por verificar`. Los respaldos JSON de `public/data/versions/` se conservan únicamente como historial de datos. Las imágenes antiguas del campus no se usan como textura ni como respaldo automático.

## Ajustes de geometría recibidos del usuario

El inventario activo se actualizó con el archivo `campus (4).json`, que conserva el mismo croquis de referencia (2048 × 1462), los 59 elementos, 21 tramos de infraestructura y siete secciones. No se añadieron ni eliminaron entidades.

En esta revisión se modificaron las huellas de 18 elementos y las coordenadas/ancho de siete tramos de infraestructura. Entre los cambios se encuentran la distribución de los pabellones norte, los bloques de apoyo y noroeste, las aulas prefabricadas, jardines y áreas del sector sur, además de las circulaciones interiores y tres ejes de vereda perimetral.

Las coordenadas siguen siendo píxeles del croquis y no representan medidas métricas ni georreferenciación. Se conserva una copia del inventario anterior en `public/data/versions/campus-v2.2-before-user-adjustments-2026-12-10.json`.


## Mundo virtual 3D independiente · Fase 1

El proyecto mantiene el editor como herramienta de autoría y añade una experiencia 3D separada:

| Ruta | Responsabilidad |
| --- | --- |
| `/` | Editor y visor del croquis, con herramientas para editar los datos |
| `/world.html` | Mundo virtual inmersivo, sin imagen de referencia superpuesta |
| `src/world/main.js` | Construcción de terreno, edificios, fachadas, árboles, circulación, jugador y alumbrado |
| `src/world/world.css` | Interfaz y controles del mundo |
| `vite.config.js` | Entradas multipágina para que ambas páginas aparezcan en `dist` |

El mundo usa el mismo inventario `public/data/campus.json` y conserva sus IDs. La escala de vista es 0.10 unidades de escena por píxel del croquis, solo como escala visual de juego. **No representa metros**; la calibración métrica queda pendiente de una distancia real confirmada.

Las luminarias se generan a partir de intervalos de los ejes `CIR-CENTRAL-NORTE`, `CIR-CENTRAL-SUR`, `CIR-EJE-CENTRAL` y `CIR-ESTE-INTERIOR`. Son ubicaciones ambientales provisionales. En el modo noche, los focos se muestran encendidos y se habilita un máximo de ocho luces puntuales cercanas al jugador; estas luces no proyectan sombras para contener el coste del renderizado.

Esta fase no implementa aún multiplayer. La arquitectura prevista es un servidor autoritativo Colyseus con salas y estado sincronizado de jugadores/acciones. Cada navegador continuará renderizando la geometría localmente. No sincronizar el terreno, edificios o árboles en cada actualización.

### Comandos del proyecto

- `npm run dev`: servidor de desarrollo Vite (editor y mundo).
- `npm run build`: compila las dos páginas.
- `npm run preview`: previsualiza la compilación localmente.
- `npm run validate:campus`: valida el inventario.

No hay un script `npm start` definido en este cliente. No publicar el servidor de desarrollo ni usar `vite preview` como servidor de producción.
