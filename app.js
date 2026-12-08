(() => {
  'use strict';
  const drills={
    'flick-single':{name:'One Tap',group:'FLICK',type:'single'},
    'flick-five':{name:'Five Pack',group:'FLICK',type:'five'},
    'grid-shot':{name:'Grid Shot',group:'FLICK',type:'grid'},
    'flick-3x3':{name:'3×3',group:'FLICK',type:'sequence'},
    'track-strafe':{name:'Strafe / Vector',group:'TRACKING',type:'strafe'},
    'track-wave':{name:'Freeform / Drift',group:'TRACKING',type:'wave'}
  };
  const sizeMap={small:22,medium:36,large:52};
  const worldSizeMap={small:.23,medium:.38,large:.56};
  const trainingIcons=Array.from(new Set('✦ ✧ ✶ ✷ ✸ ✹ ✺ ✻ ✼ ✽ ✴ ❋ ❖ ◆ ◇ ◈ ◉ ◎ ● ○ ◌ ◍ ◐ ◑ ◒ ◓ ⊙ ⊚ ⊛ ⊕ ⊗ ⊖ ⊘ ⊜ ⊞ ⊟ ⊠ ⊡ ⌖ ⌕ ⌗ ⌑ ⌔ ⌘ ⌁ 〰 ∿ ≋ ∽ ⌇ ↗ ↘ ↙ ↖ ↔ ↕ ⇄ ⇅ ⇆ ⇢ ⇠ ⇡ ⇣ ⇧ ⇩ ⤢ ⤡ ⤴ ⤵ ↻ ↺ ⟳ ⟲ △ ▽ ◁ ▷ ◀ ▶ ▴ ▾ ▸ ◂ ▣ ▤ ▥ ▦ ▧ ▨ ▩ ▰ ▱ ▪ ▫ ⬟ ⬢ ⬡ ⬠ ∞ ∅ ∴ ∵ ∷ ≈ ≡ ⊹ ⋆ ⋇ ⋈ ⋉ ⋊ ⋋ ⋌ ⏣ ⏢ ⏥ ⍟ ⍣ ⍢ ⍥ ⍤ ⌰ ◊ ♢ ♧ ♤ ♡ ♜ ♞ ♟ ♛ ♚ ☾ ☽ ☼ ☉ ☌ ⚯ ⚬ ⚭ ⚮ ⚲ ⦿ ⦾ ⊶ ⊷ ⊸ ⊺ ⊻ ⊼ ⊽ ⊿ ⌂ ⌐ ⌒ ⌓ ⌬ ⌭ ⌯ ⌲ ⌳ ⌴ ⌵ ⌽ ⌾ ⍉ ⍊ ⍋ ⍌ ⍍ ⍎ ⍏ ⍐ ⍑ ⍒ ⍓ ⍔ ⍕ ⍖ ⍗ ⍘ ⍙ ⍚ ⍛ ⍜ ⍝ ⍞ ⍠ ⍡ ⍦ ⍧ ⍨ ⍩ ⍪ ⍫ ⍬ ⍭ ⍮ ⍯ ⍰ ⍱ ⍲ ⍳ ⍴ ⍵ ⍶ ⍷ ⍸ ⍹ ⍺ ⍼'.split(/\s+/)));
  const $=(selector,root=document)=>root.querySelector(selector);
  const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];
  const canvas=$('#arena'),ctx=canvas.getContext('2d',{alpha:false});
  const state={
    drill:'flick-single',mode:'2d',running:false,duration:60,remaining:60,score:0,
    hits:0,misses:0,onTime:0,streak:0,bestStreak:0,startedAt:0,lastFrame:0,
    lastTrail:0,nextTurn:0,targetSize:36,targets:[],trail:[],sequence:[],
    mouse:{x:-1000,y:-1000},pointerInside:false,lookDrag:false,pointerLocked:false,unlockedAt:0,
    yaw:0,pitch:0,fov:70,sensitivity:.5,
    settings:loadSettings(),bests:loadBests(),customDrills:loadCustomDrills(),activeCustom:null,pendingSpawns:[],trackingActive:null,audio:null,trackSound:null,
    editorType:'FLICK',editorMode:'both',editorPreviewMode:'2d',editorPath:[],editorDrawing:false,editorEditId:'',editorIcon:'✦',deletePendingId:'',
    editorCamera:{yaw:0,pitch:0,distance:0,zoom:1},editorLookDrag:false,editorLastPointer:null,
    musicEnabled:readJSON('eclipseAim.homeMusic',true)!==false
  };
  let width=0,height=0,dpr=1,frameId=0;
  let musicFadeFrame=0,musicStarting=false,editorPreviewFrame=0,editorPreviewLast=0,editorPreviewClock=0,editorPreviewDirty=true,editorPreviewCache=null;
  const roomFaces=[
    {shade:'#050505',points:[[-6,0,-8],[6,0,-8],[6,0,8],[-6,0,8]]},
    {shade:'#020202',points:[[-6,4,-8],[-6,4,8],[6,4,8],[6,4,-8]]},
    {shade:'#050505',points:[[-6,0,-8],[-6,4,-8],[6,4,-8],[6,0,-8]]},
    {shade:'#040404',points:[[6,0,8],[6,4,8],[-6,4,8],[-6,0,8]]},
    {shade:'#040404',points:[[-6,0,8],[-6,4,8],[-6,4,-8],[-6,0,-8]]},
    {shade:'#040404',points:[[6,0,-8],[6,4,-8],[6,4,8],[6,0,8]]}
  ];

  function renderTrainingIconPicker(){
    const picker=$('#editorIconPicker'),fragment=document.createDocumentFragment();
    trainingIcons.forEach((icon,index)=>{const button=document.createElement('button');button.type='button';button.dataset.trainingIcon=icon;button.textContent=icon;button.title=`Símbolo ${index+1}: ${icon}`;button.setAttribute('aria-label',`Símbolo ${index+1}: ${icon}`);button.classList.toggle('selected',icon===state.editorIcon);fragment.append(button)});
    picker.replaceChildren(fragment);
  }
  function readJSON(key,fallback){try{const value=JSON.parse(localStorage.getItem(key));return value==null?fallback:value}catch(_){return fallback}}
  function loadSettings(){
    const saved=readJSON('eclipseAim.simpleSettings',null);
    const old=readJSON('eclipseAim.settings',{});
    const oldSize=Number(old.size)||30;
    return {
      size:saved&&sizeMap[saved.size]?saved.size:(oldSize<25?'small':oldSize>40?'large':'medium'),
      speed:saved&&saved.speed==='slow'?'slow':'fast',
      sensitivity:Number(saved&&saved.sensitivity)||.5,
      fov:Number(saved&&saved.fov)||70
    };
  }
  function loadBests(){
    const stored=readJSON('eclipseAim.bests',null);
    if(stored&&typeof stored==='object')return stored;
    const records=readJSON('eclipseAim.records',[]),bests={};
    records.forEach(record=>{if(record&&record.drill)bests[record.drill]=Math.max(Number(bests[record.drill])||0,Number(record.score)||0)});
    return bests;
  }
  function clamp(value,min,max,fallback){const number=Number(value);return Number.isFinite(number)?Math.max(min,Math.min(max,number)):fallback}
  function normalizeCustomDrill(raw,index=0){
    if(!raw||typeof raw!=='object')return null;
    const id=String(raw.id||'').replace(/[^a-z0-9_-]/gi,'').slice(0,48)||`custom-${Date.now()}-${index}`;
    const group=raw.group==='TRACKING'?'TRACKING':'FLICK';
    const movement=['freeform','linear','diagonal-x','diagonal-y','orbit','wave','drawn','static'].includes(raw.movement)?raw.movement:'freeform';
    const mode=['2d','3d','both'].includes(raw.mode)?raw.mode:'both';
    const path=Array.isArray(raw.path)?raw.path.slice(0,180).map(point=>({x:clamp(point&&point.x,0,1,.5),y:clamp(point&&point.y,0,1,.5),z:clamp(point&&point.z,0,1,.5)})):[];
    return {id,name:String(raw.name||`Mi ejercicio ${index+1}`).trim().slice(0,32)||`Mi ejercicio ${index+1}`,targetName:String(raw.targetName||'').trim().slice(0,24),drillIcon:String(raw.drillIcon||raw.icon||'✦').trim().slice(0,4)||'✦',group,mode,movement,count:Math.round(clamp(raw.count,1,8,1)),speed:clamp(raw.speed,60,520,260),randomness:clamp(raw.randomness,0,100,65),inertia:clamp(raw.inertia,0,100,72),gravity:clamp(raw.gravity,0,100,12),spawnMs:clamp(raw.spawnMs,0,2000,250),path};
  }
  function loadCustomDrills(){
    const saved=readJSON('eclipseAim.customDrills',[]);
    return Array.isArray(saved)?saved.slice(0,30).map(normalizeCustomDrill).filter(Boolean):[];
  }
  function registerCustomDrills(){
    Object.keys(drills).forEach(id=>{if(drills[id].custom)delete drills[id]});
    state.customDrills.forEach((custom,index)=>{const safe=normalizeCustomDrill(custom,index);if(!safe)return;Object.assign(custom,safe);drills[custom.id]={name:custom.name,group:custom.group,type:'custom',custom};});
  }
  function saveCustomDrills(){
    state.customDrills=state.customDrills.map(normalizeCustomDrill).filter(Boolean).slice(0,30);
    localStorage.setItem('eclipseAim.customDrills',JSON.stringify(state.customDrills));registerCustomDrills();renderCustomLibrary();
  }
  function persist(){
    localStorage.setItem('eclipseAim.bests',JSON.stringify(state.bests));
    localStorage.setItem('eclipseAim.simpleSettings',JSON.stringify(state.settings));
  }
  function totalBestScore(){return Object.values(state.bests).reduce((sum,score)=>sum+(Number(score)||0),0)}
  function renderHomeScore(animate){
    const node=$('#homeScore'),score=totalBestScore();
    node.textContent=score.toLocaleString('es-ES');
    if(animate){
      node.classList.remove('bump');void node.offsetWidth;node.classList.add('bump');
      $('#recordToast').classList.add('show');window.setTimeout(()=>$('#recordToast').classList.remove('show'),1900);
    }
  }
  function renderMusicToggle(){
    const button=$('#musicToggle');
    button.textContent=state.musicEnabled?'♫ MÚSICA · ON':'♫ MÚSICA · OFF';
    button.setAttribute('aria-pressed',String(state.musicEnabled));
    button.setAttribute('aria-label',state.musicEnabled?'Apagar música de fondo':'Encender música de fondo');
  }
  function fadeHomeMusic(target,duration,pauseWhenQuiet=false){
    const audio=$('#homeMusic');cancelAnimationFrame(musicFadeFrame);
    const from=audio.volume,start=performance.now();
    function step(now){
      const progress=Math.min(1,(now-start)/duration),eased=target>from?progress*progress:progress;
      audio.volume=Math.max(0,Math.min(1,from+(target-from)*eased));
      if(progress<1)musicFadeFrame=requestAnimationFrame(step);
      else{musicFadeFrame=0;if(pauseWhenQuiet&&target===0){audio.pause();audio.currentTime=0}}
    }
    musicFadeFrame=requestAnimationFrame(step);
  }
  function beginHomeMusic(){
    if(!state.musicEnabled)return;
    const audio=$('#homeMusic');if(!audio.paused||musicStarting)return;
    musicStarting=true;audio.volume=0;
    try{
      const playing=audio.play();
      if(playing&&playing.then){playing.then(()=>{if(state.musicEnabled)fadeHomeMusic(.28,5200);else{audio.pause();audio.volume=0}}).catch(()=>{}).finally(()=>{musicStarting=false})}
      else{musicStarting=false;fadeHomeMusic(.28,5200)}
    }catch(_){musicStarting=false}
  }
  function toggleHomeMusic(){
    state.musicEnabled=!state.musicEnabled;localStorage.setItem('eclipseAim.homeMusic',JSON.stringify(state.musicEnabled));renderMusicToggle();
    const audio=$('#homeMusic');
    if(state.musicEnabled){if(audio.paused)beginHomeMusic();else fadeHomeMusic(.28,800)}
    else fadeHomeMusic(0,450,true);
  }
  function applySelectedButtons(){
    $$('[data-size]').forEach(button=>button.classList.toggle('selected',button.dataset.size===state.settings.size));
    $$('[data-speed]').forEach(button=>button.classList.toggle('selected',button.dataset.speed===state.settings.speed));
    $$('[data-mode]').forEach(button=>button.classList.toggle('selected',button.dataset.mode===state.mode));
    $$('[data-mode]').forEach(button=>{button.disabled=!!(state.activeCustom&&state.activeCustom.mode!=='both'&&state.activeCustom.mode!==button.dataset.mode)});
  }
  function renderCustomLibrary(){
    const section=$('#customLibrary'),list=$('#customLibraryList');list.replaceChildren();
    section.classList.toggle('hidden',state.customDrills.length===0);$('#customCount').textContent=`${state.customDrills.length} EJERCICIO${state.customDrills.length===1?'':'S'}`;
    state.customDrills.forEach(custom=>{
      const card=document.createElement('article');card.className='custom-training';
      const play=document.createElement('button');play.type='button';play.className='training-row';play.dataset.drill=custom.id;
      const mark=document.createElement('span');mark.className='row-mark';mark.textContent=custom.drillIcon|| (custom.group==='FLICK'?'◉':'〰');
      const info=document.createElement('span'),name=document.createElement('b'),description=document.createElement('small'),arrow=document.createElement('span');
      name.textContent=custom.name;description.textContent=`${custom.targetName?custom.targetName+' · ':''}${custom.count} objetivo${custom.count===1?'':'s'} · ${custom.movement==='freeform'?'libre aleatorio':custom.movement==='drawn'?'ruta dibujada':'recorrido personalizado'}`;arrow.className='row-arrow';arrow.textContent='→';
      info.append(name,description);play.append(mark,info,arrow);card.append(play);
      const actions=document.createElement('div');actions.className='custom-training-actions';
      const edit=document.createElement('button');edit.type='button';edit.className='custom-mini-button';edit.dataset.customEdit=custom.id;edit.textContent='EDITAR';
      const remove=document.createElement('button');remove.type='button';remove.className='custom-mini-button delete';remove.dataset.customDelete=custom.id;remove.textContent='BORRAR';
      actions.append(edit,remove);card.append(actions);list.append(card);
    });
  }
  function readEditorConfig(){
    return {id:$('#editorId').value,name:$('#editorName').value.trim().slice(0,32)||'Mi ejercicio',targetName:$('#editorTargetName').value.trim().slice(0,24),drillIcon:state.editorIcon,group:state.editorType,mode:state.editorMode,movement:$('#editorMovement').value,count:Number($('#editorCount').value),speed:Number($('#editorSpeed').value),randomness:Number($('#editorRandom').value),inertia:Number($('#editorInertia').value),gravity:Number($('#editorGravity').value),spawnMs:Number($('#editorSpawn').value),path:state.editorPath.map(point=>({x:point.x,y:point.y,z:point.z??.5}))};
  }
  function previewRoute(config){
    if(config.movement==='drawn')return {points:config.path.map(point=>({x:point.x,y:point.y,z:point.z??.5})),closed:false};
    const points=[],count=48;
    for(let i=0;i<count;i++){
      const t=i/(count-1)*Math.PI*2,noise=config.randomness/100;
      let x=.5,y=.5,z=.5;
      if(config.movement==='static'){x=.5;y=.5}
      else if(config.movement==='orbit'){x=.5+Math.cos(t)*.34;y=.5+Math.sin(t*1.15)*.29;z=.5+.4*Math.sin(t*.55)}
      else if(config.movement==='wave'){x=.5+Math.sin(t*.92)*.38;y=.5+Math.sin(t*1.35+.7)*.34;z=.5+.42*Math.sin(t*.47)}
      else if(config.movement==='diagonal-x'){x=.5+Math.sin(t*1.2)*.42;y=.5+Math.sin(t*1.2+Math.PI)*.36;z=.5+.22*Math.sin(t*.7)}
      else if(config.movement==='diagonal-y'){x=.5+Math.sin(t*1.2+Math.PI)*.42;y=.5+Math.sin(t*1.2)*.36;z=.5+.22*Math.cos(t*.7)}
      else if(config.movement==='linear'){const triangle=(v)=>1-Math.abs((v%2)-1);x=.06+triangle(i/13)*.88;y=.08+triangle(i/13+.47)*.84;z=.5+.4*Math.sin(t*.4)}
      else {x=.5+Math.sin(t*2.1+Math.sin(t*.37))* (.22+noise*.18);y=.5+Math.sin(t*1.67+Math.cos(t*.81))* (.2+noise*.18);z=.5+.42*Math.sin(t*.69+Math.cos(t*.31))}
      points.push({x:Math.max(.04,Math.min(.96,x)),y:Math.max(.05,Math.min(.95,y)),z:Math.max(0,Math.min(1,z))});
    }
    return {points,closed:true};
  }
  function editorFocal(height){return height/(2*Math.tan(68*Math.PI/360))*(state.editorCamera.zoom||1)}
  function editorCameraPoint(point){
    const dx=(point.x-.5)*12,dy=point.y*4-1.65,dz=(point.z-.5)*16-state.editorCamera.distance;
    const sy=Math.sin(state.editorCamera.yaw),cy=Math.cos(state.editorCamera.yaw),sp=Math.sin(state.editorCamera.pitch),cp=Math.cos(state.editorCamera.pitch);
    const horizontal=dx*cy+dz*sy,forward=dx*sy-dz*cy;
    return {x:horizontal,y:dy*cp-forward*sp,z:dy*sp+forward*cp};
  }
  function editorProject(point,w,h,is3d){
    if(!is3d)return {x:point.x*w,y:point.y*h,z:1,scale:1};
    const camera=editorCameraPoint(point),near=.18;if(camera.z<=near)return null;
    const focal=editorFocal(h);
    return {x:w/2+camera.x*focal/camera.z,y:h/2-camera.y*focal/camera.z,z:camera.z,scale:focal/camera.z};
  }
  function smoothEditorRoute(points,closed){
    if(points.length<2)return points;
    const smooth=[],steps=8,count=closed?points.length:points.length-1;
    for(let i=0;i<count;i++){
      const p0=points[closed?(i-1+points.length)%points.length:Math.max(0,i-1)],p1=points[i],p2=points[(i+1)%points.length]||points[points.length-1],p3=points[closed?(i+2)%points.length:Math.min(points.length-1,i+2)];
      for(let step=0;step<steps;step++){
        const t=step/steps,t2=t*t,t3=t2*t;
        const cat=(a,b,c,d)=>(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3)*.5;
        smooth.push({x:clamp(cat(p0.x,p1.x,p2.x,p3.x),.03,.97,.5),y:clamp(cat(p0.y,p1.y,p2.y,p3.y),.04,.96,.5),z:cat(p0.z,p1.z,p2.z,p3.z)});
      }
    }
    if(!closed)smooth.push(points[points.length-1]);
    return smooth;
  }
  function drawEditorRoom(pctx,w,h){
    const corners=[{x:0,y:0,z:0},{x:1,y:0,z:0},{x:1,y:0,z:1},{x:0,y:0,z:1},{x:0,y:1,z:0},{x:1,y:1,z:0},{x:1,y:1,z:1},{x:0,y:1,z:1}],edges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    const camera=corners.map(editorCameraPoint),focal=editorFocal(h),near=.18,project=point=>({x:w/2+point.x*focal/point.z,y:h/2-point.y*focal/point.z});
    pctx.strokeStyle='#4a4a4a';pctx.lineWidth=1.5;
    edges.forEach(([ia,ib])=>{
      let a={...camera[ia]},b={...camera[ib]};if(a.z<=near&&b.z<=near)return;
      if(a.z<=near){const t=(near-a.z)/(b.z-a.z);a={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:near}}
      if(b.z<=near){const t=(near-b.z)/(a.z-b.z);b={x:b.x+(a.x-b.x)*t,y:b.y+(a.y-b.y)*t,z:near}}
      const pa=project(a),pb=project(b);pctx.beginPath();pctx.moveTo(pa.x,pa.y);pctx.lineTo(pb.x,pb.y);pctx.stroke();
    });
    pctx.strokeStyle='#1c1c1c';pctx.lineWidth=1;
    for(let i=1;i<5;i++){
      const z=i/5,a=editorCameraPoint({x:0,y:0,z}),b=editorCameraPoint({x:1,y:0,z});
      if(a.z>near&&b.z>near){const pa=project(a),pb=project(b);pctx.beginPath();pctx.moveTo(pa.x,pa.y);pctx.lineTo(pb.x,pb.y);pctx.stroke()}
    }
  }
  function rebuildEditorPreview(){
    const preview=$('#editorPreview');if(!preview)return;
    const w=preview.width,h=preview.height,is3d=state.editorPreviewMode==='3d',config=readEditorConfig(),source=previewRoute(config),route=config.movement==='drawn'?source.points:smoothEditorRoute(source.points,source.closed),staticCanvas=document.createElement('canvas');
    staticCanvas.width=w;staticCanvas.height=h;const pctx=staticCanvas.getContext('2d',{alpha:false});pctx.fillStyle='#030303';pctx.fillRect(0,0,w,h);
    if(is3d)drawEditorRoom(pctx,w,h);else{
      pctx.strokeStyle='#171717';pctx.lineWidth=1;
      for(let i=1;i<10;i++){pctx.beginPath();pctx.moveTo(w*i/10,0);pctx.lineTo(w*i/10,h);pctx.stroke()}
      for(let i=1;i<7;i++){pctx.beginPath();pctx.moveTo(0,h*i/7);pctx.lineTo(w,h*i/7);pctx.stroke()}
    }
    const routePoints=route.map(point=>editorProject(point,w,h,is3d));pctx.beginPath();let active=false;
    routePoints.forEach(point=>{if(!point){active=false;return}if(!active){pctx.moveTo(point.x,point.y);active=true}else pctx.lineTo(point.x,point.y)});
    pctx.strokeStyle='#777';pctx.lineWidth=6;pctx.lineCap='round';pctx.lineJoin='round';pctx.stroke();
    pctx.strokeStyle='#dedede';pctx.lineWidth=3.6;pctx.lineCap='round';pctx.lineJoin='round';pctx.stroke();
    const lengths=[0];for(let i=1;i<routePoints.length;i++){const a=routePoints[i-1],b=routePoints[i];lengths[i]=lengths[i-1]+(a&&b?Math.hypot(b.x-a.x,b.y-a.y):0)}
    editorPreviewCache={staticCanvas,routePoints,lengths,totalLength:lengths[lengths.length-1]||1,closed:source.closed,config,is3d};editorPreviewDirty=false;
    $('#editorStageMode').textContent=is3d?'VISTA 3D':state.editorMode==='both'?'VISTA 2D / 3D':'VISTA 2D';
    $('#editorStageNote').textContent=state.editorDrawing?(is3d?'Traza con clic izquierdo. Mantén también el derecho para girar mientras dibujas por paredes, suelo y techo.':'Arrastra para dibujar una ruta continua; termina con el botón de trazado.'):(is3d?'Activa DIBUJAR RUTA. Clic izquierdo dibuja; clic derecho gira la vista y la rueda ajusta el zoom.':'La línea muestra el recorrido. Activa DIBUJAR RUTA y arrastra para trazar.');
  }
  function drawEditorPreview(dt=0){
    const preview=$('#editorPreview'),pctx=preview.getContext('2d');if(!pctx)return;
    if(editorPreviewDirty||!editorPreviewCache)rebuildEditorPreview();
    const {staticCanvas,routePoints,lengths,totalLength,closed,config,is3d}=editorPreviewCache,w=preview.width,h=preview.height;
    pctx.clearRect(0,0,w,h);pctx.drawImage(staticCanvas,0,0);if(!state.editorDrawing)editorPreviewClock+=Math.min(.05,Math.max(0,dt));
    const speed=Math.max(35,config.speed*.42),raw=(editorPreviewClock*speed)%Math.max(1,totalLength*2),distance=closed?raw%(totalLength||1):raw<=totalLength?raw:totalLength*2-raw;
    const sample=offset=>{
      if(routePoints.length<2)return null;
      const targetDistance=closed?(distance+offset*totalLength)%totalLength:Math.max(0,Math.min(totalLength,distance+offset*totalLength));
      let low=0,high=lengths.length-1;while(low<high){const mid=(low+high)>>1;if(lengths[mid]<targetDistance)low=mid+1;else high=mid}
      const index=Math.max(1,low),a=routePoints[index-1],b=routePoints[index]||a;if(!a||!b)return null;
      const span=lengths[index]-lengths[index-1]||1,mix=(targetDistance-lengths[index-1])/span;
      return {x:a.x+(b.x-a.x)*mix,y:a.y+(b.y-a.y)*mix,scale:(a.scale||1)+((b.scale||1)-(a.scale||1))*mix};
    };
    const radius=is3d?Math.max(4,(worldSizeMap[state.settings.size]||.38)*editorFocal(h)):Math.max(7,(sizeMap[state.settings.size]||36)*.65);
    for(let i=0;i<config.count;i++){
      if(state.editorDrawing)break;
      const point=sample(config.count===1?0:i/config.count);if(!point||point.x<-30||point.x>w+30||point.y<-30||point.y>h+30)continue;
      const r=is3d?Math.max(4,(worldSizeMap[state.settings.size]||.38)*point.scale):radius;
      pctx.beginPath();pctx.arc(point.x,point.y,r,0,Math.PI*2);pctx.fillStyle='#000';pctx.fill();pctx.strokeStyle='#fff';pctx.lineWidth=2;pctx.stroke();
      if(config.targetName){pctx.font='11px Nunito, sans-serif';pctx.textAlign='center';pctx.textBaseline='bottom';pctx.fillStyle='#dedede';pctx.fillText(config.targetName,point.x,point.y-r-6,130)}
    }
  }
  function invalidateEditorPreview(){editorPreviewDirty=true;if(!editorPreviewFrame)drawEditorPreview()}
  function animateEditorPreview(now){
    if($('#editorModal').classList.contains('hidden')){editorPreviewFrame=0;return}
    const dt=editorPreviewLast?Math.min(.05,(now-editorPreviewLast)/1000):0;editorPreviewLast=now;drawEditorPreview(dt);
    editorPreviewFrame=requestAnimationFrame(animateEditorPreview);
  }
  function startEditorPreview(){
    if(editorPreviewFrame)return;editorPreviewLast=0;editorPreviewClock=0;editorPreviewFrame=requestAnimationFrame(animateEditorPreview);
  }
  function updateEditorReadouts(){
    $('#editorCountValue').textContent=$('#editorCount').value;
    $('#editorSpeedValue').textContent=$('#editorSpeed').value;
    $('#editorRandomValue').textContent=`${$('#editorRandom').value}%`;
    $('#editorInertiaValue').textContent=`${$('#editorInertia').value}%`;
    $('#editorGravityValue').textContent=`${$('#editorGravity').value}%`;
    $('#editorSpawnValue').textContent=`${(Number($('#editorSpawn').value)/1000).toFixed(2)} s`;
    invalidateEditorPreview();
  }
  function setEditorType(type){
    state.editorType=type==='TRACKING'?'TRACKING':'FLICK';
    $$('[data-editor-type]').forEach(button=>button.classList.toggle('selected',button.dataset.editorType===state.editorType));
    const still=$('#editorMovement').querySelector('option[value="static"]');still.disabled=state.editorType==='TRACKING';
    if(still.disabled&&$('#editorMovement').value==='static')$('#editorMovement').value='freeform';
    updateEditorReadouts();
  }
  function setEditorMode(mode){
    state.editorMode=['2d','3d','both'].includes(mode)?mode:'both';
    $$('[data-editor-mode]').forEach(button=>button.classList.toggle('selected',button.dataset.editorMode===state.editorMode));invalidateEditorPreview();
  }
  function setEditorPreviewMode(mode){
    state.editorPreviewMode=mode==='3d'?'3d':'2d';state.editorLookDrag=false;state.editorCamera={yaw:0,pitch:0,distance:0,zoom:1};$('#editorPreview').classList.toggle('is-3d',state.editorPreviewMode==='3d');
    $$('[data-preview-mode]').forEach(button=>button.classList.toggle('selected',button.dataset.previewMode===state.editorPreviewMode));invalidateEditorPreview();
  }
  function editorPointFromEvent(event){
    const rect=$('#editorPreview').getBoundingClientRect();let x=(event.clientX-rect.left)/rect.width,y=(event.clientY-rect.top)/rect.height,z=.5;
    if(state.editorPreviewMode==='3d'){
      const w=$('#editorPreview').width,h=$('#editorPreview').height,focal=editorFocal(h),rayX=(x*w-w/2)/focal,rayY=-(y*h-h/2)/focal,rayZ=1;
      const sy=Math.sin(state.editorCamera.yaw),cy=Math.cos(state.editorCamera.yaw),sp=Math.sin(state.editorCamera.pitch),cp=Math.cos(state.editorCamera.pitch);
      const dirY=rayY*cp+rayZ*sp,forward=-rayY*sp+rayZ*cp,dirX=rayX*cy+forward*sy,dirZ=rayX*sy-forward*cy;
      const origin=[0,1.65,state.editorCamera.distance||0],direction=[dirX,dirY,dirZ],bounds=[[-6,6],[0,4],[-8,8]];let nearest=Infinity,hit=null;
      for(let axis=0;axis<3;axis++)for(const plane of bounds[axis]){
        if(Math.abs(direction[axis])<1e-7)continue;
        const t=(plane-origin[axis])/direction[axis];if(t<=.001||t>=nearest)continue;
        const point=origin.map((value,index)=>value+direction[index]*t);
        if(point.some((value,index)=>index!==axis&&(value<bounds[index][0]-.002||value>bounds[index][1]+.002)))continue;
        nearest=t;hit=point;
      }
      if(hit){x=hit[0]/12+.5;y=hit[1]/4;z=hit[2]/16+.5}
    }
    return {x:clamp(x,.001,.999,.5),y:clamp(y,.001,.999,.5),z:clamp(z,.001,.999,.5)};
  }
  function openEditor(custom=null){
    state.editorEditId=custom?custom.id:'';state.editorPath=custom?custom.path.map(point=>({...point})):[];state.editorDrawing=false;
    $('#editorPreview').classList.remove('drawing');
    $('#editorId').value=state.editorEditId;$('#editorName').value=custom?custom.name:'Mi entrenamiento';$('#editorTargetName').value=custom?custom.targetName:'';state.editorIcon=custom?custom.drillIcon||'✦':'✦';state.editorCamera={yaw:0,pitch:0,distance:0,zoom:1};
    $$('[data-training-icon]').forEach(button=>button.classList.toggle('selected',button.dataset.trainingIcon===state.editorIcon));
    $('#editorMovement').value=custom?custom.movement:'freeform';$('#editorCount').value=custom?custom.count:1;
    $('#editorSpeed').value=custom?custom.speed:260;$('#editorRandom').value=custom?custom.randomness:65;$('#editorInertia').value=custom?custom.inertia:72;$('#editorGravity').value=custom?custom.gravity:12;$('#editorSpawn').value=custom?custom.spawnMs:250;
    $('#editorTitle').textContent=custom?'Edita tu entrenamiento':'Crea tu entrenamiento';
    $$('[type="submit"]',$('#editorForm')).forEach(button=>button.textContent=custom?'GUARDAR CAMBIOS':'GUARDAR EJERCICIO');
    setEditorType(custom?custom.group:'FLICK');setEditorMode(custom?custom.mode:'both');setEditorPreviewMode(custom&&custom.mode==='3d'?'3d':'2d');
    $('#drawRoute').textContent='✎ DIBUJAR RUTA';$('#editorModal').classList.remove('hidden');document.body.style.overflow='hidden';editorPreviewDirty=true;updateEditorReadouts();startEditorPreview();
  }
  function closeEditor(){state.editorDrawing=false;$('#editorPreview').classList.remove('drawing');$('#editorModal').classList.add('hidden');document.body.style.overflow='';if(editorPreviewFrame){cancelAnimationFrame(editorPreviewFrame);editorPreviewFrame=0}}
  function saveEditor(event){
    event.preventDefault();const config=normalizeCustomDrill(readEditorConfig(),state.customDrills.length);if(!config)return;
    if(config.movement==='drawn'&&config.path.length<2){window.alert('Dibuja al menos dos puntos para guardar una ruta personalizada.');return}
    const index=state.customDrills.findIndex(item=>item.id===config.id);
    if(index>=0)state.customDrills[index]=config;
    else{config.id=`custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`;state.customDrills.unshift(config)}
    saveCustomDrills();renderHomeScore(false);closeEditor();
  }
  function openDeleteConfirm(id){
    const drill=state.customDrills.find(item=>item.id===id);if(!drill)return;
    state.deletePendingId=id;$('#deleteName').textContent=drill.name;$('#deleteModal').classList.remove('hidden');document.body.style.overflow='hidden';$('#cancelDelete').focus();
  }
  function closeDeleteConfirm(){state.deletePendingId='';$('#deleteModal').classList.add('hidden');document.body.style.overflow='';}
  function confirmDelete(){
    const id=state.deletePendingId;if(!id)return;
    state.customDrills=state.customDrills.filter(item=>item.id!==id);delete state.bests[id];saveCustomDrills();persist();renderHomeScore(false);closeDeleteConfirm();
  }
  function speedFactor(){return state.settings.speed==='fast'?1.9:1.12}
  function resizeCanvas(){
    const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
    dpr=Math.min(window.devicePixelRatio||1,1.2);width=rect.width;height=rect.height;
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);draw();
  }
  function randomPoint(margin){
    return {x:margin+Math.random()*Math.max(1,width-margin*2),y:margin+Math.random()*Math.max(1,height-margin*2)};
  }
  function worldRadius(){return worldSizeMap[state.settings.size]}
  function makeWorldTarget(moving,wall){
    const selectedWall=wall==null?Math.floor(Math.random()*4):wall;
    let x=0,y=.7+Math.random()*2.6,z=0;
    if(moving){x=-4.85+Math.random()*9.7;y=.48+Math.random()*3.04;z=-7.1+Math.random()*5.5}
    else{
      if(selectedWall===0){x=-4.7+Math.random()*9.4;z=-7.72}
      if(selectedWall===1){x=-4.7+Math.random()*9.4;z=7.72}
      if(selectedWall===2){x=5.72;z=-6.3+Math.random()*12.6}
      if(selectedWall===3){x=-5.72;z=-6.3+Math.random()*12.6}
    }
    const velocity=moving?3.2*speedFactor():0,vector=randomUnit3();
    return {world:true,x:x,y:y,z:z,vx:vector.x*velocity,vy:vector.y*velocity,vz:vector.z*velocity,r:worldRadius(),wall:selectedWall,nextWaypointAt:0,phase:Math.random()*Math.PI*2};
  }
  function makeTarget(moving){
    if(state.mode==='3d')return makeWorldTarget(moving,moving?0:null);
    const point=randomPoint(sizeMap[state.settings.size]+14),angle=Math.random()*Math.PI*2;
    const velocity=moving?245*speedFactor()*(.88+Math.random()*.25):0;
    return {x:point.x,y:point.y,vx:Math.cos(angle)*velocity,vy:Math.sin(angle)*velocity,r:sizeMap[state.settings.size]};
  }
  function cellTarget(index,compact=false){
    const col=index%3,row=Math.floor(index/3);
    if(state.mode==='3d')return {world:true,cell:index,x:(col-1)*(compact?1.25:3),y:3.1-row*(compact?.95:1.05),z:-7.72,vx:0,vy:0,r:Math.min(worldRadius(),.47),wall:0};
    const radius=Math.min(sizeMap[state.settings.size],Math.max(12,Math.min(width*.12,height*.12)));
    if(compact){const gap=radius*2.4;return {cell:index,x:width/2+(col-1)*gap,y:height/2+(row-1)*gap,r:radius}}
    return {cell:index,x:width*(.2+col*.3),y:height*(.2+row*.3),r:radius};
  }
  function shuffledCells(){const cells=[0,1,2,3,4,5,6,7,8];for(let i=cells.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]]}return cells}
  function createTargets(){
    const type=drills[state.drill].type;state.targets=[];state.sequence=[];
    state.pendingSpawns=[];state.trackingActive=null;
    if(type==='custom'&&state.activeCustom){
      const custom=state.activeCustom;
      for(let i=0;i<custom.count;i++){
        if(custom.group==='FLICK'&&i>0&&custom.spawnMs>0)state.pendingSpawns.push({at:performance.now()+i*custom.spawnMs});
        else state.targets.push(makeCustomTarget(custom));
      }
    }else if(type==='five'){
      for(let i=0;i<5;i++)state.targets.push(makeTarget(false));
    }else if(type==='grid'){
      for(let i=0;i<9;i++)state.targets.push(cellTarget(i));
    }else if(type==='sequence'){
      state.sequence=shuffledCells();
      state.targets=state.sequence.splice(0,3).map(index=>cellTarget(index,true));
    }else if(type==='strafe'||type==='wave')state.targets=[makeTarget(true)];
    else state.targets=[makeTarget(false)];
  }
  function randomUnit3(){const z=Math.random()*2-1,a=Math.random()*Math.PI*2,r=Math.sqrt(1-z*z);return {x:r*Math.cos(a),y:z,z:r*Math.sin(a)}}
  function makeCustomTarget(custom){
    const is3d=state.mode==='3d',r=is3d?worldSizeMap[state.settings.size]:sizeMap[state.settings.size];
    const target=is3d?{world:true,x:-4.9+Math.random()*9.8,y:.4+Math.random()*3.2,z:-7.2+Math.random()*5.5,r}:
      {...randomPoint(r+10),r};
    const direction=is3d?randomUnit3():{x:Math.cos(Math.random()*Math.PI*2),y:Math.sin(Math.random()*Math.PI*2)};
    const speed=(is3d?custom.speed/80:custom.speed)*speedFactor();
    Object.assign(target,{vx:direction.x*speed,vy:direction.y*speed,vz:is3d?direction.z*speed:0,phase:Math.random()*Math.PI*2,pathIndex:0,nextWaypointAt:0,age:Math.random()*5});
    return target;
  }
  function cameraPoint(point){
    const dx=point.x,dy=point.y-1.65,dz=point.z;
    const sy=Math.sin(state.yaw),cy=Math.cos(state.yaw),sp=Math.sin(state.pitch),cp=Math.cos(state.pitch);
    const horizontal=dx*cy+dz*sy,forward=dx*sy-dz*cy;
    return {x:horizontal,y:dy*cp-forward*sp,z:dy*sp+forward*cp};
  }
  function projection(point){
    const focal=height/(2*Math.tan(state.fov*Math.PI/360));
    return {x:width/2+point.x*focal/point.z,y:height/2-point.y*focal/point.z,scale:focal/point.z};
  }
  function clipNear(points){
    const output=[],near=.14;
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length],ain=a.z>near,bin=b.z>near;
      if(ain)output.push(a);
      if(ain!==bin){
        const t=(near-a.z)/(b.z-a.z);
        output.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:near});
      }
    }
    return output;
  }
  function drawRoom(){
    const faces=roomFaces.map(face=>{
      const cameraPoints=face.points.map(point=>cameraPoint({x:point[0],y:point[1],z:point[2]}));
      return {shade:face.shade,points:cameraPoints,depth:cameraPoints.reduce((sum,p)=>sum+p.z,0)/cameraPoints.length};
    }).sort((a,b)=>b.depth-a.depth);
    faces.forEach(face=>{
      const clipped=clipNear(face.points);if(clipped.length<3)return;
      const points=clipped.map(projection);ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
      for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);
      ctx.closePath();ctx.fillStyle=face.shade;ctx.fill();ctx.strokeStyle='#292929';ctx.lineWidth=1;ctx.stroke();
    });
  }
  function projectTarget(target){
    if(state.mode==='3d'){
      const camera=cameraPoint(target),point=projection(camera);
      return {x:point.x,y:point.y,r:Math.max(2,Math.min(Math.min(width,height)*.28,target.r*point.scale)),depth:camera.z};
    }
    return {x:target.x,y:target.y,r:target.r,depth:1};
  }
  function drawTarget(target){
    const point=projectTarget(target);
    if(point.depth<=.14||point.x+point.r<0||point.x-point.r>width||point.y+point.r<0||point.y-point.r>height)return;
    const held=state.trackingActive===target;
    ctx.beginPath();ctx.arc(point.x,point.y,point.r,0,Math.PI*2);ctx.fillStyle=held?'#c8c8c8':'#000';ctx.fill();
    ctx.lineWidth=held?3:2;ctx.strokeStyle='#fff';if(held){ctx.shadowColor='#fff';ctx.shadowBlur=13}ctx.stroke();ctx.shadowBlur=0;
  }
  function drawCrosshair(){
    const x=width/2,y=height/2;
    ctx.beginPath();ctx.arc(x,y,2.6,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();
  }
  function draw(){
    if(!width||!height)return;
    ctx.fillStyle='#000';ctx.fillRect(0,0,width,height);
    if(state.mode==='3d')drawRoom();
    if(state.mode!=='3d'&&state.trail.length>1){
      ctx.beginPath();state.trail.forEach((point,index)=>index?ctx.lineTo(point.x,point.y):ctx.moveTo(point.x,point.y));
      ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#000';ctx.lineWidth=4;ctx.stroke();
      ctx.strokeStyle='#ffffffb0';ctx.lineWidth=1.5;ctx.stroke();
    }
    state.targets.forEach(drawTarget);
    if(state.mode==='3d')drawCrosshair();
  }
  function bounce2d(target,randomness=0){
    const edge=target.r+5;
    let bounced=false;
    if(target.x<edge||target.x>width-edge){target.vx*=-1;target.x=Math.max(edge,Math.min(width-edge,target.x));bounced=true}
    if(target.y<edge||target.y>height-edge){target.vy*=-1;target.y=Math.max(edge,Math.min(height-edge,target.y));bounced=true}
    if(bounced&&randomness){const speed=Math.hypot(target.vx,target.vy),angle=Math.atan2(target.vy,target.vx)+(Math.random()-.5)*randomness*1.4;target.vx=Math.cos(angle)*speed;target.vy=Math.sin(angle)*speed}
    return bounced;
  }
  function bounceWorld(target,randomness=0){
    let bounced=false;
    if(target.x<-5.15||target.x>5.15){target.vx*=-1;target.x=Math.max(-5.15,Math.min(5.15,target.x));bounced=true}
    if(target.y<.42||target.y>3.58){target.vy*=-1;target.y=Math.max(.42,Math.min(3.58,target.y));bounced=true}
    if(target.z<-7.45||target.z>7.45){target.vz*=-1;target.z=Math.max(-7.45,Math.min(7.45,target.z));bounced=true}
    if(bounced&&randomness){const speed=Math.hypot(target.vx,target.vy,target.vz)||1,vector=randomUnit3();target.vx=target.vx*(1-randomness*.35)+vector.x*speed*randomness*.7;target.vy=target.vy*(1-randomness*.35)+vector.y*speed*randomness*.7;target.vz=target.vz*(1-randomness*.35)+vector.z*speed*randomness*.7}
    return bounced;
  }
  function turn(target){
    const velocity=(state.mode==='3d'?3.2:245)*speedFactor();
    if(state.mode==='3d'){const direction=randomUnit3();target.vx=direction.x*velocity;target.vy=direction.y*velocity;target.vz=direction.z*velocity}
    else{const angle=Math.random()*Math.PI*2;target.vx=Math.cos(angle)*velocity;target.vy=Math.sin(angle)*velocity}
    state.nextTurn=performance.now()+850+Math.random()*950;
  }
  function randomEdgeCoordinate(max,margin){
    const safe=Math.min(margin,Math.max(2,max*.2)),roll=Math.random();
    if(roll<.19)return safe+Math.random()*Math.max(1,max*.11);
    if(roll>.81)return max-safe-Math.random()*Math.max(1,max*.11);
    return safe+Math.random()*Math.max(1,max-safe*2);
  }
  function chooseWaypoint(target,randomness=1){
    if(state.mode==='3d'){
      target.tx=-5+Math.random()*10;target.ty=.48+Math.random()*3.04;target.tz=-7.25+Math.random()*13.9;if(Math.abs(target.tz)<1.1)target.tz=target.tz<0?-1.1:1.1;
    }else{
      const margin=target.r+8;target.tx=randomEdgeCoordinate(width,margin);target.ty=randomEdgeCoordinate(height,margin);
    }
    target.nextWaypointAt=performance.now()+280+Math.random()*(1250-750*randomness);
  }
  function steerToWaypoint(target,dt,{speed,randomness=.65,inertia=.72,gravity=.12}={},fixedWaypoint=false){
    if(!Number.isFinite(target.tx)||(!fixedWaypoint&&performance.now()>=target.nextWaypointAt))chooseWaypoint(target,randomness);
    const is3d=state.mode==='3d',dx=target.tx-target.x,dy=target.ty-target.y,dz=is3d?target.tz-target.z:0,dist=Math.hypot(dx,dy,dz)||1;
    const response=(.38+(1-inertia)*5.2)*dt,blend=Math.min(1,response);
    target.vx+=(dx/dist*speed-target.vx)*blend;target.vy+=(dy/dist*speed-target.vy)*blend;
    if(is3d)target.vz+=(dz/dist*speed-target.vz)*blend;
    const grav=gravity*speed*.32;
    if(is3d)target.vy-=grav*dt;else target.vy+=grav*dt;
    const drag=Math.exp(-(.04+inertia*.11)*dt);target.vx*=drag;target.vy*=drag;if(is3d)target.vz*=drag;
    const velocity=Math.hypot(target.vx,target.vy,is3d?target.vz:0),maxSpeed=speed*(1+randomness*.16);
    if(velocity>maxSpeed){const scale=maxSpeed/velocity;target.vx*=scale;target.vy*=scale;if(is3d)target.vz*=scale}
    target.x+=target.vx*dt;target.y+=target.vy*dt;if(is3d)target.z+=target.vz*dt;
    const bounced=is3d?bounceWorld(target,randomness):bounce2d(target,randomness);
    if(bounced&&!fixedWaypoint)chooseWaypoint(target,randomness);
  }
  function updateCustomTarget(target,custom,dt,elapsed){
    const is3d=state.mode==='3d',speed=(is3d?custom.speed/80:custom.speed)*speedFactor(),randomness=custom.randomness/100,inertia=custom.inertia/100,gravity=custom.gravity/100;
    const margin=target.r+8;
    if(custom.movement==='static')return;
    if(custom.movement==='freeform'){
      steerToWaypoint(target,dt,{speed,randomness,inertia,gravity});return;
    }
    if(custom.movement==='drawn'&&custom.path.length>1){
      if(!Number.isFinite(target.tx)){target.pathIndex=target.pathIndex||0;setDrawnWaypoint(target,custom)}
      const dx=target.tx-target.x,dy=target.ty-target.y,dz=is3d?target.tz-target.z:0;
      if(Math.hypot(dx,dy,dz)<(is3d?.34:Math.max(9,speed*.055))){target.pathIndex=(target.pathIndex+1)%custom.path.length;setDrawnWaypoint(target,custom)}
      steerToWaypoint(target,dt,{speed,randomness,inertia,gravity},true);return;
    }
    if(custom.movement==='linear'||custom.movement==='diagonal-x'||custom.movement==='diagonal-y'){
      if(!target.motionStarted){const angle=Math.random()*Math.PI*2,vector=custom.movement==='diagonal-x'?{x:.74,y:.67}:custom.movement==='diagonal-y'?{x:.67,y:-.74}:is3d?randomUnit3():{x:Math.cos(angle),y:Math.sin(angle)};target.vx=vector.x*speed;target.vy=vector.y*speed;target.vz=is3d?(vector.z||randomUnit3().z)*speed:0;target.motionStarted=true}
      target.x+=target.vx*dt;target.y+=target.vy*dt;if(is3d)target.z+=target.vz*dt;
      const bounced=is3d?bounceWorld(target,randomness):bounce2d(target,randomness);
      if(bounced&&randomness>.15){const jitter=(Math.random()-.5)*randomness*.95;const vx=target.vx,vy=target.vy;target.vx=vx*Math.cos(jitter)-vy*Math.sin(jitter);target.vy=vx*Math.sin(jitter)+vy*Math.cos(jitter);if(is3d)target.vz+=(Math.random()-.5)*randomness*speed*.5}
      if(gravity){if(is3d)target.vy-=gravity*speed*.32*dt;else target.vy+=gravity*speed*.32*dt}return;
    }
    const phase=target.phase+elapsed*(speed/(is3d?1.1:180));
    if(custom.movement==='orbit'){
      if(is3d){target.x=3.8*Math.cos(phase);target.y=2+1.18*Math.sin(phase*1.43);target.z=-1.2-5.6*(.5+.5*Math.sin(phase*.73))}
      else{target.x=width*.5+Math.cos(phase)*width*.37;target.y=height*.5+Math.sin(phase*1.27)*height*.34}
    }else if(custom.movement==='wave'){
      const wobble=1+randomness*.16*Math.sin(phase*2.9+target.age);
      if(is3d){target.x=4.35*Math.sin(phase*.86)*wobble;target.y=2+1.32*Math.sin(phase*1.31+target.age);target.z=-1.3-5.8*(.5+.5*Math.sin(phase*.57+target.age))}
      else{target.x=width*.5+Math.sin(phase*.83)*width*.4*wobble;target.y=height*.5+Math.sin(phase*1.2+target.age)*height*.38}
    }
    if(is3d){target.x=Math.max(-5.1,Math.min(5.1,target.x));target.y=Math.max(.45,Math.min(3.55,target.y));target.z=Math.max(-7.35,Math.min(7.35,target.z))}
    else{target.x=Math.max(margin,Math.min(width-margin,target.x));target.y=Math.max(margin,Math.min(height-margin,target.y))}
  }
  function setDrawnWaypoint(target,custom){
    const point=custom.path[target.pathIndex%custom.path.length]||{x:.5,y:.5};
    if(state.mode==='3d'){target.tx=clamp((point.x-.5)*12,-5.12,5.12,0);target.ty=clamp(point.y*4,.43,3.57,2);target.tz=clamp((point.z??.5)*16-8,-7.42,7.42,0);if(Math.abs(target.tz)<1.1)target.tz=target.tz<0?-1.1:1.1}
    else{target.tx=target.r+8+point.x*Math.max(1,width-(target.r+8)*2);target.ty=target.r+8+point.y*Math.max(1,height-(target.r+8)*2)}
    target.nextWaypointAt=performance.now()+1200;
  }
  function update(dt,now){
    if(!state.running)return;
    const type=drills[state.drill].type,elapsed=(now-state.startedAt)/1000;
    state.remaining=Math.max(0,state.duration-elapsed);$('#timeValue').textContent=state.remaining.toFixed(1);
    if(type==='strafe'){
      const target=state.targets[0];
      if(state.mode==='3d'){target.x+=target.vx*dt;target.y+=target.vy*dt;target.z+=target.vz*dt;bounceWorld(target,.12)}
      else{target.x+=target.vx*dt;target.y+=target.vy*dt;bounce2d(target)}
      if(now>=state.nextTurn)turn(target);
    }else if(type==='wave'){
      const target=state.targets[0];if(target)steerToWaypoint(target,dt,{speed:state.mode==='3d'?2.9*speedFactor():245*speedFactor(),randomness:.92,inertia:.78,gravity:.08});
    }else if(type==='custom'&&state.activeCustom){
      state.targets.forEach(target=>updateCustomTarget(target,state.activeCustom,dt,elapsed));
      while(state.pendingSpawns.length&&state.pendingSpawns[0].at<=now&&state.targets.length<state.activeCustom.count){state.pendingSpawns.shift();state.targets.push(makeCustomTarget(state.activeCustom))}
    }
    const aim=state.mode==='3d'?{x:width/2,y:height/2}:state.mouse;
    const tracking=drills[state.drill].group==='TRACKING';let active=null,bestDistance=Infinity;
    if(tracking&&state.pointerInside){state.targets.forEach(target=>{const point=projectTarget(target),distance=Math.hypot(aim.x-point.x,aim.y-point.y);if(point.depth>.14&&distance<=point.r&&distance<bestDistance){active=target;bestDistance=distance}})}
    state.trackingActive=active;
    if(active){state.onTime+=dt;state.score=Math.floor(state.onTime*100);startTrackSound()}else stopTrackSound();
    const target=state.targets[0],point=target?projectTarget(target):null;
    if(state.mode!=='3d'&&tracking&&target&&point&&now-state.lastTrail>45){
      state.trail.push({x:point.x,y:point.y});if(state.trail.length>110)state.trail.shift();state.lastTrail=now;
    }
    updateHUD();draw();if(state.remaining<=0)finishSession();
  }
  function animate(now){
    if(!state.running){frameId=0;return}
    const dt=Math.min(.04,Math.max(0,(now-state.lastFrame)/1000));state.lastFrame=now;update(dt,now);
    if(state.running)frameId=requestAnimationFrame(animate);
  }
  function updateHUD(){
    const tries=state.hits+state.misses;$('#scoreValue').textContent=state.score.toLocaleString('es-ES');
    const accuracy=drills[state.drill].group==='TRACKING'
      ?(state.startedAt?Math.round(state.onTime/Math.max(.1,(performance.now()-state.startedAt)/1000)*100):0)
      :(tries?Math.round(state.hits/tries*100):0);
    $('#accuracyValue').textContent=accuracy+'%';
  }
  function audioContext(){
    if(!state.audio)state.audio=new(window.AudioContext||window.webkitAudioContext)();
    if(state.audio.state==='suspended')state.audio.resume();return state.audio;
  }
  function synthHit(){
    try{
      const ac=audioContext(),osc=ac.createOscillator(),gain=ac.createGain();
      osc.type='sine';osc.frequency.setValueAtTime(760,ac.currentTime);osc.frequency.exponentialRampToValueAtTime(310,ac.currentTime+.07);
      gain.gain.setValueAtTime(.12,ac.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.1);
      osc.connect(gain).connect(ac.destination);osc.start();osc.stop(ac.currentTime+.11);
    }catch(_){}
  }
  function playHit(){
    const audio=$('#hitAudio');
    try{audio.currentTime=0;audio.volume=.47;const playing=audio.play();if(playing&&playing.catch)playing.catch(synthHit)}
    catch(_){synthHit()}
  }
  function playMiss(){
    try{
      const ac=audioContext(),osc=ac.createOscillator(),gain=ac.createGain();
      osc.type='triangle';osc.frequency.setValueAtTime(180,ac.currentTime);osc.frequency.exponentialRampToValueAtTime(90,ac.currentTime+.12);
      gain.gain.setValueAtTime(.045,ac.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.14);
      osc.connect(gain).connect(ac.destination);osc.start();osc.stop(ac.currentTime+.15);
    }catch(_){}
  }
  function startTrackSound(){
    if(state.trackSound)return;
    try{
      const ac=audioContext(),tones=[
        {frequency:220,type:'triangle',volume:.18},
        {frequency:329.63,type:'sine',volume:.09}
      ].map(tone=>{
        const osc=ac.createOscillator(),gain=ac.createGain();
        osc.type=tone.type;osc.frequency.value=tone.frequency;gain.gain.value=tone.volume;
        osc.connect(gain).connect(ac.destination);osc.start();return {osc:osc,gain:gain};
      });
      state.trackSound=tones;
    }catch(_){}
  }
  function stopTrackSound(){
    if(!state.trackSound)return;
    try{state.trackSound.forEach(tone=>{tone.gain.gain.setTargetAtTime(.0001,state.audio.currentTime,.04);tone.osc.stop(state.audio.currentTime+.16)})}catch(_){}
    state.trackSound=null;
  }
  function hitAtCursor(event){
    const isFlick=drills[state.drill].group==='FLICK';
    if(!state.running||!isFlick)return;
    if(state.mode!=='3d'&&event){
      const rect=canvas.getBoundingClientRect();
      state.mouse.x=event.clientX-rect.left;state.mouse.y=event.clientY-rect.top;
    }
    const aim=state.mode==='3d'?{x:width/2,y:height/2}:state.mouse;
    // Select the nearest overlapping target so dense grids never feel stuck.
    let index=-1,bestDistance=Infinity;
    state.targets.forEach((target,targetIndex)=>{
      const point=projectTarget(target);
      const distance=Math.hypot(aim.x-point.x,aim.y-point.y);
      if(point.depth>.14&&distance<=point.r&&distance<bestDistance){index=targetIndex;bestDistance=distance}
    });
    if(index<0){state.misses++;playMiss();updateHUD();return}
    const type=drills[state.drill].type;
    state.hits++;state.score+=100;state.streak++;state.bestStreak=Math.max(state.bestStreak,state.streak);playHit();
    if(type==='single'){
      state.targets[index]=makeTarget(false);
    }else if(type==='five'||type==='grid'){
      state.targets.splice(index,1);
      if(!state.targets.length)createTargets();
    }else if(type==='sequence'){
      state.targets.splice(index,1);
      if(!state.sequence.length)state.sequence=shuffledCells().filter(cell=>!state.targets.some(target=>target.cell===cell));
      state.targets.push(cellTarget(state.sequence.shift(),true));
    }else if(type==='custom'&&state.activeCustom&&state.activeCustom.group==='FLICK'){
      state.targets.splice(index,1);state.pendingSpawns.push({at:performance.now()+state.activeCustom.spawnMs});state.pendingSpawns.sort((a,b)=>a.at-b.at);
    }else state.targets[index]=makeTarget(false);
    updateHUD();draw();
  }
  function startSession(){
    if(state.running)return;
    canvas.focus({preventScroll:true});
    state.duration=Number($('#durationSelect').value);state.remaining=state.duration;
    state.targetSize=sizeMap[state.settings.size];state.score=state.hits=state.misses=state.onTime=state.streak=state.bestStreak=0;
    state.trail=[];state.startedAt=performance.now();state.lastFrame=state.startedAt;state.lastTrail=state.startedAt;
    state.nextTurn=state.startedAt+850+Math.random()*950;state.running=true;createTargets();
    $('#arenaWrap').classList.add('started');$('#arenaPrompt').textContent='SIGUE EL OBJETIVO';
    updateHUD();cancelAnimationFrame(frameId);frameId=requestAnimationFrame(animate);
  }
  function requestCameraLock(){
    if(state.mode!=='3d'||!canvas.requestPointerLock)return;
    try{const request=canvas.requestPointerLock();if(request&&request.catch)request.catch(()=>{})}catch(_){}
  }
  function setPointerPosition(event){
    const rect=canvas.getBoundingClientRect();
    state.mouse.x=event.clientX-rect.left;state.mouse.y=event.clientY-rect.top;
    state.pointerInside=state.mouse.x>=0&&state.mouse.y>=0&&state.mouse.x<=rect.width&&state.mouse.y<=rect.height;
  }
  function onPointerMove(event){
    if(state.mode==='3d'&&(state.pointerLocked||state.lookDrag)){
      state.yaw+=event.movementX*state.sensitivity*.0022;
      state.pitch=Math.max(-1.25,Math.min(1.25,state.pitch-event.movementY*state.sensitivity*.0022));
      draw();return;
    }
    if(state.mode==='3d'&&state.pointerLocked){state.mouse.x=width/2;state.mouse.y=height/2;state.pointerInside=true;return}
    setPointerPosition(event);
  }
  function onPointerDown(event){
    if(state.mode==='3d'&&event.button===2){event.preventDefault();state.lookDrag=true;canvas.setPointerCapture(event.pointerId);return}
    if(event.button!==0)return;
    if(state.mode==='3d'&&document.pointerLockElement===canvas){state.mouse.x=width/2;state.mouse.y=height/2;state.pointerInside=true}
    else setPointerPosition(event);
    if(!state.running){
      if(state.mode==='3d')requestCameraLock();
      startSession();return;
    }
    if(state.mode==='3d'&&!state.pointerLocked){requestCameraLock();return}
    if(drills[state.drill].group==='FLICK'){hitAtCursor(event);return}
  }
  function changeSpeed(speed){
    if(speed===state.settings.speed)return;
    const oldFactor=speedFactor();state.settings.speed=speed;const newFactor=speedFactor();
    state.targets.forEach(target=>{target.vx*=newFactor/oldFactor;target.vy*=newFactor/oldFactor;if(Number.isFinite(target.vz))target.vz*=newFactor/oldFactor});
    persist();applySelectedButtons();
  }
  function changeSize(size){
    state.settings.size=size;state.targetSize=sizeMap[size];
    state.targets.forEach(target=>{target.r=state.mode==='3d'?worldRadius():state.targetSize});
    persist();applySelectedButtons();draw();
  }
  function saveSensitivity(value){
    state.sensitivity=Number(value);state.settings.sensitivity=state.sensitivity;
    $('#cameraSensitivityValue').textContent=state.sensitivity.toFixed(1);if($('#homeSensitivity')){$('#homeSensitivity').value=String(state.sensitivity);$('#homeSensitivityValue').textContent=state.sensitivity.toFixed(1)}persist();
  }
  function zoomCamera(direction){
    state.fov=Math.max(35,Math.min(85,state.fov+(direction==='in'?-5:5)));
    state.settings.fov=state.fov;persist();draw();
  }
  function switchMode(mode){
    if(mode===state.mode)return;
    state.running=false;stopTrackSound();cancelAnimationFrame(frameId);state.trail=[];state.targets=[];
    if(document.pointerLockElement)document.exitPointerLock();
    state.mode=mode;state.yaw=0;state.pitch=0;state.fov=state.settings.fov;
    document.body.classList.toggle('mode-3d',mode==='3d');applySelectedButtons();
    $('#resultModal').classList.add('hidden');$('#arenaWrap').classList.remove('started');
    $('#arenaPrompt').textContent=mode==='3d'?'MIRA ALREDEDOR PARA ENCONTRAR EL OBJETIVO':'LISTO CUANDO TÚ';
    $('#modeHint').textContent=mode==='3d'?'MOUSE PARA MIRAR · RUEDA O ± PARA ZOOM · SENSIBILIDAD AJUSTABLE':'APUNTA Y HAZ CLIC';
    resizeCanvas();
    if(mode==='3d'){startSession();requestCameraLock()}
  }
  function onWheel(event){
    if(state.mode!=='3d')return;
    event.preventDefault();zoomCamera(event.deltaY<0?'in':'out');
  }
  function openDrill(id){
    if(!drills[id])return;
    state.running=false;stopTrackSound();cancelAnimationFrame(frameId);
    if(document.pointerLockElement)document.exitPointerLock();
    state.activeCustom=drills[id].custom||null;
    state.mode=state.activeCustom&&state.activeCustom.mode==='3d'?'3d':'2d';state.targets=[];state.trail=[];state.yaw=0;state.pitch=0;state.pendingSpawns=[];state.trackingActive=null;
    document.body.classList.toggle('mode-3d',state.mode==='3d');
    state.drill=id;
    $('#gameName').textContent=drills[id].name.toUpperCase();$('#gameCategory').textContent=drills[id].group;
    const targetLabel=$('#gameTargetName');targetLabel.textContent=state.activeCustom?state.activeCustom.targetName:'';targetLabel.hidden=!state.activeCustom||!state.activeCustom.targetName;
    $('#durationSelect').value='60';$('#arenaPrompt').textContent='LISTO CUANDO TÚ';
    $('#modeHint').textContent=state.mode==='3d'?'MOUSE PARA MIRAR · APUNTA CON EL CENTRO':'APUNTA Y HAZ CLIC';
    $('#arenaPrompt').textContent=state.mode==='3d'?'SIGUE EL OBJETIVO':'LISTO CUANDO TÚ';
    $('#arenaWrap').classList.remove('started');$('#gameLayer').classList.remove('hidden');$('#resultModal').classList.add('hidden');
    document.body.style.overflow='hidden';
    document.body.classList.toggle('mode-3d',state.mode==='3d');applySelectedButtons();requestAnimationFrame(resizeCanvas);
  }
  function closeDrill(){
    state.running=false;stopTrackSound();cancelAnimationFrame(frameId);
    if(document.pointerLockElement)document.exitPointerLock();
    $('#resultModal').classList.add('hidden');$('#gameLayer').classList.add('hidden');$('#arenaWrap').classList.remove('started');
    document.body.style.overflow='';state.trail=[];state.activeCustom=null;state.pendingSpawns=[];state.trackingActive=null;state.mode='2d';document.body.classList.remove('mode-3d');applySelectedButtons();draw();
  }
  function finishSession(){
    if(!state.running)return;
    const drill=drills[state.drill],elapsed=Math.max(.1,Math.min(state.duration,(performance.now()-state.startedAt)/1000));
    const accuracy=drill.group==='TRACKING'?Math.min(100,Math.round(state.onTime/elapsed*100)):(state.hits+state.misses?Math.round(state.hits/(state.hits+state.misses)*100):0);
    state.running=false;stopTrackSound();cancelAnimationFrame(frameId);
    if(document.pointerLockElement)document.exitPointerLock();
    const oldBest=Number(state.bests[state.drill])||0,newBest=state.score>oldBest;
    if(newBest){state.bests[state.drill]=state.score;persist();renderHomeScore(true)}
    $('#resultRecord').textContent=newBest?'NUEVA MARCA PERSONAL':'SESIÓN COMPLETADA';
    $('#resultTitle').textContent=newBest?'Nuevo récord.':'Buen trabajo.';
    $('#resultScore').textContent=state.score.toLocaleString('es-ES');
    $('#resultAccuracy').textContent=accuracy+'%';
    $('#resultHits').textContent=drill.group==='TRACKING'?state.onTime.toFixed(1)+' S':String(state.hits);
    $('#resultModal').classList.remove('hidden');
  }
  function resetSession(){
    state.running=false;stopTrackSound();cancelAnimationFrame(frameId);state.trail=[];state.pendingSpawns=[];state.trackingActive=null;
    $('#resultModal').classList.add('hidden');$('#arenaWrap').classList.remove('started');
    $('#arenaPrompt').textContent=state.mode==='3d'?'MIRA ALREDEDOR PARA ENCONTRAR EL OBJETIVO':'LISTO CUANDO TÚ';
    state.score=state.hits=state.misses=state.onTime=state.streak=state.bestStreak=0;
    $('#scoreValue').textContent='0';$('#accuracyValue').textContent='—';$('#timeValue').textContent=String($('#durationSelect').value);
    draw();
  }
  function startFromButton(){
    if(state.mode==='3d')requestCameraLock();
    startSession();
  }
  function startIntro(){
    beginHomeMusic();
    window.setTimeout(()=>{
      $('#intro').classList.add('out');$('#appShell').setAttribute('aria-hidden','false');
      $('#appShell').classList.add('ready');renderHomeScore(false);
    },window.matchMedia('(prefers-reduced-motion: reduce)').matches?900:5200);
  }
  function openUtility(id){$('#'+id).classList.remove('hidden');document.body.style.overflow='hidden';if(!$('#gameLayer').classList.contains('hidden')&&document.pointerLockElement)document.exitPointerLock();if(id==='homeSettingsModal'){applySelectedButtons();$('#homeSensitivity').value=String(state.sensitivity);$('#homeSensitivityValue').textContent=state.sensitivity.toFixed(1)}}
  function closeUtility(id){$('#'+id).classList.add('hidden');if($('#editorModal').classList.contains('hidden')&&$('#deleteModal').classList.contains('hidden')&&$('#gameLayer').classList.contains('hidden'))document.body.style.overflow=''}
  function utilityOpen(){return !$('#homeSettingsModal').classList.contains('hidden')||!$('#shortcutsModal').classList.contains('hidden')}
  function runKeyboardShortcut(event){
    const active=document.activeElement;if(active&&(['INPUT','SELECT','TEXTAREA'].includes(active.tagName)||active.isContentEditable))return false;
    if(event.key==='Escape'&&utilityOpen()){closeUtility($('#homeSettingsModal').classList.contains('hidden')?'shortcutsModal':'homeSettingsModal');return true}
    if(utilityOpen())return false;
    const inGame=!$('#gameLayer').classList.contains('hidden'),inEditor=!$('#editorModal').classList.contains('hidden'),inDelete=!$('#deleteModal').classList.contains('hidden');if(inDelete)return false;
    if(event.key==='?'||event.code==='F1'){event.preventDefault();openUtility('shortcutsModal');return true}
    if(inEditor)return false;
    if(!inGame){if(event.key.toLowerCase()==='s'){openUtility('homeSettingsModal');return true}if(event.key.toLowerCase()==='e'){openEditor();return true}const id={'1':'flick-single','2':'flick-five','3':'grid-shot','4':'flick-3x3','5':'track-strafe','6':'track-wave'}[event.key];if(id){openDrill(id);return true}return false}
    if(event.code==='Space'&&!state.running){event.preventDefault();startFromButton();return true}
    if(event.key.toLowerCase()==='r'){resetSession();return true}
    if(event.key.toLowerCase()==='s'){openUtility('homeSettingsModal');return true}
    if(event.key.toLowerCase()==='v'){switchMode(state.mode==='2d'?'3d':'2d');return true}
    if(event.key==='-'||event.key==='_'){changeSpeed('slow');return true}
    if(event.key==='+'||event.key==='='){changeSpeed('fast');return true}
    if(event.key==='['){changeSize(state.settings.size==='large'?'medium':state.settings.size==='medium'?'small':'small');return true}
    if(event.key===']'){changeSize(state.settings.size==='small'?'medium':state.settings.size==='medium'?'large':'large');return true}
    return false;
  }
  function wire(){
    document.addEventListener('pointerdown',beginHomeMusic,{capture:true});
    document.addEventListener('keydown',beginHomeMusic,{capture:true});
    document.addEventListener('click',event=>{
      const trainingIcon=event.target.closest('[data-training-icon]');
      if(trainingIcon){state.editorIcon=trainingIcon.dataset.trainingIcon;$$('[data-training-icon]').forEach(button=>button.classList.toggle('selected',button===trainingIcon));return}
      const customEdit=event.target.closest('[data-custom-edit]');
      if(customEdit){openEditor(state.customDrills.find(item=>item.id===customEdit.dataset.customEdit));return}
      const customDelete=event.target.closest('[data-custom-delete]');
      if(customDelete){openDeleteConfirm(customDelete.dataset.customDelete);return}
      const drill=event.target.closest('[data-drill]');
      if(drill){openDrill(drill.dataset.drill);return}
      const editorType=event.target.closest('[data-editor-type]');
      if(editorType){setEditorType(editorType.dataset.editorType);return}
      const editorMode=event.target.closest('[data-editor-mode]');
      if(editorMode){setEditorMode(editorMode.dataset.editorMode);return}
      const previewMode=event.target.closest('[data-preview-mode]');
      if(previewMode){setEditorPreviewMode(previewMode.dataset.previewMode);return}
      const mode=event.target.closest('[data-mode]');
      if(mode){switchMode(mode.dataset.mode);return}
      const speed=event.target.closest('[data-speed]');
      if(speed){changeSpeed(speed.dataset.speed);return}
      const size=event.target.closest('[data-size]');
      if(size){changeSize(size.dataset.size);return}
      const zoom=event.target.closest('[data-zoom]');
      if(zoom){zoomCamera(zoom.dataset.zoom);return}
    });
    $('#arenaStart').addEventListener('click',startFromButton);
    $('#musicToggle').addEventListener('click',toggleHomeMusic);
    $('#closeGame').addEventListener('click',closeDrill);
    $('#resetSession').addEventListener('click',resetSession);
    $('#playAgain').addEventListener('click',()=>{resetSession();startSession()});
    $('#resultHome').addEventListener('click',closeDrill);
    $('#openEditor').addEventListener('click',()=>openEditor());
    $('#openSettings').addEventListener('click',()=>openUtility('homeSettingsModal'));$('#openShortcuts').addEventListener('click',()=>openUtility('shortcutsModal'));
    $$('[data-utility-close="settings"]').forEach(button=>button.addEventListener('click',()=>closeUtility('homeSettingsModal')));$$('[data-utility-close="shortcuts"]').forEach(button=>button.addEventListener('click',()=>closeUtility('shortcutsModal')));
    $('#homeSettingsModal').addEventListener('click',event=>{if(event.target===$('#homeSettingsModal'))closeUtility('homeSettingsModal')});$('#shortcutsModal').addEventListener('click',event=>{if(event.target===$('#shortcutsModal'))closeUtility('shortcutsModal')});
    $('#homeSensitivity').addEventListener('input',event=>{saveSensitivity(event.target.value);$('#homeSensitivityValue').textContent=state.sensitivity.toFixed(1)});
    $('#editorClose').addEventListener('click',closeEditor);$('#editorCancel').addEventListener('click',closeEditor);
    $('#editorForm').addEventListener('submit',saveEditor);
    $('#cancelDelete').addEventListener('click',closeDeleteConfirm);$('#confirmDelete').addEventListener('click',confirmDelete);
    $('#deleteModal').addEventListener('click',event=>{if(event.target===$('#deleteModal'))closeDeleteConfirm()});
    $('#editorName').addEventListener('input',invalidateEditorPreview);$('#editorTargetName').addEventListener('input',invalidateEditorPreview);
    ['editorMovement','editorCount','editorSpeed','editorRandom','editorInertia','editorGravity','editorSpawn'].forEach(id=>$('#'+id).addEventListener('input',updateEditorReadouts));
    $('#drawRoute').addEventListener('click',()=>{state.editorDrawing=!state.editorDrawing;if(state.editorDrawing){state.editorPath=[];$('#editorMovement').value='drawn';if(state.editorPreviewMode==='3d')state.editorCamera={yaw:0,pitch:0,distance:0,zoom:1};$('#drawRoute').textContent='TERMINAR TRAZADO'}else $('#drawRoute').textContent='✎ DIBUJAR RUTA';$('#editorPreview').classList.toggle('drawing',state.editorDrawing);editorPreviewClock=0;invalidateEditorPreview()});
    $('#clearRoute').addEventListener('click',()=>{state.editorPath=[];if($('#editorMovement').value==='drawn')$('#editorMovement').value='freeform';state.editorDrawing=false;$('#editorPreview').classList.remove('drawing');$('#drawRoute').textContent='✎ DIBUJAR RUTA';updateEditorReadouts()});
    const editorPreview=$('#editorPreview');
    editorPreview.addEventListener('pointerdown',event=>{
      event.preventDefault();editorPreview.setPointerCapture(event.pointerId);
      if(event.button===2){state.editorLookDrag=true;state.editorLastPointer={x:event.clientX,y:event.clientY};editorPreview.classList.add('looking')}
      if(event.button===0&&state.editorDrawing){const point=editorPointFromEvent(event),last=state.editorPath[state.editorPath.length-1];if(!last||Math.hypot((point.x-last.x)*editorPreview.width,(point.y-last.y)*editorPreview.height)>1)state.editorPath.push(point);invalidateEditorPreview()}
      else if(event.button===0&&state.editorPreviewMode==='3d'){state.editorLookDrag=true;state.editorLastPointer={x:event.clientX,y:event.clientY};editorPreview.classList.add('looking')}
    });
    editorPreview.addEventListener('pointermove',event=>{
      if(state.editorLookDrag&&(event.buttons&2||!state.editorDrawing)&&state.editorLastPointer){const dx=event.clientX-state.editorLastPointer.x,dy=event.clientY-state.editorLastPointer.y;state.editorLastPointer={x:event.clientX,y:event.clientY};state.editorCamera.yaw+=dx*.008;state.editorCamera.pitch=clamp(state.editorCamera.pitch+dy*.006,-1.35,1.35,0);invalidateEditorPreview()}
      if(state.editorDrawing&&(event.buttons&1)){const point=editorPointFromEvent(event),rect=editorPreview.getBoundingClientRect(),last=state.editorPath[state.editorPath.length-1];if(!last||Math.hypot((point.x-last.x)*rect.width,(point.y-last.y)*rect.height)>2.2){if(state.editorPath.length<420)state.editorPath.push(point);invalidateEditorPreview()}}
    });
    const endEditorPointer=event=>{const buttons=event&&typeof event.buttons==='number'?event.buttons:0;if(!(buttons&2)){state.editorLookDrag=false;state.editorLastPointer=null;editorPreview.classList.remove('looking')}if(!(buttons&1)&&state.editorDrawing)editorPreviewClock=0;invalidateEditorPreview()};
    editorPreview.addEventListener('pointerup',endEditorPointer);editorPreview.addEventListener('pointercancel',event=>endEditorPointer({...event,buttons:0}));
    editorPreview.addEventListener('wheel',event=>{if(state.editorPreviewMode!=='3d')return;event.preventDefault();state.editorCamera.zoom=clamp((state.editorCamera.zoom||1)-Math.sign(event.deltaY)*.08,.55,1.8,1);invalidateEditorPreview()},{passive:false});
    editorPreview.addEventListener('contextmenu',event=>event.preventDefault());
    $('#cameraSensitivity').value=String(state.sensitivity);
    $('#cameraSensitivityValue').textContent=state.sensitivity.toFixed(1);
    $('#cameraSensitivity').addEventListener('input',event=>saveSensitivity(event.target.value));
    canvas.addEventListener('pointerdown',onPointerDown);
    canvas.addEventListener('pointermove',onPointerMove);
    canvas.addEventListener('pointerup',()=>{state.lookDrag=false});
    canvas.addEventListener('pointercancel',()=>{state.lookDrag=false});
    canvas.addEventListener('pointerleave',()=>{if(!state.pointerLocked){state.pointerInside=false;stopTrackSound()}});
    canvas.addEventListener('contextmenu',event=>event.preventDefault());
    canvas.addEventListener('wheel',onWheel,{passive:false});
    document.addEventListener('pointerlockchange',()=>{
      const locked=document.pointerLockElement===canvas;
      if(state.pointerLocked&&!locked)state.unlockedAt=performance.now();
      state.pointerLocked=locked;
      if(locked){state.mouse.x=width/2;state.mouse.y=height/2;state.pointerInside=true}
    });
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&!$('#deleteModal').classList.contains('hidden')){closeDeleteConfirm();return}
      if(event.key==='Escape'&&utilityOpen()){runKeyboardShortcut(event);return}
      if(event.key==='Escape'&&!$('#editorModal').classList.contains('hidden')){closeEditor();return}
      if(event.key==='Escape'&&state.mode==='3d'&&performance.now()-state.unlockedAt<260)return;
      if(event.key==='Escape'&&!$('#gameLayer').classList.contains('hidden')){closeDrill();return}
      if(runKeyboardShortcut(event))return;
    });
    window.addEventListener('resize',resizeCanvas);
  }
  state.sensitivity=state.settings.sensitivity;state.fov=state.settings.fov;
  renderTrainingIconPicker();registerCustomDrills();renderCustomLibrary();applySelectedButtons();wire();renderHomeScore(false);renderMusicToggle();startIntro();
})();

