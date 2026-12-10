import { writeCampusPreview, clearCampusPreview } from './campus-preview.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const VIEW_WIDTH = 2048;
const VIEW_HEIGHT = 1462;
const HANDLE_SIZE = 8;
const ROTATE_OFFSET = 24;
const MIN_ZOOM = 0.25;
const MAX_ZOOM = 8;
const ZOOM_STEP = 1.25;
const INFRA_DEFAULTS = {
  road:{width:3,color:"#686f75",height:0},
  sidewalk:{width:.58,color:"#f2b51f",height:0},
  wall:{width:.34,color:"#07539a",height:2.55},
  fence:{width:.12,color:"#252c31",height:2.65}
};
const DRAW_TOOLS = {
  "road-exterior":{kind:"infrastructure",geometry:"line",type:"road",category:"avenue",prefix:"VIA-EXT",label:"Avenida / calle exterior",defaults:INFRA_DEFAULTS.road,markings:{center:"dashed",edges:true}},
  "road-interior":{kind:"infrastructure",geometry:"line",type:"road",category:"circulation",prefix:"VIA-INT",label:"Circulación interna",defaults:{width:.82,color:"#686f75",height:0},markings:{}},
  sidewalk:{kind:"infrastructure",geometry:"line",type:"sidewalk",category:"sidewalk",prefix:"ACE",label:"Vereda / acera",defaults:INFRA_DEFAULTS.sidewalk},
  wall:{kind:"infrastructure",geometry:"line",type:"wall",category:"perimeter",prefix:"MUR",label:"Muro perimetral",defaults:INFRA_DEFAULTS.wall},
  fence:{kind:"infrastructure",geometry:"line",type:"fence",category:"perimeter",prefix:"REJ",label:"Reja perimetral",defaults:INFRA_DEFAULTS.fence},
  tower:{kind:"element",geometry:"area",category:"tor",prefix:"TOR",label:"Torre"},
  pavilion:{kind:"element",geometry:"area",category:"pab",prefix:"PAB",label:"Pabellón"},
  prefab:{kind:"element",geometry:"area",category:"aul",prefix:"AUL",label:"Aula prefabricada"},
  building:{kind:"element",geometry:"area",category:"edi",prefix:"EDIF",label:"Edificio / taller"},
  singular:{kind:"element",geometry:"area",category:"pir",prefix:"ESP",label:"Edificio singular"},
  sports:{kind:"element",geometry:"area",category:"dep",prefix:"DEP",label:"Cancha / losa deportiva"},
  green:{kind:"element",geometry:"area",category:"ver",prefix:"VER",label:"Área verde / jardín"},
  courtyard:{kind:"element",geometry:"area",category:"pat",prefix:"PAT",label:"Patio / plaza"},
  services:{kind:"element",geometry:"area",category:"com",prefix:"COM",label:"Comedor / servicios"},
  parking:{kind:"element",geometry:"area",category:"pat",prefix:"EST",label:"Estacionamiento"},
  car:{kind:"element",geometry:"area",category:"car",prefix:"CAR",label:"Vehículo / carro"},
  lamp:{kind:"element",geometry:"point",category:"lamp",prefix:"POSTE",label:"Poste de luz (marcador)",radius:9}
};
const ELEMENT_CATEGORY_LABELS = {
  tor:"Torre",pab:"Pabellón",aul:"Aula prefabricada",edi:"Edificio / taller",pir:"Edificio singular",
  dep:"Cancha / área deportiva",ver:"Área verde / jardín",pat:"Patio / estacionamiento",
  com:"Comedor / servicios",cir:"Acceso / circulación",access:"Acceso pendiente",car:"Vehículo",
  lamp:"Poste de luz (marcador)"
};
const ELEMENT_GROUPS = {
  tor:"Torres",pab:"Pabellones",aul:"Aulas prefabricadas",edi:"Edificios y talleres",pir:"Edificios singulares",
  dep:"Deportes",ver:"Áreas verdes y jardines",pat:"Patios y estacionamientos",com:"Comedor y servicios",
  cir:"Accesos y circulación",access:"Accesos pendientes",car:"Vehículos",lamp:"Postes de luz (marcadores)"
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}
function svgNode(name, attributes = {}) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}
function pathPoints(path) {
  const tokens=String(path).match(/[a-zA-Z]|[-+]?(?:\d*\.)?\d+(?:[eE][-+]?\d+)?/g)||[];
  const points=[];
  let command=null,numbers=[];
  const flush=()=>{
    for(let i=0;i+1<numbers.length;i+=2){
      const x=Number(numbers[i]),y=Number(numbers[i+1]);
      if(Number.isFinite(x)&&Number.isFinite(y))points.push([x,y]);
    }
    numbers=[];
  };
  for(const token of tokens){
    if(/^[a-zA-Z]$/.test(token)){
      flush();command=token;
    }else numbers.push(token);
  }
  flush();
  return points;
}
function readPoints(shape) {
  const type=shape[0];
  if (['r','gl','grs','saw','sol'].includes(type)) {
    const x=Number(shape[1]),y=Number(shape[2]),w=Number(shape[3]),h=Number(shape[4]);
    return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  }
  if (type === 'p') {
    return String(shape[1]).trim().split(/\s+/).map(pair => pair.split(',').map(Number)).filter(pair => pair.length === 2 && pair.every(Number.isFinite));
  }
  if (type === 'c' || type === 'tree') {
    const cx=Number(shape[1]),cy=Number(shape[2]),r=Number(shape[3]);
    return Array.from({length:32},(_,i)=>{
      const a=Math.PI*2*i/32;
      return [cx+Math.cos(a)*r,cy+Math.sin(a)*r];
    });
  }
  if(type==='trail')return pathPoints(shape[1]);
  return [];
}
function elementPoints(element) {
  const collect=value=>Array.isArray(value)?value.map(p=>[Number(p[0]),Number(p[1])]).filter(p=>p.every(Number.isFinite)):[];
  if(Array.isArray(element.points)){
    return [...collect(element.points),...collect(element.surfaceArea),...(element.edgePaths||[]).flatMap(collect)];
  }
  return (element.shape || []).flatMap(readPoints);
}
function getBounds(element) {
  const points=elementPoints(element);
  if(!points.length)return null;
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  let minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  if(maxX-minX<2){minX-=1;maxX+=1;}
  if(maxY-minY<2){minY-=1;maxY+=1;}
  return {x:minX,y:minY,width:maxX-minX,height:maxY-minY,centerX:(minX+maxX)/2,centerY:(minY+maxY)/2};
}
function transformPoint(x,y,bounds,transform) {
  const sx=transform.sx,sy=transform.sy,angle=transform.angle;
  const dx=(x-bounds.centerX)*sx,dy=(y-bounds.centerY)*sy;
  const cos=Math.cos(angle),sin=Math.sin(angle);
  return [
    bounds.centerX+cos*dx-sin*dy+transform.dx,
    bounds.centerY+sin*dx+cos*dy+transform.dy
  ];
}
function fmt(n) {
  return String(Math.round(n*100)/100);
}
function transformRectLike(shape,bounds,transform) {
  const x=Number(shape[1]),y=Number(shape[2]),w=Number(shape[3]),h=Number(shape[4]);
  const points=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(p=>transformPoint(p[0],p[1],bounds,transform));
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  return [shape[0],Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys),...shape.slice(5)];
}
function transformOrientation(value,transform){
  const vectors={west:[-1,0],east:[1,0],north:[0,-1],south:[0,1]};
  let [x,y]=vectors[value||"west"]||vectors.west;
  x*=transform.sx??1;
  y*=transform.sy??1;
  const angle=Number(transform.angle)||0,cos=Math.cos(angle),sin=Math.sin(angle);
  const rx=cos*x-sin*y,ry=sin*x+cos*y;
  if(Math.abs(rx)>Math.abs(ry))return rx<0?"west":"east";
  return ry<0?"north":"south";
}
function transformElement(base,transform) {
  const bounds=getBounds(base);
  if(!bounds)return clone(base);
  const result=clone(base);
  if(Array.isArray(base.points)){
    const mapPoints=points=>(points||[]).map(point=>transformPoint(Number(point[0]),Number(point[1]),bounds,transform));
    result.points=mapPoints(base.points);
    if(Array.isArray(base.surfaceArea))result.surfaceArea=mapPoints(base.surfaceArea);
    if(Array.isArray(base.edgePaths))result.edgePaths=base.edgePaths.map(mapPoints);
    const scale=Math.sqrt(Math.abs(transform.sx*transform.sy));
    if(Number.isFinite(result.width))result.width=Math.max(.05,result.width*scale);
    if(Number.isFinite(result.thickness))result.thickness=Math.max(.05,result.thickness*scale);
    if(result.orientation)result.orientation=transformOrientation(result.orientation,transform);
    return result;
  }
  result.shape=(base.shape||[]).map(shape=>{
    const type=shape[0];
    if(type==='r'){
      const mapped=transformRectLike(shape,bounds,transform);
      if(Math.abs(transform.angle)<0.000001)return mapped;
      const x=Number(shape[1]),y=Number(shape[2]),w=Number(shape[3]),h=Number(shape[4]);
      const points=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(p=>transformPoint(p[0],p[1],bounds,transform));
      return ['p',points.map(p=>fmt(p[0])+','+fmt(p[1])).join(' '),...shape.slice(5)];
    }
    if(['gl','grs','saw','sol'].includes(type))return transformRectLike(shape,bounds,transform);
    if(type==='p'){
      const points=readPoints(shape).map(p=>transformPoint(p[0],p[1],bounds,transform));
      return ['p',points.map(p=>fmt(p[0])+','+fmt(p[1])).join(' '),...shape.slice(2)];
    }
    if(type==='c'||type==='tree'){
      const cx=Number(shape[1]),cy=Number(shape[2]),radius=Number(shape[3]);
      const center=transformPoint(cx,cy,bounds,transform);
      const scale=type==='tree'
        ? Math.sqrt(Math.abs(transform.sx*transform.sy))
        : (Math.abs(transform.sx-transform.sy)<0.000001?Math.abs(transform.sx):Math.sqrt(Math.abs(transform.sx*transform.sy)));
      return [type,center[0],center[1],radius*scale,...shape.slice(4)];
    }
    if(type==='trail'){
      const tokens=String(shape[1]).match(/[a-zA-Z]|[-+]?(?:\d*\.)?\d+(?:[eE][-+]?\d+)?/g)||[];
      const output=[];
      let numbers=[];
      const flush=()=>{
        for(let i=0;i+1<numbers.length;i+=2){
          const p=transformPoint(Number(numbers[i]),Number(numbers[i+1]),bounds,transform);
          output.push(fmt(p[0]),fmt(p[1]));
        }
        numbers=[];
      };
      for(const token of tokens){
        if(/^[a-zA-Z]$/.test(token)){flush();output.push(token);}
        else numbers.push(token);
      }
      flush();
      return ['trail',output.join(' '),...shape.slice(2)];
    }
    return clone(shape);
  });
  if(result.orientation)result.orientation=transformOrientation(result.orientation,transform);
  const nextBounds=getBounds(result);
  if(nextBounds){
    result.svgBounds={
      ...(base.svgBounds||{}),
      ...Object.fromEntries(['x','y','width','height','centerX','centerY'].map(key=>[key,nextBounds[key]]))
    };
  }
  return result;
}
function drawPrimitive(shape) {
  if(['r','gl','grs','saw','sol'].includes(shape[0]))return svgNode('rect',{x:shape[1],y:shape[2],width:shape[3],height:shape[4],rx:1});
  if(shape[0]==='c'||shape[0]==='tree')return svgNode('circle',{cx:shape[1],cy:shape[2],r:shape[3]});
  if(shape[0]==='p'){
    const points=readPoints(shape);
    if(points.length>=3)return svgNode('polygon',{points:points.map(p=>p.join(',')).join(' ')});
  }
  if(shape[0]==='trail')return svgNode('path',{d:shape[1],fill:'none'});
  return null;
}
function listLabel(element) {
  const label=(element.id ? element.id+' · ' : '')+(element.name||'Elemento sin nombre');
  return getBounds(element) ? label : label+' · sin huella editable';
}

export function createCroquisEditor({root,initialData}) {
  const svg=root.querySelector('#croquis-svg');
  const list=root.querySelector('#editor-elements');
  const listCount=root.querySelector('#editor-elements-count');
  const propertiesSection=root.querySelector('#editor-properties-section');
  const search=root.querySelector('#editor-search');
  const status=root.querySelector('#editor-status');
  const undoButton=root.querySelector('#editor-undo');
  const redoButton=root.querySelector('#editor-redo');
  const closeButton=root.querySelector('#editor-close');
  const zoomInButton=root.querySelector('#editor-zoom-in');
  const zoomOutButton=root.querySelector('#editor-zoom-out');
  const zoomFitButton=root.querySelector('#editor-zoom-fit');
  const zoomValue=root.querySelector('#editor-zoom-value');
  const downloadButton=root.querySelector('#editor-download');
  const discardPreviewButton=root.querySelector('#editor-discard-preview');
  const importButton=root.querySelector('#editor-import-button');
  const importFileInput=root.querySelector('#editor-import-file');
  const elementProperties=root.querySelector('#editor-element-properties');
  const elementIdInput=root.querySelector('#editor-element-id');
  const elementNameInput=root.querySelector('#editor-element-name');
  const elementCategoryInput=root.querySelector('#editor-element-category');
  const elementStatusInput=root.querySelector('#editor-element-status');
  const elementBoundsOutput=root.querySelector('#editor-element-bounds');
  const elementApplyButton=root.querySelector('#editor-element-apply');
  const elementDeleteButton=root.querySelector('#editor-element-delete');
  const featureDeleteButton=root.querySelector('#editor-feature-delete');
  const rotateLeftButton=root.querySelector('#editor-rotate-left');
  const rotateRightButton=root.querySelector('#editor-rotate-right');
  let original=clone(initialData);
  let working=clone(initialData);
  let selectedId=null;
  let undoStack=[];
  let redoStack=[];
  let gesture=null;
  let isOpen=false;
  let viewBox={x:0,y:0,width:VIEW_WIDTH,height:VIEW_HEIGHT};
  let panGesture=null;
  let spacePanning=false;

  const referenceImage=svg.querySelector('#croquis-reference-image') || svg.querySelector('image');
  let selectedKind='infrastructure';
  let drawingMode=false;
  let drawingGesture=null;
  let drawingPreview=null;
  let featureCounter=1;
  const drawToggle=root.querySelector('#editor-draw-toggle');
  const newTypeInput=root.querySelector('#editor-new-type');
  const newNameInput=root.querySelector('#editor-new-name');
  const properties=root.querySelector('#editor-properties');
  const featureNameInput=root.querySelector('#editor-feature-name');
  const featureTypeInput=root.querySelector('#editor-feature-type');
  const featureWidthInput=root.querySelector('#editor-feature-width');
  const featureHeightInput=root.querySelector('#editor-feature-height');
  const featureMarkingsInput=root.querySelector('#editor-feature-markings');
  const featureApplyButton=root.querySelector('#editor-feature-apply');

  function collection(source=working,kind=selectedKind) {
    if(kind==='infrastructure'){
      source.infrastructure=source.infrastructure||[];
      return source.infrastructure;
    }
    return source.elements;
  }
  function getElement(id,source=working,kind=selectedKind) {
    return collection(source,kind).find(element=>element.id===id)
      || source.elements.find(element=>element.id===id)
      || (source.infrastructure||[]).find(element=>element.id===id);
  }
  function setStatus(message) {
    status.textContent=message;
  }
  function updateZoomReadout() {
    const zoom=Math.round((VIEW_WIDTH/viewBox.width)*100);
    zoomValue.value=zoom+'%';
    zoomValue.textContent=zoom+'%';
    zoomValue.title='Zoom '+zoom+' % · máximo 800 %';
  }
  function applyViewBox(next) {
    viewBox={...next};
    const values=[viewBox.x,viewBox.y,viewBox.width,viewBox.height].map(value=>Number(value.toFixed(3)));
    svg.setAttribute('viewBox',values.join(' '));
    updateZoomReadout();
  }
  function resetZoom() {
    applyViewBox({x:0,y:0,width:VIEW_WIDTH,height:VIEW_HEIGHT});
  }
  function zoomAt(point,factor) {
    const currentZoom=VIEW_WIDTH/viewBox.width;
    const nextZoom=Math.max(MIN_ZOOM,Math.min(MAX_ZOOM,currentZoom*factor));
    if(Math.abs(nextZoom-currentZoom)<0.0001)return;
    const nextWidth=VIEW_WIDTH/nextZoom;
    const nextHeight=VIEW_HEIGHT/nextZoom;
    const anchorX=(point.x-viewBox.x)/viewBox.width;
    const anchorY=(point.y-viewBox.y)/viewBox.height;
    applyViewBox({
      x:point.x-anchorX*nextWidth,
      y:point.y-anchorY*nextHeight,
      width:nextWidth,
      height:nextHeight
    });
  }
  function zoomFromCenter(factor) {
    zoomAt({x:viewBox.x+viewBox.width/2,y:viewBox.y+viewBox.height/2},factor);
  }
  function beginPan(event) {
    panGesture={pointerId:event.pointerId,lastX:event.clientX,lastY:event.clientY};
    svg.classList.add('is-panning');
    svg.setPointerCapture(event.pointerId);
    event.preventDefault();
  }
  function movePan(event) {
    if(!panGesture)return;
    const rect=svg.getBoundingClientRect();
    const aspect=viewBox.width/viewBox.height;
    const renderedWidth=Math.min(rect.width,rect.height*aspect);
    if(renderedWidth<=0)return;
    const pixelsPerUnit=renderedWidth/viewBox.width;
    const dx=(event.clientX-panGesture.lastX)/pixelsPerUnit;
    const dy=(event.clientY-panGesture.lastY)/pixelsPerUnit;
    panGesture.lastX=event.clientX;
    panGesture.lastY=event.clientY;
    applyViewBox({...viewBox,x:viewBox.x-dx,y:viewBox.y-dy});
    event.preventDefault();
  }
  function finishPan() {
    panGesture=null;
    svg.classList.remove('is-panning');
  }
  function updateHistoryButtons() {
    undoButton.disabled=undoStack.length===0;
    redoButton.disabled=redoStack.length===0;
    undoButton.style.opacity=undoButton.disabled?'.45':'1';
    redoButton.style.opacity=redoButton.disabled?'.45':'1';
  }
  function getSvgPoint(event) {
    const point=svg.createSVGPoint();
    point.x=event.clientX;
    point.y=event.clientY;
    const matrix=svg.getScreenCTM();
    if(!matrix)return {x:0,y:0};
    const local=point.matrixTransform(matrix.inverse());
    return {x:local.x,y:local.y};
  }
  function addObjectGroup(element,layer) {
    const group=svgNode('g',{class:'editor-object editor-object-'+(element.category||'generic'),'data-id':element.id,'data-kind':'element','data-category':element.category||''});
    for(const shape of element.shape||[]){
      const node=drawPrimitive(shape);
      if(node)group.appendChild(node);
    }
    if(element.category==='lamp'){
      const bounds=getBounds(element);
      if(bounds){
        const cx=bounds.centerX,cy=bounds.centerY;
        group.appendChild(svgNode('line',{class:'editor-lamp-cross',x1:cx-11,y1:cy,x2:cx+11,y2:cy}));
        group.appendChild(svgNode('line',{class:'editor-lamp-cross',x1:cx,y1:cy-11,x2:cx,y2:cy+11}));
        group.appendChild(svgNode('circle',{class:'editor-lamp-core',cx,cy,r:2.4}));
      }
    }
    if(['car','access'].includes(element.category)){
      const bounds=getBounds(element);
      if(bounds){
        const cx=bounds.centerX,cy=bounds.centerY,size=Math.max(5,Math.min(10,Math.min(bounds.width,bounds.height)*.24));
        const direction=element.orientation||'west';
        const vectors={west:[-1,0],east:[1,0],north:[0,-1],south:[0,1]};
        const [dx,dy]=vectors[direction]||vectors.west,px=-dy,py=dx;
        const tip=[cx+dx*size,cy+dy*size];
        const left=[cx-dx*size*.65+px*size*.65,cy-dy*size*.65+py*size*.65];
        const right=[cx-dx*size*.65-px*size*.65,cy-dy*size*.65-py*size*.65];
        group.appendChild(svgNode('polygon',{class:'editor-direction-marker',points:[tip,left,right].map(p=>p.join(',')).join(' ')}));
      }
    }
    if(group.childNodes.length){
      if(element.id===selectedId&&selectedKind==='element')group.classList.add('selected');
      layer.appendChild(group);
    }
  }
  function addInfrastructureGroup(feature,layer){
    const group=svgNode('g',{class:'editor-infrastructure','data-id':feature.id,'data-kind':'infrastructure'});
    const points=(feature.points||[]).map(p=>p.join(',')).join(' ');
    const type=feature.type||'road';
    const colors={road:feature.color||'#686f75',sidewalk:feature.color||'#f2b51f',wall:feature.color||'#07539a',fence:feature.color||'#252c31'};
    if(feature.surfaceArea?.length>=3){
      const polygon=svgNode('polygon',{points:feature.surfaceArea.map(p=>p.join(',')).join(' '),fill:colors[type],stroke:colors[type],'stroke-width':.8});
      group.appendChild(polygon);
    }else if(type==='sidewalk'){
      const width=Math.max(2,(Number(feature.width)||.58)/.05);
      group.appendChild(svgNode('polyline',{points,fill:'none',stroke:colors[type],'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'}));
    }else if(type==='wall'||type==='fence'||(type==='road'&&!feature.surfaceOnly)){
      const width=type==='road'?Math.max(1,(Number(feature.width)||2.4)/.05):type==='wall'?Math.max(2,(Number(feature.thickness)||.34)/.05):Math.max(1,(Number(feature.thickness)||.12)/.05);
      const path=svgNode('polyline',{points,fill:'none',stroke:colors[type]||'#777','stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'});
      if(type==='fence')path.setAttribute('stroke-dasharray','3 2');
      group.appendChild(path);
    }
    if(type==='road'&&feature.markings?.center==='dashed'){
      group.appendChild(svgNode('polyline',{points,fill:'none',stroke:'#f4f1e8','stroke-width':1.2,'stroke-dasharray':'18 20','stroke-linecap':'butt'}));
    }
    if(type==='road'&&feature.markings?.edges){
      const paths=Array.isArray(feature.edgePaths)&&feature.edgePaths.length?feature.edgePaths:[];
      for(const edge of paths){
        group.appendChild(svgNode('polyline',{points:edge.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#f4f1e8','stroke-width':1.15}));
      }
    }
    if(feature.label&&feature.name&&feature.points?.length){
      const p=feature.points[Math.floor((feature.points.length-1)/2)];
      const label=svgNode('text',{x:p[0],y:p[1]-5,'font-size':30,'font-weight':800,'text-anchor':'middle',fill:'#fff','paint-order':'stroke','stroke':'#25313b','stroke-width':4});
      label.textContent=feature.name;group.appendChild(label);
    }
    if(feature.id===selectedId&&selectedKind==='infrastructure')group.classList.add('selected');
    layer.appendChild(group);
  }
  function drawSelection(layer,element) {
    if(!element)return;
    const b=getBounds(element);
    if(!b)return;
    layer.appendChild(svgNode('rect',{
      class:'editor-selection-box',
      x:b.x,y:b.y,width:b.width,height:b.height
    }));
    const handles=[
      ['nw',b.x,b.y],['n',b.centerX,b.y],['ne',b.x+b.width,b.y],
      ['e',b.x+b.width,b.centerY],['se',b.x+b.width,b.y+b.height],
      ['s',b.centerX,b.y+b.height],['sw',b.x,b.y+b.height],['w',b.x,b.centerY]
    ];
    const hLayer=svgNode('g',{class:'editor-handles'});
    for(const [name,x,y] of handles){
      hLayer.appendChild(svgNode('rect',{
        class:'editor-handle','data-handle':name,
        x:x-HANDLE_SIZE/2,y:y-HANDLE_SIZE/2,width:HANDLE_SIZE,height:HANDLE_SIZE,
        rx:1
      }));
    }
    const rotateY=b.y-ROTATE_OFFSET;
    layer.appendChild(svgNode('line',{class:'editor-rotate-stem',x1:b.centerX,y1:b.y,x2:b.centerX,y2:rotateY}));
    layer.appendChild(svgNode('circle',{
      class:'editor-rotate-handle','data-handle':'rotate',
      cx:b.centerX,cy:rotateY,r:6
    }));
    layer.appendChild(hLayer);
  }
  function renderCanvas() {
    // La imagen original del usuario ocupa el lienzo completo 2048 × 1462.
    // No se aplica máscara exterior: calles, flechas, cruces y rótulos ya forman parte de la referencia.
    svg.replaceChildren();
    if(referenceImage)svg.appendChild(referenceImage);

    const objectLayer=svgNode('g',{class:'editor-object-layer'});
    for(const element of working.elements||[])addObjectGroup(element,objectLayer);
    for(const feature of working.infrastructure||[])addInfrastructureGroup(feature,objectLayer);
    svg.appendChild(objectLayer);

    const selectionLayer=svgNode('g',{class:'editor-selection-layer'});
    drawSelection(selectionLayer,selectedId?getElement(selectedId):null);
    svg.appendChild(selectionLayer);
  }
  function infrastructureMeta(item){
    if(item.type==='road')return item.category==='avenue'
      ? {typeLabel:'AVENIDA / CALLE',group:'Avenidas y calles'}
      : {typeLabel:'CIRCULACIÓN INTERNA',group:'Circulaciones internas'};
    if(item.type==='sidewalk')return {typeLabel:'VEREDA / ACERA',group:'Veredas y aceras'};
    if(item.type==='wall')return {typeLabel:'MURO',group:'Muros perimetrales'};
    if(item.type==='fence')return {typeLabel:'REJA',group:'Rejas perimetrales'};
    return {typeLabel:'INFRAESTRUCTURA',group:'Otras infraestructuras'};
  }
  function renderList() {
    list.replaceChildren();
    const query=search.value.trim().toLocaleLowerCase('es');
    const entries=[
      ...(working.elements||[]).map(item=>({item,kind:'element'})),
      ...(working.infrastructure||[]).map(item=>({item,kind:'infrastructure'}))
    ];
    const groups=new Map();
    let visibleCount=0;
    for(const entry of entries){
      const meta=entry.kind==='infrastructure'
        ? infrastructureMeta(entry.item)
        : {typeLabel:ELEMENT_CATEGORY_LABELS[entry.item.category]||String(entry.item.category||'ELEMENTO').toLocaleUpperCase('es'),
           group:ELEMENT_GROUPS[entry.item.category]||'Otros elementos'};
      const item=entry.item;
      const searchable=[meta.group,meta.typeLabel,item.id,item.name,item.category,item.type].join(' ').toLocaleLowerCase('es');
      if(query&&!searchable.includes(query))continue;
      if(!groups.has(meta.group))groups.set(meta.group,[]);
      groups.get(meta.group).push({...entry,meta});
      visibleCount++;
    }
    listCount.textContent=query?visibleCount+' / '+entries.length+' objetos':entries.length+' objetos';
    if(!visibleCount){
      const empty=document.createElement('p');
      empty.className='editor-empty-list';
      empty.textContent=query?'No se encontraron objetos con ese filtro.':'Todavía no hay objetos registrados.';
      list.appendChild(empty);
      return;
    }
    let groupIndex=0;
    for(const [group,items] of groups){
      const details=document.createElement('details');
      details.className='editor-element-group';
      details.open=!!query||items.some(entry=>entry.item.id===selectedId&&entry.kind===selectedKind)||groupIndex===0;
      const summary=document.createElement('summary');
      const groupName=document.createElement('span');
      groupName.textContent=group;
      const count=document.createElement('span');
      count.className='editor-group-count';
      count.textContent=String(items.length);
      summary.append(groupName,count);
      details.appendChild(summary);
      const body=document.createElement('div');
      body.className='editor-element-group-items';
      for(const entry of items){
        const item=entry.item,kind=entry.kind;
        const button=document.createElement('button');
        button.type='button';
        button.className='editor-element'+(item.id===selectedId&&kind===selectedKind?' active':'');
        button.dataset.id=item.id;
        button.dataset.kind=kind;
        const type=document.createElement('span');
        type.className='editor-element-type';
        type.textContent=entry.meta.typeLabel;
        const name=document.createElement('span');
        name.className='editor-element-name';
        name.textContent=(item.id?item.id+' · ':'')+(item.name||'Elemento sin nombre');
        button.append(type,name);
        if(!getBounds(item)){
          const pending=document.createElement('span');
          pending.className='editor-element-no-shape';
          pending.textContent='Sin huella';
          button.appendChild(pending);
        }
        button.dataset.search=([entry.meta.group,entry.meta.typeLabel,item.id,item.name||''].join(' ')).toLocaleLowerCase('es');
        button.addEventListener('click',()=>select(item.id,kind));
        body.appendChild(button);
      }
      details.appendChild(body);
      list.appendChild(details);
      groupIndex++;
    }
  }
  function syncProperties(){
    const feature=selectedKind==='infrastructure'&&selectedId?getElement(selectedId):null;
    const element=selectedKind==='element'&&selectedId?getElement(selectedId):null;
    const selected=selectedId?getElement(selectedId):null;
    const canRotate=!!selected&&!!getBounds(selected);
    rotateLeftButton.hidden=!canRotate;
    rotateRightButton.hidden=!canRotate;
    properties.hidden=!feature;
    elementProperties.hidden=!element;
    propertiesSection.hidden=!selected;
    if(selected)propertiesSection.open=true;

    if(feature){
      featureNameInput.value=feature.name||'';
      featureTypeInput.value=feature.type==='road'?(feature.category==='avenue'?'road-exterior':'road-interior'):(feature.type||'road-interior');
      const tool=DRAW_TOOLS[featureTypeInput.value];
      featureWidthInput.value=feature.type==='wall'||feature.type==='fence'?(feature.thickness??tool?.defaults?.width??.34):(feature.width??tool?.defaults?.width??.82);
      featureHeightInput.value=feature.height??tool?.defaults?.height??2.55;
      featureMarkingsInput.value=feature.markings?.edges?'center-edges':feature.markings?.center==='dashed'?'center':'none';
      featureHeightInput.disabled=feature.type!=='wall'&&feature.type!=='fence';
      featureMarkingsInput.disabled=feature.type!=='road';
    }
    if(element){
      const bounds=getBounds(element);
      elementIdInput.value=element.id||'';
      elementNameInput.value=element.name||'';
      elementCategoryInput.value=(ELEMENT_CATEGORY_LABELS[element.category]||element.category||'Sin tipo')+' ('+(element.category||'—')+')';
      elementStatusInput.value=element.status||'Por verificar';
      elementBoundsOutput.textContent=bounds
        ? 'Posición: X '+fmt(bounds.x)+' · Y '+fmt(bounds.y)+' px\\nTamaño: '+fmt(bounds.width)+' × '+fmt(bounds.height)+' px'
        : 'Este registro todavía no tiene una huella geométrica.';
    }
  }
  function select(id,kind='element') {
    selectedId=id;selectedKind=kind;
    renderCanvas();renderList();syncProperties();
    const item=getElement(id);
    setStatus(item?(kind==='infrastructure'?'Infraestructura: ':'Elemento: ')+listLabel(item)+' seleccionado.':'Selecciona un objeto del croquis o del inventario agrupado por tipo.');
  }
  function beginGesture(mode,event,handle=null) {
    const point=getSvgPoint(event);
    const element=getElement(selectedId);
    const bounds=element&&getBounds(element);
    if(!element||!bounds)return;
    gesture={
      mode,handle,point,bounds,
      baseElement:clone(element),
      before:clone(working),
      kind:selectedKind,
      changed:false,
      startAngle:Math.atan2(point.y-bounds.centerY,point.x-bounds.centerX)
    };
    svg.setPointerCapture(event.pointerId);
    event.preventDefault();
  }
  function resizeTransform(point) {
    const g=gesture,b=g.bounds,h=g.handle;
    const west=h.includes('w'),east=h.includes('e'),north=h.includes('n'),south=h.includes('s');
    const anchorX=west?b.x+b.width:east?b.x:b.centerX;
    const anchorY=north?b.y+b.height:south?b.y:b.centerY;
    const startX=west?b.x:east?b.x+b.width:b.centerX;
    const startY=north?b.y:south?b.y+b.height:b.centerY;
    const sx=(west||east)?Math.max(.05,Math.abs(point.x-anchorX)/Math.max(.001,Math.abs(startX-anchorX))):1;
    const sy=(north||south)?Math.max(.05,Math.abs(point.y-anchorY)/Math.max(.001,Math.abs(startY-anchorY))):1;
    const centerX=(anchorX+point.x)/2,centerY=(anchorY+point.y)/2;
    const baseCenterX=b.centerX,baseCenterY=b.centerY;
    const transformedCenterX=anchorX+(baseCenterX-anchorX)*sx;
    const transformedCenterY=anchorY+(baseCenterY-anchorY)*sy;
    return {sx,sy,angle:0,dx:transformedCenterX-baseCenterX,dy:transformedCenterY-baseCenterY};
  }
  function applyGesture(event) {
    if(!gesture)return;
    const point=getSvgPoint(event),g=gesture;
    let transform={sx:1,sy:1,angle:0,dx:0,dy:0};
    if(g.mode==='move'){
      transform.dx=point.x-g.point.x;
      transform.dy=point.y-g.point.y;
    } else if(g.mode==='resize'){
      transform=resizeTransform(point);
    } else if(g.mode==='rotate'){
      transform.angle=Math.atan2(point.y-g.bounds.centerY,point.x-g.bounds.centerX)-g.startAngle;
    }
    const updated=transformElement(g.baseElement,transform);
    const targetCollection=collection(working,g.kind);
    const index=targetCollection.findIndex(element=>element.id===selectedId);
    if(index>=0)targetCollection[index]=updated;
    g.changed=Math.abs(transform.dx)+Math.abs(transform.dy)+Math.abs(transform.sx-1)+Math.abs(transform.sy-1)+Math.abs(transform.angle)>.03;
    renderCanvas();
    if(g.changed)setStatus('Ajustando '+listLabel(updated)+'…');
  }
  function finishGesture() {
    if(!gesture)return;
    if(gesture.changed){
      undoStack.push(gesture.before);
      if(undoStack.length>40)undoStack.shift();
      redoStack=[];
      renderList();syncProperties();
      setStatus('Cambio realizado. Puedes seguir ajustando o descargar campus.json.');
    }
    gesture=null;
    updateHistoryButtons();
  }
  function cancelDrawingPreview(){
    if(drawingPreview){drawingPreview.remove();drawingPreview=null;}
    drawingGesture=null;
  }
  function clampCanvasPoint(point){
    return {x:Math.max(0,Math.min(VIEW_WIDTH,point.x)),y:Math.max(0,Math.min(VIEW_HEIGHT,point.y))};
  }
  function snapToConnectedEndpoint(point){
    let nearest=null,bestDistance=16;
    for(const feature of working.infrastructure||[]){
      for(const endpoint of [feature.points?.[0],feature.points?.[feature.points.length-1]]){
        if(!endpoint)continue;
        const distance=Math.hypot(Number(endpoint[0])-point.x,Number(endpoint[1])-point.y);
        if(distance<bestDistance){bestDistance=distance;nearest={x:Number(endpoint[0]),y:Number(endpoint[1])};}
      }
    }
    return nearest||point;
  }
  function drawingPoint(event,tool){
    let point=clampCanvasPoint(getSvgPoint(event));
    if(tool?.geometry==='point'){
      const radius=Number(tool.radius)||8;
      point={x:Math.max(radius,Math.min(VIEW_WIDTH-radius,point.x)),y:Math.max(radius,Math.min(VIEW_HEIGHT-radius,point.y))};
    }
    if(tool?.kind==='infrastructure'&&tool.geometry==='line')point=snapToConnectedEndpoint(point);
    return point;
  }
  function startDrawing(event){
    const tool=DRAW_TOOLS[newTypeInput.value]||DRAW_TOOLS['road-interior'];
    const point=drawingPoint(event,tool);
    drawingGesture={start:point,end:point,tool};
    drawingPreview=tool.geometry==='point'
      ? svgNode('circle',{cx:point.x,cy:point.y,r:Number(tool.radius)||8,class:'editor-drawing-preview editor-drawing-point'})
      : tool.geometry==='area'
        ? svgNode('rect',{x:point.x,y:point.y,width:0,height:0,class:'editor-drawing-preview editor-drawing-area'})
        : svgNode('line',{x1:point.x,y1:point.y,x2:point.x,y2:point.y,class:'editor-drawing-preview'});
    svg.appendChild(drawingPreview);svg.setPointerCapture(event.pointerId);event.preventDefault();
  }
  function updateDrawing(event){
    if(!drawingGesture)return;
    const point=drawingPoint(event,drawingGesture.tool);
    drawingGesture.end=point;
    if(drawingGesture.tool.geometry==='point'){
      drawingPreview.setAttribute('cx',point.x);
      drawingPreview.setAttribute('cy',point.y);
    }else if(drawingGesture.tool.geometry==='area'){
      const x=Math.min(drawingGesture.start.x,point.x),y=Math.min(drawingGesture.start.y,point.y);
      drawingPreview.setAttribute('x',x);drawingPreview.setAttribute('y',y);
      drawingPreview.setAttribute('width',Math.abs(point.x-drawingGesture.start.x));
      drawingPreview.setAttribute('height',Math.abs(point.y-drawingGesture.start.y));
    }else{
      drawingPreview.setAttribute('x1',drawingGesture.start.x);drawingPreview.setAttribute('y1',drawingGesture.start.y);
      drawingPreview.setAttribute('x2',point.x);drawingPreview.setAttribute('y2',point.y);
    }
  }
  function nextId(prefix){
    let id;
    do{id=prefix+'-'+String(featureCounter++).padStart(3,'0');}
    while(working.elements.some(item=>item.id===id)||(working.infrastructure||[]).some(item=>item.id===id));
    return id;
  }
  function finishDrawing(){
    if(!drawingGesture)return;
    const {start,end,tool}=drawingGesture;
    const dx=Math.abs(end.x-start.x),dy=Math.abs(end.y-start.y),distance=Math.hypot(dx,dy);
    const type=newTypeInput.value,name=newNameInput.value.trim(),area=tool.geometry==='area',pointTool=tool.geometry==='point';
    const valid=pointTool||(area?(dx>=5&&dy>=5):(distance>=3));
    if(valid){
      const before=clone(working),x=Math.min(start.x,end.x),y=Math.min(start.y,end.y),width=Math.max(1,dx),height=Math.max(1,dy);
      if(tool.kind==='element'){
        const id=nextId(tool.prefix);
        const element=pointTool
          ? (()=>{const radius=Number(tool.radius)||8,cx=end.x,cy=end.y;return {id,category:tool.category,name:name||tool.label+' '+id,status:'Confirmado por usuario',shape:[['c',cx,cy,radius]],svgBounds:{x:cx-radius,y:cy-radius,width:radius*2,height:radius*2,centerX:cx,centerY:cy},sections:[]};})()
          : {id,category:tool.category,name:name||tool.label+' '+id,status:'Confirmado por usuario',orientation:width>=height?'west':'north',shape:[['r',x,y,width,height]],svgBounds:{x,y,width,height,centerX:x+width/2,centerY:y+height/2},sections:[]};
        working.elements.push(element);selectedId=id;selectedKind='element';
      }else{
        const defaults=tool.defaults||INFRA_DEFAULTS.road,id=nextId(tool.prefix);
        const feature={id,type:tool.type,category:tool.category,name:name||tool.label+' '+id,points:[[start.x,start.y],[end.x,end.y]],color:defaults.color};
        if(tool.type==='road'||tool.type==='sidewalk')feature.width=defaults.width;
        else{feature.thickness=defaults.width;feature.height=defaults.height;if(tool.type==='fence')feature.baseHeight=.72;}
        if(tool.type==='road')feature.markings=clone(tool.markings||{});
        if(tool.type==='sidewalk')feature.surface='concrete';
        working.infrastructure.push(feature);selectedId=id;selectedKind='infrastructure';
      }
      undoStack.push(before);if(undoStack.length>40)undoStack.shift();redoStack=[];
      setStatus(pointTool?'Creado: '+(name||tool.label)+' en el croquis.':'Creado: '+(name||tool.label)+'. Sus extremos se ajustaron a conexiones cercanas si había alguna.');
    }else setStatus(area?'Dibujo cancelado: define un ancho y alto mayores a 5 px.':'Dibujo cancelado: traza un tramo más largo.');
    cancelDrawingPreview();drawingMode=false;drawToggle.textContent='Dibujar objeto';drawToggle.classList.remove('active');
    renderCanvas();renderList();syncProperties();updateHistoryButtons();
  }
  zoomInButton.addEventListener('click',()=>zoomFromCenter(ZOOM_STEP));
  zoomOutButton.addEventListener('click',()=>zoomFromCenter(1/ZOOM_STEP));
  zoomFitButton.addEventListener('click',resetZoom);
  svg.addEventListener('wheel',event=>{
    event.preventDefault();
    zoomAt(getSvgPoint(event),event.deltaY<0?ZOOM_STEP:1/ZOOM_STEP);
  },{passive:false});
  svg.addEventListener('pointerdown',event=>{
    if(event.button===1||(spacePanning&&event.button===0)){beginPan(event);return;}
    if(drawingMode){startDrawing(event);return;}
    const handleNode=event.target.closest('[data-handle]');
    if(handleNode&&selectedId){
      beginGesture(handleNode.dataset.handle==='rotate'?'rotate':'resize',event,handleNode.dataset.handle);
      return;
    }
    const object=event.target.closest('[data-id]');
    if(object&&object.dataset.id){
      const id=object.dataset.id,kind=object.dataset.kind||'element';
      if(id!==selectedId||kind!==selectedKind)select(id,kind);
      beginGesture('move',event);
      return;
    }
    if(selectedId){
      selectedId=null;
      renderCanvas();renderList();syncProperties();
      setStatus('Sin selección. Elige un tipo y pulsa Dibujar objeto, o selecciona un elemento del inventario.');
    }
  });
  svg.addEventListener('pointermove',event=>{
    if(panGesture){movePan(event);return;}
    if(drawingGesture)updateDrawing(event);else applyGesture(event);
  });
  svg.addEventListener('pointerup',()=>{
    if(panGesture){finishPan();return;}
    if(drawingGesture)finishDrawing();else finishGesture();
  });
  svg.addEventListener('pointercancel',()=>{
    if(panGesture){finishPan();return;}
    if(drawingGesture)finishDrawing();else finishGesture();
  });
  drawToggle.addEventListener('click',()=>{
    drawingMode=!drawingMode;
    drawToggle.classList.toggle('active',drawingMode);
    drawToggle.textContent=drawingMode?'Cancelar dibujo':'Dibujar objeto';
    const activeTool=DRAW_TOOLS[newTypeInput.value]||DRAW_TOOLS['road-interior'];
    setStatus(drawingMode
      ? activeTool.geometry==='point'?'Haz clic para colocar '+activeTool.label.toLocaleLowerCase('es')+'.':activeTool.geometry==='line'?'Arrastra para trazar '+activeTool.label.toLocaleLowerCase('es')+'.':'Arrastra para dibujar '+activeTool.label.toLocaleLowerCase('es')+'.'
      :'Modo de dibujo desactivado.');
    if(drawingMode)properties.hidden=true;else cancelDrawingPreview();
  });
  search.addEventListener('input',renderList);
  undoButton.addEventListener('click',()=>{
    if(!undoStack.length)return;
    redoStack.push(clone(working));
    working=undoStack.pop();
    const selected=getElement(selectedId);
    if(!selected||!getBounds(selected))selectedId=null;
    renderCanvas();renderList();syncProperties();updateHistoryButtons();
    setStatus('Se deshizo el último cambio.');
  });
  redoButton.addEventListener('click',()=>{
    if(!redoStack.length)return;
    undoStack.push(clone(working));
    working=redoStack.pop();
    renderCanvas();renderList();syncProperties();updateHistoryButtons();
    setStatus('Se restauró el cambio.');
  });
  function storeUndoSnapshot(){
    undoStack.push(clone(working));if(undoStack.length>40)undoStack.shift();redoStack=[];
  }
  function deleteSelected(kind){
    if(!selectedId||selectedKind!==kind)return;
    const target=collection(working,kind);
    const index=target.findIndex(item=>item.id===selectedId);
    if(index<0)return;
    const item=target[index];
    const label=listLabel(item);
    const noun=kind==='infrastructure'?'tramo':'objeto';
    if(!window.confirm('¿Eliminar '+label+'? Se quitará del JSON de trabajo. Puedes recuperarlo con Deshacer.'))return;
    storeUndoSnapshot();
    const deletedId=selectedId;
    target.splice(index,1);
    for(const section of working.sections||[]){
      if(Array.isArray(section.elements))section.elements=section.elements.filter(id=>id!==deletedId);
    }
    selectedId=null;
    renderCanvas();renderList();syncProperties();updateHistoryButtons();
    setStatus('Se eliminó '+noun+' '+label+'. Usa Deshacer para recuperarlo o descarga campus.json para guardar el cambio.');
  }
  function nudgeSelected(dx,dy){
    if(!selectedId)return false;
    const target=collection(working,selectedKind),index=target.findIndex(item=>item.id===selectedId);
    if(index<0||!getBounds(target[index]))return false;
    storeUndoSnapshot();
    target[index]=transformElement(target[index],{sx:1,sy:1,angle:0,dx,dy});
    renderCanvas();renderList();syncProperties();updateHistoryButtons();
    setStatus('Movido '+listLabel(target[index])+' · '+fmt(dx)+', '+fmt(dy)+' px.');
    return true;
  }
  function rotateSelected(angle){
    if(!selectedId){
      setStatus('Selecciona primero un objeto o tramo para girarlo.');
      return;
    }
    const target=collection(working,selectedKind);
    const index=target.findIndex(item=>item.id===selectedId);
    const element=target[index];
    if(!element||!getBounds(element)){
      setStatus('Este elemento no tiene una geometría que se pueda girar.');
      return;
    }
    storeUndoSnapshot();
    target[index]=transformElement(element,{sx:1,sy:1,angle,dx:0,dy:0});
    renderCanvas();
    renderList();
    syncProperties();
    updateHistoryButtons();
    const degrees=Math.round(angle*180/Math.PI);
    setStatus('Girado '+(degrees>0?'+':'')+degrees+'°: '+listLabel(target[index])+'. El centro se mantuvo en su posición.');
  }
  rotateLeftButton.addEventListener('click',()=>rotateSelected(-Math.PI/2));
  rotateRightButton.addEventListener('click',()=>rotateSelected(Math.PI/2));
  function updateFeatureTypeFields(){
    const tool=DRAW_TOOLS[featureTypeInput.value];
    if(!tool||tool.kind!=='infrastructure')return;
    featureWidthInput.value=tool.defaults.width;
    featureHeightInput.value=tool.defaults.height??2.55;
    featureHeightInput.disabled=tool.type!=='wall'&&tool.type!=='fence';
    featureMarkingsInput.disabled=tool.type!=='road';
    featureMarkingsInput.value=tool.type==='road'?(tool.markings?.edges?'center-edges':tool.markings?.center==='dashed'?'center':'none'):'none';
  }
  featureTypeInput.addEventListener('change',updateFeatureTypeFields);
  featureApplyButton.addEventListener('click',()=>{
    const feature=selectedKind==='infrastructure'?getElement(selectedId):null;
    if(!feature)return;
    const tool=DRAW_TOOLS[featureTypeInput.value];
    if(!tool||tool.kind!=='infrastructure'){setStatus('Selecciona un tipo de infraestructura válido.');return;}
    undoStack.push(clone(working));if(undoStack.length>40)undoStack.shift();redoStack=[];
    feature.name=featureNameInput.value.trim()||feature.name;
    feature.type=tool.type;
    feature.category=tool.category;
    const amount=Math.max(.05,Number(featureWidthInput.value)||tool.defaults.width);
    if(tool.type==='wall'||tool.type==='fence'){
      feature.thickness=amount;
      feature.height=Math.max(.1,Number(featureHeightInput.value)||tool.defaults.height);
      feature.color=tool.defaults.color;
      delete feature.width;
      if(tool.type==='wall')delete feature.baseHeight;
      else feature.baseHeight=feature.baseHeight??.72;
      delete feature.markings;
    }else{
      feature.width=amount;
      delete feature.thickness;delete feature.height;delete feature.baseHeight;
      feature.surface=tool.type==='road'?'asphalt':'concrete';
      feature.color=tool.defaults.color;
      if(tool.type==='road'){
        const marking=featureMarkingsInput.value;
        feature.markings=marking==='center-edges'?{center:'dashed',edges:true}:marking==='center'?{center:'dashed',edges:false}:{};
      }else delete feature.markings;
    }
    renderCanvas();renderList();syncProperties();updateHistoryButtons();
    setStatus('Actualizado: '+tool.label+' · '+listLabel(feature)+'.');
  });
  function validateImportedCampus(value){
    if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('El JSON debe contener un objeto de campus.');
    if(!Array.isArray(value.elements))throw new Error('Falta la colección "elements".');
    if(!Array.isArray(value.infrastructure))throw new Error('Falta la colección "infrastructure".');
    const reference=value.coordinateReference;
    if(reference?.viewBox){
      const dimensions=Array.isArray(reference.viewBox)
        ? reference.viewBox.map(Number)
        : String(reference.viewBox).trim().split(/[\s,]+/).map(Number);
      const width=dimensions.length>=4?dimensions[dimensions.length-2]:dimensions[0];
      const height=dimensions.length>=4?dimensions[dimensions.length-1]:dimensions[1];
      if(width!==VIEW_WIDTH||height!==VIEW_HEIGHT){
        throw new Error('Este archivo usa un lienzo de '+width+' × '+height+'. El editor necesita 2048 × 1462 píxeles para alinearse con croquis-v2.webp.');
      }
    }
    if(reference?.sourceImage){
      const source=String(reference.sourceImage).split(/[\\/]/).pop();
      if(source!=='croquis-v2.webp')throw new Error('El JSON referencia "'+source+'" y no croquis-v2.webp. No se importó para evitar desalineaciones.');
    }
    const ids=new Set();
    for(const [kind,items] of [['elementos',value.elements],['infraestructura',value.infrastructure]]){
      for(const item of items){
        if(!item||typeof item!=='object'||typeof item.id!=='string'||!item.id.trim())throw new Error('Hay un registro sin identificador en '+kind+'.');
        if(ids.has(item.id))throw new Error('El identificador '+item.id+' está repetido.');
        ids.add(item.id);
        if(kind==='elementos'&&!Array.isArray(item.shape))throw new Error('El elemento '+item.id+' no contiene una huella shape válida.');
        if(kind==='infraestructura'){
          if(!Array.isArray(item.points)||item.points.length<2)throw new Error('El tramo '+item.id+' no contiene puntos suficientes.');
          if(item.points.some(point=>!Array.isArray(point)||point.length<2||!Number.isFinite(Number(point[0]))||!Number.isFinite(Number(point[1]))))throw new Error('El tramo '+item.id+' contiene coordenadas inválidas.');
        }
      }
    }
    return {...clone(value),sections:Array.isArray(value.sections)?value.sections:[]};
  }

  discardPreviewButton.addEventListener('click',()=>{
    clearCampusPreview();
    window.location.reload();
  });
  importButton.addEventListener('click',()=>importFileInput.click());
  importFileInput.addEventListener('change',async()=>{
    const file=importFileInput.files?.[0];
    if(!file)return;
    try{
      const parsed=JSON.parse(await file.text());
      const imported=validateImportedCampus(parsed);
      undoStack.push(clone(working));
      if(undoStack.length>40)undoStack.shift();
      redoStack=[];
      working=imported;
      selectedId=null;selectedKind='infrastructure';
      cancelDrawingPreview();drawingMode=false;
      drawToggle.textContent='Dibujar tramo';drawToggle.classList.remove('active');
      renderCanvas();renderList();syncProperties();updateHistoryButtons();
      setStatus('Importado '+file.name+': '+working.elements.length+' elementos y '+working.infrastructure.length+' tramos. La imagen de referencia sigue siendo croquis-v2.webp. Descarga el JSON cuando termines.');
    }catch(error){
      setStatus('No se pudo importar: '+(error?.message||String(error)));
    }finally{
      importFileInput.value='';
    }
  });

  elementApplyButton.addEventListener('click',()=>{
    const element=selectedKind==='element'&&selectedId?getElement(selectedId):null;
    if(!element)return;
    undoStack.push(clone(working));if(undoStack.length>40)undoStack.shift();redoStack=[];
    element.name=elementNameInput.value.trim()||element.name;
    element.status=elementStatusInput.value;
    renderCanvas();renderList();syncProperties();updateHistoryButtons();
    setStatus('Propiedades actualizadas: '+listLabel(element)+'.');
  });
  elementDeleteButton.addEventListener('click',()=>deleteSelected('element'));
  featureDeleteButton.addEventListener('click',()=>deleteSelected('infrastructure'));
  downloadButton.addEventListener('click',()=>{
    const blob=new Blob([JSON.stringify(working,null,2)+'\n'],{type:'application/json;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;link.download='campus.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    setStatus('Descargado campus.json. Reemplaza public/data/campus.json y ejecuta npm run validate:campus.');
  });
  function open() {
    isOpen=true;root.hidden=false;selectedId=null;selectedKind='infrastructure';drawingMode=false;cancelDrawingPreview();
    renderCanvas();renderList();syncProperties();updateHistoryButtons();
    resetZoom();
    setStatus('Croquis completo 2048 × 1462. El inventario está agrupado por tipo y cada herramienta guarda su categoría real. Rueda para zoom; Espacio + arrastrar para desplazarte.');
    document.body.classList.add('croquis-editor-open');
    svg.focus();
  }
  function close() {
    // El JSON editado queda como previsualización de esta pestaña.
    // Al volver al 3D recargamos la escena completa usando esos datos,
    // sin sobrescribir public/data/campus.json ni publicar cambios.
    const saved = writeCampusPreview(working);
    isOpen=false;
    root.hidden=true;
    document.body.classList.remove('croquis-editor-open');
    if (saved) {
      setStatus('JSON aplicado a la previsualización 3D. El archivo publicado no se ha modificado.');
      window.location.reload();
    } else {
      setStatus('No se pudo guardar la previsualización. Descarga campus.json para conservar tus cambios.');
    }
  }
  closeButton.addEventListener('click',close);
  root.addEventListener('keydown',event=>{
    const editingField=event.target.closest('input,select,textarea,[contenteditable="true"]');
    if(event.code==='Space'&&!editingField&&svg.contains(event.target)){
      spacePanning=true;svg.classList.add('pan-ready');event.preventDefault();return;
    }
    if(event.key==='Escape'){close();return;}
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){event.preventDefault();undoButton.click();return;}
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='y'){event.preventDefault();redoButton.click();return;}
    const isArrow=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key);
    if(isArrow&&selectedId&&!editingField){
      const step=event.altKey ? 0.25 : event.shiftKey ? 10 : 1;
      const delta={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[event.key];
      if(nudgeSelected(delta[0],delta[1])){event.preventDefault();event.stopPropagation();}
    }
  });
  root.addEventListener('keyup',event=>{
    if(event.code==='Space'){
      spacePanning=false;
      svg.classList.remove('pan-ready');
    }
  });
  updateHistoryButtons();
  updateZoomReadout();
  return {open,close,getData:()=>clone(working)};
}
