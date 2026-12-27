// Before contract signature only the draft changes. The flight and landing
// read the signed voyage, including on resume.
const VoyageLoadout=(()=>{
  const copy={
    en:{
      rush:'Raon|Vanguard|Breakthrough|Twin plasma blades|Dual machine pistols',
      gun:'Sion|Sharpshooter|Triple pierce|Frequency dagger|Railgun',
      bot:'Mora|Robotics|Twin formation|Mechanical arm|Drone launcher',
      matter:'Isol|Materials engineer|Phase shift|Crystal scythe|Cryo sprayer',
      well:'Vega|Gravity specialist|Gravity well|Gravity flail|Singularity cannon',
      life:'Nari|Biologist|Life link|Living whip|Spore launcher',
      wall:'Theo|Defender|Repulsion barrier|Impact shield|Gatling gun',
      time:'Lumi|Chronologist|Time echo|Timeblade|Delayed chakram'
    },
    ja:{
      rush:'ラオン|先鋒|突破|プラズマ双剣|二丁機関拳銃',
      gun:'シオン|射撃手|三連貫通|高周波短剣|レールガン',
      bot:'モラ|ロボット技師|双星編隊|可変機械腕|ドローン射出機',
      matter:'イソル|材料技師|相転移|結晶大鎌|極低温噴射機',
      well:'ベガ|重力研究員|重力井戸|重力鉄槌|特異点砲',
      life:'ナリ|生物学者|生命連結|生体鞭|胞子発射機',
      wall:'テオ|防衛隊員|反発障壁|衝撃盾|ガトリング砲',
      time:'ルミ|時空研究員|時間残像|時間分裂剣|遅延円刃'
    },
    'zh-Hans':{
      rush:'拉温|先锋|突破|等离子双剑|双持冲锋手枪',
      gun:'希温|射手|三重贯穿|高频匕首|电磁轨道炮',
      bot:'莫拉|机器人工程师|双星编队|变形机械臂|无人机发射器',
      matter:'伊索尔|材料工程师|相变|结晶巨镰|低温喷射器',
      well:'维格|重力研究员|引力井|重力锤|奇点发射器',
      life:'娜莉|生物学家|生命连接|生物鞭|孢子发射器',
      wall:'泰奥|防御专家|反冲屏障|冲击盾|加特林机枪',
      time:'露米|时空研究员|时间残影|时间分裂剑|延时环刃'
    }
  };
  function profile(id){
    const a=FieldCrew.roster[id],text=copy[document.documentElement.lang]?.[id];
    return text?text.split('|'):[a.name,a.role,a.skill,...PersonalArms.specs[id].slice(0,2)];
  }
  function draft(v){
    let account;
    if(v.journey&&!v.difficulty){
      try{account=StationAccount.read()}catch{account=StationAccount.empty()}
    }
    const allowed=id=>!account||StationAccount.unlocked(account,id);
    const preferred=FlightCraft.ids.includes(v.craft)?v.craft:Origin.settings.craft;
    const craft=allowed(preferred)?preferred:'C';
    const major=FieldCrew.ids.includes(v.crew?.major)&&allowed(v.crew.major)?v.crew.major:'rush';
    const minor=FieldCrew.ids.includes(v.crew?.minor)&&allowed(v.crew.minor)&&v.crew.minor!==major?v.crew.minor:major==='gun'?'rush':'gun';
    return {craft,major,minor,...(account?{account}:{})};
  }
  const allowed=(state,id)=>!state.account||StationAccount.unlocked(state.account,id);
  const valid=state=>state.major!==state.minor&&[state.craft,state.major,state.minor].every(id=>allowed(state,id));
  // Close-ups rendered from the eight ground rigs, four columns per row.
  const portraits=['rush','gun','bot','matter','well','life','wall','time'];
  let sheet;
  function bust(id){
    const n=portraits.indexOf(id);
    if(!sheet){
      sheet=new Image();
      sheet.onerror=()=>document.documentElement.classList.add('fallback-crew');
      sheet.src='assets/eva/crew-manifest.webp?v=silk7';
    }
    const badge=CrewArt.portrait(id).replaceAll('(','%28').replaceAll(')','%29');
    return '<i aria-hidden="true" class="crew-bust" style="--patch:url('+badge+');background-position:'+((n%4)*100/3)+'% '+(n<4?0:100)+'%"></i>';
  }
  const paths={
    melee:'M6 26 23 9l5-5-2 8-15 14M5 18l9 9M4 28l5-5',
    ranged:'M3 12h6l3-3h12v3h5v4h-9l-3 4h-5l-2 5H5l2-9H3zM12 12h8',
    skill:'M16 2l4 10 10 4-10 4-4 10-4-10-10-4 10-4zM5 5l3 3m16 16 3 3M5 27l3-3M24 8l3-3',
    cycle:'M4 14a12 12 0 0 1 21-6l3 4m0-8v8h-8M28 18A12 12 0 0 1 7 24l-3-4m0 8v-8h8'
  };
  const glyph=d=>'<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"><path d="'+d+'"/></svg>';
  // Match the physical pixels of the contained 16:9 image, not its CSS box.
  // Preserve this ratio across fractional Windows scaling and monitor changes.
  function previewSize(width,height,dpr){
    const units=Math.ceil(Math.min(width/16,height/9)*dpr);
    return Math.min(240,Math.max(32,units));
  }
  // Resolve the static inspection pass once. Limit local contrast to the
  // interior of the suit so thin silhouettes don't grow a bright fringe.
  function resolvePortrait(ctx,w,h){
    const frame=ctx.getImageData(0,0,w,h),a=frame.data,stride=w*4;
    const light=new Uint8Array(w*h);
    for(let i=0;i<a.length;i+=4)light[i>>2]=(a[i]+a[i+1]*2+a[i+2])>>2;
    for(let i=stride+4;i<a.length-stride-4;i+=4){
      if(a[i+3]<250||a[i-1]<250||a[i+7]<250||a[i-stride+3]<250||a[i+stride+3]<250)continue;
      const p=i>>2,mean=(light[p-1]+light[p+1]+light[p-w]+light[p+w])*.25;
      const contrast=Math.max(-15,Math.min(15,(light[p]-mean)*.78));
      a[i]+=contrast;a[i+1]+=contrast;a[i+2]+=contrast;
    }
    ctx.putImageData(frame,0,0);
  }
  // Subdivide the posed, mapped suit. Project edge midpoints towards the
  // endpoint tangent planes. UV seams use the same geometry on both sides.
  function refineSuit(raw){
    const stride=13,out=new Float32Array(raw.length*4);
    let dst=0;
    function copy(src,i){
      for(let k=0;k<stride;k++)out[dst++]=src[i+k];
    }
    function midpoint(a,b){
      const start=dst;
      for(let k=0;k<stride;k++)out[dst++]=(raw[a+k]+raw[b+k])*.5;
      let dot=0,na=0,nb=0;
      for(let k=0;k<3;k++){
        const d=raw[b+k]-raw[a+k];
        dot+=raw[a+3+k]*raw[b+3+k];
        na+=d*raw[a+3+k];nb+=d*raw[b+3+k];
      }
      if(dot>.5&&dot<.999999){
        const len=Math.hypot(out[start+3],out[start+4],out[start+5]);
        for(let k=0;k<3;k++){
          out[start+k]+=(nb*raw[b+3+k]-na*raw[a+3+k])*.125;
          out[start+3+k]/=len;
        }
      }
      return start;
    }
    for(let a=0;a<raw.length;a+=3*stride){
      const b=a+stride,c=b+stride;
      // Keep flat armour panels, planar cutouts and their hard normals intact.
      let k=3;
      while(k<6&&raw[a+k]===raw[b+k]&&raw[a+k]===raw[c+k])k++;
      if(k===6){
        copy(raw,a);copy(raw,b);copy(raw,c);continue;
      }
      copy(raw,a);const ab=midpoint(a,b),ca=midpoint(c,a);
      copy(out,ab);copy(raw,b);const bc=midpoint(b,c);
      copy(out,ca);copy(out,bc);copy(raw,c);
      copy(out,ab);copy(out,bc);copy(out,ca);
    }
    return out.subarray(0,dst);
  }
  // The display camera can orbit the same equipped rig used on the ground.
  let mesh;
  function portrait(canvas,major,tool){
    const gfx=SceneGraphics,ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!gfx?.available){
      canvas.hidden=true;
      canvas.parentNode.querySelector('.crew-bust')?.remove();
      canvas.insertAdjacentHTML('afterend',bust(major));return;
    }
    const b={p:{x:0,y:0},time:2,kit:{tool},swarm:{crew:{major}}};
    PersonalArms.equip(b);
    const faces=[];faces.eva=[];
    Surveyor.model(faces,[0,0,0],{gasBattle:b,facing:0,speed:0,stride:0,gait:0,clock:2,fitting:true,inspection:true},b.kit);
    mesh=gfx.build(faces,mesh,refineSuit);
    canvas.dataset.triangles=mesh.count/3;
    // Use the tallest vertex and the outermost reach, including weapon tips.
    let top=0,bottom=0,reach=0;
    function include([x,y,z]){
      top=Math.max(top,z);bottom=Math.min(bottom,z);reach=Math.max(reach,x*x+y*y);
    }
    for(const f of faces)f.p.forEach(include);
    for(const part of faces.eva)part.p.forEach(include);
    const extent=top-bottom,span=Math.sqrt(reach);
    return (angle,full,dragging=false)=>{
      const {width:w,height:h}=canvas;
      // Supersample seams and specular edges while inspecting. Keep pointer
      // motion responsive and resolve the last angle again on release.
      const units=dragging?Math.min(100,w/16):Math.min(240,Math.max(128,w/8));
      const yaw=(tool?-.45:-.68)+angle;
      const zoom=full?Math.min(1.9/extent,.97*w/h/span):3.12/extent;
      const eye=[4,0,top-.94/zoom];
      gfx.start(units*16,units*9,eye,[0,-1,0],[0,0,1],[-1,0,0],[zoom*h/w,zoom],true,2,[999,999,0],[999,999,0],false,undefined,'manifest');
      gfx.draw(mesh,[0,0,0],[1,1,1],0,0,yaw);
      ctx.imageSmoothingQuality=units*16===2*w?'low':'high';
      ctx.clearRect(0,0,w,h);ctx.drawImage(gfx.canvas,0,0,w,h);
      if(!dragging)resolvePortrait(ctx,w,h);
    };
  }
  const views={
    ko:['전신','확대','왼쪽으로 회전','오른쪽으로 회전'],
    en:['Full body','Close-up','Rotate left','Rotate right'],
    ja:['全身','拡大','左に回転','右に回転'],
    'zh-Hans':['全身','特写','向左旋转','向右旋转']
  };
  // Combat roles follow FlightCraft's stock weapons, independent of the hull names.
  const roles={
    A:['고속 돌파','High-speed breach','高速突破','高速突袭'],
    B:['다중 표적','Multi-target','複数捕捉','多重锁定'],
    C:['연속 사격','Sustained fire','連続射撃','持续射击'],
    D:['근접 파쇄','Close-range salvage','近距離破砕','近程破碎'],
    F:['광역 폭파','Area detonation','範囲爆破','范围爆破'],
    G:['고속 추격','Pursuit','高速追撃','高速追击'],
    H:['장거리 저격','Long-range precision','長距離狙撃','远程狙击'],
    I:['근접 포위 돌파','Encirclement breaker','包囲突破','近身突围'],
    J:['중거리 교차 사격','Mid-range crossfire','中距離交差射撃','中程交叉射击'],
    K:['집중 점사','Focused bursts','集中射撃','集中点射'],
    L:['유도 추적','Guided pursuit','誘導追尾','制导追踪']
  };
  function mount(root,mode,state,tier,site,practice,back,forward){
    const isShip=mode==='ship',ids=isShip?FlightCraft.ids:FieldCrew.ids;
    const key=isShip?'craft':'major',t=RiskMenu.t,tr=Origin.t;
    const head=VoyageInstruments.header(isShip?2:3,site,t(mode),t(mode+'Hint'),practice);
    const view=views[document.documentElement.lang]||views.en;
    const controls=isShip||!SceneGraphics?.available?'':'<div class="turntable">'+
      '<button data-turn="-1" aria-label="'+view[2]+'">‹</button><button data-view>'+view[0]+'</button>'+
      '<button data-turn="1" aria-label="'+view[3]+'">›</button></div>';
    root.innerHTML='<div class="risk-deck launch-folio">'+head+
      '<div class="loadout '+mode+'"><div class="manifest-list"></div>'+
      '<div class="manifest-stage"><canvas></canvas>'+controls+'</div>'+
      '<div class="manifest-spec"></div></div>'+
      '<div class="risk-foot"><button data-back><kbd></kbd>'+t('back')+'</button>'+
      '<output aria-live="polite"></output><button data-confirm>'+t(isShip?'crew':'next')+'<kbd></kbd></button></div></div>';
    root.firstElementChild.classList.toggle('static',!Origin.settings.motion);
    if(!isShip)VoyageInstruments.hull(root,state.craft);
    DepartureAudio.mount(root);
    const grid=root.querySelector('.manifest-list'),spec=root.querySelector('.manifest-spec');
    const stage=root.querySelector('.manifest-stage canvas'),go=root.querySelector('[data-confirm]');
    root.querySelector('[data-back]').onclick=back;go.onclick=forward;
    let stop,render,tool=1,angle=0,full=false;
    const area=root.querySelector('.loadout'),zoom=root.querySelector('[data-view]');
    function sizeStage(){
      const units=previewSize(stage.clientWidth,stage.clientHeight,devicePixelRatio);
      if(!stage.clientWidth||!stage.clientHeight||stage.width===units*16)return;
      stage.width=units*16;stage.height=units*9;
      if(isShip&&stop){stop();stop=BrokerArt.showcase(stage,state.craft,Origin.settings.motion)}
      else render?.(angle,full);
    }
    sizeStage();
    const observer=new ResizeObserver(sizeStage);
    observer.observe(stage);
    window.addEventListener('resize',sizeStage);
    if(zoom){
      // On a cold start a player can reach this step before the GLBs decode.
      // Rebuild the current pose once, keeping the selected tool and orbit.
      const revision=Surveyor.assetRevision;
      Promise.allSettled([FieldTailoring.loading,FieldArms.loading,SloEVA.loading]).then(()=>{
        if(stage.isConnected&&Surveyor.assetRevision!==revision){
          render=portrait(stage,state.major,tool);render?.(angle,full);
        }
      });
      SceneGraphics.inspectMaterials().then(loaded=>{
        if(loaded&&stage.isConnected){stage.dataset.material='4096';render?.(angle,full)}
      });
      const turn=delta=>{angle+=delta;render?.(angle,full)};
      let last,pending=0;
      stage.onpointerdown=e=>{
        if(e.button!==0)return;
        last=e.clientX;stage.setPointerCapture(e.pointerId);
      };
      stage.onpointermove=e=>{
        if(!stage.hasPointerCapture(e.pointerId))return;
        angle-=(e.clientX-last)*6/stage.clientWidth;last=e.clientX;
        if(!pending)pending=requestAnimationFrame(()=>{pending=0;render?.(angle,full,true)});
      };
      stage.onlostpointercapture=()=>{
        cancelAnimationFrame(pending);pending=0;
        if(stage.isConnected)render?.(angle,full);
      };
      stop=()=>{
        cancelAnimationFrame(pending);
        SceneGraphics.endInspection(mesh);mesh=null;
      };
      for(const b of root.querySelectorAll('[data-turn]'))b.onclick=()=>{
        turn(-.48*Number(b.dataset.turn));DepartureAudio.cue('tick');
      };
      zoom.onclick=()=>{
        full=!full;area.classList.toggle('full-body',full);
        zoom.textContent=view[Number(full)];render?.(angle,full);DepartureAudio.cue('tune');
      };
    }
    const frames=isShip?ids.map(craft=>FlightCraft.frame({craft,sortie:{overhead:true},
      stationFit:state.account&&StationAccount.fit(state.account,craft)})):[];
    function describe(){
      const id=state[key];
      for(const btn of grid.children)btn.setAttribute('aria-pressed',String(btn.dataset.pick===id));
      const tone=isShip?FlightCraft.specs[id].color:FieldCrew.roster[id].color;
      area.style.setProperty('--signal',tone);
      area.dataset.unit=id;
      const label=isShip?tr('hull'+id):profile(id)[0];
      root.querySelector('output').textContent=t(tier)+'　/　'+(isShip?id+' · '+label:state.craft+'　/　'+label);
      go.disabled=!allowed(state,id);
      if(go.disabled)root.querySelector('output').textContent=StationWorks.requirement(id);
      const heading=(tag)=>'<div class="spec-title"><i aria-hidden="true">'+(isShip?id:glyph(CrewArt.paths[id]))+'</i><div><small>'+tag+'</small><h2>'+label+'</h2></div></div>';
      const row=(k,v,detail='')=>'<section><small>'+k+'</small><b>'+v+'</b>'+(detail?'<p>'+detail+'</p>':'')+'</section>';
      if(isShip){
        stop?.();stop=BrokerArt.showcase(stage,id,Origin.settings.motion);
        const f=frames[ids.indexOf(id)];
        const stats=[['statSpeed','speed',Math.round(f.speed*100)+'%'],['statArmor','armor',f.armor],['statSlots','slots',f.slots]];
        const role=roles[id][['ko','en','ja','zh-Hans'].indexOf(document.documentElement.lang)]||roles[id][1];
        spec.innerHTML=heading(role)+'<div class="ship-ratings">'+stats.map(([name,stat,value])=>{
          const ratio=f[stat]/Math.max(...frames.map(a=>a[stat]));
          return '<div><small>'+tr(name)+'</small><b>'+value+'</b><i style="--value:'+ratio+'"></i></div>';
        }).join('')+'</div>'+
          row(t('loadout'),tr('attack'+id),tr('play'+id))+row(t('skill'),tr('module'+id),tr('sys'+id));
      }else{
        const [,role,skill,melee,ranged]=profile(id),ko=document.documentElement.lang==='ko';
        spec.innerHTML=heading(role)+'<section><small>'+t('loadout')+'</small><div class="kit-preview">'+
          [melee,ranged].map((item,i)=>{
            const rank=state.account&&StationAccount.weaponLevel(state.account,id,i);
            return '<button data-tool="'+i+'">'+glyph(i?paths.ranged:paths.melee)+item+(rank?' +'+rank:'')+'</button>';
          }).join('')+'</div></section>'+
          row(t('skill'),skill,ko?FieldCrew.roster[id].desc:'')+
          '<section><small>'+t('secondary')+'</small><button data-minor></button><p></p></section>';
        const minor=spec.querySelector('[data-minor]');
        function training(){
          const [name,type]=profile(state.minor);
          minor.innerHTML=bust(state.minor)+name+' · '+type+glyph(paths.cycle);
          minor.nextElementSibling.textContent=ko?FieldCrew.roster[state.minor].trait:'';
        }
        minor.onclick=()=>{
          const pool=ids.filter(i=>i!==state.major&&allowed(state,i));
          state.minor=pool[(pool.indexOf(state.minor)+1)%pool.length];
          training();DepartureAudio.cue('tune');
        };
        const tools=spec.querySelectorAll('[data-tool]');
        function equip(index){
          tool=index;
          tools.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===tool)));
          render=portrait(stage,id,tool);render?.(angle,full);
        }
        tools.forEach((btn,i)=>btn.onclick=()=>{
          if(tool!==i){DepartureAudio.cue('tune');equip(i)}
        });
        angle=0;training();equip(tool);
      }
      if(Origin.settings.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        stage.animate([{opacity:.5,translate:'-1.2em 0'},{opacity:1,translate:'0 0'}],{duration:260,easing:'ease-out'});
      }
    }
    for(const id of ids){
      const b=document.createElement('button');b.dataset.pick=id;
      if(isShip){
        b.dataset.ship=id;b.setAttribute('aria-label',id+' · '+tr('hull'+id));
        b.style.setProperty('--accent',FlightCraft.specs[id].color);
        b.innerHTML='<canvas width="384" height="384"></canvas><i>'+id+'</i><b>'+tr('hull'+id)+'</b>';
        BrokerArt.thumbnail(b.firstChild,id,369);
      }else{
        b.dataset.pilot=id;b.style.setProperty('--accent',FieldCrew.roster[id].color);
        b.innerHTML=bust(id)+'<b>'+profile(id)[0]+'</b>';
      }
      if(!allowed(state,id)){
        b.dataset.locked='true';b.title=StationWorks.requirement(id);
        b.setAttribute('aria-label',(b.getAttribute('aria-label')||profile(id)[0])+' · '+b.title);
      }
      b.onclick=()=>{
        if(id!==state[key]){
          if(!isShip&&state.minor===id)state.minor=allowed(state,state.major)?state.major:ids.find(i=>i!==id&&allowed(state,i));
          state[key]=id;DepartureAudio.cue(isShip?id:'open');describe();
        }
        (go.disabled?b:go).focus({preventScroll:true});
      };
      b.onpointerenter=()=>DepartureAudio.cue('tick');grid.append(b);
    }
    describe();grid.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    return ()=>{observer.disconnect();window.removeEventListener('resize',sizeStage);stop?.()};
  }
  function navigate(root,key){
    const grid=root.querySelector('.manifest-list');
    if(!grid)return false;
    const buttons=Array.from(grid.children),i=buttons.indexOf(document.activeElement);
    if(i<0)return false;
    const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const next=i+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns})[key];
    if(next<0||next>=buttons.length){
      (root.querySelector('[data-view]')||root.querySelector('[data-confirm]')).focus();
    }else buttons[next].focus();
    return true;
  }
  function summary(v){
    if(!v.crew||!FieldCrew.ids.includes(v.crew.major))return '';
    return v.craft+' · '+Origin.t('hull'+v.craft)+'　/　'+profile(v.crew.major)[0];
  }
  return {mount,draft,navigate,summary,previewSize,refineSuit,valid,profile,bust};
})();
