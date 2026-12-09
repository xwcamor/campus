const SVG_NS = 'http://www.w3.org/2000/svg';
const VIEW_WIDTH = 835;
const VIEW_HEIGHT = 645;
const HANDLE_SIZE = 8;
const ROTATE_OFFSET = 24;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}
function svgNode(name, attributes = {}) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}
function pathPoints(path) {
  const tokens=String(path).match(/[a-zA-Z]|[-+]?(?:\\d*\\.)?\\d+(?:[eE][-+]?\\d+)?/g)||[];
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
    return String(shape[1]).trim().split(/\\s+/).map(pair => pair.split(',').map(Number)).filter(pair => pair.length === 2 && pair.every(Number.isFinite));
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
  return (element.shape || []).filter(s=>['r','p','c'].includes(s[0])).flatMap(readPoints);
}
function getBounds(element) {
  const points=elementPoints(element);
  if(!points.length)return null;
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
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
function transformElement(base,transform) {
  const bounds=getBounds(base);
  if(!bounds)return clone(base);
  const result=clone(base);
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
      if(Math.abs(transform.sx-transform.sy)<0.000001){
        return [type,center[0],center[1],radius*Math.abs(transform.sx),...shape.slice(4)];
      }
      const points=Array.from({length:32},(_,i)=>{
        const a=Math.PI*2*i/32;
        return transformPoint(cx+Math.cos(a)*radius,cy+Math.sin(a)*radius,bounds,transform);
      });
      return ['p',points.map(p=>fmt(p[0])+','+fmt(p[1])).join(' '),...shape.slice(4)];
    }
    if(type==='trail'){
      const tokens=String(shape[1]).match(/[a-zA-Z]|[-+]?(?:\\d*\\.)?\\d+(?:[eE][-+]?\\d+)?/g)||[];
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
  return (element.id ? element.id+' · ' : '')+(element.name||'Elemento sin nombre');
}

export function createCroquisEditor({root,initialData}) {
  const svg=root.querySelector('#croquis-svg');
  const list=root.querySelector('#editor-elements');
  const search=root.querySelector('#editor-search');
  const status=root.querySelector('#editor-status');
  const undoButton=root.querySelector('#editor-undo');
  const redoButton=root.querySelector('#editor-redo');
  const closeButton=root.querySelector('#editor-close');
  const downloadButton=root.querySelector('#editor-download');
  const flipHorizontalButton=root.querySelector('#editor-flip-h');
  const flipVerticalButton=root.querySelector('#editor-flip-v');
  let original=clone(initialData);
  let working=clone(initialData);
  let selectedId=null;
  let undoStack=[];
  let redoStack=[];
  let gesture=null;
  let isOpen=false;

  function getElement(id,source=working) {
    return source.elements.find(element=>element.id===id);
  }
  function setStatus(message) {
    status.textContent=message;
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
    const group=svgNode('g',{class:'editor-object', 'data-id':element.id});
    for(const shape of element.shape||[]){
      const node=drawPrimitive(shape);
      if(node)group.appendChild(node);
    }
    if(group.childNodes.length){
      if(element.id===selectedId)group.classList.add('selected');
      layer.appendChild(group);
    }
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
    const image=svg.querySelector('image');
    svg.replaceChildren();
    if(image)svg.appendChild(image);
    const objectLayer=svgNode('g',{class:'editor-object-layer'});
    for(const element of working.elements)addObjectGroup(element,objectLayer);
    svg.appendChild(objectLayer);
    const selectionLayer=svgNode('g',{class:'editor-selection-layer'});
    drawSelection(selectionLayer,getElement(selectedId));
    svg.appendChild(selectionLayer);
  }
  function renderList() {
    list.replaceChildren();
    for(const element of working.elements){
      const button=document.createElement('button');
      button.type='button';
      button.className='editor-element'+(element.id===selectedId?' active':'');
      button.textContent=listLabel(element);
      button.dataset.id=element.id;
      button.hidden=!!search.value && !listLabel(element).toLocaleLowerCase('es').includes(search.value.trim().toLocaleLowerCase('es'));
      button.addEventListener('click',()=>select(element.id));
      list.appendChild(button);
    }
  }
  function select(id) {
    selectedId=id;
    renderCanvas();
    renderList();
    const element=getElement(id);
    setStatus(element ? listLabel(element)+' seleccionado.' : 'Selecciona un elemento del croquis.');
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
    const index=working.elements.findIndex(element=>element.id===selectedId);
    if(index>=0)working.elements[index]=updated;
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
      renderList();
      setStatus('Cambio realizado. Puedes seguir ajustando o descargar campus.json.');
    }
    gesture=null;
    updateHistoryButtons();
  }
  svg.addEventListener('pointerdown',event=>{
    const handleNode=event.target.closest('[data-handle]');
    if(handleNode&&selectedId){
      beginGesture(handleNode.dataset.handle==='rotate'?'rotate':'resize',event,handleNode.dataset.handle);
      return;
    }
    const object=event.target.closest('[data-id]');
    if(object&&object.dataset.id){
      const id=object.dataset.id;
      if(id!==selectedId)select(id);
      beginGesture('move',event);
    }
  });
  svg.addEventListener('pointermove',applyGesture);
  svg.addEventListener('pointerup',finishGesture);
  svg.addEventListener('pointercancel',finishGesture);
  search.addEventListener('input',renderList);
  undoButton.addEventListener('click',()=>{
    if(!undoStack.length)return;
    redoStack.push(clone(working));
    working=undoStack.pop();
    const selected=getElement(selectedId);
    if(!selected||!getBounds(selected))selectedId=null;
    renderCanvas();renderList();updateHistoryButtons();
    setStatus('Se deshizo el último cambio.');
  });
  redoButton.addEventListener('click',()=>{
    if(!redoStack.length)return;
    undoStack.push(clone(working));
    working=redoStack.pop();
    renderCanvas();renderList();updateHistoryButtons();
    setStatus('Se restauró el cambio.');
  });
  function flipSelected(sx,sy) {
    const element=getElement(selectedId);
    if(!element||!getBounds(element)){
      setStatus('Primero selecciona un elemento del croquis.');
      return;
    }
    undoStack.push(clone(working));
    if(undoStack.length>40)undoStack.shift();
    redoStack=[];
    const index=working.elements.findIndex(item=>item.id===selectedId);
    working.elements[index]=transformElement(element,{sx,sy,angle:0,dx:0,dy:0});
    renderCanvas();renderList();updateHistoryButtons();
    setStatus('Elemento volteado. Puedes seguir ajustándolo o descargar campus.json.');
  }
  flipHorizontalButton.addEventListener('click',()=>flipSelected(-1,1));
  flipVerticalButton.addEventListener('click',()=>flipSelected(1,-1));
  downloadButton.addEventListener('click',()=>{
    const blob=new Blob([JSON.stringify(working,null,2)+'\n'],{type:'application/json;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;link.download='campus.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    setStatus('Descargado campus.json. Reemplaza public/data/campus.json y ejecuta npm run validate:campus.');
  });
  function open() {
    isOpen=true;
    root.hidden=false;
    selectedId=null;
    renderCanvas();renderList();updateHistoryButtons();
    setStatus('Selecciona un elemento. El croquis original no se modifica hasta descargar el JSON.');
    document.body.classList.add('croquis-editor-open');
    svg.focus();
  }
  function close() {
    isOpen=false;
    root.hidden=true;
    document.body.classList.remove('croquis-editor-open');
  }
  closeButton.addEventListener('click',close);
  root.addEventListener('keydown',event=>{
    if(event.key==='Escape'){close();return;}
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){
      event.preventDefault();undoButton.click();
    }
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='y'){
      event.preventDefault();redoButton.click();
    }
  });
  updateHistoryButtons();
  return {open,close,getData:()=>clone(working)};
}
