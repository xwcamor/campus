/* 
 * Pabellón modular SENATI adaptado desde el proyecto académico:
 * https://github.com/cxrloz-star/trabajo-final
 * Se reutiliza la geometría del edificio, no su escena exterior ni su aplicación.
 * Coordenadas locales del autor: 66 x 16.2 unidades; altura de nivel: 2.85.
 */
export function createModularPavilion(THREE, options = {}) {
  const { position = { x: 0, z: 0 }, rotation = 0, scale = 1 } = options;
  const W=5.5,H=2.85,CW=2.1,D=8.1,L=66;
  const sx=i=>i*W+(i>=2?6:0)+(i>=4?6:0)+(i>=6?10:0);
  const root=new THREE.Group();
  root.name='Pabellón modular · modelo adaptado del proyecto del alumno';
  const floors=[new THREE.Group(),new THREE.Group()], roof=new THREE.Group();
  floors[1].position.y=3; floors[1].add(roof);
  root.add(floors[0],floors[1]);
  const material=(color,roughness=.82,metalness=0,extra={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});
  const makeTexture=(w,h,paint)=>{const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
  const noise=(c,w,h,n,alpha,lo,hi)=>{for(let i=0;i<n;i++){const v=lo+Math.random()*(hi-lo)|0;c.fillStyle=`rgba(${v},${v},${v},${alpha})`;c.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2.5,1+Math.random()*2.5);}};
  const plaster=makeTexture(256,256,(c,w,h)=>{c.fillStyle='#eef0f2';c.fillRect(0,0,w,h);noise(c,w,h,1500,.10,120,205);for(let i=0;i<24;i++){c.fillStyle='rgba(255,255,255,.20)';c.fillRect(Math.random()*w,0,1+Math.random()*2,h);}});plaster.wrapS=plaster.wrapT=THREE.RepeatWrapping;
  const zinc=makeTexture(256,256,(c,w,h)=>{c.fillStyle='#99a1aa';c.fillRect(0,0,w,h);noise(c,w,h,700,.12,70,140);for(let x=0;x<w;x+=32){c.fillStyle='rgba(40,46,54,.55)';c.fillRect(x,0,3,h);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(x+3,0,2,h);}});zinc.wrapS=zinc.wrapT=THREE.RepeatWrapping;zinc.repeat.set(14,5);
  const porcelain=makeTexture(128,128,(c,w,h)=>{c.fillStyle='#dfe4e8';c.fillRect(0,0,w,h);noise(c,w,h,320,.10,150,215);c.strokeStyle='#aeb6bd';c.lineWidth=3;c.strokeRect(0,0,w,h);c.beginPath();c.moveTo(w/2,0);c.lineTo(w/2,h);c.moveTo(0,h/2);c.lineTo(w,h/2);c.stroke();});porcelain.wrapS=porcelain.wrapT=THREE.RepeatWrapping;porcelain.repeat.set(2,2);
  const classroom=makeTexture(128,128,(c,w,h)=>{c.fillStyle='#c8c0b1';c.fillRect(0,0,w,h);noise(c,w,h,380,.12,120,200);c.strokeStyle='#a29a8c';c.lineWidth=3;c.strokeRect(0,0,w,h);});classroom.wrapS=classroom.wrapT=THREE.RepeatWrapping;classroom.repeat.set(3,3);
  const corridor=makeTexture(128,128,(c,w,h)=>{c.fillStyle='#33363d';c.fillRect(0,0,w,h);noise(c,w,h,520,.16,40,120);for(let i=0;i<6;i++){c.fillStyle='rgba(255,255,255,.04)';c.fillRect(0,Math.random()*h,w,2);}});corridor.wrapS=corridor.wrapT=THREE.RepeatWrapping;corridor.repeat.set(6,2);
  const std=o=>new THREE.MeshStandardMaterial(o);
  const mats={
    wall:std({color:0xe9ebed,map:plaster,roughness:.92,metalness:.02,envMapIntensity:.28}),
    glass:std({color:0xa8d4ee,roughness:.06,metalness:.78,transparent:true,opacity:.5,depthWrite:false,emissive:0xffd9a0,envMapIntensity:1.65}),
    curtain:std({color:0xf3efe6,roughness:.95}),blue:std({color:0x1646a0,roughness:.32,metalness:.62,envMapIntensity:1}),
    navy:std({color:0x1b2f7a,roughness:.6,metalness:.15}),slab:std({color:0x878e97,roughness:.7,metalness:.28}),
    floorC:std({color:0xffffff,map:corridor,roughness:.55,metalness:.12}),floorL:std({color:0xffffff,map:porcelain,roughness:.38,metalness:.05}),
    floorR:std({color:0xffffff,map:classroom,roughness:.78,metalness:.02}),light:new THREE.MeshBasicMaterial({color:0xfff7e2}),
    metal:std({color:0x4c525a,roughness:.38,metalness:.78}),white:std({color:0xf6f6f6,roughness:.35}),
    wood:std({color:0xb08252,roughness:.62}),chair:std({color:0x1f4fb5,roughness:.42}),top:std({color:0xc9cdd3,roughness:.32,metalness:.32}),
    desk:std({color:0x2e3238,roughness:.6,metalness:.25}),screen:std({color:0x0c141c,roughness:.3,emissive:0x2bd7ff,emissiveIntensity:.55}),
    black:std({color:0x14161a,roughness:.5}),door:std({color:0x6d7884,roughness:.5,metalness:.55}),
    tile:std({color:0xffffff,map:porcelain,roughness:.3,metalness:.06}),roof:std({color:0xffffff,map:zinc,roughness:.42,metalness:.68}),
    mirror:std({color:0xdcebf5,roughness:.06,metalness:.98}),stair:std({color:0x2c3038,roughness:.5,metalness:.45}),
    seam:std({color:0xaab1b8,roughness:.6,metalness:.4}),red:std({color:0xc4231a,roughness:.4,metalness:.12})
  };
  const lists=[{}, {}, {}], colliders=[];
  function R(f,m,x0,x1,y0,y1,z0,z1){
    (lists[f][m] ||= []).push([(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,
      Math.max(.001,Math.abs(x1-x0)),Math.max(.001,Math.abs(y1-y0)),Math.max(.001,Math.abs(z1-z0))]);
  }
  function col(f,x0,x1,z0,z1){
    colliders.push({floor:f,minX:Math.min(x0,x1),maxX:Math.max(x0,x1),minZ:Math.min(z0,z1),maxZ:Math.max(z0,z1)});
  }
  function wallX(f,x0,x1,z,gaps,t=.12){
    let c=x0; const a=z-t/2,b=z+t/2;
    for(const q of gaps){
      if(q[0]>c){R(f,'wall',c,q[0],0,H,a,b);col(f,c,q[0],a,b)}
      if(q[2]>0){R(f,'wall',q[0],q[1],0,q[2],a,b);col(f,q[0],q[1],a,b)}
      if(q[3]<H)R(f,'wall',q[0],q[1],q[3],H,a,b);
      if(q[4]){
        const zc=z-Math.sign(z)*.1;
        R(f,'curtain',q[0]+.02,q[0]+.3,q[2]-.1,q[3]+.05,zc-.01,zc+.01);
        R(f,'curtain',q[1]-.3,q[1]-.02,q[2]-.1,q[3]+.05,zc-.01,zc+.01);
        R(f,'glass',q[0],q[1],q[2],q[3],z-.02,z+.02);
        const m=(q[0]+q[1])/2;R(f,'blue',m-.025,m+.025,q[2],q[3],z-.04,z+.04);
      }
      c=q[1];
    }
    if(x1>c){R(f,'wall',c,x1,0,H,a,b);col(f,c,x1,a,b)}
  }
  function wallZ(f,z0,z1,x,t=.12){
    R(f,'wall',x-t/2,x+t/2,0,H,z0,z1);col(f,x-t/2,x+t/2,z0,z1);
  }
  function label(f,txt,x,y,z,ry,w,h,bg,fg='#fff'){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
    const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);
    ctx.fillStyle=fg;ctx.font='bold 58px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,256,65,480);
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide}));
    mesh.position.set(x,y,z);mesh.rotation.y=ry;floors[f].add(mesh);
  }
  const rooms=[],zones=[],doors=[];
  function room(f,i,s,lab){
    const x0=sx(i),x1=x0+W,X=u=>s>0?x1-u:x0+u,Z=v=>s*(CW+v);
    const Q=(m,u0,u1,y0,y1,v0,v1)=>R(f,m,X(u0),X(u1),y0,y1,Z(v0),Z(v1));
    const gp=(u0,u1,...r)=>[Math.min(X(u0),X(u1)),Math.max(X(u0),X(u1)),...r];
    wallX(f,x0,x1,s*CW,[gp(.4,1.3,0,2.1)]);
    wallX(f,x0,x1,s*D,[gp(1,2.4,1,2.1,1),gp(3.1,4.5,1,2.1,1)].sort((a,b)=>a[0]-b[0]));
    wallZ(f,s*CW,s*D,x1);if(i%2===0)wallZ(f,s*CW,s*D,x0);
    Q(lab?'floorL':'floorR',0,W,0,.012,0,D-CW);
    [1.8,4.2].forEach(v=>Q('light',2.4,3,H-.04,H-.01,v-.6,v+.6));
    Q('metal',5.38,5.44,.95,2.05,1.3,4.7);Q('white',5.34,5.38,1,2,1.35,4.65);
    const number=(f+1)*100+i*2+(s>0?1:2),name=(lab?'CÓMPUTO ':'AULA ')+number,seats=[];
    label(f,name,X(.85),2.45,s*(CW-.09),s>0?Math.PI:0,.95,.24,lab?'#b98200':'#0d3b9c');
    const chair=(m,u,v)=>{Q(m,u-.2,u+.2,.43,.47,v-.2,v+.2);Q(m,u-.22,u-.18,.47,.85,v-.2,v+.2)};
    if(!lab){
      Q('wood',4.8,5.3,0,.75,.4,1.6);
      for(const u of[1.7,2.6,3.5,4.4])for(const v of[1.3,2.25,3.2,4.15,5.1]){
        chair('chair',u,v);Q('metal',u-.18,u-.14,0,.43,v-.18,v-.14);Q('metal',u+.14,u+.18,0,.43,v+.14,v+.18);
        Q('wood',u+.05,u+.45,.72,.75,v-.05,v+.35);Q('metal',u+.18,u+.22,.47,.72,v+.15,v+.19);seats.push({u,v});
      }
    } else {
      for(const ub of[2.3,3.4,4.5]){
        Q('top',ub-.35,ub+.35,.72,.76,.3,5.7);Q('desk',ub-.33,ub+.33,0,.72,.3,.34);Q('desk',ub-.33,ub+.33,0,.72,5.66,5.7);Q('desk',ub+.1,ub+.14,.2,.72,.3,5.7);
        for(let k=0;k<5;k++){const v=.95+k*1.05,cu=ub-.62;Q('screen',ub+.1,ub+.14,.95,1.27,v-.26,v+.26);Q('metal',ub+.08,ub+.12,.76,.95,v-.03,v+.03);Q('black',ub-.25,ub-.07,.76,.775,v-.2,v+.2);chair('black',cu,v);Q('metal',cu-.03,cu+.03,.08,.43,v-.03,v+.03);Q('metal',cu-.25,cu+.25,.04,.08,v-.03,v+.03);seats.push({u:cu,v});}
      }
    }
    rooms.push({name,f,s,lab,X,Z,seats});
  }
  function rail(f,x0,x1,z){
    R(f,'blue',x0,x1,.95,1.03,z-.03,z+.03);R(f,'blue',x0,x1,.5,.56,z-.03,z+.03);R(f,'blue',x0,x1,.1,.16,z-.03,z+.03);
    for(let x=x0;x<=x1+.01;x+=1.5)R(f,'blue',x-.04,x+.04,0,1.03,z-.04,z+.04);
    col(f,x0,x1,z-.05,z+.05);
  }
  function flight(xa,xb,s,zb){
    for(let k=0;k<15;k++){
      const t=-3+(k+1)*.2,z0=s*(zb-k*.36),z1=s*(zb-(k+1)*.36);
      R(1,'stair',xa,xb,t-.05,t,z0,z1);
      for(const x of[xa+.02,xb-.02]){R(1,'blue',x-.03,x+.03,t-.4,t,z0,z1);R(1,'blue',x-.025,x+.025,t,t+.95,z0,z0-s*.05);R(1,'blue',x-.025,x+.025,t+.9,t+.95,z0,z1);}
    }
  }
  function stairs(gx,s){flight(gx+.08,gx+2.92,s,D);zones.push([gx+.3,gx+2.7,s,D]);col(0,gx+2.95,gx+3.05,s*CW,s*D);col(1,gx+2.95,gx+3.05,s*CW,s*D);}
  function gaps2(){
    rail(1,11,17,CW);rail(1,28,34,CW);rail(1,45,48,-CW);
  }
  function reja(f,x0,x1,z,h=1.3){
    const n=Math.max(1,Math.round((x1-x0)/1.5)),w=(x1-x0)/n;
    for(let i=0;i<n;i++){const a=x0+i*w+.05,b=x0+(i+1)*w-.05;for(const y of[.18,.55,.92,h])R(f,'navy',a,b,y-.03,y+.03,z-.025,z+.025);for(const x of[a,(a+b)/2,b])R(f,'navy',x-.03,x+.03,0,x==(a+b)/2?h-.38:h+.03,z-.03,z+.03);}
    col(f,x0,x1,z-.06,z+.06);
  }
  function rejaAlta(f,x0,x1,z,h=H-.12){
    const n=Math.max(2,Math.round((x1-x0)/1.5)),w=(x1-x0)/n;
    for(let i=0;i<=n;i++)R(f,'blue',x0+i*w-.05,x0+i*w+.05,0,h,z-.05,z+.05);
    for(const y of[.12,.62,1.12,1.62,2.12].filter(y=>y<h-.2).concat(h-.04))R(f,'blue',x0,x1,y-.035,y+.035,z-.04,z+.04);
    for(let x=x0+.2;x<x1-.1;x+=.22)R(f,'navy',x-.012,x+.012,.12,h,z-.015,z+.015);
    const xm=(x0+x1)/2;R(f,'blue',xm-.07,xm+.07,0,h,z-.06,z+.06);col(f,x0,x1,z-.08,z+.08);
  }
  function rejaAltaZ(f,z0,z1,x,h=H-.12){
    const n=Math.max(2,Math.round((z1-z0)/1.5)),w=(z1-z0)/n;
    for(let i=0;i<=n;i++)R(f,'blue',x-.05,x+.05,0,h,z0+i*w-.05,z0+i*w+.05);
    for(const y of[.12,.62,1.12,1.62,2.12].filter(y=>y<h-.2).concat(h-.04))R(f,'blue',x-.04,x+.04,y-.035,y+.035,z0,z1);
    for(let z=z0+.2;z<z1-.1;z+=.22)R(f,'navy',x-.015,x+.015,.12,h,z-.012,z+.012);
    const zm=(z0+z1)/2;R(f,'blue',x-.06,x+.06,0,h,zm-.07,zm+.07);col(f,x-.08,x+.08,z0,z1);
  }
  const H_BAJA=1.4;
  function bayStairs(x0,x1){
    const top=D-5.4;flight(x0+.04,x1-.04,1,D);
    const xm=(x0+x1)/2;
    for(let k=0;k<15;k++){const t=-3+(k+1)*.2,z0=D-k*.36,z1=D-(k+1)*.36;R(1,'blue',xm-.025,xm+.025,t,t+.95,z0-.05,z0);R(1,'blue',xm-.025,xm+.025,t+.9,t+.95,z1,z0);}
    R(1,'slab',x0,x1,-.15,0,CW,top);R(1,'floorC',x0,x1,0,.012,CW,top);zones.push([x0+.3,x1-.3,1,D]);
    for(const x of[x0,x1]){col(0,x-.05,x+.05,CW,D);col(1,x-.05,x+.05,CW,D);}
    rejaAlta(0,x0+.05,x1-.05,CW+.06);rejaAlta(0,x0+.05,x1-.05,-CW-.06,H_BAJA);rejaAlta(0,x0+.05,x1-.05,-D+.12,H_BAJA);
  }
  function endStairs(e){
    const xa=e?L:-2.4,xb=e?L+2.4:0,fx=e?xb:xa,zb=CW+5.4;
    R(1,'slab',xa,xb,-.15,0,-CW,CW);R(1,'floorC',xa,xb,0,.012,-CW,CW);flight(xa+.06,xb-.06,1,zb);
    for(const y of[.95,.5])R(1,'blue',fx-.04,fx+.04,y,y+.08,-CW,CW);col(1,fx-.1,fx+.1,-CW,CW);rail(1,xa,xb,-CW);
    R(0,'slab',xa,xb,-.15,0,-CW,CW);R(0,'floorC',xa,xb,0,.012,-CW,CW);
    zones.push([xa+.3,xb-.3,1,zb]);
    for(const x of[xa,xb])col(0,x-.05,x+.05,CW,zb);
    reja(0,xa+.06,xb-.06,CW);
    rejaAltaZ(0,-CW+.1,CW-.1,0,H_BAJA);
    const ox=e?xb-.04:xa+.04;
    for(let z=CW;z<zb-1.2;z+=.45){const top=Math.min(1.3,(zb-z)/5.4*3-.35);R(0,'navy',ox-.03,ox+.03,0,top,z-.03,z+.03);for(const y of[.18,.55,.92,1.3])if(y<=top)R(0,'navy',ox-.025,ox+.025,y-.03,y+.03,z,z+.45);}
  }
  function deco(f){
    [3,20,26,37,43,58,64].forEach((x,i)=>{R(f,'white',x-.4,x+.4,1.15,1.8,-CW+.06,-CW+.075);R(f,['pbl','pye','pgr'][i%3],x-.35,x+.35,1.2,1.75,-CW+.075,-CW+.09)});
  }
  function bath2(f){
    const G0=33,G1=43,Zd=3.8,XM=37.2;
    wallX(f,G0,G1,CW,[[33.3,34.4,0,2.1]]);
    wallX(f,G0,G1,D,[[34.8,36,1.9,2.6,1],[40,41.2,1.9,2.6,1]]);
    wallX(f,G0,G1,Zd,[[33.3,34.3,0,2.1],[37.5,38.5,0,2.1]]);
    for(const x of[XM]){R(f,'wall',x-.06,x+.06,0,H,Zd,D);col(f,x-.06,x+.06,Zd,D);}
    R(f,'tile',G0,G1,0,.012,CW,D);R(f,'light',35,41,H-.04,H-.01,CW+.5,CW+.7);
    label(f,'SS.HH.',33.85,2.45,CW-.09,Math.PI,.8,.24,'#1a7a8c');
    label(f,'HOMBRES',33.8,2.45,Zd-.09,Math.PI,.9,.24,'#1a4fc4');
    label(f,'MUJERES',38,2.45,Zd-.09,Math.PI,.9,.24,'#b5336f');
    [[G0,XM,1,3],[XM,G1,0,4]].forEach(([a,b,men,n])=>{
      const xs=a+1.45,xe=b-.06,w=(xe-xs)/n,zf=Zd+1.5;
      for(let k=0;k<=n;k++)R(f,'wall',xs+k*w-.015,xs+k*w+.015,.15,1.85,Zd+.06,zf);
      for(let k=0;k<n;k++){const xc=xs+(k+.5)*w;R(f,'door',xc-w/2+.08,xc+w/2-.08,.2,1.8,zf-.02,zf+.02);R(f,'white',xc-.2,xc+.2,0,.4,Zd+.23,Zd+.68);R(f,'white',xc-.17,xc+.17,.4,.8,Zd+.08,Zd+.23);}
      R(f,'desk',xs,xe,0,.8,D-.56,D-.06);R(f,'glass',xs,xe,1.05,1.8,D-.07,D-.06);
      for(let k=0;k<n;k++){const x=xs+(k+.5)*(xe-xs)/n;R(f,'white',x-.2,x+.2,.8,.87,D-.5,D-.14);R(f,'metal',x-.02,x+.02,.87,1,D-.2,D-.16);}
      if(men)for(const z of[5.5,6.1,6.7]){R(f,'white',a+.06,a+.3,.55,1.2,z-.15,z+.15);R(f,'white',a+.06,a+.4,.5,1.3,z+.2,z+.22);}
    });
  }
  function dep(f){
    wallX(f,36,43,-D,[]);wallZ(f,-CW,-D,36);wallX(f,36,43,-CW,[[39,40,0,2.1]]);
    R(f,'floorR',36,43,0,.012,-D,-CW);label(f,'DEPÓSITO',39.5,2.45,-CW+.09,0,.9,.24,'#555b63');
  }

  function floor(f){
    if(f===0)R(0,'slab',-.3,L+.3,-.12,0,-D-.3,D+.3);
    else {
      [[-.3,11],[17,28],[34,45],[55,L+.3]].forEach(a=>R(1,'slab',a[0],a[1],-.15,0,-D-.3,D+.3));
      [[11,17],[28,34]].forEach(a=>R(1,'slab',a[0],a[1],-.15,0,-CW,CW));
      R(1,'slab',45,55,-.15,0,-CW,D+.3);R(1,'slab',48,55,-.15,0,-D-.3,-CW);
    }
    R(f,'floorC',0,L,0,.012,-CW,CW);
    for(const x of[0,6.5,11,17,22,28,34,39,45,49,55,60,66])for(const z of[-D,-CW,CW,D])R(f,'blue',x-.1,x+.1,0,H,z-.1,z+.1);
    for(const z of[-CW,CW])R(f,'blue',0,L,H-.18,H,z-.1,z+.1);
    for(const z of[-D,D]){R(f,'blue',-.06,L+.06,H-.2,H,z-.08,z+.08);R(f,'blue',-.06,L+.06,0,.12,z-.08,z+.08);}
    for(const i of[0,1,2,3,4,5,6,7])for(const side of[1,-1])room(f,i,side,f===0&&i>=6);
    bath2(f);dep(f);deco(f);
    if(f===1){
      for(const [a,b,z] of[[11,17,CW],[28,34,CW],[45,48,-CW]])rail(1,a,b,z);
      R(2,'roof',-.5,L+.5,H,H+.15,-D-.5,D+.5);
      for(const z of[-D-.5,D+.5])R(2,'blue',-.5,L+.5,H,H+.2,z-.06,z+.06);
      for(const x of[-.5,L+.5])R(2,'blue',x-.06,x+.06,H,H+.2,-D-.5,D+.5);
      for(let x=0;x<L;x+=.6)R(2,'roof',x,x+.05,H+.15,H+.2,-D-.5,D+.5);
    }
  }
  floor(0);floor(1);
  (() => {
    for(const m of lists)for(const key of Object.keys(m))for(const b of m[key]){b[0]=L-b[0];b[2]=-b[2];}
    for(const group of floors)for(const o of group.children)if(o.isMesh){o.position.x=L-o.position.x;o.position.z=-o.position.z;o.rotation.y+=Math.PI;}
    // Las colisiones y zonas de navegación deben reflejarse igual que la geometría.
    for(const c of colliders){
      const minX=c.minX,maxX=c.maxX,minZ=c.minZ,maxZ=c.maxZ;
      c.minX=L-maxX;c.maxX=L-minX;c.minZ=-maxZ;c.maxZ=-minZ;
    }
    for(const zone of zones){
      const minX=zone[0],maxX=zone[1];
      zone[0]=L-maxX;zone[1]=L-minX;zone[2]=-zone[2];
    }
    for(const r of rooms){const oldX=r.X,oldZ=r.Z;r.X=u=>L-oldX(u);r.Z=v=>-oldZ(v);r.s=-r.s;}
  })();

  // Señalización y equipamiento del pabellón trasladados del proyecto del alumno.
  // Los siguientes accesorios usan las coordenadas originales del estudiante antes del giro del pabellón.
  const rotatedParents=floors.map(group=>{const parent=new THREE.Group();parent.position.x=L;parent.rotation.y=Math.PI;group.add(parent);return parent;});
  // Puertas de aulas: hojas abatibles de 0.90 m, con visor y manija; se mantienen interactivas con F.
  for(const r of rooms){
    label(r.f,r.name,r.X(.85),2.45,r.s*(CW-.09),r.s>0?Math.PI:0,.95,.24,r.lab?'#b98200':'#0d3b9c');
    const direction=Math.sign(r.X(1)-r.X(0))||1,hinge=new THREE.Group(),hingeX=r.X(.4),hingeZ=r.s*CW,width=.9;
    hinge.position.set(hingeX,0,hingeZ);
    const closedAngle=direction>0?0:Math.PI,openAngle=Math.atan2(-r.s,0),panel=new THREE.Group();
    const leaf=new THREE.Mesh(new THREE.BoxGeometry(width,2.12,.065),material(0x315f9e,.52,.2));leaf.position.set(width/2,1.06,0);leaf.castShadow=true;panel.add(leaf);
    const glassPane=new THREE.Mesh(new THREE.BoxGeometry(width*.56,.66,.018),material(0xbfe4f7,.18,.24));glassPane.position.set(width/2,1.49,.042);panel.add(glassPane);
    const handle=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),material(0xd9dde2,.25,.9));handle.position.set(width-.14,1.02,.07);panel.add(handle);
    hinge.add(panel);hinge.rotation.y=openAngle;floors[r.f].add(hinge);
    doors.push({floor:r.f,x:hingeX,z:hingeZ,direction,width,hinge,panel,closedAngle,openAngle,progress:1,open:true,
      collider:{floor:r.f,minX:Math.min(hingeX,hingeX+direction*width),maxX:Math.max(hingeX,hingeX+direction*width),minZ:hingeZ-.075,maxZ:hingeZ+.075,door:true}});
  }
  // Señalización fuente 04f: salidas, zona segura, extintores, botiquín, alarma y riesgo eléctrico.
  {
    const makeSign=(caption,bg,fg='#fff',icon='')=>{
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;const ctx=canvas.getContext('2d');
      ctx.fillStyle=bg;ctx.fillRect(0,0,512,192);ctx.strokeStyle=fg;ctx.lineWidth=8;ctx.strokeRect(6,6,500,180);
      ctx.fillStyle=fg;ctx.font='bold 58px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
      if(icon){ctx.font='bold 95px Arial';ctx.fillText(icon,92,100);ctx.font='bold 52px Arial';ctx.fillText(caption,320,100,330);}else ctx.fillText(caption,256,100,470);
      const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;return map;
    };
    const exitRight=makeSign('SALIDA','#00843d','#fff','➜'),exitLeft=makeSign('SALIDA','#00843d','#fff','⬅');
    const emergency=makeSign('SALIDA DE EMERGENCIA','#00843d','#fff','➜'),safe=makeSign('ZONA SEGURA','#00843d','#fff','S');
    const extinguisher=makeSign('EXTINTOR','#c8201c','#fff','▣'),firstAid=makeSign('BOTIQUÍN','#00843d','#fff','✚');
    const alarm=makeSign('ALARMA','#c8201c','#fff','!'),electrical=makeSign('RIESGO ELÉCTRICO','#f2c600','#111','⚡');
    const noSmoking=makeSign('PROHIBIDO FUMAR','#fff','#111','Ø');
    const planeCache=new Map(),matCache=new Map();
    const put=(parent,map,w,h,x,y,z,ry=0)=>{
      const key=w+'x'+h;if(!planeCache.has(key))planeCache.set(key,new THREE.PlaneGeometry(w,h));
      if(!matCache.has(map))matCache.set(map,new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}));
      const mesh=new THREE.Mesh(planeCache.get(key),matCache.get(map));mesh.position.set(x,y,z);mesh.rotation.y=ry;parent.add(mesh);return mesh;
    };
    for(const floorIndex of [0,1]){
      const parent=rotatedParents[floorIndex];
      for(const x of [15.5,48])for(const side of [-1,1])put(parent,emergency,.78,.26,x+side*.016,2.43,0,side*Math.PI/2);
      put(parent,emergency,2,.5,.13,2.52,0,Math.PI/2);put(parent,emergency,2,.5,L-.13,2.52,0,-Math.PI/2);
      const wall=(map,w,h,x,y,side=1)=>put(parent,map,w,h,x,y,side*(CW-.072),side>0?Math.PI:0);
      for(const [x,side] of [[3.1,1],[8.9,-1],[24.2,1],[36,-1],[36.8,1],[53.8,-1],[62.4,1],[63,-1]]){
        const goesRight=(side>0?x>33:x<33);wall(goesRight?exitRight:exitLeft,.9,.338,x,2.2,side);
      }
      for(const x of [8,25,40,58])wall(extinguisher,.34,.425,x,2.06,1);
      for(const x of [7,24.8,61.9])wall(safe,.46,.575,x,1.55,1);
      wall(firstAid,.36,.45,49.7,1.65,-1);wall(electrical,.36,.45,53.8,1.55,-1);
      wall(noSmoking,.34,.425,9.8,1.55,-1);wall(noSmoking,.34,.425,63.2,1.55,-1);
      wall(alarm,.32,.4,1.5,1.95,1);wall(alarm,.32,.4,42,1.95,1);
      for(const room of rooms.filter(item=>item.f===floorIndex)){
        const z=room.Z(0),rotation=room.s>0?0:Math.PI;
        put(floors[floorIndex],exitRight,.8,.3,room.X(.85),2.4,z,rotation);
        put(floors[floorIndex],safe,.4,.5,room.X(1.85),1.65,z,rotation);
      }
      // Emergencia en techo: una luminaria cada ~20 m y detector de humo.
      for(let x=5;x<L;x+=20){
        const lamp=new THREE.Mesh(new THREE.BoxGeometry(.42,.16,.09),material(0xf4f5f6,.5));lamp.position.set(L-(x+3.2),2.56,.0);floors[floorIndex].add(lamp);
        const glow=new THREE.Mesh(new THREE.BoxGeometry(.20,.09,.02),new THREE.MeshBasicMaterial({color:0xfff7d8}));glow.position.set(L-(x+3.2),2.56,.06);floors[floorIndex].add(glow);
      }
    }
  }
  {
    const red=material(0xcc1410,.25,.35),dark=material(0x15171b,.55),brass=material(0xc89b3c,.3,.9);
    const steel=material(0xb9c0c8,.3,.85),plate=material(0xf4f5f6,.6),stripe=material(0xc8201c,.5);
    const labelMap=makeTexture(256,256,(ctx,w,h)=>{
      ctx.fillStyle='#f6f3ea';ctx.fillRect(0,0,w,h);ctx.fillStyle='#c8201c';ctx.fillRect(0,0,w,58);
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.font='900 38px Arial';ctx.fillText('EXTINTOR',w/2,31);
      ctx.fillStyle='#14161a';ctx.font='900 54px Arial';ctx.fillText('PQS 6 kg',w/2,100);
      [['A','#1c8a3c'],['B','#c8201c'],['C','#1646a0']].forEach(([letter,color],i)=>{ctx.fillStyle=color;ctx.fillRect(37+i*66,142,52,52);ctx.fillStyle='#fff';ctx.font='900 38px Arial';ctx.fillText(letter,63+i*66,170);});
      ctx.fillStyle='#555';ctx.font='bold 21px Arial';ctx.fillText('JALE · APUNTE · PRESIONE',w/2,228);
    });
    const gaugeMap=makeTexture(64,64,ctx=>{ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(32,32,31,0,7);ctx.fill();ctx.strokeStyle='#1c8a3c';ctx.lineWidth=10;ctx.beginPath();ctx.arc(32,32,21,-2.3,-.8);ctx.stroke();ctx.strokeStyle='#111';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(32,32);ctx.lineTo(38,15);ctx.stroke();});
    const labelMaterial=new THREE.MeshStandardMaterial({map:labelMap,roughness:.5});
    const gaugeMaterial=new THREE.MeshBasicMaterial({map:gaugeMap,transparent:true});
    const bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d),cy=(top,bottom,h,n=18)=>new THREE.CylinderGeometry(top,bottom,h,n);
    const piece=(parent,geometry,mat,x,y,z)=>{const mesh=new THREE.Mesh(geometry,mat);mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh;};
    const bodyGeometry=new THREE.LatheGeometry([[0,0],[.085,0],[.097,.015],[.097,.43],[.088,.47],[.062,.5],[.03,.515],[.028,.53],[0,.53]].map(p=>new THREE.Vector2(p[0],p[1])),24);
    const bandGeometry=new THREE.CylinderGeometry(.099,.099,.25,24,1,true,-1.15,2.3);
    const hoseGeometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.03,.555,0],[.13,.55,.02],[.15,.42,.05],[.13,.25,.07],[.08,.17,.085]].map(p=>new THREE.Vector3(p[0],p[1],p[2]))),24,.014,8);
    const makeExtinguisher=()=>{
      const group=new THREE.Group();piece(group,bx(.42,.84,.018),plate,0,1.13,.009);
      for(const y of [.74,1.52])piece(group,bx(.42,.045,.022),stripe,0,y,.012);
      piece(group,bx(.3,.035,.24),steel,0,.82,.14);
      for(const x of [-.12,.12]){const support=piece(group,bx(.025,.025,.23),steel,x,.765,.11);support.rotation.x=-.62;}
      const z=.135,y0=.838;piece(group,bodyGeometry,red,0,y0,z);piece(group,bandGeometry,labelMaterial,0,y0+.24,z);
      piece(group,cy(.099,.099,.02),dark,0,y0+.012,z);piece(group,cy(.103,.103,.032),steel,0,y0+.405,z);
      piece(group,cy(.034,.034,.06,12),brass,0,y0+.555,z);piece(group,bx(.15,.022,.035),dark,.025,y0+.6,z);
      const lever=piece(group,bx(.14,.018,.032),dark,.03,y0+.638,z);lever.rotation.z=.2;
      piece(group,new THREE.TorusGeometry(.022,.005,8,16),brass,-.055,y0+.6,z+.02);
      piece(group,new THREE.CircleGeometry(.03,20),gaugeMaterial,-.002,y0+.55,z+.036);
      piece(group,hoseGeometry,dark,0,y0,z);const nozzle=piece(group,cy(.018,.027,.07,10),dark,.078,y0+.14,z+.088);nozzle.rotation.z=.5;
      return group;
    };
    const roundedShape=(w,d,r)=>{
      const shape=new THREE.Shape(),x=-w/2,y=-d/2;shape.moveTo(x+r,y);shape.lineTo(x+w-r,y);shape.quadraticCurveTo(x+w,y,x+w,y+r);
      shape.lineTo(x+w,y+d-r);shape.quadraticCurveTo(x+w,y+d,x+w-r,y+d);shape.lineTo(x+r,y+d);shape.quadraticCurveTo(x,y+d,x,y+d-r);
      shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y);return shape;
    };
    const binGeometry=(w,d,r,h,bevel)=>{const g=new THREE.ExtrudeGeometry(roundedShape(w,d,r),{depth:h,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:8});g.rotateX(-Math.PI/2);return g;};
    const base=binGeometry(.3,.25,.06,.04,.008),body=binGeometry(.34,.28,.07,.62,.012),rim=binGeometry(.36,.3,.075,.035,.008),lid=binGeometry(.3,.24,.09,.045,.035);
    const TYPES=[['ORGÁNICOS',0x8a4524],['VIDRIO',0x167a4a],['PLÁSTICO',0xe9e6da],['PAPEL',0x1646a0],['GENERAL',0x24272c]];
    const binMaterials=TYPES.map(([name,color])=>{
      const map=makeTexture(256,256,(ctx,w,h)=>{const ink=name==='PLÁSTICO'?'#14161a':'#fff';ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillRect(0,0,w,h);ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.strokeRect(6,6,w-12,h-12);ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='130px Arial';ctx.fillText('♻',w/2,96);let size=52;do{ctx.font='900 '+size+'px Arial';size-=2;}while(ctx.measureText(name).width>w-26);ctx.fillText(name,w/2,206);});
      return {body:material(color,.38,.2),face:new THREE.MeshBasicMaterial({color:0xdddddd,map,side:THREE.DoubleSide})};
    });
    for(const floorIndex of [0,1]){
      for(const x of [8,25,40,58]){const extinguisher=makeExtinguisher();extinguisher.position.set(x,0,CW-.062);extinguisher.rotation.y=Math.PI;rotatedParents[floorIndex].add(extinguisher);}
      TYPES.forEach((entry,index)=>{
        const group=new THREE.Group(),m=binMaterials[index];piece(group,base,dark,0,.008,0);piece(group,body,m.body,0,.062,0);piece(group,rim,steel,0,.7,0);piece(group,lid,m.body,0,.778,0);
        piece(group,bx(.2,.075,.014),dark,0,.8,.153);piece(group,new THREE.PlaneGeometry(.25,.25),m.face,0,.42,.155);
        group.position.set(17.46+index*.42,.012,CW-.24);group.rotation.y=Math.PI;rotatedParents[floorIndex].add(group);
      });
    }
  }
  // Escaleras exteriores del modelo fuente: dos en los extremos y dos
  // descansos/escaleras intermedias del segundo nivel.
  endStairs(0);
  endStairs(1);
  bayStairs(32,38);
  bayStairs(49,55);
  rail(0,-2.4,0,-CW);
  rail(0,L,L+2.4,-CW);

  // Equipos split trasladados del módulo 04e del alumno: carcasa curvada, display, aleta y condensadora con ventilador.
  {
    const shape=new THREE.Shape();shape.moveTo(0,-.17);shape.lineTo(.13,-.17);shape.quadraticCurveTo(.25,-.13,.265,0);
    shape.lineTo(.255,.13);shape.quadraticCurveTo(.245,.17,.2,.17);shape.lineTo(0,.17);shape.closePath();
    const profile=(width,bevel)=>{const g=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:10});g.translate(0,0,-width/2);return g;};
    const boxGeometry=(w,h,d,x,y,z,rz=0)=>{const g=new THREE.BoxGeometry(w,h,d);if(rz)g.rotateZ(rz);g.translate(x,y,z);return g;};
    const planeGeometry=(w,h,x,y,z)=>{const g=new THREE.PlaneGeometry(w,h);g.rotateY(Math.PI/2);g.translate(x,y,z);return g;};
    const unitMat=(color,roughness,extra={})=>new THREE.MeshStandardMaterial({color,roughness,...extra});
    const display=makeTexture(128,64,(ctx,w,h)=>{ctx.fillStyle='#07131c';ctx.fillRect(0,0,w,h);ctx.fillStyle='#4ff0ff';ctx.font='bold 40px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('18°C',w/2,h/2+2);});
    const airflow=makeTexture(128,128,(ctx,w,h)=>{
      ctx.clearRect(0,0,w,h);ctx.lineWidth=3;ctx.lineCap='round';
      for(let i=0;i<7;i++){const x=10+i*18,gradient=ctx.createLinearGradient(0,0,0,h);gradient.addColorStop(0,'rgba(80,185,255,.95)');gradient.addColorStop(1,'rgba(80,185,255,0)');ctx.strokeStyle=gradient;ctx.beginPath();ctx.moveTo(x,4);ctx.bezierCurveTo(x+12,40,x-12,70,x+4,h-8);ctx.stroke();}
    });
    const breeze=new THREE.PlaneGeometry(.95,.55);breeze.rotateY(Math.PI/2);breeze.translate(0,-.275,0);breeze.rotateZ(.62);breeze.translate(.2,-.19,0);
    const interior=[
      [boxGeometry(.025,.43,1.12,.012,0,0),unitMat(0xd5dbe2,.6)],
      [profile(1.02,.012),unitMat(0xfbfcfd,.28,{metalness:.12,envMapIntensity:.8})],
      [boxGeometry(.012,.018,1.0,.272,-.025,0),unitMat(0xaeb8c4,.2,{metalness:.9,envMapIntensity:1.3})],
      [boxGeometry(.012,.045,.9,.222,-.122,0,.62),unitMat(0x1a2028,.7)],
      [boxGeometry(.095,.012,.9,.235,-.178,0,-.32),unitMat(0xdfe8f2,.3,{metalness:.2})],
      [planeGeometry(.17,.075,.279,.045,.31),new THREE.MeshBasicMaterial({map:display})],
      [boxGeometry(.008,.018,.12,.274,.075,-.36),unitMat(0x1646a0,.35,{metalness:.5})],
      [boxGeometry(.012,.014,.014,.278,-.002,.42),new THREE.MeshBasicMaterial({color:0x35ff77})],
      [boxGeometry(.07,.36,.1,.045,.35,-.47),unitMat(0xe9edf1,.55)],
      [breeze,new THREE.MeshBasicMaterial({map:airflow,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide})]
    ];
    const fanTexture=makeTexture(256,192,(ctx,w,h)=>{
      ctx.fillStyle='#e4e8ec';ctx.fillRect(0,0,w,h);ctx.fillStyle='#20262e';ctx.beginPath();ctx.arc(96,96,78,0,7);ctx.fill();
      ctx.fillStyle='#4b545f';for(let k=0;k<5;k++){ctx.beginPath();ctx.moveTo(96,96);ctx.arc(96,96,68,k*1.256,k*1.256+.75);ctx.closePath();ctx.fill();}
      ctx.strokeStyle='#cfd6de';ctx.lineWidth=3;for(let r=18;r<=78;r+=12){ctx.beginPath();ctx.arc(96,96,r,0,7);ctx.stroke();}
      for(let k=0;k<8;k++){ctx.beginPath();ctx.moveTo(96,96);ctx.lineTo(96+78*Math.cos(k*.785),96+78*Math.sin(k*.785));ctx.stroke();}
      ctx.fillStyle='#aab3bd';ctx.fillRect(84,84,24,24);for(let y=24;y<150;y+=12){ctx.fillStyle='#8d97a3';ctx.fillRect(190,y,50,5);}ctx.fillStyle='#1646a0';ctx.fillRect(190,164,50,12);
    });
    const exterior=[
      [boxGeometry(.27,.56,.84,.145,0,0),unitMat(0xdde2e7,.45,{metalness:.4,envMapIntensity:.7})],
      [planeGeometry(.8,.52,.282,0,0),new THREE.MeshStandardMaterial({map:fanTexture,roughness:.5,metalness:.35})],
      [boxGeometry(.31,.035,.88,.155,.296,0),unitMat(0x9aa4af,.4,{metalness:.6})],
      [boxGeometry(.3,.035,.05,.15,-.31,-.3),unitMat(0x2b3038,.5,{metalness:.7})],
      [boxGeometry(.3,.035,.05,.15,-.31,.3),unitMat(0x2b3038,.5,{metalness:.7})],
      [boxGeometry(.035,.34,.035,.05,-.43,.47),unitMat(0xf3f4f5,.7)],
      [boxGeometry(.035,.035,.09,.05,-.26,.445),unitMat(0xb8733f,.35,{metalness:.9})]
    ];
    for(const floorIndex of [0,1]){
      const inside=[],outside=[];
      for(const room of rooms.filter(item=>item.f===floorIndex)){
        const direction=Math.sign(room.X(1)-room.X(0));
        for(const v of [1.8,4.2])inside.push([room.X(.062),2.31,room.Z(v),direction>0?0:Math.PI]);
        for(const u of [1.7,3.8])outside.push([room.X(u),2.45,room.s*(D+.07),-room.s*Math.PI/2]);
      }
      for(const [parts,placements] of [[interior,inside],[exterior,outside]]){
        for(const [geometry,mat] of parts){
          const mesh=new THREE.InstancedMesh(geometry,mat,placements.length),dummy=new THREE.Object3D();
          placements.forEach(([x,y,z,rotation],index)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,rotation,0);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);});
          mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;floors[floorIndex].add(mesh);
        }
      }
    }
  }
  // Rótulo SENATI en la fachada, inspirado en el letrero que usa el alumno.
  const signCanvas=document.createElement('canvas');signCanvas.width=512;signCanvas.height=128;
  const signCtx=signCanvas.getContext('2d');
  signCtx.fillStyle='#e2b24a';signCtx.fillRect(0,0,512,128);
  signCtx.strokeStyle='#b88a2a';signCtx.lineWidth=6;signCtx.strokeRect(3,3,506,122);
  signCtx.strokeStyle='#1b2a5c';signCtx.lineWidth=8;signCtx.beginPath();
  for(let i=0;i<6;i++){const angle=Math.PI/6+i*Math.PI/3,x=61+43*Math.cos(angle),y=64+43*Math.sin(angle);if(i===0)signCtx.moveTo(x,y);else signCtx.lineTo(x,y);}
  signCtx.closePath();signCtx.stroke();
  signCtx.fillStyle='#1b2a5c';signCtx.font='900 58px Arial';signCtx.textAlign='center';signCtx.textBaseline='middle';signCtx.fillText('S',61,65);
  signCtx.font='900 65px Arial';signCtx.textAlign='left';signCtx.fillText('SENATI',125,68);
  const signTexture=new THREE.CanvasTexture(signCanvas);signTexture.colorSpace=THREE.SRGBColorSpace;
  const signMesh=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.85),new THREE.MeshBasicMaterial({map:signTexture}));
  signMesh.position.set(6,1.9,D+.07);floors[1].add(signMesh);

  const unitBox=new THREE.BoxGeometry(1,1,1),matrix=new THREE.Matrix4(),quat=new THREE.Quaternion();
  for(let f=0;f<3;f++){
    const group=f===2?roof:floors[f];
    for(const key of Object.keys(lists[f])){
      const rows=lists[f][key],mesh=new THREE.InstancedMesh(unitBox,mats[key],rows.length);
      rows.forEach((b,i)=>{matrix.compose(new THREE.Vector3(b[0],b[1],b[2]),quat,new THREE.Vector3(b[3],b[4],b[5]));mesh.setMatrixAt(i,matrix);});
      mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.name='Pabellón · '+key;group.add(mesh);
    }
  }
  root.position.set(position.x,0,position.z);
  root.rotation.y=rotation;
  root.scale.setScalar(scale);
  root.userData.sourceRepository='cxrloz-star/trabajo-final';
  root.userData.sourceModel='js/02-materiales.js + js/03-edificio.js + js/04e-aires.js + js/04f-senales.js + js/04g-equipos.js';
  root.userData.localBounds={width:70.8,depth:16.8,structuralLength:L,structuralDepth:2*D,floorToFloor:3,wallHeight:2*H,roofTop:3+H+.2};
  root.userData.colliders=colliders;
  root.userData.rooms=rooms;
  root.userData.stairZones=zones;
  root.userData.doors=doors;
  root.userData.floorTwoAreas=[
    [-.3,11,-D-.3,D+.3],[17,28,-D-.3,D+.3],[34,45,-D-.3,D+.3],[55,L+.3,-D-.3,D+.3],
    [11,17,-CW,CW],[28,34,-CW,CW],[45,55,-CW,D+.3],[48,55,-D-.3,-CW],
    [32,38,CW,D-5.4],[49,55,CW,D-5.4],
    [-2.4,0,-CW,CW],[L,L+2.4,-CW,CW]
  ].map(([x0,x1,z0,z1])=>[L-x1,L-x0,-z1,-z0]);
  root.userData.floorHeight=H+.15;
  return root;
}
