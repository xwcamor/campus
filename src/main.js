import { readCampusPreview } from './campus-preview.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './style.css';
import { createCroquisEditor } from './croquis-editor.js';

// Diagnóstico visible: si una excepción impide construir o dibujar el campus,
// el usuario verá el error en la propia página en vez de un lienzo vacío.
function showCampusRuntimeError(reason){
  const message=reason instanceof Error ? (reason.stack || reason.message) : String(reason);
  console.error('[SENATI Campus 3D]',reason);
  let panel=document.querySelector('#campus-runtime-error');
  if(!panel){
    panel=document.createElement('pre');
    panel.id='campus-runtime-error';
    panel.style.cssText='position:fixed;z-index:9999;left:12px;right:12px;bottom:12px;max-height:38vh;overflow:auto;margin:0;padding:12px 14px;border:2px solid #b42318;border-radius:10px;background:#fff1f0;color:#7a271a;font:12px/1.45 ui-monospace,monospace;white-space:pre-wrap;box-shadow:0 8px 30px #0004';
    document.body.appendChild(panel);
  }
  panel.textContent='ERROR DE CAMPUS 3D\n'+message;
}
window.addEventListener('error',event=>showCampusRuntimeError(event.error || event.message || 'Error JavaScript sin detalle'));
window.addEventListener('unhandledrejection',event=>showCampusRuntimeError(event.reason || 'Promesa rechazada sin detalle'));

const VIEW = { w: 2048, h: 1462, scale: 0.05, cx: 1024, cy: 731 };
const world = (x, y) => ({ x: (x - VIEW.cx) * VIEW.scale, z: (y - VIEW.cy) * VIEW.scale });
const scene = new THREE.Scene();
const dayColor = new THREE.Color(0xdbe5ec), nightColor = new THREE.Color(0x101c2c);
scene.background = dayColor.clone();
scene.fog = new THREE.Fog(0xdbe5ec, 220, 420);
const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 500);
const DEFAULT_CAMERA_UP = new THREE.Vector3(0, 1, 0);
camera.position.set(innerWidth < 900 ? 68 : 76, innerWidth < 900 ? 88 : 96, innerWidth < 900 ? 82 : 88);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 900 ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.querySelector('#scene').appendChild(renderer.domElement);

if (innerWidth < 900) camera.fov = 66;
camera.updateProjectionMatrix();
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.target.set(0, 0, 0);
orbit.maxPolarAngle = Math.PI * 0.49;
orbit.minDistance = 12;
orbit.maxDistance = 220;
const hemi = new THREE.HemisphereLight(0xffffff, 0x7e8b79, 2.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2dc, 2.5);
sun.position.set(-65, 100, -40); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -100; sun.shadow.camera.right = 100;
sun.shadow.camera.top = 100; sun.shadow.camera.bottom = -100;
scene.add(sun);

const campus = new THREE.Group(); scene.add(campus);
const pickables = [], labels = [], roadLabels = [], layerGroups = {
  buildings:new THREE.Group(),green:new THREE.Group(),sports:new THREE.Group(),courtyards:new THREE.Group(),
  roadsExterior:new THREE.Group(),roadsInterior:new THREE.Group(),sidewalks:new THREE.Group(),perimeter:new THREE.Group(),details:new THREE.Group()
};
Object.values(layerGroups).forEach(g => campus.add(g));
const mats = {
  tor: new THREE.MeshStandardMaterial({ color: 0x596f85, roughness: 0.68 }),
  pir: new THREE.MeshStandardMaterial({ color: 0x315f9d, roughness: 0.35, metalness: 0.12 }),
  aul: new THREE.MeshStandardMaterial({ color: 0xc9b99e, roughness: 0.85 }),
  pab: new THREE.MeshStandardMaterial({ color: 0xb9ad9b, roughness: 0.82 }),
  edi: new THREE.MeshStandardMaterial({ color: 0xc8c0b4, roughness: 0.82 }),
  est: new THREE.MeshStandardMaterial({ color: 0x82909b, roughness: 0.8 }),
  cir: new THREE.MeshStandardMaterial({ color: 0x477eaa, roughness: 0.75 })
};
const matGreen = new THREE.MeshStandardMaterial({ color: 0x70a66b, roughness: 1 });
const matTreeCanopy = new THREE.MeshStandardMaterial({ color: 0x3d813d, roughness: 1 });
const matTreeTrunk = new THREE.MeshStandardMaterial({ color: 0x755039, roughness: 1 });
const treeTrunkGeometry = new THREE.CylinderGeometry(0.055, 0.085, 0.52, 7);
const treeCrownGeometry = new THREE.SphereGeometry(1, 10, 8);
const matTurf = new THREE.MeshStandardMaterial({ color: 0x318d4f, roughness: 1 });
const matCourt = new THREE.MeshStandardMaterial({ color: 0x969d9f, roughness: 0.96 });
const matPaving = new THREE.MeshStandardMaterial({ color: 0xe7d5b3, roughness: 0.96 });
const matCampusGround = new THREE.MeshStandardMaterial({ color: 0xe7d5b3, roughness: 1 });
const matSidewalkExterior = new THREE.MeshStandardMaterial({ color: 0xf2b51f, roughness: 0.96 });
const matStone = new THREE.MeshStandardMaterial({ color: 0x76756f, roughness: 0.98 });
const matFence = new THREE.LineBasicMaterial({ color: 0x252c31, transparent: true, opacity: 0.96 });
const matFencePost = new THREE.MeshStandardMaterial({ color: 0x2b353a, metalness: 0.55, roughness: 0.56 });
const matTowerFin = new THREE.MeshStandardMaterial({ color: 0x264b67, roughness: 0.42, metalness: 0.18 });
const matRoad = new THREE.MeshStandardMaterial({ color: 0x686f75, roughness: 1 });
const matPabloOlavide = new THREE.MeshStandardMaterial({ color: 0x686f75, roughness: 1 });
const matLaneLine = new THREE.MeshStandardMaterial({ color: 0xe7e5dd, roughness: 0.9 });
const matRoof = new THREE.MeshStandardMaterial({ color: 0xe1ded5, roughness: 0.82 });
const matGlass = new THREE.MeshStandardMaterial({ color: 0x68aec8, roughness: 0.22, metalness: 0.22, transparent: true, opacity: 0.86, side: THREE.DoubleSide });
const matWindow = new THREE.MeshStandardMaterial({ color: 0x315d78, roughness: 0.28, metalness: 0.22 });
const matFrame = new THREE.MeshStandardMaterial({ color: 0xe4e8e9, roughness: 0.7 });
const matBase = new THREE.MeshStandardMaterial({ color: 0x8c969c, roughness: 0.9 });
const matRoofBlue = new THREE.MeshStandardMaterial({ color: 0x285d91, roughness: 0.68 });
const matRoofDark = new THREE.MeshStandardMaterial({ color: 0x354b5a, roughness: 0.72 });
const matSolar = new THREE.MeshStandardMaterial({ color: 0x173f70, roughness: 0.28, metalness: 0.32 });
const matTrimBlue = new THREE.MeshStandardMaterial({ color: 0x1b5c91, roughness: 0.55 });
const matSenatiBlue = new THREE.MeshStandardMaterial({ color: 0x07539a, roughness: 0.82 });
const matConcrete = new THREE.MeshStandardMaterial({ color: 0xb8b9b3, roughness: 0.95 });

// El terreno coincide exactamente con el lienzo del croquis; fuera de él se usa el fondo de escena.
const ground = new THREE.Mesh(new THREE.PlaneGeometry(VIEW.w*VIEW.scale, VIEW.h*VIEW.scale), new THREE.MeshBasicMaterial({ color: 0xdbe5ec, fog: false }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.22; ground.receiveShadow = true; scene.add(ground);
const satPlane = new THREE.Mesh(new THREE.PlaneGeometry(VIEW.w*VIEW.scale, VIEW.h*VIEW.scale), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false }));
satPlane.rotation.x = -Math.PI / 2; satPlane.position.y = -0.12; satPlane.visible = false; scene.add(satPlane);
const mapLoader=new THREE.TextureLoader();
let campusMapReady=false;
function applyCampusMap(tex){
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=renderer.capabilities.getMaxAnisotropy();
  satPlane.material.map=tex;
  satPlane.material.needsUpdate=true;
  campusMapReady=true;
  satPlane.visible=document.querySelector('#sat')?.checked ?? false;
}
mapLoader.load('/data/croquis-v2.webp',applyCampusMap,undefined,()=>{
  // Nunca sustituir el croquis vigente por la antigua imagen satelital:
  // ambos mapas tienen distribuciones distintas y desalinean el modelo 3D.
  campusMapReady=false;
  satPlane.visible=false;
  console.error('Falta /data/croquis-v2.webp: agrega el croquis v2 en public/data/. No se cargará el mapa satelital antiguo.');
});

function shapePolygon(points) {
  const s = new THREE.Shape();
  points.forEach(([sx, sy], i) => { const p = world(sx, sy); if (!i) s.moveTo(p.x, -p.z); else s.lineTo(p.x, -p.z); });
  s.closePath(); return s;
}
function extrudedShape(shape, height, material, group, element, center) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 4 });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = 0; mesh.castShadow = height > 0.4; mesh.receiveShadow = true;
  if (element) { mesh.userData.element = element; pickables.push(mesh); }
  group.add(mesh); return mesh;
}
function rectShape(x, y, w, h) { return shapePolygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]]); }
function heightFor(el) {
  if (el.category === 'car') return 0.85;
  if (el.category === 'access') return 2.2;
  if (el.category === 'tor') return 27;
  if (el.id === 'PIR-01') return 23;
  if (el.category === 'pab') return 5.8;
  if (el.category === 'aul') return 3.4;
  if (el.category === 'dep' || el.category === 'ver' || el.category === 'pat') return 0.12;
  if (el.category === 'com') return 1.65;
  if (['SUR-01','AUT-01','NAV-01','SOL-02'].includes(el.id)) return 5.2;
  return 4.4;
}
function addFacadeDetails(el, shape, height, group) {
  // Detalle procedural ligero: zócalo, bandas de nivel y ventanas en fachadas rectangulares.
  if (height < 2 || el.category === 'ver' || el.category === 'dep') return;
  const raw = shape.getPoints(4);
  const xs = raw.map(p=>p.x), zs = raw.map(p=>-p.y);
  const minX=Math.min(...xs), maxX=Math.max(...xs), minZ=Math.min(...zs), maxZ=Math.max(...zs);
  const w=maxX-minX, d=maxZ-minZ;
  if (w < 1.1 || d < 1.1) return;
  const floors = el.category === 'tor' ? 10 : (height > 5 ? 2 : 1);
  const floorH=height/floors;
  const base=new THREE.Mesh(new THREE.BoxGeometry(w+0.06,0.22,d+0.06),matBase);
  base.position.set((minX+maxX)/2,0.13,(minZ+maxZ)/2); group.add(base);
  for(let f=0;f<floors;f++){
    const y=f*floorH+floorH*0.55;
    const count=Math.max(2,Math.min(12,Math.floor(w/1.15)));
    for(let i=0;i<count;i++){
      const x=minX+(i+0.5)*w/count;
      for(const z of [minZ-0.035,maxZ+0.035]){
        const win=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.28,w/count*.52),Math.min(1.05,floorH*.43),.055),matWindow);
        win.position.set(x,y,z); group.add(win);
      }
    }
    const sideCount=Math.max(2,Math.min(8,Math.floor(d/1.5)));
    for(let i=0;i<sideCount;i++){
      const z=minZ+(i+0.5)*d/sideCount;
      for(const x of [minX-0.035,maxX+0.035]){
        const win=new THREE.Mesh(new THREE.BoxGeometry(.055,Math.min(1.05,floorH*.43),Math.max(.28,d/sideCount*.5)),matWindow);
        win.position.set(x,y,z); group.add(win);
      }
    }
  }
  // Cornisa discreta para separar visualmente los niveles.
  if(floors>1){
    for(let f=1;f<floors;f++){
      const band=new THREE.Mesh(new THREE.BoxGeometry(w+.12,.09,d+.12),matFrame);
      band.position.set((minX+maxX)/2,f*floorH,(minZ+maxZ)/2); group.add(band);
    }
  }
  if(el.category==='tor'){
    // Torres de 10 niveles: montantes verticales azul oscuro y zócalo acristalado.
    const finCount=Math.max(3,Math.min(6,Math.floor(w/1.1)));
    for(let i=0;i<finCount;i++){
      const x=minX+(i+.5)*w/finCount;
      for(const z of [minZ-.09,maxZ+.09]){
    const fin=new THREE.Mesh(new THREE.BoxGeometry(.10,height+.16,.12),matTowerFin);
        fin.position.set(x,height/2,z); fin.castShadow=true; group.add(fin);
      }
    }
    for(const x of [minX-.09,maxX+.09]){
      const fin=new THREE.Mesh(new THREE.BoxGeometry(.12,height+.16,.12),matTowerFin);
      fin.position.set(x,height/2,(minZ+maxZ)/2); fin.castShadow=true; group.add(fin);
    }
    const lobby=new THREE.Mesh(new THREE.BoxGeometry(w*.72,1.75,.075),matGlass);
    lobby.position.set((minX+maxX)/2,1.15,maxZ+.13); group.add(lobby);
  }
}
function addRoofEquipment(el, shape, height, group) {
  const pts=shape.getPoints(4), xs=pts.map(p=>p.x), zs=pts.map(p=>-p.y);
  const minX=Math.min(...xs), maxX=Math.max(...xs), minZ=Math.min(...zs), maxZ=Math.max(...zs);
  const w=maxX-minX, d=maxZ-minZ, cx=(minX+maxX)/2, cz=(minZ+maxZ)/2;
  if(w<2 || d<2) return;
  // Roof coping and parapet: lightweight architectural details, kept within each footprint.
  const coping=new THREE.Mesh(new THREE.BoxGeometry(w+.18,.12,d+.18),el.category==='tor'?matTrimBlue:matRoofDark);
  coping.position.set(cx,height+.13,cz); coping.castShadow=true; group.add(coping);
  if(el.category==='tor' || ['SUR-01','AUT-01','NAV-01','SOL-02'].includes(el.id)) {
    const count=Math.max(2,Math.min(8,Math.floor(w/2.7)));
    for(let i=0;i<count;i++){
      const x=minX+(i+.5)*w/count;
      const unit=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.65,w/count*.62),.34,Math.min(1.15,d*.22)),matRoofDark);
      unit.position.set(x,height+.36,cz); unit.castShadow=true; group.add(unit);
    }
  }
  if(['SOL-02','SUR-03'].includes(el.id)) {
    const rows=2, cols=Math.max(3,Math.min(9,Math.floor(w/2.1)));
    for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
      const panel=new THREE.Mesh(new THREE.BoxGeometry(w/cols*.76,.09,d/rows*.62),matSolar);
      panel.position.set(minX+(c+.5)*w/cols,height+.48,minZ+(r+.5)*d/rows);
      panel.rotation.x=-.12; panel.castShadow=true; group.add(panel);
    }
  }
  if(el.category==='tor') {
    const cap=new THREE.Mesh(new THREE.BoxGeometry(w*.72,.22,d*.72),matTrimBlue);
    cap.position.set(cx,height+.31,cz); group.add(cap);
  }
}
function addEntranceDetails(el, group) {
  if(!el.svgBounds || !['ING-01','INF-01','PIR-01'].includes(el.id)) return;
  const p=world(el.svgBounds.centerX,el.svgBounds.centerY);
  if(el.id==='ING-01') {
    const beam=new THREE.Mesh(new THREE.BoxGeometry(2.8,.28,.42),matTrimBlue); beam.position.set(p.x,2.65,p.z); group.add(beam);
    for(const dx of [-1.25,1.25]) { const post=new THREE.Mesh(new THREE.BoxGeometry(.22,2.7,.28),matTrimBlue); post.position.set(p.x+dx,1.35,p.z); group.add(post); }
  } else if(el.id==='PIR-01') {
    const stairMat=matConcrete;
    for(let i=0;i<4;i++) { const step=new THREE.Mesh(new THREE.BoxGeometry(2.5-i*.32,.16,.55),stairMat); step.position.set(p.x, .08+i*.16, p.z+1.7+i*.38); group.add(step); }
  }
}

function addFoodStallDetails(el, group) {
  if (el.id !== 'COM-01') return;
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1769b0, roughness: 0.62 });
  const counterMat = new THREE.MeshStandardMaterial({ color: 0xe8e5dc, roughness: 0.82 });
  const signMat = new THREE.MeshStandardMaterial({ color: 0xf4f5f2, roughness: 0.7 });
  for (const s of (el.shape || []).filter(v => v[0] === 'r')) {
    const x=Number(s[1]), y=Number(s[2]), w=Number(s[3]), d=Number(s[4]);
    const a=world(x,y), b=world(x+w,y+d);
    const cx=(a.x+b.x)/2, cz=(a.z+b.z)/2, ww=Math.abs(b.x-a.x), dd=Math.abs(b.z-a.z);
    // Cubierta ligera azul y mostrador frontal: tres puestos independientes.
    const canopy=new THREE.Mesh(new THREE.BoxGeometry(ww+.18,.13,dd+.18),canopyMat);
    canopy.position.set(cx,1.78,cz); canopy.castShadow=true; group.add(canopy);
    const fascia=new THREE.Mesh(new THREE.BoxGeometry(ww*.82,.34,.08),signMat);
    fascia.position.set(cx,1.48,cz-dd*.46); group.add(fascia);
    const counter=new THREE.Mesh(new THREE.BoxGeometry(ww*.88,.12,.34),counterMat);
    counter.position.set(cx,1.02,cz-dd*.48); group.add(counter);
    for (const dx of [-ww*.43,ww*.43]) {
      const post=new THREE.Mesh(new THREE.BoxGeometry(.075,1.72,.075),canopyMat);
      post.position.set(cx+dx,.86,cz-dd*.43); group.add(post);
    }
  }
}

function addTriangleSurface(points, material, group, name='') {
  const verts=[];
  for(let i=1;i<points.length-1;i++) verts.push(...points[0],...points[i],...points[i+1]);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,material); mesh.castShadow=true; mesh.receiveShadow=true;
  if(name) mesh.name=name;
  group.add(mesh); return mesh;
}
function addBeamBetween(a,b,radius,material,group) {
  const A=new THREE.Vector3(...a), B=new THREE.Vector3(...b), delta=B.clone().sub(A);
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,delta.length(),7),material);
  mesh.position.copy(A).add(B).multiplyScalar(.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
  mesh.castShadow=true; group.add(mesh); return mesh;
}
function addPyramidBuilding(el,group) {
  // Volumen arquitectónico de la Pirámide: basamento, frente acristalado triangular,
  // dos faldones inclinados, costados sólidos y coronación escalonada.
  const shape=(el.shape||[]).find(v=>v[0]==='r' && v.length>=5);
  const x=Number(shape?.[1]??150), y=Number(shape?.[2]??500), w=Number(shape?.[3]??78), d=Number(shape?.[4]??46);
  const nw=world(x,y), ne=world(x+w,y), sw=world(x,y+d);
  const x0=nw.x,x1=ne.x,z0=nw.z,z1=sw.z,cx=(x0+x1)/2,width=x1-x0,depth=z1-z0;
  const podiumH=2.25, eaveY=11.2, ridgeY=23.0, frontRidgeZ=z1+1.55;
  const concrete=new THREE.MeshStandardMaterial({color:0xbfc4c5,roughness:.84,metalness:.04,side:THREE.DoubleSide});
  const sideConcrete=new THREE.MeshStandardMaterial({color:0x7e8991,roughness:.86,side:THREE.DoubleSide});
  const roofBlue=new THREE.MeshStandardMaterial({color:0x315c81,roughness:.58,metalness:.18,side:THREE.DoubleSide});
  const roofLight=new THREE.MeshStandardMaterial({color:0x66849a,roughness:.64,metalness:.14,side:THREE.DoubleSide});
  const glass=new THREE.MeshStandardMaterial({color:0x428db5,roughness:.16,metalness:.3,transparent:true,opacity:.88,side:THREE.DoubleSide});
  const darkGlass=new THREE.MeshStandardMaterial({color:0x183b55,roughness:.22,metalness:.24,side:THREE.DoubleSide});
  const trim=new THREE.MeshStandardMaterial({color:0x1d527d,roughness:.42,metalness:.22});
  const whiteFrame=new THREE.MeshStandardMaterial({color:0xe5ebed,roughness:.6,metalness:.08});

  const podium=new THREE.Mesh(new THREE.BoxGeometry(width+.5,podiumH,depth+.5),concrete);
  podium.position.set(cx,podiumH/2,(z0+z1)/2);podium.castShadow=true;podium.receiveShadow=true;
  podium.userData.element=el;pickables.push(podium);group.add(podium);

  // Cuerpos laterales: los muros llegan al alero, mientras la cubierta sube a una cumbrera central.
  addTriangleSurface([[x0,podiumH,z0],[x0,podiumH,z1],[x0,eaveY,z1],[x0,eaveY,z0]],sideConcrete,group,'Pirámide · lateral oeste');
  addTriangleSurface([[x1,podiumH,z0],[x1,podiumH,z1],[x1,eaveY,z1],[x1,eaveY,z0]],sideConcrete,group,'Pirámide · lateral este');
  addTriangleSurface([[x0,podiumH,z0],[x1,podiumH,z0],[x1,eaveY,z0],[cx,ridgeY,z0],[x0,eaveY,z0]],concrete,group,'Pirámide · testero posterior');

  // El frente sur es un gran paño de vidrio triangular, visible desde el patio.
  addTriangleSurface([[x0,podiumH,z1],[x1,podiumH,z1],[cx,ridgeY,frontRidgeZ]],glass,group,'Pirámide · frente acristalado inclinado');
  // Vestíbulo de doble altura y zócalo con paños de vidrio más oscuros.
  const lobby=new THREE.Mesh(new THREE.BoxGeometry(width*.84,2.05,.12),darkGlass);
  lobby.position.set(cx,1.18,z1+.285);group.add(lobby);
  const sill=new THREE.Mesh(new THREE.BoxGeometry(width+.28,.18,.24),trim);
  sill.position.set(cx,podiumH+.03,z1+.12);group.add(sill);

  // Dos planos inclinados de cubierta a dos aguas, con nervios longitudinales.
  addTriangleSurface([[x0,eaveY,z0],[cx,ridgeY,z0],[cx,ridgeY,frontRidgeZ],[x0,eaveY,z1]],roofBlue,group,'Pirámide · faldón oeste');
  addTriangleSurface([[cx,ridgeY,z0],[x1,eaveY,z0],[x1,eaveY,z1],[cx,ridgeY,frontRidgeZ]],roofLight,group,'Pirámide · faldón este');
  const ribCount=7;
  for(let i=0;i<=ribCount;i++){
    const t=i/ribCount,xx=x0+(cx-x0)*t;
    addBeamBetween([xx,eaveY,z0-.02],[xx,ridgeY,z0-.02],.045,trim,group);
    addBeamBetween([xx,eaveY,z1+.02],[xx,ridgeY,z1+.02],.045,trim,group);
    const xr=cx+(x1-cx)*t;
    addBeamBetween([xr,ridgeY,z0-.02],[xr,eaveY,z0-.02],.045,trim,group);
    addBeamBetween([xr,ridgeY,z1+.02],[xr,eaveY,z1+.02],.045,trim,group);
  }
    const ridge=new THREE.Mesh(new THREE.BoxGeometry(.28,.22,depth+.42),trim);
  ridge.position.set(cx,ridgeY,z0+depth/2);ridge.castShadow=true;group.add(ridge);
  // Banda de ventanas bajo la cubierta, con ocho divisiones de lectura vertical.
  const floorCount=8, floorH=(eaveY-podiumH)/floorCount;
  for(let f=0;f<floorCount;f++){
    const yy=podiumH+(f+.5)*floorH;
    const t=(yy-podiumH)/(ridgeY-podiumH),rowWidth=width*(1-t)*.86;
    const frontZ=z1+1.55*t;
    const panel=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.18,rowWidth),Math.min(1.02,floorH*.58),.10),f%2?darkGlass:glass);
    panel.position.set(cx,yy,frontZ+.13);group.add(panel);
    const bandT=(podiumH+(f+1)*floorH-podiumH)/(ridgeY-podiumH),bandWidth=width*(1-bandT)*.94;
    const band=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.18,bandWidth),.085,.15),whiteFrame);
    band.position.set(cx,podiumH+(f+1)*floorH,z1+1.55*bandT+.12);group.add(band);
  }
  const mullions=Math.max(8,Math.floor(width/.72));
  for(let i=0;i<=mullions;i++){
    const xx=x0+i*width/mullions;
    const t=Math.abs(xx-cx)/(width/2),topX=cx+(xx-cx)*.04,topZ=frontRidgeZ;
    addBeamBetween([xx,podiumH+.12,z1+.25],[topX,ridgeY-.2,topZ],.035,trim,group);
  }
  // Acceso frontal y escalinata ancha de concreto.
  const door=new THREE.Mesh(new THREE.BoxGeometry(width*.18,1.9,.14),glass);
  door.position.set(cx,1.15,z1+.36);group.add(door);
  for(let i=0;i<6;i++){
    const step=new THREE.Mesh(new THREE.BoxGeometry(width*.68-i*.25,.16,.34),concrete);
    step.position.set(cx,.08+i*.16,z1+.53+i*.31);step.receiveShadow=true;group.add(step);
  }
  // Coronación escalonada y letrero institucional.
  const cap1=new THREE.Mesh(new THREE.BoxGeometry(width*.54,.48,depth*.38),sideConcrete);
  cap1.position.set(cx,ridgeY+.22,z0+depth*.45);cap1.castShadow=true;group.add(cap1);
  const cap2=new THREE.Mesh(new THREE.BoxGeometry(width*.34,.46,depth*.24),trim);
  cap2.position.set(cx,ridgeY+.67,z0+depth*.45);cap2.castShadow=true;group.add(cap2);
  // Aletas verticales laterales y zócalo de piedra para dar profundidad al volumen.
  for(let side=0;side<2;side++){
    const xx=side?x1+.055:x0-.055;
    for(let i=0;i<6;i++){
      const zz=z0+.55+i*(depth-.9)/5;
      const fin=new THREE.Mesh(new THREE.BoxGeometry(.16,eaveY-podiumH,.20),trim);
      fin.position.set(xx,(eaveY+podiumH)/2,zz);fin.castShadow=true;group.add(fin);
    }
  }
  // Travesaños visibles del gran paño triangular: lectura de módulos acristalados.
  for(let row=1;row<=5;row++){
    const t=row/6,yy=podiumH+(ridgeY-podiumH)*t;
    const half=width*.5*(1-t)*.94;
    const bar=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.3,half*2),.095,.13),whiteFrame);
    bar.position.set(cx,yy,z1+1.55*t+.18);group.add(bar);
  }
  // Marquesina ligera sobre el acceso y barandas de la escalinata principal.
  const canopy=new THREE.Mesh(new THREE.BoxGeometry(width*.42,.16,1.15),trim);
  canopy.position.set(cx,3.05,z1+.62);canopy.castShadow=true;group.add(canopy);
  for(const side of [-1,1]){
    const railX=cx+side*width*.36;
    addBeamBetween([railX,.42,z1+.48],[railX,1.42,z1+2.15],.055,whiteFrame,group);
    for(let k=0;k<5;k++){
      const zz=z1+.62+k*.34;
      const post=new THREE.Mesh(new THREE.BoxGeometry(.055,.55,.055),whiteFrame);
      post.position.set(railX,.72,zz);group.add(post);
    }
  }
  // Remate lineal de la cumbrera y paneles de fachada lateral.
  const sideBand=new THREE.Mesh(new THREE.BoxGeometry(.12,.32,depth*.92),whiteFrame);
  sideBand.position.set(x0-.11,3.05,z0+depth/2);group.add(sideBand);
  const sideBand2=sideBand.clone();sideBand2.position.x=x1+.11;group.add(sideBand2);
  const sign=makeLabel('SENATI');sign.scale.set(2.2,.7,1);sign.position.set(cx,eaveY+2.8,z1+.31);group.add(sign);
  el._modelHeight=ridgeY+1.2;
}

function addTowerConnections() {
  // Los tres edificios del Centro Tecnológico están conectados por pasarelas/puentes.
  // Se crean conectores cortos siguiendo la separación real entre las huellas del croquis.
  const pairs=[['TOR-01','TOR-02'],['TOR-02','TOR-03']];
  const glassBridge=new THREE.MeshStandardMaterial({color:0x78b6cf,roughness:.22,metalness:.22,transparent:true,opacity:.52});
  const frame=new THREE.MeshStandardMaterial({color:0x294d68,roughness:.42,metalness:.28});
  for(const [idA,idB] of pairs){
    const a=data.elements.find(e=>e.id===idA),b=data.elements.find(e=>e.id===idB);
    if(!a?.svgBounds||!b?.svgBounds)continue;
    const x=(a.svgBounds.centerX+b.svgBounds.centerX)/2;
    const edgeA=a.svgBounds.y+a.svgBounds.height,edgeB=b.svgBounds.y;
    const midY=(edgeA+edgeB)/2,p=world(x,midY);
    for(const level of [12.8,20.0]){
      const deck=new THREE.Mesh(new THREE.BoxGeometry(4.15,1.0,1.05),glassBridge);
      deck.position.set(p.x,level,p.z);deck.castShadow=true;deck.receiveShadow=true;layerGroups.buildings.add(deck);
      for(const dx of [-2.02,2.02]){
        const rail=new THREE.Mesh(new THREE.BoxGeometry(.10,.72,1.0),frame);
        rail.position.set(p.x+dx,level+.64,p.z);layerGroups.buildings.add(rail);
      }
      const roof=new THREE.Mesh(new THREE.BoxGeometry(4.3,.13,1.17),frame);
      roof.position.set(p.x,level+1.18,p.z);layerGroups.buildings.add(roof);
    }
  }
}

function orientationYaw(direction='west'){
  return ({west:0,east:Math.PI,north:-Math.PI/2,south:Math.PI/2})[direction]??0;
}
function editorElementBounds(el){
  if(el.svgBounds)return el.svgBounds;
  const shape=(el.shape||[]).find(s=>s[0]==='r');
  if(!shape)return null;
  return {x:Number(shape[1]),y:Number(shape[2]),width:Number(shape[3]),height:Number(shape[4]),centerX:Number(shape[1])+Number(shape[3])/2,centerY:Number(shape[2])+Number(shape[4])/2};
}
function addEditorCarElement(el){
  const b=editorElementBounds(el);if(!b)return;
  const p=world(b.centerX,b.centerY),mapW=Math.max(.6,b.width*VIEW.scale),mapH=Math.max(.45,b.height*VIEW.scale);
  const length=Math.max(.85,Math.max(mapW,mapH)),width=Math.max(.5,Math.min(mapW,mapH));
  const vehicle=new THREE.Group();vehicle.name=el.name||el.id;
  vehicle.position.set(p.x,0,p.z);vehicle.rotation.y=orientationYaw(el.orientation||'west');
  const paint=new THREE.MeshStandardMaterial({color:0x315f85,roughness:.55,metalness:.16});
  const glass=new THREE.MeshStandardMaterial({color:0x9dd1e6,roughness:.18,metalness:.15,transparent:true,opacity:.84});
  const rubber=new THREE.MeshStandardMaterial({color:0x15191d,roughness:.92});
  const lampFront=new THREE.MeshStandardMaterial({color:0xffefbd,emissive:0x51411c});
  const lampRear=new THREE.MeshStandardMaterial({color:0xd52d36,emissive:0x3b0509});
  const body=new THREE.Mesh(new THREE.BoxGeometry(length,.48,width*.94),paint);
  body.position.y=.48;body.castShadow=true;body.receiveShadow=true;body.userData.element=el;pickables.push(body);vehicle.add(body);
  const cabin=new THREE.Mesh(new THREE.BoxGeometry(length*.43,.38,width*.78),glass);
  cabin.position.set(-length*.04,.88,0);vehicle.add(cabin);
  const hood=new THREE.Mesh(new THREE.BoxGeometry(length*.22,.15,width*.9),paint);
  hood.position.set(-length*.34,.78,0);vehicle.add(hood);
  for(const side of [-1,1]){
    const front=new THREE.Mesh(new THREE.BoxGeometry(.045,.11,.16),lampFront);
    front.position.set(-length*.48,.55,side*width*.31);vehicle.add(front);
    const rear=new THREE.Mesh(new THREE.BoxGeometry(.045,.11,.16),lampRear);
    rear.position.set(length*.48,.55,side*width*.31);vehicle.add(rear);
    for(const x of [-length*.30,length*.30]){
      const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,.12,12),rubber);
      wheel.rotation.x=Math.PI/2;wheel.position.set(x,.23,side*width*.48);vehicle.add(wheel);
    }
  }
  layerGroups.roadsInterior.add(vehicle);
}
function addEditorDoorElement(el){
  const b=editorElementBounds(el);if(!b)return;
  const p=world(b.centerX,b.centerY),mapW=Math.max(.42,b.width*VIEW.scale),mapH=Math.max(.42,b.height*VIEW.scale);
  const length=Math.max(.75,Math.max(mapW,mapH));
  const door=new THREE.Group();door.name=el.name||el.id;
  door.position.set(p.x,0,p.z);door.rotation.y=orientationYaw(el.orientation||'west');
  const blue=new THREE.MeshStandardMaterial({color:0x07539a,roughness:.56,metalness:.12});
  const dark=new THREE.MeshStandardMaterial({color:0x173b5d,roughness:.56});
  const glass=new THREE.MeshStandardMaterial({color:0x95cce3,transparent:true,opacity:.6});
  const leaf=new THREE.Mesh(new THREE.BoxGeometry(length,2.12,.12),blue);
  leaf.position.y=1.06;leaf.castShadow=true;leaf.userData.element=el;pickables.push(leaf);door.add(leaf);
  for(const x of [-length/2,length/2]){
    const post=new THREE.Mesh(new THREE.BoxGeometry(.10,2.28,.18),dark);
    post.position.set(x,1.14,0);door.add(post);
  }
  const header=new THREE.Mesh(new THREE.BoxGeometry(length+.16,.12,.2),dark);
  header.position.y=2.28;door.add(header);
  const windowPane=new THREE.Mesh(new THREE.BoxGeometry(length*.38,.55,.025),glass);
  windowPane.position.set(0,1.48,-.073);door.add(windowPane);
  layerGroups.buildings.add(door);
}

function addElement(el) {
  if (el.id === 'COM-02' || el.id === 'MON-01' || el.category === 'lamp') return; // Marcador del croquis; no es geometría del mundo 3D. // sub-área dentro de IND-01 / punto ornamental
  if(el.category==='car'){addEditorCarElement(el);return;}
  if(el.category==='access'){addEditorDoorElement(el);return;}
  const isTree = el.category === 'tree';
  const isGreen = el.category === 'ver' || isTree;
  const isSports = el.category === 'dep';
  const isCourtyard = el.category === 'pat' || ['PAT-01','PAT-02'].includes(el.id);
  const isParking = el.id === 'EST-02';
  const isSoccer = el.id === 'DEP-01';
  const group = isParking ? layerGroups.roadsInterior : isCourtyard ? layerGroups.courtyards : isGreen ? layerGroups.green : isSports ? layerGroups.sports : layerGroups.buildings;
  const h = (isCourtyard || isParking) ? 0.12 : heightFor(el);
  const material = isParking ? matRoad : isCourtyard ? matPaving : isSoccer ? matTurf : isTree ? matTreeCanopy : isGreen ? matGreen : isSports ? matCourt : (mats[el.category] || mats.edi);

  if(el.id==='PIR-01'){
    addPyramidBuilding(el,group);
    const p=world(el.svgBounds.centerX,el.svgBounds.centerY);
    const tag=makeLabel('PIRÁMIDE · 8 NIVELES'); tag.position.set(p.x,25.8,p.z); tag.userData.element=el; layerGroups.details.add(tag); labels.push(tag);
    return;
  }
  const primitives = (el.shape || []).filter(s => ['r','p','c'].includes(s[0]));
  if(isTree)return; // Las copas se dibujan como instancias compartidas para mantener el rendimiento.
  if(el.id!=='COM-01'){
    for (const s of primitives) {
      let sh;
      if (s[0] === 'r') sh = rectShape(Number(s[1]), Number(s[2]), Number(s[3]), Number(s[4]));
      else if (s[0] === 'p') {
        const pts = String(s[1]).trim().split(/\s+/).map(pair => pair.split(',').map(Number));
        if (pts.length < 3) continue; sh = shapePolygon(pts);
      } else {
        const c = world(Number(s[1]), Number(s[2]));
        const geo = new THREE.CylinderGeometry(Math.max(0.25, Number(s[3]) * VIEW.scale), Math.max(0.25, Number(s[3]) * VIEW.scale), isGreen ? 0.2 : 1.2, 16);
        const m = new THREE.Mesh(geo, material); m.position.set(c.x, isGreen ? 0.1 : 0.6, c.z); group.add(m); if (el.category === 'cir') { m.userData.element = el; pickables.push(m); } continue;
      }
      const mesh = extrudedShape(sh, h, material, group, el);
      if (!isGreen && !isSports && !isCourtyard && h > 1.5) {
        const roofGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }); roofGeo.rotateX(-Math.PI / 2);
        const roof = new THREE.Mesh(roofGeo, el.category === 'pir' ? matGlass : matRoof); roof.position.y = h; roof.receiveShadow = true; group.add(roof);
      }
      // Fachadas en edificios de huella rectangular simple; las torres usan diez niveles.
      if (s[0] === 'r' && primitives.length === 1 && !isGreen && !isSports && !isCourtyard && h > 2.3) addFacadeDetails(el, sh, h, group);
    }
  }
  if(el.id==='COM-01') addFoodStallDetails(el,group);
  if (!isGreen && !isSports && !isCourtyard && h>2) {
    const firstShape = el.id==='SOL-02'
      ? (primitives.filter(s=>s[0]==='r').at(-1) || primitives.find(s=>s[0]==='r' || s[0]==='p'))
      : primitives.find(s=>s[0]==='r' || s[0]==='p');
    if(firstShape && el.id!=='COM-01'){
      const sh = firstShape[0]==='r' ? rectShape(Number(firstShape[1]),Number(firstShape[2]),Number(firstShape[3]),Number(firstShape[4])) : shapePolygon(String(firstShape[1]).trim().split(/\s+/).map(pair=>pair.split(',').map(Number)));
      addRoofEquipment(el,sh,h,group);
    }
    addEntranceDetails(el,group);
  }
  if (el.svgBounds && !isGreen && !isSports) {
    const p = world(el.svgBounds.centerX, el.svgBounds.centerY);
    const labelY = isCourtyard ? 1.35 : h + 1.1;
    const sprite = makeLabel(el.name); sprite.position.set(p.x, labelY, p.z); sprite.userData.element = el; layerGroups.details.add(sprite); labels.push(sprite);
  }
}

function makeLabel(text) {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  ctx.font = 'bold 28px Arial'; const width = Math.min(440, Math.ceil(ctx.measureText(text).width + 34));
  canvas.width = width; canvas.height = 58; ctx.font = 'bold 26px Arial';
  ctx.fillStyle = 'rgba(10,30,48,.86)'; ctx.beginPath(); ctx.roundRect(0,0,width,58,12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, width/2, 30, width-18);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({map:tex, depthTest:false})); sprite.scale.set(width/95,0.62,1); return sprite;
}
function addRoad(x1,y1,x2,y2,width=2.4,material=matRoad,height=0.01,group=layerGroups.roadsInterior) {
  const a=world(x1,y1), b=world(x2,y2), len=Math.hypot(b.x-a.x,b.z-a.z);
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(width,0.035,len),material);
  mesh.position.set((a.x+b.x)/2,height,(a.z+b.z)/2); mesh.rotation.y=Math.atan2(b.x-a.x,b.z-a.z); group.add(mesh);
}
function addInfrastructureArea(points,material,height=0.025,name='',group=layerGroups.sidewalks){
  if(!Array.isArray(points)||points.length<3)return null;
  const shape=shapePolygon(points);
  const geometry=new THREE.ShapeGeometry(shape);
  geometry.rotateX(-Math.PI/2);
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.y=height;mesh.receiveShadow=true;mesh.name=name;
  group.add(mesh);
  return mesh;
}
function addExteriorAsphaltRing(items=[]){
  // Los muros se dividen en tramos para dejar libres las cinco puertas moradas.
  // El contorno del área se calcula con todos los extremos, sin exigir un muro continuo por lado.
  const wallPoints=items
    .filter(feature=>feature.type==='wall'&&feature.category==='perimeter')
    .flatMap(feature=>feature.points||[]);
  if(wallPoints.length<4)return;
  const xs=wallPoints.map(point=>Number(point[0]));
  const ys=wallPoints.map(point=>Number(point[1]));
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const outer=[[0,0],[VIEW.w,0],[VIEW.w,VIEW.h],[0,VIEW.h]];
  const boundary=[[minX,minY],[maxX,minY],[maxX,maxY],[minX,maxY]];
  const toXY=([x,y])=>{const p=world(x,y);return [p.x,-p.z];};
  const shape=new THREE.Shape();
  outer.map(toXY).forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
  shape.closePath();
  const hole=new THREE.Path();
  boundary.map(toXY).forEach(([x,y],i)=>i?hole.lineTo(x,y):hole.moveTo(x,y));
  hole.closePath();
  shape.holes.push(hole);
  const geometry=new THREE.ShapeGeometry(shape);
  geometry.rotateX(-Math.PI/2);
  const surface=new THREE.Mesh(geometry,matPabloOlavide);
  surface.position.y=-0.105;surface.receiveShadow=true;surface.name='Calzada exterior continua · SENATI';
  layerGroups.roadsExterior.add(surface);
}
function addSidewalk(x1,y1,x2,y2,width=0.58) {
  const a=world(x1,y1), b=world(x2,y2), dx=b.x-a.x, dz=b.z-a.z, len=Math.hypot(dx,dz);
  if(len<0.1)return;
  const sidewalk=new THREE.Mesh(new THREE.BoxGeometry(width,0.06,len),matSidewalkExterior);
  sidewalk.name='Acera exterior · Av. Pablo de Olavide';
  sidewalk.position.set((a.x+b.x)/2,0.045,(a.z+b.z)/2);
  sidewalk.rotation.y=Math.atan2(dx,dz);
  sidewalk.receiveShadow=true;
  layerGroups.sidewalks.add(sidewalk);
}
const publishedCampusData = await (await fetch('/data/campus.json', { cache: 'no-store' })).json();
const data = readCampusPreview(publishedCampusData);
// Superficie interior beige: representa los espacios peatonales abiertos del croquis.
// Se mantiene debajo de la imagen de referencia para que la comparación no quede tapada.
addInfrastructureArea([[95,95],[1952,95],[1952,1318],[95,1318]],matCampusGround,-0.14,'Base peatonal beige · interior SENATI',layerGroups.sidewalks);
const croquisEditor = createCroquisEditor({
  root: document.querySelector('#croquis-editor'),
  initialData: data
});
document.querySelector('#edit-croquis').onclick = () => croquisEditor.open();
data.elements.forEach(addElement);
function addTreeClusters(elements){
  const trees=elements.filter(el=>el.category==='tree').flatMap(el=>(el.shape||[]).filter(shape=>shape[0]==='c'));
  if(!trees.length)return;
  const trunks=new THREE.InstancedMesh(treeTrunkGeometry,matTreeTrunk,trees.length);
  const crowns=new THREE.InstancedMesh(treeCrownGeometry,matTreeCanopy,trees.length);
  const marker=new THREE.Object3D();
  trees.forEach((shape,index)=>{
    const p=world(Number(shape[1]),Number(shape[2]));
    const radius=Math.max(.18,Number(shape[3])*VIEW.scale);
    marker.position.set(p.x,.26,p.z);marker.rotation.set(0,0,0);marker.scale.set(1,1,1);marker.updateMatrix();
    trunks.setMatrixAt(index,marker.matrix);
    marker.position.set(p.x,.72,p.z);marker.scale.set(radius,radius*.78,radius);marker.updateMatrix();
    crowns.setMatrixAt(index,marker.matrix);
  });
  trunks.instanceMatrix.needsUpdate=true;crowns.instanceMatrix.needsUpdate=true;
  trunks.castShadow=true;trunks.receiveShadow=true;crowns.castShadow=true;crowns.receiveShadow=true;
  trunks.computeBoundingSphere();crowns.computeBoundingSphere();
  trunks.name='Troncos · árboles del campus';crowns.name='Copas · árboles del campus';
  layerGroups.green.add(trunks,crowns);
}
addTreeClusters(data.elements);
addTowerConnections();
// COM-02 se identifica dentro de IND-01: no se levanta como edificio separado.
const comedor = data.elements.find(e => e.id === 'COM-02');
if (comedor?.svgBounds) {
  const p = world(comedor.svgBounds.centerX, comedor.svgBounds.centerY);
  const tag = makeLabel('COMEDOR CENTRAL · IND-01');
  tag.position.set(p.x, 6.1, p.z); layerGroups.details.add(tag); labels.push(tag);
}
// Demarcación deportiva aproximada sobre las huellas identificadas en el croquis.
const courtLineMat = new THREE.MeshStandardMaterial({ color: 0xf3f1df, roughness: 0.9 });
function groundLine(x1,y1,x2,y2,thickness=0.055,material=courtLineMat){
  const a=world(x1,y1), b=world(x2,y2), dx=b.x-a.x, dz=b.z-a.z;
  const len=Math.hypot(dx,dz);
  const m=new THREE.Mesh(new THREE.BoxGeometry(thickness,0.035,len),material);
  m.position.set((a.x+b.x)/2,0.19,(a.z+b.z)/2); m.rotation.y=Math.atan2(dx,dz); layerGroups.details.add(m);
}
function addCourtMarkings(id,kind){
  const el=data.elements.find(e=>e.id===id); if(!el?.svgBounds)return;
  const b=el.svgBounds, x=b.x+4,y=b.y+4,w=b.width-8,h=b.height-8;
  const line=(x1,y1,x2,y2,t)=>groundLine(x1,y1,x2,y2,t);
  line(x,y,x+w,y,.065); line(x+w,y,x+w,y+h,.065); line(x+w,y+h,x,y+h,.065); line(x,y+h,x,y,.065);
  if(kind==='soccer'){
    line(x,y+h/2,x+w,y+h/2,.06);
    const center=world(x+w/2,y+h/2); const ring=new THREE.Mesh(new THREE.RingGeometry(3.1,3.22,40),courtLineMat);
    ring.rotation.x=-Math.PI/2; ring.position.set(center.x,.205,center.z); layerGroups.details.add(ring);
    const boxW=w*.56, boxH=h*.14;
    for(const side of [0,1]){const yy=side?y+h-boxH:y;line(x+w*.22,yy,x+w*.78,yy,.055);line(x+w*.22,yy,x+w*.22,yy+boxH,.055);line(x+w*.78,yy,x+w*.78,yy+boxH,.055);}
  } else {
    line(x+w/2,y,x+w/2,y+h,.055);
    const mid=world(x+w/2,y+h/2); const ring=new THREE.Mesh(new THREE.RingGeometry(1.8,1.92,32),courtLineMat);
    ring.rotation.x=-Math.PI/2; ring.position.set(mid.x,.205,mid.z); layerGroups.details.add(ring);
    for(const side of [0,1]){const xx=side?x+w-7:x;line(xx,y+h*.28,xx,y+h*.72,.055);line(xx,y+h*.28,xx+(side?-7:7),y+h*.28,.055);line(xx,y+h*.72,xx+(side?-7:7),y+h*.72,.055);}
  }
}
addCourtMarkings('DEP-01','soccer');
addCourtMarkings('DEP-02','court');
// Arcos de fútbol sencillos para distinguir la cancha verde de la pista de loza.
function addSoccerGoal(x,y,depth=1.1){
  const p=world(x,y),w=2.2,h=1.15,m=new THREE.MeshStandardMaterial({color:0xf2f3ee,roughness:.65});
  const bars=[[[p.x-w/2,.12,p.z],[p.x-w/2,h,p.z]],[[p.x+w/2,.12,p.z],[p.x+w/2,h,p.z]],[[p.x-w/2,h,p.z],[p.x+w/2,h,p.z]],[[p.x-w/2,.12,p.z],[p.x-w/2,.12,p.z+depth]],[[p.x+w/2,.12,p.z],[p.x+w/2,.12,p.z+depth]]];
  for(const [a,b] of bars)addBeamBetween(a,b,.035,m,layerGroups.details);
}
addSoccerGoal(849,739,1.05);addSoccerGoal(849,1060,-1.05);
// Infraestructura editable desde campus.json: pistas, veredas, muros y rejas.
function addBoundarySegment(x1,y1,x2,y2,{baseHeight=1.05,totalHeight=2.75,mesh=true,solid=false,stone=true,thickness=.22,wallMaterial=null}={}){
  const a=world(x1,y1),b=world(x2,y2),dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),angle=Math.atan2(dx,dz);
  if(len<.1)return;
  const centerX=(a.x+b.x)/2,centerZ=(a.z+b.z)/2;
  if(solid || baseHeight>.03){
    const wallH=solid?totalHeight:baseHeight;
    const wall=new THREE.Mesh(new THREE.BoxGeometry(thickness,wallH,len),wallMaterial || (stone?matStone:matConcrete));
    wall.position.set(centerX,wallH/2,centerZ);wall.rotation.y=angle;wall.castShadow=true;wall.receiveShadow=true;layerGroups.perimeter.add(wall);
  }
  if(!solid && baseHeight>.03){
    const cap=new THREE.Mesh(new THREE.BoxGeometry(thickness+.08,.10,len+.08),matConcrete);
    cap.position.set(centerX,baseHeight+.05,centerZ);cap.rotation.y=angle;layerGroups.perimeter.add(cap);
  }
  if(mesh&&!solid){
    const yBottom=baseHeight+.12,yTop=totalHeight-.10,pts=[];
    for(let dist=.12;dist<len-.08;dist+=.22){
      const t=dist/len,px=a.x+dx*t,pz=a.z+dz*t;
      pts.push(px,yBottom,pz,px,yTop,pz);
    }
    for(let yy=yBottom+.18;yy<yTop;yy+=.22)pts.push(a.x,yy,a.z,b.x,yy,b.z);
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    layerGroups.perimeter.add(new THREE.LineSegments(geo,matFence));
    const posts=Math.max(1,Math.ceil(len/2.2));
    for(let i=0;i<=posts;i++){
      const t=i/posts,px=a.x+dx*t,pz=a.z+dz*t;
      const post=new THREE.Mesh(new THREE.BoxGeometry(.075,totalHeight-baseHeight,.075),matFencePost);
      post.position.set(px,(baseHeight+totalHeight)/2,pz);post.castShadow=true;layerGroups.perimeter.add(post);
    }
    const rail=new THREE.Mesh(new THREE.BoxGeometry(.08,.075,len),matFencePost);
    rail.position.set(centerX,totalHeight-.05,centerZ);rail.rotation.y=angle;layerGroups.perimeter.add(rail);
  }
}
function addGatePillar(x,y,height=2.55){
  const p=world(x,y),post=new THREE.Mesh(new THREE.BoxGeometry(.38,height,.38),matSenatiBlue);
  post.position.set(p.x,height/2,p.z);post.castShadow=true;post.receiveShadow=true;layerGroups.perimeter.add(post);
}
function renderRoadFeature(feature){
  const pts=feature.points||[],width=Number(feature.width)||2;
  const exterior=feature.category==='avenue';
  const group=exterior?layerGroups.roadsExterior:layerGroups.roadsInterior;
  const roadMaterial=exterior?matPabloOlavide:matRoad;
  for(let i=0;i<pts.length-1;i++){
    const [x1,y1]=pts[i],[x2,y2]=pts[i+1],dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);
    if(len<.1)continue;
    if(!feature.surfaceOnly)addRoad(x1,y1,x2,y2,width,roadMaterial,.01,group);
    if(feature.markings?.center==='dashed'){
      for(let at=0;at<len;at+=52){
        const finish=Math.min(len,at+24),t0=at/len,t1=finish/len;
        addRoad(x1+dx*t0,y1+dy*t0,x1+dx*t1,y1+dy*t1,.055,matLaneLine,.055,group);
      }
    }
    if(feature.markings?.edges){
      const edgePaths=Array.isArray(feature.edgePaths)&&feature.edgePaths.length
        ? feature.edgePaths
        : (()=>{const nx=-dy/len,ny=dx/len,offset=Math.max(.04,width/2-.04);return [-1,1].map(sign=>[[x1+nx*offset*sign,y1+ny*offset*sign],[x2+nx*offset*sign,y2+ny*offset*sign]]);})();
      for(const path of edgePaths){
        for(let j=0;j<path.length-1;j++)addRoad(path[j][0],path[j][1],path[j+1][0],path[j+1][1],.05,matLaneLine,.055,group);
      }
    }
  }
  if(feature.label&&pts.length){
    const idx=Math.floor((pts.length-1)/2),a=pts[idx],b=pts[idx+1]||pts[idx];
    const p=world((a[0]+b[0])/2,(a[1]+b[1])/2),label=makeLabel(feature.name||feature.id);
    label.position.set(p.x,Number(feature.labelHeight)||1.3,p.z);
    label.scale.set(Number(feature.labelScale)||16,Number(feature.labelHeight)||1.6,1);
    if(feature.labelRotation==='vertical')label.rotation.z=Math.PI/2;
    label.visible=!satPlane.visible;
    layerGroups.roadsExterior.add(label);roadLabels.push(label);
  }
}
function addRoadJoinCap(point,width,material,group,height=.025){
  const p=world(Number(point[0]),Number(point[1])),radius=Math.max(.04,Number(width)/2);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.035,20),material);
  cap.position.set(p.x,height,p.z);cap.receiveShadow=true;cap.name='Unión curva de pista';group.add(cap);
}
function renderRoadJunctions(items=[]){
  const endpoints=new Map(),internal=[];
  for(const feature of items){
    if(feature.type!=='road'||feature.surfaceOnly||!Array.isArray(feature.points)||feature.points.length<2)continue;
    const exterior=feature.category==='avenue',width=Number(feature.width)||2;
    const group=exterior?layerGroups.roadsExterior:layerGroups.roadsInterior,material=exterior?matPabloOlavide:matRoad;
    for(let i=1;i<feature.points.length-1;i++)internal.push({point:feature.points[i],width,material,group});
    for(const point of [feature.points[0],feature.points[feature.points.length-1]]){
      const key=(exterior?'ext':'int')+':'+Number(point[0]).toFixed(2)+':'+Number(point[1]).toFixed(2);
      const entry=endpoints.get(key)||{count:0,point,width,material,group};
      entry.count++;entry.width=Math.max(entry.width,width);endpoints.set(key,entry);
    }
  }
  for(const item of internal)addRoadJoinCap(item.point,item.width,item.material,item.group);
  for(const item of endpoints.values())if(item.count>1)addRoadJoinCap(item.point,item.width,item.material,item.group);
}
function renderWallJunctions(items=[]){
  const joints=new Map();
  for(const feature of items){
    if(feature.type!=='wall'||feature.category!=='perimeter'||!Array.isArray(feature.points)||feature.points.length<2)continue;
    const height=Number(feature.height)||2.55,thickness=Number(feature.thickness)||.34;
    const material=(feature.color||'#07539a')==='#07539a'?matSenatiBlue:matConcrete;
    for(const point of [feature.points[0],feature.points[feature.points.length-1]]){
      const key=Number(point[0]).toFixed(2)+':'+Number(point[1]).toFixed(2);
      const entry=joints.get(key)||{count:0,point,height,thickness,material};
      entry.count++;entry.height=Math.max(entry.height,height);entry.thickness=Math.max(entry.thickness,thickness);joints.set(key,entry);
    }
  }
  for(const item of joints.values()){
    if(item.count<2)continue;
    const p=world(Number(item.point[0]),Number(item.point[1])),radius=item.thickness/2;
    const joint=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,item.height,16),item.material);
    joint.position.set(p.x,item.height/2,p.z);joint.castShadow=true;joint.receiveShadow=true;joint.name='Unión redondeada de muro';layerGroups.perimeter.add(joint);
  }
}
function renderInfrastructure(items=[]){
  addExteriorAsphaltRing(items);
  for(const feature of items){
    const pts=feature.points||[];
    if(pts.length<2)continue;
    if(feature.type==='road')renderRoadFeature(feature);
    else if(feature.type==='sidewalk'){
      // La acera se representa como una franja de ancho real del modelo,
      // centrada en la polilínea del croquis. No rellenar surfaceArea heredadas:
      // aquellas cajas invadían la calzada y se montaban sobre el muro azul.
      for(let i=0;i<pts.length-1;i++){
        addSidewalk(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],Number(feature.width)||.58);
      }
    }else if(feature.type==='wall'||feature.type==='fence'){
      const isWall=feature.type==='wall',color=feature.color||'#07539a';
      const wallMaterial=color==='#07539a'?matSenatiBlue:matConcrete;
      const options=isWall
        ? {baseHeight:0,totalHeight:Number(feature.height)||2.55,mesh:false,solid:true,stone:false,thickness:Number(feature.thickness)||.34,wallMaterial}
        : {baseHeight:Number(feature.baseHeight)||.72,totalHeight:Number(feature.height)||2.65,mesh:true,solid:false,stone:false,thickness:Number(feature.thickness)||.12,wallMaterial};
      for(let i=0;i<pts.length-1;i++)addBoundarySegment(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],options);
      if(feature.capStart)addGatePillar(pts[0][0],pts[0][1],Number(feature.height)||2.55);
      if(feature.capEnd)addGatePillar(pts[pts.length-1][0],pts[pts.length-1][1],Number(feature.height)||2.55);
    }
  }
  renderRoadJunctions(items);
  renderWallJunctions(items);
  const p=world(134,568),entry=makeLabel('INGRESO PRINCIPAL');
  entry.position.set(p.x+1.2,3.3,p.z);layerGroups.details.add(entry);labels.push(entry);
}

function addCampusMainGate(){
  const center=world(134,568),gate=new THREE.Group();
  gate.name='Acceso principal SENATI · alineado con puerta oeste del croquis';
  gate.position.set(center.x,0,center.z);gate.rotation.y=Math.PI/2;gate.scale.set(.5,1,1);campus.add(gate);
  const blue=new THREE.MeshStandardMaterial({color:0x07539a,roughness:.55,metalness:.18});
  const darkBlue=new THREE.MeshStandardMaterial({color:0x0c2f57,roughness:.5,metalness:.25});
  const glass=new THREE.MeshStandardMaterial({color:0x9fd4eb,transparent:true,opacity:.34,roughness:.14,metalness:.16});
  const steel=new THREE.MeshStandardMaterial({color:0x202a33,roughness:.5,metalness:.55});
  const white=new THREE.MeshStandardMaterial({color:0xf1f4f7,roughness:.7});
  const yellow=new THREE.MeshStandardMaterial({color:0xf2c230,roughness:.6});
  const red=new THREE.MeshStandardMaterial({color:0xd62f37,roughness:.55});
  const box=(name,material,w,h,d,x,y,z,parent=gate)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    mesh.name=name;mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  const half=2.72;
  for(const x of [-half,half]){
    box('Columna azul de ingreso',blue,.34,3.35,.42,x,1.675,0);
    box('Remate de columna SENATI',darkBlue,.46,.14,.54,x,3.42,0);
  }
  box('Viga superior pórtico SENATI',blue,half*2+.3,.34,.46,0,3.25,0);
  box('Franja dorada del pórtico',yellow,half*2+.18,.055,.48,0,3.04,0);
  const booth=new THREE.Group();booth.name='Caseta de vigilancia';booth.position.set(-3.72,0,1.72);gate.add(booth);
  box('Piso caseta',white,1.62,.12,1.95,0,.06,0,booth);
  box('Techo caseta azul',blue,1.76,.18,2.08,0,2.55,0,booth);
  for(const [x,z] of [[-.76,-.92],[.76,-.92],[-.76,.92],[.76,.92]])box('Pilar caseta',blue,.13,2.42,.13,x,1.29,z,booth);
  box('Vidrio frontal caseta',glass,1.42,1.18,.045,0,1.76,-.92,booth);
  box('Vidrio lateral caseta',glass,.045,1.18,1.62,.76,1.76,0,booth);
  box('Mostrador de vigilancia',darkBlue,1.38,.12,.42,0,1.04,-.60,booth);
  box('Monitor de cámaras',steel,.36,.26,.025,.47,1.65,-.88,booth);
  const doorPivot=new THREE.Group();doorPivot.name='Bisagra puerta peatonal';doorPivot.position.set(-1.72,0,-.16);gate.add(doorPivot);
  box('Puerta peatonal azul',blue,1.02,2.08,.10,.51,1.04,0,doorPivot);
  box('Visor puerta peatonal',glass,.62,.72,.018,.51,1.38,-.058,doorPivot);
  box('Manija puerta peatonal',yellow,.045,.22,.035,.91,1.08,-.07,doorPivot);
  box('Marco puerta peatonal',darkBlue,.11,2.22,.12,-1.77,1.11,-.16);
  box('Dintel puerta peatonal',darkBlue,1.16,.12,.14,-1.19,2.22,-.16);
  const carGate=new THREE.Group();carGate.name='Portón vehicular corredizo';carGate.position.set(.12,0,-.12);gate.add(carGate);
  box('Marco portón vehicular superior',blue,2.34,.12,.13,1.17,2.2,0,carGate);
  box('Marco portón vehicular inferior',blue,2.34,.12,.13,1.17,.12,0,carGate);
  box('Marco portón lateral',blue,.12,2.08,.13,2.32,1.12,0,carGate);
  for(let i=0;i<=12;i++)box('Barrote portón vehicular',steel,.045,1.94,.055,.08+i*.18,1.12,-.02,carGate);
  const boomPivot=new THREE.Group();boomPivot.name='Bisagra pluma vehicular';boomPivot.position.set(2.55,.14,-.72);gate.add(boomPivot);
  box('Base de pluma',yellow,.38,.25,.38,0,0,0,boomPivot);
  box('Poste pluma',steel,.12,.86,.12,0,.52,0,boomPivot);
  box('Brazo pluma',white,2.1,.10,.11,-1.02,.98,0,boomPivot);
  for(let i=0;i<5;i++)box('Franja roja de pluma',red,.19,.105,.12,-1.82+i*.4,.98,0,boomPivot);
  const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=190;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#07539a';ctx.fillRect(0,0,1200,190);
  ctx.strokeStyle='#f2c230';ctx.lineWidth=8;ctx.strokeRect(6,6,1188,178);
  ctx.fillStyle='#fff';ctx.font='900 106px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('INGRESO SENATI',600,96);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(4.6,.72),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
  sign.name='Letrero INGRESO SENATI';sign.position.set(0,3.43,-.31);sign.rotation.y=Math.PI;gate.add(sign);
  const tag=makeLabel('ACCESO PRINCIPAL · SENATI');tag.position.set(0,4.45,-.55);tag.scale.set(5.4,.62,1);gate.add(tag);labels.push(tag);
  gate.userData.open=false;gate.userData.vehicleOpen=false;
  gate.userData.toggle=()=>{gate.userData.open=!gate.userData.open;doorPivot.rotation.y=gate.userData.open?Math.PI/2:0;};
  gate.userData.toggleVehicle=()=>{gate.userData.vehicleOpen=!gate.userData.vehicleOpen;carGate.position.x=gate.userData.vehicleOpen?2.45:.12;boomPivot.rotation.z=gate.userData.vehicleOpen?-Math.PI/2:0;};
  window.toggleCampusGate=gate.userData.toggle;window.toggleCampusVehicleGate=gate.userData.toggleVehicle;
}

addCampusMainGate();
renderInfrastructure(data.infrastructure||[]);

// El arbolado vigente procede exclusivamente de las ocho agrupaciones del inventario y su render instanciado.

const raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2();
renderer.domElement.addEventListener('click',e=>{
  if(walking) return;
  const r=renderer.domElement.getBoundingClientRect(); pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);
  raycaster.setFromCamera(pointer,camera); const hit=raycaster.intersectObjects(pickables,false)[0];
  if(hit) showInfo(hit.object.userData.element);
});
function showInfo(el) { /* La ficha emergente se retiró para mantener despejada la barra. */ }
const items=document.querySelector('#items');
document.querySelector('#elements-count').textContent=`(${data.elements.length})`;
const sections=Array.isArray(data.sections)?data.sections:[];
for(const section of sections){
  const members=data.elements.filter(element=>element.sectionId===section.id);
  if(!members.length)continue;
  const details=document.createElement('details');details.className='element-section';
  const summary=document.createElement('summary');summary.textContent=`${section.name} · ${members.length}`;
  details.appendChild(summary);
  const content=document.createElement('div');content.className='element-section-items';
  for(const el of members){
    const btn=document.createElement('button');btn.className='item';btn.textContent=`${el.id} · ${el.name}`;
    btn.dataset.search=(`${el.id} ${el.name} ${section.name}`).toLocaleLowerCase('es');
    btn.onclick=()=>{if(!el.svgBounds)return;camera.up.copy(DEFAULT_CAMERA_UP);const p=world(el.svgBounds.centerX,el.svgBounds.centerY);orbit.target.set(p.x,0,p.z);const d=innerWidth<900?24:17;camera.position.set(p.x+d,innerWidth<900?d*.9:19,p.z+d);orbit.update();showInfo(el);if(innerWidth<900)setPanelOpen(false);};
    content.appendChild(btn);
  }
  details.appendChild(content);items.appendChild(details);
}
const unassigned=data.elements.filter(element=>!element.sectionId||!sections.some(section=>section.id===element.sectionId));
if(unassigned.length){
  const details=document.createElement('details');details.className='element-section';
  const summary=document.createElement('summary');summary.textContent=`Otros elementos · ${unassigned.length}`;
  details.appendChild(summary);const content=document.createElement('div');content.className='element-section-items';
  for(const el of unassigned){
    const btn=document.createElement('button');btn.className='item';btn.textContent=`${el.id} · ${el.name}`;btn.dataset.search=(`${el.id} ${el.name}`).toLocaleLowerCase('es');
    btn.onclick=()=>{if(!el.svgBounds)return;camera.up.copy(DEFAULT_CAMERA_UP);const p=world(el.svgBounds.centerX,el.svgBounds.centerY);orbit.target.set(p.x,0,p.z);camera.position.set(p.x+18,19,p.z+18);orbit.update();};
    content.appendChild(btn);
  }
  details.appendChild(content);items.appendChild(details);
}
document.querySelector('#labels').onchange=e=>labels.forEach(l=>l.visible=e.target.checked);
let night=false;
document.querySelector('#light').onclick=()=>{
  night=!night; scene.background.copy(night?nightColor:dayColor); scene.fog.color.copy(night?nightColor:dayColor);
  hemi.intensity=night?0.55:2.0; sun.intensity=night?0.35:2.5;
  document.querySelector('#light').textContent=night?'Día':'Noche';
};
const search=document.querySelector('#search');
search.addEventListener('input',()=>{
  const query=search.value.trim().toLocaleLowerCase('es');
  for(const details of items.querySelectorAll('.element-section')){
    let visible=0;
    for(const button of details.querySelectorAll('.item')){
      button.hidden=!!query&&!button.dataset.search.includes(query);
      if(!button.hidden)visible++;
    }
    details.hidden=!!query&&!visible;
    if(query&&visible)details.open=true;
  }
});
document.querySelector('#top').onclick=()=>{camera.up.set(Math.SQRT1_2,0,-Math.SQRT1_2);camera.position.set(0,145,.1);orbit.target.set(0,0,0);orbit.update();};
document.querySelector('#reset').onclick=()=>{camera.up.copy(DEFAULT_CAMERA_UP);camera.position.set(innerWidth<900?76:88,innerWidth<900?88:105,innerWidth<900?88:105);orbit.target.set(0,0,0);orbit.update();};
let walking=false,cameraMode='third',playerYaw=Math.PI/2,cameraYaw=Math.PI/2,cameraPitch=.24,cameraDistance=5;
let lookPointer=null,lastLookX=0,lastLookY=0,savedCameraPosition=null,savedOrbitTarget=null,savedCameraUp=null;
const walkPad=document.querySelector('#walk-pad'),walkCameraButton=document.querySelector('#walk-camera');
const mobileMove={forward:false,back:false,left:false,right:false};
const moveButtons=[...document.querySelectorAll('#walk-pad [data-move]')];
function updateWalkButtons(){
  document.body.classList.toggle('walking',walking);
  document.querySelector('#walk').textContent=walking?'Salir':'Recorrer';
  document.querySelector('#walk').setAttribute('aria-pressed',String(walking));
  walkCameraButton.textContent=cameraMode==='third'?'3ª persona':'1ª persona';
  walkCameraButton.setAttribute('aria-pressed',String(cameraMode==='third'));
}
function setWalking(active){
  if(active===walking)return;
  if(active){
    savedCameraPosition=camera.position.clone();savedOrbitTarget=orbit.target.clone();savedCameraUp=camera.up.clone();camera.up.copy(DEFAULT_CAMERA_UP);
    walking=true;cameraMode='third';studentPlayer.visible=true;
    const spawn=world(260,550);studentPlayer.position.set(spawn.x,.02,spawn.z);
    playerYaw=Math.PI/2;cameraYaw=playerYaw;cameraPitch=.24;cameraDistance=5;
    orbit.enabled=false;
    const target=studentPlayer.position.clone().add(new THREE.Vector3(0,1.22,0));
    camera.position.set(target.x-Math.sin(cameraYaw)*cameraDistance,target.y+1.6,target.z-Math.cos(cameraYaw)*cameraDistance);
    camera.lookAt(target);walkPad.classList.toggle('active',innerWidth<900);if(innerWidth<900)setPanelOpen(false);
  }else{
    walking=false;studentPlayer.visible=false;
    Object.keys(mobileMove).forEach(key=>mobileMove[key]=false);
    walkPad.classList.remove('active');lookPointer=null;orbit.enabled=true;
    if(savedCameraPosition)camera.position.copy(savedCameraPosition);
    if(savedOrbitTarget)orbit.target.copy(savedOrbitTarget);
    if(savedCameraUp)camera.up.copy(savedCameraUp);
    orbit.update();savedCameraPosition=null;savedOrbitTarget=null;savedCameraUp=null;
  }
  updateWalkButtons();
}
function togglePlayerCamera(){
  if(!walking)return;
  cameraMode=cameraMode==='third'?'first':'third';
  studentPlayer.visible=cameraMode==='third';updateWalkButtons();
}
document.querySelector('#walk').onclick=()=>setWalking(!walking);
document.querySelector('#m-walk').onclick=()=>setWalking(!walking);
document.querySelector('#walk-exit').onclick=()=>setWalking(false);
walkCameraButton.addEventListener('click',togglePlayerCamera);
document.querySelector('#walk-gate').addEventListener('click',()=>window.toggleCampusGate?.());
document.querySelector('#walk-vehicle-gate').addEventListener('click',()=>window.toggleCampusVehicleGate?.());
renderer.domElement.addEventListener('pointerdown',event=>{
  if(!walking||(event.pointerType==='mouse'&&event.button!==0))return;
  lookPointer=event.pointerId;lastLookX=event.clientX;lastLookY=event.clientY;
  renderer.domElement.setPointerCapture?.(event.pointerId);event.preventDefault();
});
renderer.domElement.addEventListener('pointermove',event=>{
  if(!walking||lookPointer!==event.pointerId)return;
  const dx=event.clientX-lastLookX,dy=event.clientY-lastLookY;lastLookX=event.clientX;lastLookY=event.clientY;
  cameraYaw-=dx*.006;cameraPitch=Math.max(.04,Math.min(.78,cameraPitch+dy*.0035));
});
const stopLook=event=>{if(lookPointer===event.pointerId)lookPointer=null;};
renderer.domElement.addEventListener('pointerup',stopLook);
renderer.domElement.addEventListener('pointercancel',stopLook);
renderer.domElement.addEventListener('lostpointercapture',stopLook);
renderer.domElement.addEventListener('wheel',event=>{
  if(!walking||cameraMode!=='third')return;
  event.preventDefault();cameraDistance=Math.max(3.2,Math.min(8.5,cameraDistance+event.deltaY*.006));
},{passive:false});
for(const btn of moveButtons){
  const key=btn.dataset.move;
  const start=event=>{event.preventDefault();mobileMove[key]=true;btn.setPointerCapture?.(event.pointerId);};
  const stop=event=>{event.preventDefault();mobileMove[key]=false;};
  btn.addEventListener('pointerdown',start);btn.addEventListener('pointerup',stop);
  btn.addEventListener('pointercancel',stop);btn.addEventListener('lostpointercapture',stop);
}
const keys={};
const movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
addEventListener('keydown',event=>{
  if(event.code==='KeyG'){window.toggleCampusGate?.();return;}
  if(event.code==='KeyH'){window.toggleCampusVehicleGate?.();return;}
  if(event.code==='KeyV'&&walking){togglePlayerCamera();event.preventDefault();return;}
  if(movementKeys.has(event.code)){keys[event.code]=true;if(walking&&event.code.startsWith('Arrow'))event.preventDefault();}
});
addEventListener('keyup',event=>{keys[event.code]=false;});
const clearWalkInput=()=>{Object.keys(keys).forEach(key=>keys[key]=false);Object.keys(mobileMove).forEach(key=>mobileMove[key]=false);lookPointer=null;};
addEventListener('blur',clearWalkInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearWalkInput();});
const satToggle=document.querySelector('#sat'),comparePanel=document.querySelector('#map-compare'),opacitySlider=document.querySelector('#sat-opacity'),opacityValue=document.querySelector('#sat-opacity-value');
function syncRoadLabelVisibility(){roadLabels.forEach(label=>{label.visible=!satPlane.visible;});}
function updateReferenceOpacity(){const value=Number(opacitySlider.value);satPlane.material.opacity=value/100;opacityValue.value=value+'%';opacityValue.textContent=value+'%';}
opacitySlider.addEventListener('input',updateReferenceOpacity);updateReferenceOpacity();
satPlane.visible=campusMapReady&&satToggle.checked;comparePanel.classList.toggle('visible',satToggle.checked);
satToggle.onchange=e=>{
  satPlane.visible=campusMapReady&&e.target.checked;
  comparePanel.classList.toggle('visible',e.target.checked);
  syncRoadLabelVisibility();
};
const layerControls=[
 ['layer-buildings','buildings'],['layer-green','green'],['layer-sports','sports'],
 ['layer-roads-exterior','roadsExterior'],['layer-roads-interior','roadsInterior'],['layer-sidewalks','sidewalks'],
 ['layer-courtyards','courtyards'],['layer-perimeter','perimeter']
];
function syncLayerControls(){
  const all=layerControls.every(([id])=>document.querySelector('#'+id).checked);
  document.querySelector('#layers-all').textContent=all?'Desmarcar todas':'Marcar todas';
}
for(const [id,key] of layerControls){
  document.querySelector('#'+id).onchange=e=>{layerGroups[key].visible=e.target.checked;syncLayerControls();};
}
document.querySelector('#layers-all').onclick=()=>{
  const enable=layerControls.some(([id])=>!document.querySelector('#'+id).checked);
  for(const [id,key] of layerControls){document.querySelector('#'+id).checked=enable;layerGroups[key].visible=enable;}
  syncLayerControls();
};
syncLayerControls();
syncRoadLabelVisibility();

function showWholeCampus3D(){
  if(walking)setWalking(false);
  camera.up.copy(DEFAULT_CAMERA_UP);
  for(const [id,key] of layerControls){
    document.querySelector('#'+id).checked=true;
    layerGroups[key].visible=true;
  }
  syncLayerControls();
  document.querySelector('#labels').checked=true;
  labels.forEach(label=>{label.visible=true;});
  satToggle.checked=false;
  satPlane.visible=false;
  comparePanel.classList.remove('visible');
  syncRoadLabelVisibility();

  campus.updateWorldMatrix(true,true);
  const bounds=new THREE.Box3().setFromObject(campus);
  const sphere=new THREE.Sphere();
  bounds.getBoundingSphere(sphere);
  const halfVertical=THREE.MathUtils.degToRad(camera.fov)/2;
  const halfHorizontal=Math.atan(Math.tan(halfVertical)*camera.aspect);
  const limitingHalfFov=Math.max(0.08,Math.min(halfVertical,halfHorizontal));
  const distance=(sphere.radius+5)/Math.sin(limitingHalfFov)*1.12;
  const direction=new THREE.Vector3(1,0.9,1.08).normalize();
  orbit.target.copy(sphere.center);
  camera.position.copy(sphere.center).addScaledVector(direction,distance);
  camera.lookAt(sphere.center);
  orbit.maxDistance=Math.max(260,distance*1.25);
  orbit.update();
}
document.querySelector('#world-overview').addEventListener('click',showWholeCampus3D);
document.querySelector('#world-enter').addEventListener('click',()=>{window.location.href='/world.html';});


const SHOW_EXTERIOR_TRAFFIC = false; // Tráfico oculto temporalmente mientras se ajusta la planta del campus.
function installExteriorTraffic(){
 if(!SHOW_EXTERIOR_TRAFFIC)return ()=>{};
 const root=new THREE.Group();root.name='Tráfico exterior';scene.add(root);
 const paints=['#f0f1ed','#244d75','#b93337','#252a2e','#d2a839','#538a65'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.42,metalness:.18}));
 const glass=new THREE.MeshStandardMaterial({color:0x8bc4df,roughness:.18,metalness:.22,transparent:true,opacity:.72});
 const rubber=new THREE.MeshStandardMaterial({color:0x111417,roughness:.9});
 const alloy=new THREE.MeshStandardMaterial({color:0xaab2b8,metalness:.7,roughness:.3});

 // Rutas separadas por carril y orientadas según las flechas dibujadas en croquis-v2.webp.
 // En las avenidas horizontales: carril exterior hacia el oeste (←), carril interior al este (→).
 // En los laterales: oeste exterior al sur (↓) e interior al norte (↑);
 // este interior al sur (↓) y exterior al norte (↑).
 const laneDefinitions=[
  {name:'Pablo de Olavide · carril norte ←',a:[1960,20],b:[80,20],count:3},
  {name:'Pablo de Olavide · carril interior →',a:[80,49],b:[1960,49],count:3},
  {name:'Isidro Bonifaz · carril interior ←',a:[1960,1400],b:[80,1400],count:3},
  {name:'Isidro Bonifaz · carril sur →',a:[80,1430],b:[1960,1430],count:3},
  {name:'Alfredo Mendiola · carril exterior ↓',a:[28,110],b:[28,1325],count:3},
  {name:'Alfredo Mendiola · carril interior ↑',a:[62,1325],b:[62,110],count:3},
  {name:'Industrial · carril interior ↓',a:[1982,110],b:[1982,1325],count:3},
  {name:'Industrial · carril exterior ↑',a:[2018,1325],b:[2018,110],count:3}
 ];
 const lanes=laneDefinitions.map(item=>{
  const a=world(...item.a),b=world(...item.b);
  return {...item,pa:new THREE.Vector3(a.x,0,a.z),pb:new THREE.Vector3(b.x,0,b.z)};
 });

 function makeVehicle(lane,index){
  const truck=index===0;
  const g=new THREE.Group();
  g.name=truck?'Camión exterior · '+lane.name:'Vehículo exterior · '+lane.name;
  const paint=paints[(index+lanes.indexOf(lane))%paints.length];
  const length=truck?4.7:2.8,width=truck?1.24:1.1;
  const headlamp=new THREE.MeshStandardMaterial({color:0xfff1bd,emissive:0x5a4b27,roughness:.3});
  const tailLamp=new THREE.MeshStandardMaterial({color:0xb91f26,emissive:0x3a0505,roughness:.4});

  if(truck){
   // Frente de la tractora hacia X negativo; el remolque queda detrás, hacia X positivo.
   const chassis=new THREE.Mesh(new THREE.BoxGeometry(4.25,.28,.92),rubber);
   chassis.position.set(.20,.63,0);g.add(chassis);
   const cab=new THREE.Mesh(new THREE.BoxGeometry(1.42,1.42,1.20),paint);
   cab.position.set(-1.34,1.13,0);cab.castShadow=true;g.add(cab);
   const windscreen=new THREE.Mesh(new THREE.BoxGeometry(.045,.48,.94),glass);
   windscreen.position.set(-2.055,1.48,0);g.add(windscreen);
   const trailer=new THREE.Mesh(new THREE.BoxGeometry(2.72,1.48,1.30),paints[(index+2)%paints.length]);
   trailer.position.set(1.03,1.66,0);trailer.castShadow=true;trailer.receiveShadow=true;g.add(trailer);
   const trailerRear=new THREE.Mesh(new THREE.BoxGeometry(.045,.72,1.02),tailLamp);
   trailerRear.position.set(2.405,1.56,0);g.add(trailerRear);
   for(const x of [-1.75,-.50,.55,1.65]){
    for(const side of [-1,1]){
     const z=side*.68;
     const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.14,12),rubber);
     wheel.rotation.x=Math.PI/2;wheel.position.set(x,.30,z);g.add(wheel);
     const rim=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.15,10),alloy);
     rim.rotation.x=Math.PI/2;rim.position.copy(wheel.position);g.add(rim);
    }
   }
   for(const side of [-1,1]){
    const light=new THREE.Mesh(new THREE.BoxGeometry(.05,.18,.20),headlamp);
    light.position.set(-2.075,.72,side*.43);g.add(light);
   }
  }else{
   const body=new THREE.Mesh(new THREE.BoxGeometry(length,.60,width),paint);
   body.position.y=.57;body.castShadow=true;body.receiveShadow=true;g.add(body);
   const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.34,.57,.91),glass);
   cabin.position.set(-.22,1.06,0);g.add(cabin);
   const hood=new THREE.Mesh(new THREE.BoxGeometry(.55,.22,.94),paint);
   hood.position.set(-1.02,.86,0);g.add(hood);
   for(const side of [-1,1]){
    const front=new THREE.Mesh(new THREE.BoxGeometry(.045,.15,.22),headlamp);
    front.position.set(-1.415,.70,side*.34);g.add(front);
    const rear=new THREE.Mesh(new THREE.BoxGeometry(.045,.15,.22),tailLamp);
    rear.position.set(1.415,.70,side*.34);g.add(rear);
   }
   for(const x of [-.88,.88])for(const side of [-1,1]){
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.14,12),rubber);
    wheel.rotation.x=Math.PI/2;wheel.position.set(x,.27,side*.53);g.add(wheel);
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(.115,.115,.15,10),alloy);
    rim.rotation.x=Math.PI/2;rim.position.copy(wheel.position);g.add(rim);
   }
  }
  // Distancia inicial regular y velocidad idéntica por carril: nadie alcanza al vehículo precedente.
  g.userData.traffic={lane,t:(index+.5)/lane.count,speed:.03,frontAxis:'-X'};
  root.add(g);
 }
 lanes.forEach(lane=>{for(let i=0;i<lane.count;i++)makeVehicle(lane,i);});

 function update(dt){
  for(const g of root.children){
   const v=g.userData.traffic;
   v.t=(v.t+v.speed*dt)%1;
   const position=v.lane.pa.clone().lerp(v.lane.pb,v.t);
   const direction=v.lane.pb.clone().sub(v.lane.pa).normalize();
   position.y=0;
   g.position.set(position.x,.01,position.z);
   // Todos los modelos miran hacia su eje local -X (cabina/faros delante, remolque detrás).
   // La rotación suma 180° respecto al eje anterior, sin alterar el sentido ni el avance.
   g.rotation.y=Math.atan2(direction.z,-direction.x);
  }
 }
 return update;
}
const updateExteriorTraffic=installExteriorTraffic();

function createStudentPlayer(){
 const avatar=new THREE.Group();avatar.name='Estudiante SENATI · jugador';
 const material=color=>new THREE.MeshStandardMaterial({color,roughness:.84});
 const skin=material('#b77d55'),blue=material('#07539a'),dark=material('#1c2731'),shoe=material('#111820'),hair=material('#151312');
 const mesh=(geo,mat,x,y,z,parent=avatar)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
 mesh(new THREE.BoxGeometry(.5,.67,.28),blue,0,1.05,0);
 mesh(new THREE.BoxGeometry(.42,.22,.25),dark,0,.62,0);
 mesh(new THREE.SphereGeometry(.19,16,12),skin,0,1.56,0);
 mesh(new THREE.SphereGeometry(.195,16,8,0,Math.PI*2,0,Math.PI/2),hair,0,1.66,0);
 const limbs=[];
 for(const side of [-1,1]){
  const leg=new THREE.Group();leg.position.set(side*.13,.52,0);avatar.add(leg);
  mesh(new THREE.BoxGeometry(.17,.46,.19),dark,0,-.22,0,leg);
  mesh(new THREE.BoxGeometry(.19,.1,.29),shoe,0,-.46,-.05,leg);
  const arm=new THREE.Group();arm.position.set(side*.32,1.32,0);avatar.add(arm);
  mesh(new THREE.BoxGeometry(.16,.42,.18),blue,0,-.2,0,arm);
  mesh(new THREE.SphereGeometry(.07,10,8),skin,0,-.43,0,arm);
  limbs.push({leg,arm,side});
 }
 const sh=new THREE.Mesh(new THREE.CircleGeometry(.34,20),new THREE.MeshBasicMaterial({color:0x17202a,transparent:true,opacity:.25,depthWrite:false}));
 sh.rotation.x=-Math.PI/2;sh.position.y=.012;avatar.add(sh);
 const cv=document.createElement('canvas');cv.width=256;cv.height=80;
 const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.font='bold 42px Arial';ctx.textAlign='center';ctx.fillText('SENATI',128,56);
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
 mesh(new THREE.PlaneGeometry(.27,.09),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),0,1.17,.146);
 avatar.userData.limbs=limbs;avatar.visible=false;scene.add(avatar);return avatar;
}
const studentPlayer=createStudentPlayer();
const playerSpawn=world(260,550);studentPlayer.position.set(playerSpawn.x,.02,playerSpawn.z);
studentPlayer.rotation.y=Math.PI/2;
const solidCategories=new Set(['tor','pab','edi','aul','pir','com']);
const playerObstacles=data.elements.filter(element=>solidCategories.has(element.category))
  .flatMap(element=>(element.shape||[]).filter(shape=>['r','gl','grs','saw','sol'].includes(shape[0]))
    .map(shape=>({x:Number(shape[1]),y:Number(shape[2]),width:Number(shape[3]),height:Number(shape[4])})))
  .filter(rect=>[rect.x,rect.y,rect.width,rect.height].every(Number.isFinite));
function playerBlocked(position){
  const mapX=position.x/VIEW.scale+VIEW.cx,mapY=position.z/VIEW.scale+VIEW.cy;
  // Límites físicos visuales del perímetro azul actualizado en el croquis.
  if(mapX<102||mapX>1965||mapY<96||mapY>1355)return true;
  const westGate=(mapY>=539&&mapY<=597)||(mapY>=1064&&mapY<=1122);
  const eastGate=westGate;
  const southGate=mapX>=590&&mapX<=648;
  if(mapX<134&&!westGate)return true;
  if(mapX>1937&&!eastGate)return true;
  if(mapY<122)return true;
  if(mapY>1330&&!southGate)return true;

  const margin=7;
  return playerObstacles.some(rect=>mapX>rect.x-margin&&mapX<rect.x+rect.width+margin&&mapY>rect.y-margin&&mapY<rect.y+rect.height+margin);
}
const clock=new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05);
  if(walking){
    const forward=new THREE.Vector3(Math.sin(cameraYaw),0,Math.cos(cameraYaw));
    const right=new THREE.Vector3(-Math.cos(cameraYaw),0,Math.sin(cameraYaw));
    const f=(keys.KeyW||keys.ArrowUp||mobileMove.forward?1:0)-(keys.KeyS||keys.ArrowDown||mobileMove.back?1:0);
    const s=(keys.KeyD||keys.ArrowRight||mobileMove.right?1:0)-(keys.KeyA||keys.ArrowLeft||mobileMove.left?1:0);
    const movement=new THREE.Vector3().addScaledVector(forward,f).addScaledVector(right,s);
    let moved=false;
    if(movement.lengthSq()>0){
      movement.normalize();const speed=(keys.ShiftLeft||keys.ShiftRight?5.4:3.0)*dt;
      const current=studentPlayer.position.clone(),next=current.clone().addScaledVector(movement,speed);
      if(!playerBlocked(next)){studentPlayer.position.copy(next);moved=true;}
      else{
        const slideX=current.clone();slideX.x+=movement.x*speed;
        const slideZ=current.clone();slideZ.z+=movement.z*speed;
        if(Math.abs(movement.x)>.001&&!playerBlocked(slideX)){studentPlayer.position.copy(slideX);moved=true;}
        if(Math.abs(movement.z)>.001&&!playerBlocked(slideZ)){studentPlayer.position.z=slideZ.z;moved=true;}
      }
      if(moved)playerYaw=Math.atan2(movement.x,movement.z);
    }
    studentPlayer.rotation.y=playerYaw;
    const limbs=studentPlayer.userData.limbs;
    if(moved){
      const phase=performance.now()*.012*(keys.ShiftLeft||keys.ShiftRight?1.35:1),swing=Math.sin(phase)*.55;
      limbs.forEach(({leg,arm,side})=>{leg.rotation.x=swing*side;arm.rotation.x=-swing*side*.72;});
    }else limbs.forEach(({leg,arm})=>{leg.rotation.x+=(0-leg.rotation.x)*(1-Math.exp(-12*dt));arm.rotation.x+=(0-arm.rotation.x)*(1-Math.exp(-12*dt));});
    const target=studentPlayer.position.clone().add(new THREE.Vector3(0,1.22,0));
    if(cameraMode==='third'){
      studentPlayer.visible=true;
      const horizontal=cameraDistance*Math.cos(cameraPitch),vertical=.45+cameraDistance*Math.sin(cameraPitch);
      const desired=target.clone().add(new THREE.Vector3(-Math.sin(cameraYaw)*horizontal,vertical,-Math.cos(cameraYaw)*horizontal));
      camera.position.lerp(desired,1-Math.exp(-10*dt));camera.lookAt(target);
    }else{
      studentPlayer.visible=false;
      const eye=studentPlayer.position.clone().add(new THREE.Vector3(0,1.55,0));
      const direction=new THREE.Vector3(Math.sin(cameraYaw)*Math.cos(cameraPitch),Math.sin(cameraPitch),Math.cos(cameraYaw)*Math.cos(cameraPitch));
      camera.position.lerp(eye,1-Math.exp(-18*dt));camera.lookAt(eye.clone().add(direction));
    }
  }
  updateExteriorTraffic(dt);
  if(!walking)orbit.update();
  renderer.render(scene,camera);
}
orbit.update();
renderer.render(scene,camera);
animate();
function setPanelOpen(open){
 const panel=document.querySelector('#panel');panel.classList.toggle('is-collapsed',!open);
 const toggle=document.querySelector('#panel-toggle');toggle.textContent=open?'Ocultar ✕':'Menú';toggle.setAttribute('aria-expanded',String(open));
 toggle.setAttribute('aria-label',open?'Ocultar barra':'Mostrar barra');
}
if(innerWidth<900)setPanelOpen(false);
document.querySelector('#panel-toggle').onclick=()=>setPanelOpen(document.querySelector('#panel').classList.contains('is-collapsed'));
document.querySelector('#m-menu').onclick=()=>setPanelOpen(document.querySelector('#panel').classList.contains('is-collapsed'));
document.querySelector('#m-top').onclick=()=>document.querySelector('#top').click();
document.querySelector('#m-reset').onclick=()=>document.querySelector('#reset').click();
document.querySelector('#m-walk').onclick=()=>{setPanelOpen(false);document.querySelector('#walk').click();};
document.querySelector('#m-light').onclick=()=>document.querySelector('#light').click();
document.querySelector('#m-dark').onclick=()=>{
 const app=document.querySelector('#app');
 const enabled=app.classList.toggle('map-dark');
 document.querySelector('#m-dark span').textContent=enabled?'Claro':'Oscuro';
 document.querySelector('#m-dark').setAttribute('aria-pressed',String(enabled));
};
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<900?66:48;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<900?1.5:2));renderer.setSize(innerWidth,innerHeight);});
