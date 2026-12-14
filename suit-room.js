// In-game fitting camera. Use the player's renderer and material passes.
const SuitRoom=(()=>{
  function mount(root,keys,practice){
    const trigger=document.createElement('button');
    trigger.id='openSuit';trigger.type='button';
    root.querySelector('.rack').insertBefore(trigger,root.querySelector('.rack-list'));
    const room=document.createElement('section');
    room.className='suit-room';room.hidden=true;
    room.innerHTML=`<div class="suit-turn" aria-label="드래그해서 우주복 회전"></div>
      <div class="suit-bearing"><b>슬로</b>　/　선내 장비실</div>
      <div class="suit-panel">
        <small>FIELD SUIT　 /　 01 — 05</small>
        <h2>우주복</h2>
        <div class="suit-options">${SuitLayers.names.map((n,i)=>`<button type="button" data-suit="${i+1}"><b>0${i+1}</b><span>${n}</span><i></i></button>`).join('')}</div>
        <div class="suit-note"></div>
        <button type="button" id="wearSuit">입고 연습장으로　↗</button>
        <span class="suit-hint">숫자 1–5 선택　·　B 복귀</span>
      </div>
      <div class="suit-control">
        <button id="suitZoom" aria-label="전신, 상체, 하체, 허리 순으로 전환">상체 확대</button><button data-turn="front">정면</button><button data-turn="rear">후면</button>
        <button id="suitSpin">자동 회전</button><button id="suitWalk">걷기</button><button id="suitRun">조깅</button><button id="suitSprint">전력 질주</button>
        <button id="suitStop">급정지</button><button id="suitTurn">방향 전환</button>
        <button id="suitPhysics" aria-pressed="true">천 물리</button>
      </div>`;
    root.appendChild(room);
    const options=Array.from(room.querySelectorAll('[data-suit]'));
    const plate=room.querySelector('.suit-turn'),spin=room.querySelector('#suitSpin'),walk=room.querySelector('#suitWalk');
    const zoom=room.querySelector('#suitZoom');
    const motion=SloStride.create(),run=room.querySelector('#suitRun');
    const sprint=room.querySelector('#suitSprint');
    let fabric=SuitCloth.create(),settle=1,mode=0,move=motion.tick(0,0);
    const physics=room.querySelector('#suitPhysics');
    let detail=0,focus=.99,magnification=1;
    let angle=-.64,target=null,turning=false,clock=0,mesh,stamp='',drag;
    function update(){
      zoom.textContent=['상체 확대','하체 확대','허리 확대','전신 보기'][detail];
      zoom.setAttribute('aria-pressed',String(!!detail));
      const n=SuitLayers.stage;
      trigger.textContent='우주복　0'+n+'　'+SuitLayers.names[n-1]+'　B';
      room.querySelector('.suit-note').textContent=SuitLayers.notes[n-1];
      for(const el of options)el.setAttribute('aria-pressed',String(+el.dataset.suit===n));
      spin.setAttribute('aria-pressed',String(turning));walk.setAttribute('aria-pressed',String(mode===1));
      run.setAttribute('aria-pressed',String(mode===2));
      sprint.setAttribute('aria-pressed',String(mode===3));
    }
    function open(on){
      if(on)practice.previous=false;
      keys.clear();room.hidden=!on;root.classList.toggle('fitting',on);update();
      document.getElementById('view').focus();
    }
    function select(n){SuitLayers.wear(n);update()}
    function aim(yaw){turning=false;target=yaw-move.yaw;update()}
    function command(k){
      if(k==='b'){open(room.hidden);return true}
      if(room.hidden)return false;
      if(/^[1-5]$/.test(k))select(+k);
      if(k==='Enter')open(false);
      if(k==='ArrowLeft'||k==='ArrowRight')aim(angle+move.yaw+(k==='ArrowLeft'?1:-1)*.29);
      if(k===' ') {mode=mode===1?0:1;update()}
      return true;
    }
    room.addEventListener('click',e=>{
      const el=e.target.closest('button');if(!el)return;
      e.stopPropagation();
      if(el.dataset.suit)select(+el.dataset.suit);
      if(el.dataset.turn)aim(el.dataset.turn==='rear'?Math.PI:0);
      if(el===physics){
        fabric=fabric?null:SuitCloth.create();
        physics.setAttribute('aria-pressed',String(!!fabric));
        stamp='';settle=1;
      }
      if(el===zoom)detail=(detail+1)%4;
      if(el===spin){target=null;turning=!turning}
      if(el===walk)mode=mode===1?0:1;
      if(el===run)mode=mode===2?0:2;
      if(el===sprint)mode=mode===3?0:3;
      if(el.id==='suitStop'){motion.stop();mode=0}
      if(el.id==='suitTurn'){motion.turn();target=null;turning=false}
      if(el.id==='wearSuit')open(false);
      update();document.getElementById('view').focus();
    });
    trigger.onclick=e=>{e.stopPropagation();open(true)};
    plate.onpointerdown=e=>{
      plate.setPointerCapture(e.pointerId);target=null;turning=false;
      drag={x:e.clientX,angle};update();
    };
    plate.onpointermove=e=>{if(drag)angle=drag.angle-(e.clientX-drag.x)*6/plate.clientWidth};
    plate.onlostpointercapture=()=>{drag=null};
    const q=new URLSearchParams(location.search);
    if(q.has('suit')){select(+q.get('suit'));open(true)}else update();
    function tick(dt){
      clock+=dt;
      const ease=1-Math.exp(-dt*12);
      focus+=([.99,1.395,.491,1.115][detail]-focus)*ease;
      magnification+=((detail===3?2.92:detail===2?1.85:detail?2.14:1)-magnification)*ease;
      if(turning)angle-=dt*1.14;
      if(target!==null){
        const diff=Math.atan2(Math.sin(target-angle),Math.cos(target-angle));
        angle+=diff*(1-Math.exp(-dt*9));
        if(Math.abs(diff)<.001){angle=target;target=null}
      }
      const n=Math.max(1,Math.ceil(dt*120));
      for(let i=0;i<n;i++)move=motion.tick(dt/n,mode);
      settle=move.gait>.01||move.brake>0?1:Math.max(0,settle-dt);
    }
    function draw(ctx,w,h){
      const rect=root.getBoundingClientRect(),pane=plate.getBoundingClientRect();
      const x=(pane.left-rect.left+pane.width*.5)*w/rect.width,y=h*.48;
      const size=Math.min(h*.387*magnification,w*pane.width/rect.width*(detail===3?1.17:.82));
      const grad=ctx.createRadialGradient(x,y,0,x,y,h*.78);
      grad.addColorStop(0,'#455463');grad.addColorStop(.58,'#232f3c');grad.addColorStop(1,'#0b121b');
      ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
      const floor=ctx.createLinearGradient(0,y+size*(focus-.48),0,h);
      floor.addColorStop(0,'#b0c8d600');floor.addColorStop(.52,'#c3e1ec22');floor.addColorStop(1,'#13202999');
      ctx.fillStyle=floor;ctx.fillRect(0,0,w,h);
      const ground=y+size*(focus-.007);
      // Flush deck markings move past the camera at the same rate as a
      // supporting boot. Rotate the tracking floor only with the view.
      if(move.gait>.001){
        ctx.save();
        ctx.translate(x,ground);
        ctx.scale(size*.835,size*.06*.835);
        ctx.beginPath();ctx.arc(0,0,.965,0,2*Math.PI);ctx.clip();
        ctx.rotate(angle);
        const [px,py]=move.position;
        ctx.translate(py%.5,-(px%.5));
        ctx.globalAlpha=move.gait;
        ctx.fillStyle='#b1d9ec33';
        for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
          ctx.fillRect(i*.5-.003,j*.5-.11,.006,.22);
          ctx.fillRect(i*.5-.04,j*.5-.02,.08,.04);
        }
        ctx.restore();
      }
      ctx.save();ctx.translate(x,ground);ctx.scale(size,size*.139);
      for(const radius of [.81,.84]){
        ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);
        ctx.strokeStyle='#a5effe45';ctx.lineWidth=.005;ctx.stroke();
      }
      const shade=ctx.createRadialGradient(0,0,0,0,0,.75);
      shade.addColorStop(0,'#03080fcc');shade.addColorStop(1,'#04070c00');
      ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
      const heading=angle+move.yaw;
      for(const foot of move.feet){
        const fx=(foot.x+.04)*.835,fy=foot.y*.835;
        const u=fx*Math.sin(heading)+fy*Math.cos(heading),v=fx*Math.cos(heading)-fy*Math.sin(heading);
        ctx.save();ctx.translate(x-u*size,ground+v*size*.06);ctx.scale(size,size*.082);
        ctx.rotate(-heading);ctx.scale(.136,.248);
        const contact=ctx.createRadialGradient(0,0,0,0,0,1);
        contact.addColorStop(0,'#020810f5');contact.addColorStop(1,'#02081000');
        ctx.globalAlpha=Math.exp(-foot.lift*17);ctx.fillStyle=contact;ctx.fillRect(-1,-1,2,2);ctx.restore();
      }
      const gfx=SceneGraphics;
      if(!gfx?.available)return;
      const id=SuitLayers.stage;
      const frame=id+'-'+Surveyor.assetRevision+'-'+Math.floor(clock*(settle>0?60:15));
      if(stamp!==frame){
        const faces=[];faces.eva=[];
        const {gait,phase,position,yaw}=move;
        const cloth=fabric?.begin(clock,id,position,yaw);
        Surveyor.model(faces,[0,0,0],{cloth,locomotion:move,fitting:true,gait,stride:phase*2*Math.PI+Math.PI/2,
          speed:4.8*gait,clock,facing:0,suitStage:id},{tool:-1},false,0);
        mesh=gfx.build(faces,mesh);stamp=frame;
      }
      const scale=Math.min(1.5,2280/w);
      const pitch=.06,c=Math.cos(pitch),s=Math.sin(pitch);
      gfx.start(Math.round(w*scale),Math.round(h*scale),[4*c,0,focus+4*s],[0,-1,0],[-s,0,c],[-c,0,-s],[2*size/w,2*size/h],true,clock,[999,999,0],[999,999,0],false,undefined,true);
      gfx.draw(mesh,[0,0,0],[.835,.835,1],0,0,heading);
      ctx.drawImage(gfx.canvas,x-w/2,y-h/2,w,h);
    }
    return {get active(){return !room.hidden},tick,draw,command};
  }
  return {mount};
})();
