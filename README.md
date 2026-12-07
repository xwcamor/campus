# SENATI Independencia · Campus 3D v0.5

Proyecto de visualización 3D del campus, construido con Three.js + Vite a partir del croquis v1.7.

## Descargar el proyecto completo

Descarga **[SENATI_Campus_3D_v0.5.zip](https://github.com/xwcamor/campus/raw/refs/heads/main/SENATI_Campus_3D_v0.5.zip)** y descomprímelo. El ZIP contiene el código fuente, los datos del campus y los recursos gráficos.

## Ejecutar en Windows

Requisitos: Node.js 20.19+ o 22.12+ y npm.

1. Descomprime el ZIP.
2. Abre la carpeta `SENATI_Campus_3D_v0.5`.
3. Ejecuta `INICIAR.bat` o abre una terminal en esa carpeta.
4. Ejecuta `npm install` y luego `npm run dev`.
5. Abre la URL local que muestre Vite (normalmente http://localhost:5173).

## Controles y funciones

- Arrastrar para orbitar; rueda para acercar y alejar.
- Selección de edificios y consulta de sus fichas.
- Vista superior y vista inicial.
- Recorrido en primera persona con teclado y mouse.
- Alternancia día/noche y visibilidad de nombres.
- Búsqueda de elementos y capas del campus.
- Superposición del croquis satelital de referencia.

## Criterios del modelo

- Se utilizan las 44 entidades del inventario del croquis v1.7.
- Las coordenadas son unidades gráficas del croquis, no metros ni coordenadas geográficas.
- Las alturas y detalles arquitectónicos son provisionales y deben contrastarse con medidas o fotografías.
- COM-02 es una subárea dentro de IND-01; no es un edificio independiente.
- COM-01 representa tres puestos de comida.
- No se asignan arbitrariamente las torres a TORRE A/B/C.
- La ubicación de la cafetería de Torre C sigue pendiente de confirmación.

## Versión 0.5

Incluye fachadas aproximadas para huellas rectangulares, remates de cubierta, equipos técnicos simplificados, paneles solares en SOL-02, detalles de acceso en ING-01 y PIR-01, y módulos individuales para COM-01.

Este proyecto es una base de trabajo visual; el renderizado y las proporciones deben validarse en el navegador contra el campus real.