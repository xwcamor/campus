import { readCampusPreview } from '../campus-preview.js';
import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import './world.css';
import { createModularPavilion } from './models/modular-pavilion.js';

// Mundo virtual independiente del editor del croquis.
// Las coordenadas de campus.json son píxeles gráficos, no metros.
// Escala visual ampliada para dar más presencia al campus en el mundo 3D.
// No representa metros ni modifica el sistema de coordenadas del croquis.
const MAP = { width: 2048, height: 1462, cx: 1024, cy: 731, scale: 0.28 };
const toWorld = (x, y) => ({
  x: (Number(x) - MAP.cx) * MAP.scale,
  z: (Number(y) - MAP.cy) * MAP.scale
});
const fromWorld = (position) => ({
  x: position.x / MAP.scale + MAP.cx,
  y: position.z / MAP.scale + MAP.cy
});

const scene = new THREE.Scene();
const daySky = new THREE.Color(0x9fc5dc);
const nightSky = new THREE.Color(0x081526);
scene.background = daySky.clone();
scene.fog = new THREE.Fog(daySky, 180, 620);

const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 1200);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 850 ? 1.25 : 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.querySelector('#world-scene').appendChild(renderer.domElement);

const ambient = new THREE.HemisphereLight(0xe9f5ff, 0x63704e, 1.45);
scene.add(ambient);
const sun = new THREE.DirectionalLight(0xfff0d7, 2.35);
sun.position.set(-150, 220, -130);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -230;
sun.shadow.camera.right = 230;
sun.shadow.camera.top = 180;
sun.shadow.camera.bottom = -180;
sun.shadow.normalBias = 0.035;
scene.add(sun);

const worldRoot = new THREE.Group();
worldRoot.name = 'SENATI · Mundo virtual';
scene.add(worldRoot);
const editableSceneRoot = new THREE.Group();
editableSceneRoot.name = 'Construcciones editables del usuario';
worldRoot.add(editableSceneRoot);

const mats = {
  campus: new THREE.MeshStandardMaterial({ color: 0xe4d3b1, roughness: 1 }),
  exteriorTerrain: new THREE.MeshStandardMaterial({ color: 0x667b5d, roughness: 1 }),
  road: new THREE.MeshStandardMaterial({ color: 0x424a51, roughness: 0.98 }),
  roadLine: new THREE.MeshStandardMaterial({ color: 0xecece5, roughness: 0.9 }),
  sidewalk: new THREE.MeshStandardMaterial({ color: 0xf2b51f, roughness: 0.96 }),
  green: new THREE.MeshStandardMaterial({ color: 0x5c9953, roughness: 1 }),
  court: new THREE.MeshStandardMaterial({ color: 0x898f91, roughness: 0.96 }),
  turf: new THREE.MeshStandardMaterial({ color: 0x287b42, roughness: 1 }),
  paving: new THREE.MeshStandardMaterial({ color: 0xe6d4b1, roughness: 1 }),
  wall: new THREE.MeshStandardMaterial({ color: 0x07539a, roughness: 0.82 }),
  fence: new THREE.MeshStandardMaterial({ color: 0x202a30, metalness: 0.42, roughness: 0.58 }),
  tower: new THREE.MeshStandardMaterial({ color: 0x385e78, metalness: 0.12, roughness: 0.45 }),
  pavilion: new THREE.MeshStandardMaterial({ color: 0xc5b69e, roughness: 0.82 }),
  building: new THREE.MeshStandardMaterial({ color: 0xc9c5bb, roughness: 0.84 }),
  prefab: new THREE.MeshStandardMaterial({ color: 0xd4c6ae, roughness: 0.85 }),
  roof: new THREE.MeshStandardMaterial({ color: 0x475968, roughness: 0.78 }),
  roofBlue: new THREE.MeshStandardMaterial({ color: 0x245989, roughness: 0.66 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x315f78, metalness: 0.22, roughness: 0.22, emissive: 0x0a1820, emissiveIntensity: 0.08 }),
  frame: new THREE.MeshStandardMaterial({ color: 0xe3e8e8, roughness: 0.66 }),
  door: new THREE.MeshStandardMaterial({ color: 0x164e7d, roughness: 0.55 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0xb9bcb8, roughness: 0.95 }),
  treeTrunk: new THREE.MeshStandardMaterial({ color: 0x67452d, roughness: 1 }),
  treeCanopy: new THREE.MeshStandardMaterial({ color: 0x31743c, roughness: 1 })
};

const windowMatrices = [];
const doorMatrices = [];
let campusData = null;
let isNight = false;
let walking = true;
let cameraMode = 'third';
let yaw = 0;
let pitch = 0.22;
let cameraDistance = 5.2;
let lookPointer = null;
let lastPointerX = 0;
let lastPointerY = 0;
const keyState = Object.create(null);
const touchState = { forward: false, back: false, left: false, right: false };

function addFlatWorld(points, material, y = 0.02, parent = worldRoot, name = '') {
  if (!Array.isArray(points) || points.length < 3) return null;
  const shape = new THREE.Shape();
  points.forEach((point, index) => {
    const x = Number(point[0]);
    const z = Number(point[1]);
    if (index === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.receiveShadow = true;
  mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function flatPolygonPixels(points, material, y = 0.02, parent = worldRoot, name = '') {
  return addFlatWorld(points.map(([x, py]) => {
    const p = toWorld(x, py);
    return [p.x, p.z];
  }), material, y, parent, name);
}

function primitivePoints(shape) {
  if (!Array.isArray(shape)) return [];
  const type = shape[0];
  if (['r', 'gl', 'grs', 'saw', 'sol'].includes(type)) {
    const x = Number(shape[1]), y = Number(shape[2]);
    const w = Number(shape[3]), h = Number(shape[4]);
    if (![x, y, w, h].every(Number.isFinite)) return [];
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }
  if (type === 'p') {
    return String(shape[1] || '').trim().split(/\s+/).map(pair => pair.split(',').map(Number))
      .filter(pair => pair.length === 2 && pair.every(Number.isFinite));
  }
  return [];
}

function shapeBounds(points) {
  if (!points.length) return null;
  const xs = points.map(point => point[0]);
  const ys = points.map(point => point[1]);
  return {
    minX: Math.min(...xs), maxX: Math.max(...xs),
    minY: Math.min(...ys), maxY: Math.max(...ys)
  };
}

function elementHeight(element) {
  if (element.category === 'tor') return 27;
  if (element.id === 'PIR-01') return 2.4;
  if (element.category === 'pab') return 5.8;
  if (element.category === 'aul') return 3.4;
  if (element.category === 'com') return 1.75;
  if (['SUR-01', 'AUT-01', 'NAV-01', 'SOL-02'].includes(element.id)) return 5.2;
  return 4.4;
}

function buildingMaterial(element) {
  if (element.category === 'tor') return mats.tower;
  if (element.category === 'pab') return mats.pavilion;
  if (element.category === 'aul') return mats.prefab;
  if (element.category === 'pir') return mats.concrete;
  return mats.building;
}

function addWindowMatrix(position, scale, rotationY = 0) {
  const dummy = new THREE.Object3D();
  dummy.position.set(position[0], position[1], position[2]);
  dummy.rotation.y = rotationY;
  dummy.scale.set(scale[0], scale[1], scale[2]);
  dummy.updateMatrix();
  windowMatrices.push(dummy.matrix.clone());
}

function addDoorMatrix(position, width = 0.92, height = 2.0) {
  const dummy = new THREE.Object3D();
  dummy.position.set(position[0], height / 2, position[2]);
  dummy.scale.set(width, height, 0.11);
  dummy.updateMatrix();
  doorMatrices.push(dummy.matrix.clone());
}

function createBuildingBlock(element, pixelPoints, parent) {
  if (pixelPoints.length < 3) return;
  const height = elementHeight(element);
  const outline = pixelPoints.map(([x, y]) => toWorld(x, y));
  const shape = new THREE.Shape();
  outline.forEach((point, index) => {
    if (index === 0) shape.moveTo(point.x, -point.z);
    else shape.lineTo(point.x, -point.z);
  });
  shape.closePath();

  const blockGeometry = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 2,
    steps: 1
  });
  blockGeometry.rotateX(-Math.PI / 2);
  const block = new THREE.Mesh(blockGeometry, buildingMaterial(element));
  block.castShadow = true;
  block.receiveShadow = true;
  block.name = element.id + ' · volumen arquitectónico';
  block.userData.elementId = element.id;
  parent.add(block);

  const bounds = shapeBounds(pixelPoints);
  if (!bounds) return;
  const a = toWorld(bounds.minX, bounds.minY);
  const b = toWorld(bounds.maxX, bounds.maxY);
  const minX = Math.min(a.x, b.x), maxX = Math.max(a.x, b.x);
  const minZ = Math.min(a.z, b.z), maxZ = Math.max(a.z, b.z);
  const width = maxX - minX, depth = maxZ - minZ;
  if (width < 0.8 || depth < 0.8) return;

  // Remate de cubierta separado para dar lectura de volumen desde la calle.
  const roofPoints = outline.map(point => [point.x, point.z]);
  addFlatWorld(roofPoints, element.category === 'tor' ? mats.roofBlue : mats.roof, height + 0.035, parent, element.id + ' · cubierta');

  // Ventanas instanciables: muchas fachadas comparten una sola malla/material.
  if (height > 2.8 && width > 1.8 && depth > 1.8) {
    const floors = element.category === 'tor' ? 10 : (height > 5 ? 2 : 1);
    const floorHeight = height / floors;
    const colsX = Math.max(2, Math.min(12, Math.floor(width / 1.35)));
    const colsZ = Math.max(2, Math.min(8, Math.floor(depth / 1.35)));
    const winWidthX = Math.min(1.08, width / colsX * 0.52);
    const winWidthZ = Math.min(1.08, depth / colsZ * 0.52);
    for (let floor = 0; floor < floors; floor++) {
      const wy = floor * floorHeight + Math.min(1.45, floorHeight * 0.52);
      const wh = Math.min(1.05, floorHeight * 0.43);
      for (let i = 0; i < colsX; i++) {
        const x = minX + (i + 0.5) * width / colsX;
        addWindowMatrix([x, wy, minZ - 0.045], [winWidthX, wh, 0.06]);
        addWindowMatrix([x, wy, maxZ + 0.045], [winWidthX, wh, 0.06]);
      }
      for (let i = 0; i < colsZ; i++) {
        const z = minZ + (i + 0.5) * depth / colsZ;
        addWindowMatrix([minX - 0.045, wy, z], [0.06, wh, winWidthZ], Math.PI / 2);
        addWindowMatrix([maxX + 0.045, wy, z], [0.06, wh, winWidthZ], Math.PI / 2);
      }
    }
  }

  // Puerta frontal sencilla; las entradas específicas se detallarán con fotos del edificio.
  if (height > 2.4 && width > 2.2 && depth > 2.2 && element.category !== 'tor') {
    addDoorMatrix([(minX + maxX) / 2, 0, maxZ + 0.075], Math.min(1.2, width * 0.18), Math.min(2.15, height * 0.52));
  }

  if (element.id === 'PIR-01') {
    const centerX = (minX + maxX) / 2;
    const centerZ = (minZ + maxZ) / 2;
    const radius = Math.max(width, depth) * 0.56;
    const pyramid = new THREE.Mesh(
      new THREE.ConeGeometry(radius, 17, 4, 1),
      new THREE.MeshStandardMaterial({ color: 0x315f83, roughness: 0.62, metalness: 0.12, side: THREE.DoubleSide })
    );
    pyramid.position.set(centerX, 10.9, centerZ);
    pyramid.rotation.y = Math.PI / 4;
    pyramid.castShadow = true;
    parent.add(pyramid);
  }

  if (['SOL-02', 'SUR-03'].includes(element.id)) {
    const cols = Math.max(3, Math.min(9, Math.floor(width / 2.3)));
    const panels = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 0.08, 1),
      new THREE.MeshStandardMaterial({ color: 0x173f70, roughness: 0.28, metalness: 0.32 }),
      cols * 2
    );
    const dummy = new THREE.Object3D();
    let index = 0;
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < cols; col++) {
        dummy.position.set(minX + (col + 0.5) * width / cols, height + 0.28, minZ + (row + 0.5) * depth / 2);
        dummy.rotation.x = -0.10;
        dummy.scale.set(width / cols * 0.78, 1, depth / 2 * 0.72);
        dummy.updateMatrix();
        panels.setMatrixAt(index++, dummy.matrix);
      }
    }
    panels.castShadow = true;
    parent.add(panels);
  }
}

function createElement(element) {
  if (element.id === 'COM-02' || element.category === 'lamp') return null; // Marcador de edición; no genera postes en el mundo 3D. // Subárea contenida dentro de IND-01.
  const category = element.category || '';
  const parent = new THREE.Group();
  parent.name = element.id + ' · ' + (element.name || category);
  parent.userData.elementId = element.id;

  const shapes = (element.shape || []);
  if (category === 'tree') return null;

  const isBuilding = ['tor', 'pab', 'edi', 'aul', 'pir', 'com'].includes(category);
  const areaMaterial = category === 'ver' ? mats.green
    : category === 'dep' ? (element.id === 'DEP-01' ? mats.turf : mats.court)
    : category === 'cir' ? mats.concrete
    : mats.paving;

  for (const shape of shapes) {
    const points = primitivePoints(shape);
    if (points.length < 3) continue;
    if (isBuilding) createBuildingBlock(element, points, parent);
    else flatPolygonPixels(points, areaMaterial, 0.045, parent, element.id + ' · superficie');
  }

  if (!parent.children.length) return null;
  worldRoot.add(parent);
  return parent;
}

function addTreeClusters(elements) {
  const treePoints = [];
  for (const element of elements) {
    if (element.category !== 'tree') continue;
    for (const shape of element.shape || []) {
      if (shape[0] === 'c') treePoints.push([Number(shape[1]), Number(shape[2]), Number(shape[3])]);
    }
  }
  if (!treePoints.length) return;

  const trunks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.12, 0.18, 1.35, 7),
    mats.treeTrunk,
    treePoints.length
  );
  const crowns = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 10, 8),
    mats.treeCanopy,
    treePoints.length
  );
  const dummy = new THREE.Object3D();
  treePoints.forEach(([x, y, radius], index) => {
    const p = toWorld(x, y);
    const canopyRadius = Math.max(0.52, radius * MAP.scale * 1.55);
    dummy.position.set(p.x, 0.7, p.z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    trunks.setMatrixAt(index, dummy.matrix);
    dummy.position.set(p.x, 2.15, p.z);
    dummy.scale.set(canopyRadius, canopyRadius * 0.82, canopyRadius);
    dummy.updateMatrix();
    crowns.setMatrixAt(index, dummy.matrix);
  });
  trunks.castShadow = true;
  crowns.castShadow = true;
  trunks.receiveShadow = true;
  crowns.receiveShadow = true;
  trunks.name = 'Árboles · troncos';
  crowns.name = 'Árboles · copas';
  worldRoot.add(trunks, crowns);
}

function addRibbonPixels(points, width, material, y = 0.06, parent = worldRoot, name = '') {
  if (!Array.isArray(points) || points.length < 2) return;
  for (let index = 1; index < points.length; index++) {
    const a = toWorld(points[index - 1][0], points[index - 1][1]);
    const b = toWorld(points[index][0], points[index][1]);
    const dx = b.x - a.x, dz = b.z - a.z;
    const length = Math.hypot(dx, dz);
    if (length < 0.06) continue;
    const nx = -dz / length * width / 2;
    const nz = dx / length * width / 2;
    addFlatWorld([
      [a.x + nx, a.z + nz],
      [b.x + nx, b.z + nz],
      [b.x - nx, b.z - nz],
      [a.x - nx, a.z - nz]
    ], material, y, parent, name);
  }
}

function addWall(feature) {
  const points = feature.points || [];
  const height = Math.max(0.4, Number(feature.height) || 2.55);
  const thickness = Math.max(0.10, Number(feature.thickness) || 0.34);
  const material = feature.type === 'fence' ? mats.fence : mats.wall;
  for (let index = 1; index < points.length; index++) {
    const a = toWorld(points[index - 1][0], points[index - 1][1]);
    const b = toWorld(points[index][0], points[index][1]);
    const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
    if (length < 0.1) continue;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(thickness, height, length), material);
    wall.position.set((a.x + b.x) / 2, height / 2, (a.z + b.z) / 2);
    wall.rotation.y = Math.atan2(dx, dz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    wall.name = feature.name || feature.id;
    worldRoot.add(wall);

    if (feature.type === 'fence') {
      const postCount = Math.max(1, Math.ceil(length / 2.2));
      for (let postIndex = 0; postIndex <= postCount; postIndex++) {
        const t = postIndex / postCount;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, height + 0.35, 0.10), mats.fence);
        post.position.set(a.x + dx * t, (height + 0.35) / 2, a.z + dz * t);
        post.castShadow = true;
        worldRoot.add(post);
      }
    }
  }
}

function addInfrastructure(items) {
  for (const feature of items || []) {
    const points = feature.points || [];
    if (feature.type === 'road') {
      if (feature.surfaceOnly && feature.edgePaths?.length >= 2) {
        const first = feature.edgePaths[0];
        const second = feature.edgePaths[1];
        const polygon = [...first, ...second.slice().reverse()];
        flatPolygonPixels(polygon, mats.road, 0.005, worldRoot, feature.name || feature.id);
      } else {
        addRibbonPixels(points, Number(feature.width) || 0.85, mats.road, 0.035, worldRoot, feature.name || feature.id);
      }
      if (feature.markings?.center === 'dashed' && points.length >= 2) {
        for (let index = 1; index < points.length; index++) {
          const a = points[index - 1], b = points[index];
          const dx = b[0] - a[0], dy = b[1] - a[1];
          const length = Math.hypot(dx, dy);
          for (let at = 18; at < length - 12; at += 82) {
            const finish = Math.min(length - 5, at + 35);
            const t0 = at / length, t1 = finish / length;
            addRibbonPixels([
              [a[0] + dx * t0, a[1] + dy * t0],
              [a[0] + dx * t1, a[1] + dy * t1]
            ], 0.13, mats.roadLine, 0.075);
          }
        }
      }
    } else if (feature.type === 'sidewalk') {
      addRibbonPixels(points, Math.max(0.25, Number(feature.width) || 0.58), mats.sidewalk, 0.055, worldRoot, feature.name || feature.id);
    } else if (feature.type === 'wall' || feature.type === 'fence') {
      addWall(feature);
    }
  }
}

function addCourtMarkings(element) {
  if (!element?.svgBounds) return;
  const b = element.svgBounds;
  const inset = 6;
  const x1 = b.x + inset, y1 = b.y + inset;
  const x2 = b.x + b.width - inset, y2 = b.y + b.height - inset;
  const lines = [
    [[x1, y1], [x2, y1]], [[x2, y1], [x2, y2]],
    [[x2, y2], [x1, y2]], [[x1, y2], [x1, y1]]
  ];
  if (element.id === 'DEP-01') lines.push([[x1, (y1 + y2) / 2], [x2, (y1 + y2) / 2]]);
  else lines.push([[(x1 + x2) / 2, y1], [(x1 + x2) / 2, y2]]);
  lines.forEach(line => addRibbonPixels(line, 0.09, mats.roadLine, 0.12));
}

function addMainGate() {
  const center = toWorld(134, 568);
  const gate = new THREE.Group();
  gate.name = 'Pórtico de ingreso SENATI';
  gate.position.set(center.x, 0, center.z);
  gate.rotation.y = Math.PI / 2;
  const blue = mats.wall;
  const postGeometry = new THREE.BoxGeometry(0.48, 3.4, 0.5);
  for (const x of [-3.0, 3.0]) {
    const post = new THREE.Mesh(postGeometry, blue);
    post.position.set(x, 1.7, 0);
    post.castShadow = true;
    gate.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.42, 0.55), mats.roofBlue);
  beam.position.set(0, 3.35, 0);
  beam.castShadow = true;
  gate.add(beam);
  const booth = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.5, 2.0), mats.prefab);
  booth.position.set(-4.1, 1.25, 1.6);
  booth.castShadow = true;
  gate.add(booth);
  const boothGlass = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.0, 0.045), mats.glass);
  boothGlass.position.set(-4.1, 1.72, 2.62);
  gate.add(boothGlass);
  worldRoot.add(gate);
}

function createInstancedDetails() {
  if (windowMatrices.length) {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const mesh = new THREE.InstancedMesh(geometry, mats.glass, windowMatrices.length);
    windowMatrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.name = 'Ventanas instanciadas de edificios';
    worldRoot.add(mesh);
  }
  if (doorMatrices.length) {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const mesh = new THREE.InstancedMesh(geometry, mats.door, doorMatrices.length);
    doorMatrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.name = 'Puertas de edificios';
    worldRoot.add(mesh);
  }
}

function getCampusPerimeterBounds(infrastructure = []) {
  const wallPoints = (infrastructure || [])
    .filter(feature => feature.type === 'wall' && feature.category === 'perimeter')
    .flatMap(feature => feature.points || [])
    .filter(point => Array.isArray(point) && point.length >= 2 && point.every(Number.isFinite));
  if (wallPoints.length < 4) return null;
  const xs = wallPoints.map(point => Number(point[0]));
  const ys = wallPoints.map(point => Number(point[1]));
  return {
    minX: Math.min(...xs), maxX: Math.max(...xs),
    minY: Math.min(...ys), maxY: Math.max(...ys)
  };
}

function addExteriorAsphaltRing(infrastructure = []) {
  const bounds = getCampusPerimeterBounds(infrastructure);
  if (!bounds) return;
  // El exterior de la huella SENATI es el anillo de calzada gris contenido
  // en el lienzo del croquis; no se pinta un prado genérico alrededor.
  const outer = [[0, 0], [MAP.width, 0], [MAP.width, MAP.height], [0, MAP.height]];
  const inner = [
    [bounds.minX, bounds.minY], [bounds.maxX, bounds.minY],
    [bounds.maxX, bounds.maxY], [bounds.minX, bounds.maxY]
  ];
  const toShapePoint = ([x, y]) => {
    const p = toWorld(x, y);
    return [p.x, -p.z];
  };
  const shape = new THREE.Shape();
  outer.map(toShapePoint).forEach(([x, y], index) => index ? shape.lineTo(x, y) : shape.moveTo(x, y));
  shape.closePath();
  const hole = new THREE.Path();
  inner.map(toShapePoint).forEach(([x, y], index) => index ? hole.lineTo(x, y) : hole.moveTo(x, y));
  hole.closePath();
  shape.holes.push(hole);
  const geometry = new THREE.ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  const asphalt = new THREE.Mesh(geometry, mats.road);
  asphalt.position.y = -0.16;
  asphalt.receiveShadow = true;
  asphalt.name = 'Avenidas y calzadas exteriores · según croquis';
  worldRoot.add(asphalt);
}

function addExpandedExteriorTerrain() {
  // Continuidad visual provisional fuera del croquis. No representa
  // edificios ni una geografía real; es un espacio exterior de expansión.
  const width = MAP.width * MAP.scale * 2.4;
  const depth = MAP.height * MAP.scale * 2.4;
  const terrain = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    mats.exteriorTerrain
  );
  terrain.rotation.x = -Math.PI / 2;
  terrain.position.set(0, -0.24, 0);
  terrain.receiveShadow = true;
  terrain.name = 'Terreno exterior ampliado · provisional, fuera del croquis';
  worldRoot.add(terrain);
}

function buildGround(data) {
  addExpandedExteriorTerrain();
  const bounds = getCampusPerimeterBounds(data.infrastructure || []);
  if (bounds) {
    flatPolygonPixels([
      [bounds.minX, bounds.minY], [bounds.maxX, bounds.minY],
      [bounds.maxX, bounds.maxY], [bounds.minX, bounds.maxY]
    ], mats.campus, -0.12, worldRoot, 'Superficie peatonal beige · interior SENATI');
  }
  addExteriorAsphaltRing(data.infrastructure || []);
  addInfrastructure(data.infrastructure || []);
}

function createPlayer() {
  const avatar = new THREE.Group();
  avatar.name = 'Jugador local SENATI';
  const blue = new THREE.MeshStandardMaterial({ color: 0x07539a, roughness: 0.84 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b2832, roughness: 0.88 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xb77d55, roughness: 0.9 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x181513, roughness: 0.95 });
  const shoe = new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.9 });
  const add = (geometry, material, position, parent = avatar) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position[0], position[1], position[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  add(new THREE.BoxGeometry(0.52, 0.68, 0.30), blue, [0, 1.08, 0]);
  add(new THREE.BoxGeometry(0.42, 0.20, 0.27), dark, [0, 0.63, 0]);
  add(new THREE.SphereGeometry(0.19, 16, 12), skin, [0, 1.62, 0]);
  add(new THREE.SphereGeometry(0.195, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), hair, [0, 1.72, 0]);
  const limbs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.14, 0.55, 0);
    avatar.add(leg);
    add(new THREE.BoxGeometry(0.18, 0.47, 0.20), dark, [0, -0.23, 0], leg);
    add(new THREE.BoxGeometry(0.20, 0.10, 0.29), shoe, [0, -0.48, -0.05], leg);
    const arm = new THREE.Group();
    arm.position.set(side * 0.33, 1.35, 0);
    avatar.add(arm);
    add(new THREE.BoxGeometry(0.16, 0.43, 0.18), blue, [0, -0.21, 0], arm);
    add(new THREE.SphereGeometry(0.07, 10, 8), skin, [0, -0.44, 0], arm);
    limbs.push({ leg, arm, side });
  }
  avatar.userData.limbs = limbs;
  worldRoot.add(avatar);
  return avatar;
}

function pointInPolygon(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0], yi = polygon[i][1];
    const xj = polygon[j][0], yj = polygon[j][1];
    const intersects = ((yi > y) !== (yj > y)) &&
      (x < (xj - xi) * (y - yi) / ((yj - yi) || 0.000001) + xi);
    if (intersects) inside = !inside;
  }
  return inside;
}

const solidFootprints = [];
const PLAYER_COLLISION_RADIUS_PX = 1.15;
let campusWalkBounds = null;
let prefabModel = null;
let playerGroundHeight = 0.02;
let jumpHeight = 0;
let jumpVelocity = 0;
const PREFAB_FLOOR_LOCAL_HEIGHT = 3;

function collectCollisionFootprints(elements) {
  const solid = new Set(['tor', 'pab', 'edi', 'aul', 'pir', 'com']);
  solidFootprints.length = 0;
  for (const element of elements) {
    // AUL-01 usa colisiones interiores del pabellón modular (paredes y barandas),
    // no una huella maciza: así las puertas y los pasillos siguen transitables.
    if (!solid.has(element.category) || element.id === 'AUL-01') continue;
    for (const shape of element.shape || []) {
      const points = primitivePoints(shape);
      if (points.length >= 3) {
        solidFootprints.push({ points, bounds: shapeBounds(points), id: element.id });
      }
    }
  }
}

function segmentDistanceSquared(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared > 0
    ? THREE.MathUtils.clamp(((px - ax) * dx + (py - ay) * dy) / lengthSquared, 0, 1)
    : 0;
  const closestX = ax + dx * t, closestY = ay + dy * t;
  const ox = px - closestX, oy = py - closestY;
  return ox * ox + oy * oy;
}

function pointNearPolygon(x, y, points, radius) {
  if (pointInPolygon(x, y, points)) return true;
  const radiusSquared = radius * radius;
  for (let index = 0; index < points.length; index++) {
    const a = points[index], b = points[(index + 1) % points.length];
    if (segmentDistanceSquared(x, y, a[0], a[1], b[0], b[1]) <= radiusSquared) return true;
  }
  return false;
}

function prefabLocalPosition(position) {
  if (!prefabModel) return null;
  prefabModel.updateWorldMatrix(true, false);
  return prefabModel.worldToLocal(new THREE.Vector3(position.x, 0, position.z));
}

function isInsideLocalRect(point, rect, padding = 0) {
  return point.x >= rect[0] + padding && point.x <= rect[1] - padding
    && point.z >= rect[2] + padding && point.z <= rect[3] - padding;
}

function prefabGroundHeight(position, currentHeight = 0) {
  if (!prefabModel) return 0;
  const local = prefabLocalPosition(position);
  if (!local) return 0;
  const scale = prefabModel.scale.x || 1;
  const zones = prefabModel.userData.stairZones || [];
  for (const [x0, x1, direction, endZ] of zones) {
    const directedZ = local.z * direction;
    if (local.x > x0 + 0.18 && local.x < x1 - 0.18
      && directedZ > 2.1 && directedZ < endZ + 0.9) {
      const height = THREE.MathUtils.clamp((endZ - directedZ) / 5.4, 0, 1) * PREFAB_FLOOR_LOCAL_HEIGHT;
      return height * scale;
    }
  }
  return currentHeight > PREFAB_FLOOR_LOCAL_HEIGHT * scale * 0.5
    ? PREFAB_FLOOR_LOCAL_HEIGHT * scale : 0;
}

function playerBlocked(position, floorLevel = 0) {
  const map = fromWorld(position);
  const radius = PLAYER_COLLISION_RADIUS_PX;
  const boundary = campusWalkBounds || { minX: 134, maxX: 1937, minY: 122, maxY: 1330 };
  if (
    map.x < boundary.minX + radius ||
    map.x > boundary.maxX - radius ||
    map.y < boundary.minY + radius ||
    map.y > boundary.maxY - radius
  ) return true;

  const blockedByCampusBuilding = solidFootprints.some(({ points, bounds }) => {
    if (!bounds ||
      map.x < bounds.minX - radius || map.x > bounds.maxX + radius ||
      map.y < bounds.minY - radius || map.y > bounds.maxY + radius) return false;
    return pointNearPolygon(map.x, map.y, points, radius);
  });
  if (blockedByCampusBuilding) return true;

  // Los objetos que el usuario construye en el editor 3D también pueden
  // bloquear el recorrido si su propiedad "Bloquear el recorrido" está activa.
  const blockedByUserScene = editableSceneRoot.children.some(object => {
    if (object.userData.collidable === false) return false;
    const box = new THREE.Box3().setFromObject(object);
    if (box.max.y < 0.05 || box.min.y > 1.85) return false;
    return position.x > box.min.x - 0.35 && position.x < box.max.x + 0.35
      && position.z > box.min.z - 0.35 && position.z < box.max.z + 0.35;
  });
  if (blockedByUserScene) return true;

  if (prefabModel) {
    const local = prefabLocalPosition(position);
    const scale = prefabModel.scale.x || 1;
    const radiusLocal = (radius * MAP.scale) / scale;
    const footprint = [-2.7, 68.7, -8.55, 8.55];
    const insidePrefab = local.x >= footprint[0] - radiusLocal && local.x <= footprint[1] + radiusLocal
      && local.z >= footprint[2] - radiusLocal && local.z <= footprint[3] + radiusLocal;
    const stairZones = prefabModel.userData.stairZones || [];
    const floorTwoAreas = prefabModel.userData.floorTwoAreas || [];
    const onStair = stairZones.some(([x0, x1, direction, endZ]) => {
      const directedZ = local.z * direction;
      return local.x > x0 - radiusLocal && local.x < x1 + radiusLocal
        && directedZ > 2.1 - radiusLocal && directedZ < endZ + 0.9;
    });
    // En el segundo nivel solo se permite caminar sobre losas o escaleras:
    // no se puede salir de la pasarela y quedar suspendido fuera del pabellón.
    if (floorLevel === 1 && !onStair
      && !floorTwoAreas.some(rect => isInsideLocalRect(local, rect, -radiusLocal))) return true;
    if (insidePrefab) {
      const colliders = prefabModel.userData.colliders || [];
      const radiusSquared = radiusLocal * radiusLocal;
      for (const collider of colliders) {
        if (collider.floor !== floorLevel) continue;
        const dx = Math.max(collider.minX - local.x, 0, local.x - collider.maxX);
        const dz = Math.max(collider.minZ - local.z, 0, local.z - collider.maxZ);
        if (dx * dx + dz * dz < radiusSquared) return true;
      }
    }
  }
  return false;
}

function movePlayerWithCollision(movement, distance) {
  if (distance <= 0) return false;
  const stepCount = Math.max(1, Math.ceil(distance / 0.10));
  const dx = movement.x * distance / stepCount;
  const dz = movement.z * distance / stepCount;
  let moved = false;
  const tryPosition = candidate => {
    const nextGround = prefabGroundHeight(candidate, playerGroundHeight);
    const floorLevel = nextGround > (PREFAB_FLOOR_LOCAL_HEIGHT * (prefabModel?.scale.x || 1)) * 0.5 ? 1 : 0;
    if (playerBlocked(candidate, floorLevel)) return false;
    playerGroundHeight = nextGround;
    player.position.set(candidate.x, playerGroundHeight + jumpHeight + 0.02, candidate.z);
    return true;
  };
  for (let step = 0; step < stepCount; step++) {
    const current = player.position.clone();
    const complete = current.clone().add(new THREE.Vector3(dx, 0, dz));
    if (tryPosition(complete)) {
      moved = true;
      continue;
    }
    const axes = Math.abs(dx) >= Math.abs(dz)
      ? [['x', dx], ['z', dz]]
      : [['z', dz], ['x', dx]];
    let axisMoved = false;
    for (const [axis, amount] of axes) {
      if (Math.abs(amount) < 0.000001) continue;
      const candidate = player.position.clone();
      candidate[axis] += amount;
      if (tryPosition(candidate)) {
        moved = true;
        axisMoved = true;
      }
    }
    if (!axisMoved) break;
  }
  return moved;
}

function toggleNearestPrefabDoor() {
  if (!prefabModel) return false;
  const doors = prefabModel.userData.doors || [];
  const local = prefabLocalPosition(player.position);
  const floorLevel = playerGroundHeight > (PREFAB_FLOOR_LOCAL_HEIGHT * (prefabModel.scale.x || 1)) * 0.5 ? 1 : 0;
  let nearest = null;
  let nearestDistance = 1.9;
  for (const door of doors) {
    if (door.floor !== floorLevel) continue;
    const centerX = door.x + door.direction * door.width * 0.5;
    const distance = Math.hypot(local.x - centerX, local.z - door.z);
    if (distance < nearestDistance) {
      nearest = door;
      nearestDistance = distance;
    }
  }
  if (!nearest) return false;
  if (nearest.open) {
    // No cerrar la hoja encima del jugador.
    const centerX = nearest.x + nearest.direction * nearest.width * 0.5;
    if (Math.hypot(local.x - centerX, local.z - nearest.z) < 0.72) {
      document.querySelector('#world-status').textContent = 'Aléjate un paso para cerrar la puerta.';
      return true;
    }
    nearest.open = false;
    prefabModel.userData.colliders.push(nearest.collider);
  } else {
    nearest.open = true;
    const index = prefabModel.userData.colliders.indexOf(nearest.collider);
    if (index >= 0) prefabModel.userData.colliders.splice(index, 1);
  }
  document.querySelector('#world-status').textContent =
    (nearest.open ? 'Puerta abierta · ' : 'Puerta cerrada · ') + (nearest.name || 'Aula');
  return true;
}

function updatePrefabDoors(delta) {
  if (!prefabModel) return;
  for (const door of prefabModel.userData.doors || []) {
    const target = door.open ? 1 : 0;
    const step = Math.min(Math.abs(target - door.progress), delta * 2.2);
    door.progress += Math.sign(target - door.progress) * step;
    const t = door.progress * door.progress * (3 - 2 * door.progress);
    let difference = door.openAngle - door.closedAngle;
    difference = Math.atan2(Math.sin(difference), Math.cos(difference));
    door.hinge.rotation.y = door.closedAngle + difference * t;
  }
}

function setNightMode(enabled) {
  isNight = enabled;
  const sky = enabled ? nightSky : daySky;
  scene.background.copy(sky);
  scene.fog.color.copy(sky);
  ambient.intensity = enabled ? 0.20 : 1.45;
  sun.intensity = enabled ? 0.035 : 2.35;
  mats.glass.emissive.setHex(enabled ? 0xffc878 : 0x0a1820);
  mats.glass.emissiveIntensity = enabled ? 0.78 : 0.08;
  document.querySelector('#night-toggle').textContent = enabled ? 'Activar día' : 'Activar noche';
  document.querySelector('#world-status').textContent = enabled
    ? 'Noche · ambiente nocturno'
    : 'Día · luz natural';
}

const cameraRaycaster = new THREE.Raycaster();
const player = createPlayer();
const spawn = toWorld(190, 568);
player.position.set(spawn.x, 0.02, spawn.z);
yaw = 0;
const clock = new THREE.Clock();

function updatePlayer(delta) {
  if (!walking) return;
  const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  // Derecha de pantalla: perpendicular al avance y coherente con camera.lookAt().
  // El vector anterior estaba invertido: A / flecha izquierda movían hacia la derecha.
  const right = new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw));
  const forwardInput = (keyState.KeyW || keyState.ArrowUp || touchState.forward ? 1 : 0)
    - (keyState.KeyS || keyState.ArrowDown || touchState.back ? 1 : 0);
  const sideInput = (keyState.KeyD || keyState.ArrowRight || touchState.right ? 1 : 0)
    - (keyState.KeyA || keyState.ArrowLeft || touchState.left ? 1 : 0);
  const move = new THREE.Vector3().addScaledVector(forward, forwardInput).addScaledVector(right, sideInput);
  let moved = false;
  if (move.lengthSq() > 0) {
    move.normalize();
    const speed = (keyState.ShiftLeft || keyState.ShiftRight ? 5.8 : 2.3) * delta;
    moved = movePlayerWithCollision(move, speed);
    // La orientación depende del control de cámara, nunca del resultado del choque.
    player.rotation.y = yaw;
  }

  if (jumpVelocity !== 0 || jumpHeight > 0) {
    jumpVelocity -= 14 * delta;
    jumpHeight = Math.max(0, jumpHeight + jumpVelocity * delta);
    if (jumpHeight === 0) jumpVelocity = 0;
    player.position.y = playerGroundHeight + jumpHeight + 0.02;
  }
  const limbs = player.userData.limbs;
  if (moved) {
    const phase = performance.now() * 0.010 * ((keyState.ShiftLeft || keyState.ShiftRight) ? 1.35 : 1);
    const swing = Math.sin(phase) * 0.55;
    limbs.forEach(({ leg, arm, side }) => {
      leg.rotation.x = swing * side;
      arm.rotation.x = -swing * side * 0.72;
    });
  } else {
    limbs.forEach(({ leg, arm }) => {
      leg.rotation.x += (0 - leg.rotation.x) * (1 - Math.exp(-12 * delta));
      arm.rotation.x += (0 - arm.rotation.x) * (1 - Math.exp(-12 * delta));
    });
  }
}

function cameraPositionWithoutClipping(target, desired) {
  const offset = desired.clone().sub(target);
  const maxDistance = offset.length();
  if (maxDistance <= 0.001) return desired;
  const direction = offset.normalize();
  cameraRaycaster.set(target, direction);
  cameraRaycaster.near = 0.25;
  cameraRaycaster.far = maxDistance;
  const intersections = cameraRaycaster.intersectObjects(worldRoot.children, true);
  const hit = intersections.find(intersection => {
    let current = intersection.object;
    while (current) {
      if (current === player) return false;
      current = current.parent;
    }
    return intersection.distance > 0.35;
  });
  if (!hit) return desired;
  const safeDistance = Math.max(1.2, hit.distance - 0.45);
  return target.clone().addScaledVector(direction, Math.min(maxDistance, safeDistance));
}

function updateCamera(delta) {
  if (worldEditMode) {
    player.visible = false;
    if (selectedWorldObject) worldEditFocus.copy(selectedWorldObject.position);
    const horizontal = editorCameraDistance * Math.cos(pitch);
    const vertical = editorCameraDistance * Math.sin(pitch);
    const desired = worldEditFocus.clone().add(new THREE.Vector3(
      -Math.sin(yaw) * horizontal,
      Math.max(2.8, vertical + 1.5),
      -Math.cos(yaw) * horizontal
    ));
    camera.position.lerp(desired, 1 - Math.exp(-10 * delta));
    camera.lookAt(worldEditFocus);
    return;
  }
  const target = player.position.clone().add(new THREE.Vector3(0, 1.35, 0));
  const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  if (cameraMode === 'third') {
    player.visible = true;
    const horizontal = cameraDistance * Math.cos(pitch);
    const vertical = 0.8 + cameraDistance * Math.sin(pitch);
    const desired = target.clone().add(new THREE.Vector3(-forward.x * horizontal, vertical, -forward.z * horizontal));
    const safePosition = cameraPositionWithoutClipping(target, desired);
    camera.position.lerp(safePosition, 1 - Math.exp(-14 * delta));
    camera.lookAt(target);
  } else {
    player.visible = false;
    const eye = player.position.clone().add(new THREE.Vector3(0, 1.62, 0));
    const direction = new THREE.Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch)
    );
    camera.position.lerp(eye, 1 - Math.exp(-16 * delta));
    camera.lookAt(eye.clone().add(direction));
  }
}

function toggleCameraMode() {
  cameraMode = cameraMode === 'third' ? 'first' : 'third';
  document.querySelector('#camera-toggle').textContent = cameraMode === 'third' ? 'Cámara: 3ª persona' : 'Cámara: 1ª persona';
  player.visible = cameraMode === 'third';
}

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  updatePlayer(delta);
  updatePrefabDoors(delta);
  updateCamera(delta);
  renderer.render(scene, camera);
}

function installControls() {
  renderer.domElement.addEventListener('pointerdown', event => {
    if (worldEditMode) {
      if (event.pointerType !== 'mouse' || event.button !== 2) return;
    } else if (event.pointerType === 'mouse' && event.button !== 0) return;
    lookPointer = event.pointerId;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    renderer.domElement.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });
  renderer.domElement.addEventListener('contextmenu', event => {
    if (worldEditMode) event.preventDefault();
  });
  renderer.domElement.addEventListener('pointermove', event => {
    if (lookPointer !== event.pointerId) return;
    const dx = event.clientX - lastPointerX;
    const dy = event.clientY - lastPointerY;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    yaw -= dx * 0.005;
    pitch = THREE.MathUtils.clamp(pitch + dy * 0.003, 0.06, 0.78);
  });
  const stopLook = event => {
    if (lookPointer === event.pointerId) lookPointer = null;
  };
  renderer.domElement.addEventListener('pointerup', stopLook);
  renderer.domElement.addEventListener('pointercancel', stopLook);
  renderer.domElement.addEventListener('lostpointercapture', stopLook);
  renderer.domElement.addEventListener('wheel', event => {
    if (worldEditMode) {
      event.preventDefault();
      editorCameraDistance = THREE.MathUtils.clamp(editorCameraDistance + event.deltaY * 0.018, 6, 55);
      return;
    }
    if (cameraMode !== 'third') return;
    event.preventDefault();
    cameraDistance = THREE.MathUtils.clamp(cameraDistance + event.deltaY * 0.012, 2.2, 12);
  }, { passive: false });

  const clearInputs = () => {
    Object.keys(keyState).forEach(key => { keyState[key] = false; });
    Object.keys(touchState).forEach(key => { touchState[key] = false; });
    lookPointer = null;
  };
  const ignored = 'INPUT,TEXTAREA,SELECT,[contenteditable="true"]';
  addEventListener('keydown', event => {
    if (event.target.closest?.(ignored)) return;
    if (worldEditMode) {
      if (event.code === 'Delete' || event.code === 'Backspace') {
        deleteWorldSceneObject();
        event.preventDefault();
      } else if ((event.ctrlKey || event.metaKey) && event.code === 'KeyD') {
        duplicateWorldSceneObject();
        event.preventDefault();
      } else if (event.code === 'Escape') {
        selectWorldObject(null);
        event.preventDefault();
      }
      return;
    }
    if (event.code === 'KeyV') {
      toggleCameraMode();
      event.preventDefault();
      return;
    }
    if (event.code === 'Space') {
      if (!event.repeat && jumpHeight < 0.01) jumpVelocity = 4.6;
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyF') {
      if (!event.repeat) toggleNearestPrefabDoor();
      event.preventDefault();
      return;
    }
    if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(event.code)) {
      keyState[event.code] = true;
      if (event.code.startsWith('Arrow')) event.preventDefault();
    }
  });
  addEventListener('keyup', event => { keyState[event.code] = false; });
  addEventListener('blur', clearInputs);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearInputs();
  });
  document.addEventListener('fullscreenchange', clearInputs);

  document.querySelectorAll('[data-move]').forEach(button => {
    const direction = button.dataset.move;
    const start = event => {
      event.preventDefault();
      touchState[direction] = true;
      button.setPointerCapture?.(event.pointerId);
    };
    const stop = event => {
      event.preventDefault();
      touchState[direction] = false;
    };
    button.addEventListener('pointerdown', start);
    button.addEventListener('pointerup', stop);
    button.addEventListener('pointercancel', stop);
    button.addEventListener('lostpointercapture', stop);
  });

  document.querySelector('#night-toggle').addEventListener('click', () => setNightMode(!isNight));
  document.querySelector('#camera-toggle').addEventListener('click', toggleCameraMode);
  document.querySelector('#reset-player').addEventListener('click', () => {
    const p = toWorld(190, 568);
    playerGroundHeight = 0;
    jumpHeight = 0;
    jumpVelocity = 0;
    player.position.set(p.x, 0.02, p.z);
    yaw = 0;
  });
  document.querySelector('#go-prefab').addEventListener('click', () => {
    if (worldEditMode) setWorldEditMode(false);
    if (!prefabModel) {
      document.querySelector('#world-status').textContent = 'El pabellón prefabricado aún no está disponible.';
      return;
    }
    // Inicio a pie frente a la escalera central del modelo fuente del alumno.
    prefabModel.updateWorldMatrix(true, false);
    const target = prefabModel.localToWorld(new THREE.Vector3(31, 0, -9.05));
    target.y = 0.02;
    if (playerBlocked(target, 0)) {
      document.querySelector('#world-status').textContent = 'No se encontró un punto libre frente a la escalera de PF.';
      return;
    }
    walking = true;
    playerGroundHeight = 0;
    jumpHeight = 0;
    jumpVelocity = 0;
    player.position.copy(target);
    yaw = Math.PI / 2;
    player.rotation.y = yaw;
    cameraMode = 'third';
    cameraDistance = 5.2;
    player.visible = true;
    document.querySelector('#camera-toggle').textContent = 'Cámara: 3ª persona';
    document.querySelector('#world-status').textContent = 'Acceso rápido · Prefabricadas (PF)';
  });
  document.querySelector('#fullscreen-toggle').addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch (error) {
      document.querySelector('#world-status').textContent = 'Pantalla completa no disponible en este navegador.';
    }
  });
}

function addStudentModularPavilion(data) {
  const element = (data.elements || []).find(item => item.id === 'AUL-01');
  if (!element?.svgBounds) return;

  // El croquis AUL-01 ahora representa el pabellón y las dos extensiones
  // de escaleras. Se aplica una escala uniforme usando la huella completa
  // del modelo fuente (70.8 × 16.8 unidades locales).
  const bounds = element.svgBounds;
  const position = toWorld(bounds.centerX, bounds.centerY);
  const sourceOverallLength = 70.8;
  const sourceOverallDepth = 16.8;
  const modelScale = (bounds.height * MAP.scale) / sourceOverallLength;
  const model = createModularPavilion(THREE, {
    position,
    rotation: Math.PI / 2,
    scale: modelScale
  });
  // En coordenadas locales, las extensiones de escalera van de x=-2.4 a
  // x=68.4; su centro geométrico está en x=33. Este ajuste centra la planta.
  model.position.z += 33 * modelScale;
  model.name = 'AUL-01 · Pabellón prefabricado de dos niveles';
  model.updateWorldMatrix(true, false);
  prefabModel = model;
  model.userData.campusElementId = element.id;
  model.userData.sourceStatus = 'Modelo académico alineado con croquis; dimensiones físicas por contrastar';
  model.userData.planFit = {
    width: bounds.width,
    height: bounds.height,
    sourceOverallLength,
    sourceOverallDepth,
    sourceCoreLength: 66,
    sourceCoreDepth: 16.2,
    sourceRoofDepth: 17.2,
    roomModuleWidth: 5.5,
    roomDepth: 6,
    corridorWidth: 4.2,
    wallHeight: 2.85,
    floorToFloor: 3,
    roomsPerFloor: 16,
    firstFloorClassrooms: 12,
    firstFloorComputerLabs: 4,
    secondFloorClassrooms: 16,
    toiletBlock: { width: 10, depth: 6 },
    uniformScale: modelScale,
    expectedWidth: sourceOverallDepth * modelScale,
    expectedLength: sourceOverallLength * modelScale,
    sourceLevels: 2,
    stairZones: model.userData.stairZones.length,
    walkableSecondFloorAreas: model.userData.floorTwoAreas.length
  };
  worldRoot.add(model);

  // Se conserva la colisión de la huella del croquis como referencia.
  // Las piezas interiores del modelo no cambian las coordenadas fuente.
}

function buildWorld(data) {
  campusWalkBounds = getCampusPerimeterBounds(data.infrastructure || []);
  if (!campusWalkBounds) throw new Error('No se encontró el perímetro SENATI para limitar el recorrido del jugador.');
  buildGround(data);
  for (const element of data.elements || []) {
    if (element.id === 'AUL-01') continue;
    createElement(element);
  }
  addStudentModularPavilion(data);
  addTreeClusters(data.elements || []);
  (data.elements || []).filter(element => ['DEP-01','DEP-02'].includes(element.id)).forEach(addCourtMarkings);
  addMainGate();
  // La señalética ambiental se añadirá cuando el usuario confirme sus ubicaciones.
  createInstancedDetails();
  collectCollisionFootprints(data.elements || []);
}


const WORLD_SCENE_STORAGE_KEY = 'senati-world-scene-v1';
const SCENE_OBJECT_PRESETS = {
  block: { label: 'Bloque', size: [1, 1, 1], color: '#b8c3ca' },
  wall: { label: 'Pared', size: [4, 2.8, 0.18], color: '#e8e7e1' },
  floor: { label: 'Piso', size: [4, 0.12, 4], color: '#b7b9b4' },
  desk: { label: 'Escritorio', size: [1.4, 0.78, 0.72], color: '#a8794e' },
  chair: { label: 'Silla', size: [0.52, 0.9, 0.52], color: '#245b9a' },
  door: { label: 'Puerta', size: [0.95, 2.1, 0.12], color: '#245b9a' },
  window: { label: 'Ventana', size: [1.5, 1.1, 0.08], color: '#73b8d5' },
  column: { label: 'Columna', size: [0.35, 3, 0.35], color: '#d6d8d9' }
};
let worldEditMode = false;
let editorCameraDistance = 20;
let worldEditFocus = new THREE.Vector3(0, 0, 0);
let transformControls = null;
let editorGrid = null;
let selectedWorldObject = null;
let worldObjectSequence = 1;
const scenePickRaycaster = new THREE.Raycaster();
const scenePickPointer = new THREE.Vector2();

function makeSceneObjectId() {
  return 'W3D-' + Date.now().toString(36).toUpperCase() + '-' + (worldObjectSequence++).toString(36).toUpperCase();
}

function safeSceneVector(value, fallback) {
  return {
    x: Number.isFinite(Number(value?.x)) ? Number(value.x) : fallback[0],
    y: Number.isFinite(Number(value?.y)) ? Number(value.y) : fallback[1],
    z: Number.isFinite(Number(value?.z)) ? Number(value.z) : fallback[2]
  };
}

function createSceneObject(record = {}) {
  const type = SCENE_OBJECT_PRESETS[record.type] ? record.type : 'block';
  const preset = SCENE_OBJECT_PRESETS[type];
  const size = safeSceneVector(record.scale || record.size, preset.size);
  const position = safeSceneVector(record.position, [0, size.y / 2, 0]);
  const rotation = safeSceneVector(record.rotation, [0, 0, 0]);
  const color = /^#[0-9a-f]{6}$/i.test(String(record.color || '')) ? record.color : preset.color;
  const baseMaterial = new THREE.MeshStandardMaterial({
    color,
    roughness: type === 'window' ? 0.22 : 0.78,
    metalness: type === 'window' ? 0.16 : 0.04,
    transparent: type === 'window',
    opacity: type === 'window' ? 0.58 : 1,
    side: THREE.DoubleSide
  });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x303840, roughness: 0.82, metalness: 0.12 });
  darkMaterial.userData.keepEditorTint = true;
  const group = new THREE.Group();
  group.name = String(record.name || (preset.label + ' ' + worldObjectSequence));
  const addPart = (width, height, depth, x, y, z, material = baseMaterial) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  if (type === 'desk') {
    addPart(0.94, 0.09, 0.88, 0, 0.39, 0);
    for (const x of [-0.41, 0.41]) for (const z of [-0.38, 0.38]) {
      addPart(0.07, 0.78, 0.07, x, -0.04, z, darkMaterial);
    }
  } else if (type === 'chair') {
    addPart(0.88, 0.11, 0.88, 0, -0.03, 0);
    addPart(0.88, 0.82, 0.12, 0, 0.38, -0.38);
    for (const x of [-0.38, 0.38]) for (const z of [-0.36, 0.36]) {
      addPart(0.09, 0.82, 0.09, x, -0.08, z, darkMaterial);
    }
  } else if (type === 'window') {
    addPart(1, 1, 0.24, 0, 0, 0, darkMaterial);
    addPart(0.88, 0.86, 0.28, 0, 0, 0, baseMaterial);
    addPart(0.035, 0.9, 0.32, 0, 0, 0, darkMaterial);
    addPart(0.9, 0.035, 0.32, 0, 0, 0, darkMaterial);
  } else {
    addPart(1, 1, 1, 0, 0, 0);
  }

  group.position.set(position.x, position.y, position.z);
  group.rotation.set(rotation.x, rotation.y, rotation.z);
  group.scale.set(
    Math.max(0.05, Math.abs(size.x)),
    Math.max(0.05, Math.abs(size.y)),
    Math.max(0.05, Math.abs(size.z))
  );
  group.userData.worldObjectId = String(record.id || makeSceneObjectId());
  group.userData.worldObjectType = type;
  group.userData.worldObjectName = group.name;
  group.userData.worldObjectColor = color;
  group.userData.collidable = record.collidable !== false;
  editableSceneRoot.add(group);
  return group;
}

function serializeSceneObject(group) {
  return {
    id: group.userData.worldObjectId,
    type: group.userData.worldObjectType,
    name: group.name,
    position: { x: group.position.x, y: group.position.y, z: group.position.z },
    rotation: { x: group.rotation.x, y: group.rotation.y, z: group.rotation.z },
    scale: { x: group.scale.x, y: group.scale.y, z: group.scale.z },
    color: group.userData.worldObjectColor || '#b8c3ca',
    collidable: group.userData.collidable !== false
  };
}

function getWorldSceneData() {
  return {
    schemaVersion: 1,
    coordinateSystem: 'Three.js world units',
    objects: editableSceneRoot.children.map(serializeSceneObject)
  };
}

function persistWorldScene() {
  try {
    localStorage.setItem(WORLD_SCENE_STORAGE_KEY, JSON.stringify(getWorldSceneData()));
    const status = document.querySelector('#scene-save-status');
    if (status) status.textContent = 'Guardado localmente en este navegador. Exporta el JSON para llevarlo al repositorio.';
    return true;
  } catch (error) {
    const status = document.querySelector('#scene-save-status');
    if (status) status.textContent = 'No se pudo guardar: ' + (error?.message || String(error));
    return false;
  }
}

function exportWorldScene() {
  const blob = new Blob([JSON.stringify(getWorldSceneData(), null, 2) + '\n'], {
    type: 'application/json;charset=utf-8'
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'world-scene.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  persistWorldScene();
  const status = document.querySelector('#scene-save-status');
  if (status) status.textContent = 'Exportado world-scene.json. El archivo está listo para revisión e integración.';
}

function clearWorldSceneObjects() {
  if (transformControls) transformControls.detach();
  selectedWorldObject = null;
  for (const object of [...editableSceneRoot.children]) {
    editableSceneRoot.remove(object);
    object.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach(material => material.dispose());
      }
    });
  }
}

function loadWorldSceneData(value) {
  if (!value || typeof value !== 'object' || !Array.isArray(value.objects)) {
    throw new Error('El archivo debe contener una colección objects.');
  }
  for (const item of value.objects) {
    if (!item || typeof item !== 'object' || !SCENE_OBJECT_PRESETS[item.type]) {
      throw new Error('Hay un objeto con tipo no reconocido.');
    }
  }
  clearWorldSceneObjects();
  for (const item of value.objects) createSceneObject(item);
  updateWorldEditorList();
  persistWorldScene();
}

function restoreWorldScene() {
  try {
    const raw = localStorage.getItem(WORLD_SCENE_STORAGE_KEY);
    if (!raw) return;
    loadWorldSceneData(JSON.parse(raw));
    const status = document.querySelector('#scene-save-status');
    if (status) status.textContent = 'Se recuperaron ' + editableSceneRoot.children.length + ' objetos guardados en este navegador.';
  } catch (error) {
    console.warn('[SENATI Editor 3D] No se pudo recuperar world-scene:', error);
    const status = document.querySelector('#scene-save-status');
    if (status) status.textContent = 'No se pudo recuperar la escena guardada: ' + (error?.message || String(error));
  }
}

function updateWorldEditorList() {
  const list = document.querySelector('#scene-object-list');
  const count = document.querySelector('#scene-object-count');
  if (!list || !count) return;
  list.replaceChildren();
  count.textContent = String(editableSceneRoot.children.length);
  for (const object of editableSceneRoot.children) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = object.name;
    button.classList.toggle('selected', object === selectedWorldObject);
    button.addEventListener('click', () => selectWorldObject(object));
    list.appendChild(button);
  }
}

function syncWorldEditorProperties() {
  const name = document.querySelector('#scene-object-name');
  const color = document.querySelector('#scene-object-color');
  const collidable = document.querySelector('#scene-object-collidable');
  const label = document.querySelector('#scene-selected-label');
  const duplicate = document.querySelector('#scene-duplicate');
  const remove = document.querySelector('#scene-delete');
  const enabled = !!selectedWorldObject;
  name.disabled = color.disabled = collidable.disabled = duplicate.disabled = remove.disabled = !enabled;
  if (!enabled) {
    name.value = '';
    label.textContent = 'Ninguno. Selecciona un objeto añadido.';
    return;
  }
  name.value = selectedWorldObject.name;
  color.value = selectedWorldObject.userData.worldObjectColor || '#b8c3ca';
  collidable.checked = selectedWorldObject.userData.collidable !== false;
  label.textContent = selectedWorldObject.name + ' · ' + SCENE_OBJECT_PRESETS[selectedWorldObject.userData.worldObjectType].label;
}

function selectWorldObject(object) {
  selectedWorldObject = object || null;
  if (transformControls) {
    if (selectedWorldObject) transformControls.attach(selectedWorldObject);
    else transformControls.detach();
  }
  if (selectedWorldObject) worldEditFocus.copy(selectedWorldObject.position);
  syncWorldEditorProperties();
  updateWorldEditorList();
}

function addWorldSceneObject() {
  const type = document.querySelector('#scene-object-type').value;
  const preset = SCENE_OBJECT_PRESETS[type] || SCENE_OBJECT_PRESETS.block;
  const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const position = worldEditFocus.clone().addScaledVector(forward, Math.max(3.5, editorCameraDistance * 0.22));
  const group = createSceneObject({
    id: makeSceneObjectId(),
    type,
    name: preset.label + ' ' + (editableSceneRoot.children.length + 1),
    position: { x: position.x, y: preset.size[1] / 2, z: position.z },
    scale: { x: preset.size[0], y: preset.size[1], z: preset.size[2] },
    rotation: { x: 0, y: 0, z: 0 },
    color: preset.color,
    collidable: type !== 'floor'
  });
  selectWorldObject(group);
  persistWorldScene();
  return group;
}

function duplicateWorldSceneObject() {
  if (!selectedWorldObject) return;
  const record = serializeSceneObject(selectedWorldObject);
  record.id = makeSceneObjectId();
  record.name = record.name + ' copia';
  record.position.x += Math.max(0.6, record.scale.x * 0.8);
  const duplicate = createSceneObject(record);
  selectWorldObject(duplicate);
  persistWorldScene();
}

function deleteWorldSceneObject() {
  if (!selectedWorldObject) return;
  const removed = selectedWorldObject;
  transformControls?.detach();
  editableSceneRoot.remove(removed);
  removed.traverse(child => {
    child.geometry?.dispose();
    if (child.material) {
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach(material => material.dispose());
    }
  });
  selectedWorldObject = null;
  syncWorldEditorProperties();
  updateWorldEditorList();
  persistWorldScene();
}

function setWorldEditorTransformMode(mode) {
  if (!transformControls) return;
  transformControls.setMode(mode);
  for (const [id, value] of [
    ['scene-mode-translate', 'translate'],
    ['scene-mode-rotate', 'rotate'],
    ['scene-mode-scale', 'scale']
  ]) document.querySelector('#' + id).classList.toggle('active', value === mode);
}

function setWorldEditMode(active) {
  worldEditMode = Boolean(active);
  if (worldEditMode) {
    if (walking) {
      walking = false;
      player.visible = false;
      clearInputs();
      document.body.classList.remove('walking');
    }
    if (prefabModel) prefabModel.getWorldPosition(worldEditFocus);
    else worldEditFocus.set(0, 0, 0);
    yaw = 0;
    pitch = 0.48;
    editorCameraDistance = 20;
    editorGrid.visible = true;
    document.querySelector('#world-editor').hidden = false;
    document.querySelector('#edit-world-toggle').textContent = 'Salir de edición';
    document.querySelector('#edit-world-toggle').setAttribute('aria-pressed', 'true');
    document.body.classList.add('world-editing');
    document.querySelector('#world-status').textContent = 'Editor 3D activo · los cambios no alteran el croquis.';
  } else {
    persistWorldScene();
    if (selectedWorldObject) selectWorldObject(null);
    editorGrid.visible = false;
    document.querySelector('#world-editor').hidden = true;
    document.querySelector('#edit-world-toggle').textContent = 'Editar mundo 3D';
    document.querySelector('#edit-world-toggle').setAttribute('aria-pressed', 'false');
    document.body.classList.remove('world-editing');
    player.position.set(worldEditFocus.x, 0.02, worldEditFocus.z);
    player.visible = true;
    document.querySelector('#world-status').textContent = 'Mundo 3D · escena guardada localmente. Puedes activar Recorrer.';
  }
}

function installWorldEditor() {
  editorGrid = new THREE.GridHelper(100, 200, 0x4b7b98, 0x29465d);
  editorGrid.position.y = 0.015;
  editorGrid.visible = false;
  const gridMaterials = Array.isArray(editorGrid.material) ? editorGrid.material : [editorGrid.material];
  gridMaterials.forEach(material => {
    material.transparent = true;
    material.opacity = 0.42;
    material.depthWrite = false;
  });
  worldRoot.add(editorGrid);

  transformControls = new TransformControls(camera, renderer.domElement);
  transformControls.setSize(0.9);
  transformControls.setMode('translate');
  transformControls.setTranslationSnap(0.5);
  transformControls.setRotationSnap(Math.PI / 12);
  transformControls.setScaleSnap(0.1);
  scene.add(transformControls.getHelper());
  transformControls.addEventListener('dragging-changed', event => {
    if (event.value) lookPointer = null;
    else persistWorldScene();
  });
  transformControls.addEventListener('objectChange', syncWorldEditorProperties);

  renderer.domElement.addEventListener('click', event => {
    if (!worldEditMode || transformControls.dragging) return;
    const rect = renderer.domElement.getBoundingClientRect();
    scenePickPointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
    scenePickRaycaster.setFromCamera(scenePickPointer, camera);
    const hits = scenePickRaycaster.intersectObjects(editableSceneRoot.children, true);
    let object = hits[0]?.object || null;
    while (object && object.parent !== editableSceneRoot) object = object.parent;
    selectWorldObject(object?.userData.worldObjectId ? object : null);
  });

  document.querySelector('#edit-world-toggle').addEventListener('click', () => setWorldEditMode(!worldEditMode));
  document.querySelector('#world-editor-close').addEventListener('click', () => setWorldEditMode(false));
  document.querySelector('#scene-add-object').addEventListener('click', addWorldSceneObject);
  document.querySelector('#scene-mode-translate').addEventListener('click', () => setWorldEditorTransformMode('translate'));
  document.querySelector('#scene-mode-rotate').addEventListener('click', () => setWorldEditorTransformMode('rotate'));
  document.querySelector('#scene-mode-scale').addEventListener('click', () => setWorldEditorTransformMode('scale'));
  document.querySelector('#scene-snap').addEventListener('change', event => {
    const snap = event.target.checked ? 0.5 : null;
    transformControls.setTranslationSnap(snap);
    transformControls.setRotationSnap(event.target.checked ? Math.PI / 12 : null);
    transformControls.setScaleSnap(event.target.checked ? 0.1 : null);
  });
  document.querySelector('#scene-object-name').addEventListener('change', event => {
    if (!selectedWorldObject) return;
    selectedWorldObject.name = event.target.value.trim() || selectedWorldObject.userData.worldObjectType;
    selectedWorldObject.userData.worldObjectName = selectedWorldObject.name;
    updateWorldEditorList();
    syncWorldEditorProperties();
    persistWorldScene();
  });
  document.querySelector('#scene-object-color').addEventListener('input', event => {
    if (!selectedWorldObject) return;
    const color = event.target.value;
    selectedWorldObject.userData.worldObjectColor = color;
    selectedWorldObject.traverse(child => {
      if (child.isMesh && child.material && child.material.color && !child.material.userData.keepEditorTint) {
        child.material.color.set(color);
      }
    });
    persistWorldScene();
  });
  document.querySelector('#scene-object-collidable').addEventListener('change', event => {
    if (!selectedWorldObject) return;
    selectedWorldObject.userData.collidable = event.target.checked;
    persistWorldScene();
  });
  document.querySelector('#scene-duplicate').addEventListener('click', duplicateWorldSceneObject);
  document.querySelector('#scene-delete').addEventListener('click', deleteWorldSceneObject);
  document.querySelector('#scene-save').addEventListener('click', () => {
    if (persistWorldScene()) document.querySelector('#world-status').textContent = 'Escena 3D guardada en este navegador.';
  });
  document.querySelector('#scene-export').addEventListener('click', exportWorldScene);
  document.querySelector('#scene-import-button').addEventListener('click', () => document.querySelector('#scene-import-file').click());
  document.querySelector('#scene-import-file').addEventListener('change', async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      loadWorldSceneData(JSON.parse(await file.text()));
      selectWorldObject(null);
      const status = document.querySelector('#scene-save-status');
      status.textContent = 'Importados ' + editableSceneRoot.children.length + ' objetos desde ' + file.name + '.';
    } catch (error) {
      document.querySelector('#scene-save-status').textContent = 'No se pudo importar: ' + (error?.message || String(error));
    } finally {
      event.target.value = '';
    }
  });
  restoreWorldScene();
  updateWorldEditorList();
  syncWorldEditorProperties();
}

function clearInputs() {
  Object.keys(keyState).forEach(key => { keyState[key] = false; });
  Object.keys(touchState).forEach(key => { touchState[key] = false; });
  lookPointer = null;
}


async function start() {
  try {
    const response = await fetch('/data/campus.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('No se pudo cargar public/data/campus.json (' + response.status + ').');
    const publishedCampusData = await response.json();
    campusData = readCampusPreview(publishedCampusData);
    if (!Array.isArray(campusData.elements) || !Array.isArray(campusData.infrastructure)) {
      throw new Error('El inventario del campus no contiene elements e infrastructure.');
    }
    buildWorld(campusData);
    installWorldEditor();
    installControls();
    updateCamera(0.016);
    setNightMode(false);
    document.querySelector('#world-loading').hidden = true;
    document.querySelector('#network-status').textContent = 'Modo local · multiplayer pendiente';
    document.querySelector('#world-status').textContent = 'Día · mundo 3D cargado';
    animate();
  } catch (error) {
    console.error('[SENATI Mundo 3D]', error);
    const panel = document.querySelector('#world-error');
    panel.hidden = false;
    panel.textContent = 'No se pudo iniciar el mundo 3D.\n' + (error?.stack || error?.message || String(error));
    document.querySelector('#world-loading').hidden = true;
  }
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = innerWidth < 850 ? 76 : 68;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 850 ? 1.25 : 1.75));
  renderer.setSize(innerWidth, innerHeight);
});

if (innerWidth < 850) camera.fov = 76;
camera.updateProjectionMatrix();
start();
