import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const dataUrl = new URL('../public/data/campus.json', import.meta.url);
const dataPath = fileURLToPath(dataUrl);
const errors = [];
const warnings = [];

function error(message) {
  errors.push(message);
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function checkCanvasPoint(x, y, width, height, context, viewWidth, viewHeight) {
  if (![x, y, width, height].every(isFiniteNumber)) {
    error(`${context}: coordenadas no numéricas o no finitas.`);
    return;
  }
  if (width <= 0 || height <= 0) {
    error(`${context}: ancho y alto deben ser mayores que cero.`);
  }
  const epsilon = 0.001;
  if (x < -epsilon || y < -epsilon || x + width > viewWidth + epsilon || y + height > viewHeight + epsilon) {
    error(`${context}: huella fuera del lienzo ${viewWidth} × ${viewHeight}.`);
  }
}

let data;
try {
  data = JSON.parse(await readFile(dataPath, 'utf8'));
} catch (cause) {
  console.error(`No se pudo leer o interpretar ${dataPath}: ${cause.message}`);
  process.exit(1);
}

if (typeof data.sourceVersion !== 'string' || !data.sourceVersion.trim()) {
  error('Falta sourceVersion.');
}

const viewBox = typeof data.coordinateReference?.viewBox === 'string'
  ? data.coordinateReference.viewBox.trim().split(/\s+/).map(Number)
  : [];

const [viewWidth, viewHeight] = viewBox;
if (viewBox.length !== 2 || !isFiniteNumber(viewWidth) || !isFiniteNumber(viewHeight) || viewWidth <= 0 || viewHeight <= 0) {
  error('coordinateReference.viewBox debe contener dos dimensiones positivas.');
}

const metricScale = data.coordinateReference?.metricScale;
if (metricScale !== null && (!isFiniteNumber(metricScale) || metricScale <= 0)) {
  error('coordinateReference.metricScale debe ser null o un número positivo verificado.');
}

if (data.coordinateReference?.georeferenced !== true && data.coordinateReference?.georeferenced !== false) {
  error('coordinateReference.georeferenced debe ser booleano.');
}

if (!Array.isArray(data.elements) || data.elements.length === 0) {
  error('elements debe ser un arreglo no vacío.');
  data.elements = [];
}

const validStatuses = new Set([
  'Confirmado por usuario',
  'Identificado en imagen',
  'Por verificar',
]);
const knownShapeTypes = new Set(['r', 'p', 'c', 'gl', 'grs', 'saw', 'sol', 'trail', 'tree']);
const ids = new Set();
const statusCounts = new Map();

for (const [index, element] of data.elements.entries()) {
  const context = `elements[${index}]`;

  if (!element || typeof element !== 'object' || Array.isArray(element)) {
    error(`${context}: cada elemento debe ser un objeto.`);
    continue;
  }

  for (const field of ['id', 'category', 'name', 'status']) {
    if (typeof element[field] !== 'string' || !element[field].trim()) {
      error(`${context}: falta el campo obligatorio ${field}.`);
    }
  }

  if (typeof element.id === 'string' && element.id.trim()) {
    if (ids.has(element.id)) error(`ID duplicado: ${element.id}.`);
    ids.add(element.id);
  }

  if (!validStatuses.has(element.status)) {
    error(`${context} (${element.id ?? 'sin ID'}): estado desconocido "${element.status}".`);
  } else {
    statusCounts.set(element.status, (statusCounts.get(element.status) ?? 0) + 1);
  }

  if (!Array.isArray(element.shape)) {
    error(`${context} (${element.id ?? 'sin ID'}): shape debe ser un arreglo.`);
    continue;
  }

  if (element.shape.length === 0 && element.status !== 'Por verificar') {
    error(`${context} (${element.id}): no tiene huella y no está marcado Por verificar.`);
  }

  for (const [shapeIndex, shape] of element.shape.entries()) {
    const shapeContext = `${context} (${element.id}).shape[${shapeIndex}]`;

    if (!Array.isArray(shape) || typeof shape[0] !== 'string' || !knownShapeTypes.has(shape[0])) {
      error(`${shapeContext}: primitiva desconocida o mal formada.`);
      continue;
    }

    for (const value of shape.slice(1)) {
      if (typeof value === 'number' && !Number.isFinite(value)) {
        error(`${shapeContext}: contiene un número no finito.`);
      }
    }

    if (shape[0] === 'r') {
      if (shape.length < 5 || !shape.slice(1, 5).every(isFiniteNumber)) {
        error(`${shapeContext}: rectángulo requiere x, y, ancho y alto numéricos.`);
      } else if (viewBox.length === 2) {
        checkCanvasPoint(shape[1], shape[2], shape[3], shape[4], shapeContext, viewWidth, viewHeight);
      }
    }

    if (shape[0] === 'p') {
      if (typeof shape[1] !== 'string') {
        error(`${shapeContext}: polígono requiere una lista de puntos en texto.`);
      } else {
        const pairs = shape[1].trim().split(/\s+/).map(pair => pair.split(',').map(Number));
        if (pairs.length < 3 || pairs.some(pair => pair.length !== 2 || !pair.every(Number.isFinite))) {
          error(`${shapeContext}: polígono debe tener al menos tres pares x,y válidos.`);
        } else if (viewBox.length === 2 && pairs.some(([x, y]) => x < 0 || y < 0 || x > viewWidth || y > viewHeight)) {
          error(`${shapeContext}: uno o más puntos están fuera del lienzo.`);
        }
      }
    }

    if (shape[0] === 'c') {
      if (shape.length < 4 || !shape.slice(1, 4).every(isFiniteNumber) || shape[3] <= 0) {
        error(`${shapeContext}: círculo requiere centro x,y y radio positivo.`);
      } else if (viewBox.length === 2 && (shape[1] - shape[3] < 0 || shape[2] - shape[3] < 0 || shape[1] + shape[3] > viewWidth || shape[2] + shape[3] > viewHeight)) {
        error(`${shapeContext}: círculo fuera del lienzo.`);
      }
    }
  }

  if (element.svgBounds !== null && element.svgBounds !== undefined) {
    const bounds = element.svgBounds;
    if (!bounds || typeof bounds !== 'object') {
      error(`${context} (${element.id}): svgBounds debe ser un objeto o null.`);
    } else if (viewBox.length === 2) {
      checkCanvasPoint(bounds.x, bounds.y, bounds.width, bounds.height, `${context} (${element.id}).svgBounds`, viewWidth, viewHeight);
      if (![bounds.centerX, bounds.centerY].every(isFiniteNumber)) {
        error(`${context} (${element.id}): centerX y centerY deben ser finitos.`);
      }
    }
  } else if (element.shape.length > 0) {
    error(`${context} (${element.id}): tiene shape pero no tiene svgBounds.`);
  }
}

if (data.elements.some(element => element?.status === 'Por verificar')) {
  warnings.push(`${statusCounts.get('Por verificar') ?? 0} entidad(es) siguen pendientes de verificación; se conservan deliberadamente.`);
}
if (data.elements.some(element => element?.status === 'Identificado en imagen')) {
  warnings.push(`${statusCounts.get('Identificado en imagen') ?? 0} entidad(es) están identificadas en imágenes y aún no son confirmaciones.`);
}

console.log(`Croquis: ${data.sourceVersion}`);
console.log(`Lienzo: ${viewWidth} × ${viewHeight} | Edificios/espacios: ${data.elements.length} | Infraestructura: ${data.infrastructure.length} | IDs únicos: ${ids.size}`);
for (const [status, count] of statusCounts) console.log(`- ${status}: ${count}`);
for (const warning of warnings) console.warn(`ADVERTENCIA: ${warning}`);


// Infraestructura: valida tramos aunque estén fuera del lienzo,
// por ejemplo las avenidas que bordean el perímetro del campus.
const infrastructureTypes = new Set(['road', 'sidewalk', 'wall', 'fence']);
if (!Array.isArray(data.infrastructure)) {
  error('infrastructure debe existir y ser un arreglo.');
  data.infrastructure = [];
}
for (const [index, feature] of data.infrastructure.entries()) {
  const context = 'infrastructure[' + index + ']';
  if (!feature || typeof feature !== 'object' || Array.isArray(feature)) {
    error(context + ': cada tramo debe ser un objeto.');
    continue;
  }
  for (const field of ['id', 'type', 'name']) {
    if (typeof feature[field] !== 'string' || !feature[field].trim()) {
      error(context + ': falta el campo obligatorio ' + field + '.');
    }
  }
  if (typeof feature.id === 'string' && feature.id.trim()) {
    if (ids.has(feature.id)) error('ID duplicado entre edificios e infraestructura: ' + feature.id + '.');
    ids.add(feature.id);
  }
  if (!infrastructureTypes.has(feature.type)) {
    error(context + ' (' + (feature.id || 'sin ID') + '): tipo debe ser road, sidewalk, wall o fence.');
  }
  if (!Array.isArray(feature.points) || feature.points.length < 2) {
    error(context + ' (' + (feature.id || 'sin ID') + '): points debe tener al menos dos coordenadas.');
    continue;
  }
  for (const [pointIndex, point] of feature.points.entries()) {
    if (!Array.isArray(point) || point.length !== 2 || !point.every(isFiniteNumber)) {
      error(context + ' (' + feature.id + ').points[' + pointIndex + ']: se requiere un par x,y numérico.');
    }
  }
  if (feature.type === 'road' || feature.type === 'sidewalk') {
    if (!isFiniteNumber(feature.width) || feature.width <= 0) {
      error(context + ' (' + feature.id + '): width debe ser un número positivo.');
    }
  }
  if (feature.type === 'wall' || feature.type === 'fence') {
    if (!isFiniteNumber(feature.height) || feature.height <= 0) {
      error(context + ' (' + feature.id + '): height debe ser un número positivo.');
    }
    if (!isFiniteNumber(feature.thickness) || feature.thickness <= 0) {
      error(context + ' (' + feature.id + '): thickness debe ser un número positivo.');
    }
  }
}


const internalRoads = (data.infrastructure || []).filter(feature => feature.type === 'road' && feature.category === 'circulation');
const internalWidths = new Set(internalRoads.map(feature => Number(feature.width).toFixed(3)));
if (internalRoads.length && internalWidths.size !== 1) error('Todas las pistas interiores deben mantener exactamente el mismo ancho.');
if (Array.isArray(data.sections)) {
  const knownElementIds = new Set((data.elements || []).map(element => element.id));
  for (const section of data.sections) {
    if (!section || typeof section.id !== 'string' || !Array.isArray(section.elements)) { error('Cada sección debe tener ID y arreglo elements.'); continue; }
    for (const id of section.elements) if (!knownElementIds.has(id)) error('La sección ' + section.id + ' referencia un elemento inexistente: ' + id + '.');
  }
}

if (errors.length) {
  console.error(`\nValidación fallida: ${errors.length} error(es).`);
  for (const message of errors) console.error(`- ${message}`);
  process.exit(1);
}

console.log('\nValidación del croquis correcta.');
