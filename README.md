# SENATI Independencia · Campus 3D v2.2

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

## Estructura del proyecto

- `src/main.js`: escena, geometría de edificios, cámara y controles.
- `src/style.css`: estilos de la interfaz.
- `public/data/campus.json`: 44 entidades y huellas del croquis v2 4K.
- `index.html`: interfaz de entrada.
- `package.json`: dependencias y comandos.
- `INICIAR.bat`: inicio rápido para Windows.

## Correcciones de v1.1

- Se incorpora en `public/data/satellite_v17_clean.webp` la imagen satelital/croquis que utiliza la comparación.
- La imagen se muestra inicialmente debajo de los volúmenes 3D y el deslizador permite graduar su opacidad para comparar la huella del modelo.
- El plano de referencia ocupa ahora la superficie completa del terreno base; la cámara inicial vuelve a encuadrar el campus a mayor tamaño, con un ajuste específico para móviles.

## Correcciones de v1.0

- Vista inicial más alejada para mostrar el campus completo con más margen.
- Control deslizante de transparencia para comparar el modelo con la imagen de referencia superpuesta.
- Acceso directo a la ubicación de SENATI Independencia en Google Maps. La comparación cartográfica externa se abre aparte; no se incrustan mosaicos de Google Maps dentro del visor.

## Correcciones de v0.9

- Interfaz móvil con panel plegable, barra inferior y controles táctiles de cámara.
- Recorrido móvil mediante cruceta táctil; el recorrido de escritorio conserva Pointer Lock y teclado.
- Modo visual oscuro para el visor y mayor adaptación a pantallas estrechas.
- Pirámide con más lectura arquitectónica: aletas laterales, travesaños de vidrio, marquesina y barandas.

## Correcciones de v0.6

- **Torre C = TOR-01**, en la esquina.
- **Torre B = TOR-02**, la del medio.
- **Torre A = TOR-03**, junto al patio.
- Torres representadas con diez niveles visuales, bandas, montantes, vidrio y puentes de conexión.
- **DEP-01** es la cancha grande de fútbol con césped verde; **DEP-02** conserva su superficie de loza.
- **PAT-01 Patio Oeste** y **PAT-02 Patio Este** son explanadas abiertas, no edificios.
- El perímetro distingue zócalos/muros bajos, malla metálica, postes y pasos de acceso. Los tramos no confirmados son aproximaciones.
- **PIR-01** tiene basamento, frente triangular acristalado, cubierta a dos aguas, nervios, escalinata y coronación escalonada.
- **COM-02** sigue dentro de **IND-01**; **COM-01** conserva sus tres puestos separados.

## Criterios de modelado

El croquis v2 4K es la autoridad para la ubicación y proporciones en planta. Sus coordenadas son unidades gráficas, no metros ni coordenadas georreferenciadas. Las alturas, las fachadas y los cerramientos son aproximados y deben contrastarse con fotografías y medidas del campus. Las referencias de los otros proyectos sirven para orientar la apariencia y los recursos, no para cambiar la posición del croquis.

## Repositorios de referencia e integración

- **Torre Tecnológica:** https://github.com/MarlonCarrasco2009/Torre-Tecnologica — referencia para avatar articulado, uniforme y vigilancia.
- **Aulas prefabricadas:** https://github.com/cxrloz-star/trabajo-final — referencia para caseta, portones peatonales/vehiculares y plumas del ingreso.
- **Pirámide:** https://github.com/StephanyC-goz/PROYECTO-PIRAMIDE — referencia de modelos y entorno de campus 3D.
- Se integran patrones visuales, no los sistemas PHP, autenticación, bases de datos ni multijugador de los repositorios de referencia.

## Desarrollo seguro, croquis y publicación

- La rama oficial de trabajo es `main`. Las instrucciones para asistentes de IA están en `AGENTS.md`.
- Antes de modificar el croquis ejecuta `npm run validate:campus`.
- Para comprobar la compilación ejecuta `npm run build`.
- El archivo activo de distribución es `public/data/campus.json`; el respaldo inmutable del croquis v2 4K está en `public/data/versions/campus-v1.7.json`.
- El croquis usa coordenadas gráficas de 835 × 645. No representa metros ni está georreferenciado; no se debe inventar una escala métrica.
- El proyecto Vercel oficial es `campus`, pero **no se despliega automáticamente**. Solo se publica cuando el usuario lo solicita expresamente.
- Los cambios locales se prueban en `http://localhost:5173` con `npm run dev`.

Consulta `docs/CROQUIS-Y-ARQUITECTURA.md` para el procedimiento de cambios y validación.

## Croquis de referencia

- Actual: `public/data/croquis-v2.webp` (2048 × 1432).
- Anterior: `public/data/versions/croquis-v1.webp`.
- Datos anteriores: `public/data/versions/campus-v1.json`.


## Mundo virtual v2.2

- Modo Recorrer con avatar estudiantil SENATI y animación básica de marcha.
- WASD/flechas para caminar y Shift para correr; cruceta táctil en móvil.
- Tráfico exterior con coches y trailers de distintos colores en las cuatro avenidas.
- Acceso conceptual con pórtico azul, caseta acristalada, puerta peatonal, portón vehicular, pluma y letrero INGRESO SENATI.
- Tramo oeste del muro abierto alrededor del acceso.
- Los modelos son conceptuales; faltan colisiones completas, animación de plumas y guardias interactivos.
