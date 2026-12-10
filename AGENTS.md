# Instrucciones para asistentes de IA — Campus SENATI 3D

Estas reglas se aplican a cualquier asistente de IA, agente de programación o colaborador automatizado que modifique este repositorio.

## 1. Rama de trabajo obligatoria

- La única rama de trabajo autorizada es `main`.
- Antes de editar, comprobar `git status --short` y `git branch --show-current`.
- Actualizar siempre desde el remoto con `git fetch origin` y `git pull --ff-only origin main`, después de proteger cualquier cambio local.
- No crear, cambiar ni usar ramas alternativas. No abrir PR como sustituto del trabajo en `main`.
- Los cambios aprobados se guardan mediante commits directamente en `main`.
- Nunca ejecutar `git reset --hard`, `git clean -fd`, force-push ni operaciones destructivas para resolver conflictos sin autorización explícita.
- Nunca ejecutar `git stash pop` sin revisar antes el contenido y el estado del árbol de trabajo.

## 2. Protección del croquis y de la geometría

- `public/data/campus.json` es la distribución activa del campus.
- `public/data/versions/campus-v1.7.json` es la copia histórica del croquis v1.7; no editarla ni sobrescribirla.
- Antes de cambiar la distribución activa, crear una nueva copia versionada en `public/data/versions/`.
- No cambiar coordenadas, proporciones, orientación ni escala por intuición. Solicitar evidencia del croquis, fotografía, medida o indicación explícita del usuario.
- `coordinateReference.metricScale` debe permanecer en `null` y `georeferenced` en `false` hasta contar con una escala métrica y georreferenciación verificadas.
- Mantener los identificadores de entidades estables. No reutilizar un ID para otro edificio.
- Conservar los estados `Confirmado por usuario`, `Identificado en imagen` y `Por verificar`; no convertir una inferencia visual en un dato confirmado.
- Separar la ubicación/transformación de cada edificio de su geometría 3D. Un ajuste de ubicación no debe obligar a remodelar el edificio.
- No copiar aplicaciones completas de los repositorios de alumnos dentro de este proyecto. Reutilizar componentes o modelos aislados, documentar su origen y adaptar sus coordenadas, materiales y controles a la escena principal.
- `AUL-01` usa el modelo modular de dos niveles adaptado desde `cxrloz-star/trabajo-final`. Su huella en `campus.json` debe representar el cuerpo continuo y las salidas de escalera de sus extremos; el modelo 3D se escala uniformemente desde esa huella. No generar a la vez un bloque genérico duplicado para `AUL-01`.

## 3. Validación obligatoria antes de publicar

Después de modificar código o datos:

1. Ejecutar `npm run validate:campus`.
2. Ejecutar `npm run build`.
3. Corregir errores antes de considerar listo el cambio.
4. Revisar el diff y confirmar que no se incluyeron credenciales, archivos locales ni respaldos accidentales.

No modificar el croquis para hacer pasar una validación: corregir la regla o el dato solamente con evidencia.

## 4. Publicación en Vercel: solo con autorización expresa

- **No publicar, desplegar, promover ni activar despliegues de Vercel por iniciativa propia.**
- La publicación solo se realiza cuando el usuario lo pide expresamente en la conversación actual.
- Mientras el usuario desarrolla y prueba en su PC, trabajar únicamente en GitHub `main`; no publicar en Vercel.
- La configuración del repositorio debe mantener desactivados los despliegues automáticos de Git mediante `git.deploymentEnabled: false` en `vercel.json`.
- Cuando el usuario solicite publicar, validar primero el commit de `main`, y solo entonces ejecutar el despliegue manual del proyecto oficial `campus`.
- El proyecto Vercel oficial es `campus`, conectado a `xwcamor/campus`. Existe otro proyecto llamado `campus-fx4t` conectado al mismo repositorio; no usarlo ni modificarlo.
- No pedir ni escribir tokens o secretos en el repositorio. Las credenciales deben permanecer en los ajustes seguros de Vercel.

## 5. Criterios de calidad

- Mantener la aplicación ligera y compatible con escritorio y móviles.
- Probar cargas de JSON, texturas y modelos mediante rutas compatibles con Vite/Vercel.
- Preferir módulos de modelo independientes y formatos optimizados como glTF/GLB para futuras integraciones.
- Mantener créditos de los autores de los proyectos reutilizados.
- No presentar medidas, alturas o ubicaciones aproximadas como levantamientos arquitectónicos certificados.
- Documentar cambios estructurales y decisiones que afecten a los siguientes desarrollos.

## Infraestructura editable

- Las avenidas, pistas, circulaciones, aceras, muros y rejas deben vivir en `public/data/campus.json` bajo `infrastructure`, no como coordenadas fijas en `src/main.js`.
- Los edificios permanecen en `elements`; no mover huellas de edificios para corregir infraestructura.
- Cada tramo requiere ID único, tipo permitido, al menos dos puntos y ancho/espesor/altura positivos según corresponda.
- Antes de incorporar un JSON editado, crear copia versionada, ejecutar `npm run validate:campus` y revisar visualmente en local.
- No publicar en Vercel sin petición expresa.

## 7. Limpieza del repositorio

- No mantener ZIP históricos o duplicados del proyecto fuente dentro del repositorio.
- Mantener en Git los archivos fuente, datos JSON versionados y documentación necesaria para desarrollar y compilar.
- Los ZIP de descarga que GitHub genera para usuarios no se deben confundir con archivos ZIP agregados al repositorio.

## 8. Regla de geometría de calles exteriores

- La línea amarilla del croquis representa el lindero del terreno SENATI; el muro va sobre ella.
- La acera va inmediatamente por fuera del muro y la calzada gris ocupa el resto de la franja exterior visible.
- No representar las avenidas como líneas estrechas: usar una superficie de calzada de anchura suficiente, demarcación central y bordes, y rótulo grande.
- Mantener las cuatro calles exteriores independientes de los muros y de las circulaciones internas en `public/data/campus.json`.

## 9. Renderizado de pavimento exterior

- Las cuatro calles exteriores se representan como una superficie gris continua fuera del polígono de muros SENATI, no como cuatro líneas estrechas.
- El pavimento exterior se calcula desde el contorno de los cuatro muros. Las aceras son polígonos independientes por dentro de la calzada y pegados al muro.
- Las demarcaciones viales y los rótulos son objetos superpuestos a la superficie pavimentada.
- No modificar la imagen satelital ni la posición de edificios al ajustar las vías.

## 10. Croquis maestro v2

- Mapa fuente actual: `public/data/croquis-v2.webp` (2048 × 1432); conservar la imagen anterior en `public/data/versions/croquis-v1.webp`.
- Respaldar la distribución anterior en `public/data/versions/campus-v1.json` antes de una conversión mayor.
- Mantener los IDs de las 44 entidades y asignarlas a sectores.
- Escala de Three.js para v2: 0.05 unidades por píxel.
- Separar filtros de pista exterior, pista interior, aceras, edificios, verde, deportes, patios y perímetro.
- En Recorrer, desplazar `camera.position` y `orbit.target` en conjunto para evitar saltos en navegador.
- No publicar en Vercel salvo solicitud expresa.


## 11. Mundo virtual
- Mantener los IDs originales; el acceso conceptual ACC-01 puede añadirse sin reordenar huellas existentes.
- El avatar sólo aparece al activar Recorrer.
- Vehículos y trailers permanecen en las avenidas exteriores, sin cruzar muros.
- El acceso se integra a Three.js, sin importar autenticación ni backend PHP de repositorios de alumnos.
- No publicar en Vercel salvo solicitud expresa.

## 12. Repositorios de referencia para el mundo virtual

- Torre Tecnológica: https://github.com/MarlonCarrasco2009/Torre-Tecnologica — selección de personaje, modo solitario/espectador, recorrido, pisos, elevadores y puentes.
- Pabellón modular: https://github.com/cxrloz-star/trabajo-final — pabellón educativo, recorrido en primera/tercera persona, acceso, caseta, portones y plumas.
- Pirámide: https://github.com/StephanyC-goz/PROYECTO-PIRAMIDE — campus, avatar, NPC, interacciones, editor de escenarios e inventario.
- No importar autenticación, credenciales, PHP, bases de datos ni Socket.IO de los repositorios de referencia sin revisión de seguridad y arquitectura.
- Trabajar siempre en `main`; no desplegar en Vercel salvo petición expresa.

## 12. Repositorios de referencia para el mundo virtual

- Torre Tecnológica: https://github.com/MarlonCarrasco2009/Torre-Tecnologica — selector de personaje, modo solitario/espectador, recorrido WASD, plantas, elevadores y puentes.
- Pabellón modular: https://github.com/cxrloz-star/trabajo-final — visor 3D con primera/tercera persona, acceso, caseta, portones y plumas.
- Pirámide: https://github.com/StephanyC-goz/PROYECTO-PIRAMIDE — campus, avatar, NPC, interacciones, editor de escenarios e inventario.
- No importar autenticación, PHP, credenciales, bases de datos ni Socket.IO de los repositorios de referencia sin una revisión de seguridad y arquitectura.
- Trabajar siempre en `main`; no desplegar en Vercel salvo petición expresa.

## 13. Croquis CAD v2 y modo de tercera persona

- Imagen activa: `public/data/croquis-v2.webp` (2048 × 1432); conservar v1 en `public/data/versions/croquis-v1.webp` y fuente original v2 en `public/data/versions/croquis-v2-original.webp`.
- Mantener los 45 IDs y las siete secciones actuales; agrupar el selector de elementos por sección.
- Las cuatro pistas interiores deben compartir exactamente el mismo `width` (0.82 unidades Three.js).
- Recorrer inicia con avatar visible y cámara de seguimiento en tercera persona en escritorio y móvil. WASD/flechas y cruceta mueven; arrastrar gira cámara; V alterna primera/tercera persona.
- Las colisiones utilizan las huellas de edificios y los límites del perímetro SENATI calculados desde los muros del JSON. El jugador siempre permanece dentro del perímetro; ninguna abertura de portón permite salir a las avenidas exteriores ni al fondo celeste.
- El acceso se alinea perpendicular al muro oeste; G controla la puerta peatonal y H el portón/pluma.
- Usar el repo `cxrloz-star/trabajo-final` como referencia del acceso modular, sin importar PHP, MySQL, autenticación ni Socket.IO.
- No publicar en Vercel salvo solicitud expresa.

## 14. Activos raster del croquis

- El paquete `campus-croquis-assets-v2.zip` se extrae en la raíz y crea el mapa CAD activo, la referencia v1 y la imagen fuente v2.
- Tras copiarlo, añadir los tres WebP a Git sobre `main`; el visor usa el mapa antiguo como fallback hasta que exista `croquis-v2.webp`.
- No publicar en Vercel hasta que el asset binario esté incluido en GitHub y se haya validado el build.


## Herramienta de postes de luz del croquis
- Los postes de luz se agregan únicamente cuando el usuario selecciona la herramienta "Poste de luz" en el editor y hace clic en su ubicación.
- Guardar cada marcador como elemento `category: "lamp"`, primitiva circular `c` e ID con prefijo `POSTE`.
- No inventar ni distribuir ubicaciones de postes automáticamente.
- Los marcadores `lamp` son datos del croquis y no deben crear mallas ni luces en el mundo 3D hasta que el usuario solicite expresamente esa integración.


## 16. Correspondencia inventario ↔ mundo 3D
- No generar árboles, pórticos, casetas, puertas, plumas ni mobiliario por código si no están dibujados en `public/data/campus.json` o modelados expresamente por el usuario.
- Las áreas verdes no implican árboles individuales. No inferir ni repartir arbolado automáticamente.
- El modo Recorrer permite caminar por las áreas interiores, jardines, patios, canchas y veredas; las avenidas y circulaciones viales del inventario son superficies no transitables.
- Las colisiones de calles deben derivarse de `infrastructure`, no de segmentos inventados o coordenadas desconectadas del croquis.
- El editor debe agrupar el inventario por tipo y mantener alineadas las etiquetas del selector, `category` y `type` persistidos en `campus.json`. No ofrecer la herramienta genérica de puerta si no tiene un modelo/inventario real asociado.
