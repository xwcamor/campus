# SENATI Campus 3D · v0.5

Prototipo de visualización 3D del campus SENATI Independencia, construido con Three.js y Vite a partir del croquis v1.7.

## Inicio rápido (Windows / Laragon)

Requisitos: Node.js 20.19+ o 22.12+ y npm.

1. Clona o descarga este repositorio.
2. Abre la carpeta del proyecto.
3. Ejecuta `INICIAR.bat`, o ejecuta `npm install` y luego `npm run dev`.
4. Abre la URL local que indique Vite (normalmente http://localhost:5173).

## Controles

- Arrastrar: orbitar la cámara.
- Rueda: acercar o alejar.
- Clic en edificio o lista: consultar ficha.
- Vista superior / Vista inicial: cambiar cámara.
- Recorrer: primera persona con WASD y mouse; ESC para salir.
- Noche: alterna iluminación.
- Buscar: filtra elementos por código o nombre.
- Capas: edificios, áreas verdes, deportes y circulación.
- Mostrar croquis satelital: superpone la referencia cuando está disponible.

## Criterios y límites

- Se importan 44 elementos y sus huellas del inventario v1.7.
- Las coordenadas son unidades gráficas del SVG, no metros ni coordenadas geográficas.
- Alturas, ventanas y detalles de fachada son aproximaciones visuales.
- COM-02 es una subárea de IND-01; no se representa como edificio independiente.
- COM-01 corresponde a tres puestos de comida.
- No se asignan arbitrariamente las torres a A/B/C.
- La cafetería de Torre C se mantiene como referencia externa pendiente de ubicación.
- Los modelos de los repositorios de referencia aún no se han fusionado.

## Novedades v0.5

- Remates de cubierta y parapetos.
- Equipos técnicos simplificados en cubiertas.
- Paneles solares en SOL-02.
- Detalles de acceso en el ingreso principal y la Pirámide.
- Fachadas con zócalos, ventanas y bandas de nivel en huellas rectangulares simples.
- Tres puestos COM-01 como módulos individuales.
- Etiqueta del comedor central COM-02 dentro de IND-01.

Los detalles añadidos son interpretaciones visuales que deben validarse con fotografías o medidas.