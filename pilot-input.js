// Standard Gamepad API positions. Route these through the same game actions as keys.
globalThis.PilotInput=(()=>{
  const $=id=>document.getElementById(id);
  const layout={
    deck:['e','Escape',null,'v','Shift',null,null,null,null,null,null,null,'w','s','a','d'],
    story:['Enter','Escape',null,' ',null,null,null,null,null,null,null,null,'ArrowUp','ArrowDown','ArrowLeft','ArrowRight'],
    flight:['e','c','q','h','Shift','l',null,' ','m','Escape','j','y','r','v','help','t'],
    land:['e','x',' ','b','Shift','c','v','r','m','Escape'],
    field:['e',' ',null,'v','Shift','b',null,'f','m','Escape','i',null,'1','2','3','4'],
    wave:['e','g','f','r','Shift','t','c',' ','m','Escape','i','h','1','2','q','u'],
    talk:['Enter','Escape',null,null,null,null,null,null,null,null,null,null,'ArrowUp','ArrowDown'],
    chart:['Enter','Escape',null,'r',null,null,null,null,null,null,null,null,'ArrowUp','ArrowDown','ArrowLeft','ArrowRight'],
    guide:['Enter','ArrowLeft',null,null,'ArrowLeft','ArrowRight',null,null,null,null,null,null,null,null,'ArrowLeft','ArrowRight'],
    menu:['Enter','Escape',null,null,null,null,null,null,null,'Escape',null,null,'ArrowUp','ArrowDown','ArrowLeft','ArrowRight'],
    aim:[null,'Escape','q',null,null,null,null,null,null,'Escape',null,null,'ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
  };
  const xbox=['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS','↑','↓','←','→'];
  const sony=['×','○','□','△','L1','R1','L2','R2','Create','Options','L3','R3','↑','↓','←','→'];
  const axis=(out,n,a,b,held)=>{
    if(n<-(held.has(a)?.3:.5))out.add(a);
    if(n>(held.has(b)?.3:.5))out.add(b);
  };
  function actions(p,mode,held=new Set()){
    const out=new Set(),[x,y,u,v]=p.axes;
    if(mode==='flight'){
      axis(out,y,'w','s',held);axis(out,x,'z','x',held);axis(out,u,'a','d',held);
    }else if(mode==='guide'){
      axis(out,x,'ArrowLeft','ArrowRight',held);
    }else if(mode==='menu'||mode==='chart'||mode==='talk'){
      axis(out,y,'ArrowUp','ArrowDown',held);
      if(mode==='menu'||mode==='chart')axis(out,x,'ArrowLeft','ArrowRight',held);
    }else if(mode==='aim'){
      axis(out,u,'ArrowLeft','ArrowRight',held);axis(out,v,'ArrowUp','ArrowDown',held);
    }else{
      axis(out,x,'a','d',held);axis(out,y,'w','s',held);
      if(mode==='field'){
        axis(out,u,'ArrowLeft','ArrowRight',held);axis(out,v,'ArrowUp','ArrowDown',held);
      }
    }
    // Keep the legacy X shortcut only on the untouched field layout.
    if(mode==='field'&&!mappings.field?.pad&&p.buttons[2]?.pressed)out.add('f');
    layout[mode].forEach((k,i)=>{if(k&&p.buttons[physical(mode,'pad',i)]?.pressed)out.add(k)});
    return out;
  }
  let pad=false,buttons=xbox,mode='',held=new Set(),context=()=> 'menu',lastId='',blocked=false,repeat=0;
  const generated=new WeakSet();
  // Bind physical inputs to the existing game commands. Menus keep their own controls.
  const profiles={
    flight:'wasdzx rvceqhljytmugf',land:'wasdx rvcebm',field:'wasd efvmbi1234567',wave:'wasd efgcrthqumi12v'
  };
  const controls=Object.fromEntries(Object.entries(profiles).map(([id,str])=>[id,[...str,'Shift']]));
  const profile=id=>id==='aim'?'flight':id==='deck'?'field':id;
  const pool={keys:[...'abcdefghijklmnopqrstuvwxyz0123456789 ','Shift'],pad:Array.from({length:16},(_,i)=>i).filter(i=>i!==9)};
  let mappings={},revision=0;
  const map=(id,device)=>mappings[profile(id)]?.[device]||pool[device];
  const physical=(id,device,key)=>map(id,device)[pool[device].indexOf(key)]??key;
  const cap=k=>k===' '?'Space':k.length===1?k.toUpperCase():k;
  function configure(data){
    mappings={};
    for(const id in controls){
      mappings[id]={};
      for(const [device,all] of Object.entries(pool)){
        const a=data?.[id]?.[device];
        if(Array.isArray(a)&&a.length===all.length&&all.every(k=>a.includes(k)))mappings[id][device]=a.slice();
      }
    }
    revision++;
    return mappings;
  }
  function assign(id,device,command,value){
    const all=pool[device],a=map(id,device).slice(),i=all.indexOf(command),j=a.indexOf(value);
    if(i<0||j<0||!controls[id])return false;
    [a[i],a[j]]=[a[j],a[i]];
    (mappings[id]??={})[device]=a;revision++;
    return true;
  }
  function bindings(id,device){
    return device==='keys'?controls[id].map(k=>[k,k]):layout[id].flatMap((k,i)=>k&&i!==9?[[i,k]]:[]);
  }
  function bindingName(id,device,key){
    const actual=physical(id,device,key);
    return device==='keys'?cap(actual):buttons[actual];
  }
  function rawKey(e){
    if(/^Key[A-Z]$/.test(e.code))return e.code.slice(3).toLowerCase();
    if(/^Digit\d$/.test(e.code))return e.code.slice(5);
    return e.key.length===1?e.key.toLowerCase():e.key;
  }
  const heldKeyboard=new Map();
  function logical(e,id=context()){
    if(generated.has(e))return e.key;
    const k=rawKey(e),token=e.code||k;
    if(e.type==='keyup'){
      const pressed=heldKeyboard.get(token);heldKeyboard.delete(token);return pressed??k;
    }
    if(!controls[profile(id)])return k;
    if(e.repeat&&heldKeyboard.has(token))return heldKeyboard.get(token);
    const command=pool.keys[map(id,'keys').indexOf(k)]??k;
    heldKeyboard.set(token,command);
    return command;
  }
  const button=(id,i)=>buttons[physical(id,'pad',i)];
  const actionKey=k=>k==='Space'||k==='SPACE'||k==='SP'?' ':k.length===1?k.toLowerCase():k;
  function binding(id,k,controller=pad){
    const key=actionKey(k);
    if(controller){
      const idx=id==='field'&&key==='f'?7:layout[id]?.indexOf(key);
      if(idx>=0)return button(id,idx);
      if(key==='v'&&id==='wave')return button(id,2);
      if(id==='flight'&&(key==='a'||key==='d'))return key==='a'?'RS ←':'RS →';
      if(id==='flight'&&(key==='z'||key==='x'))return key==='z'?'LS ←':'LS →';
      if('wasd'.includes(key))return 'LS '+({w:'↑',a:'←',s:'↓',d:'→'})[key];
    }
    return bindingName(id,'keys',key);
  }
  function format(id,text,controller=pad){
    if(!text||typeof text!=='string')return text;
    if(!controller&&!mappings[id]?.keys)return text;
    if(controller)text=text.replace('WASD / 방향키','WASD');
    if(id==='field')text=text.replace('1~4 장비 교체','1번 · 2번 · 3번 · 4번 장비 교체');
    // One pass on the source text prevents a swapped pair from being translated twice.
    return text.replace(/\b(WASD|A\/D|W\/S|Z\/X|Space|SPACE|Shift|[A-Z]|[1-7](?=번 | 관통| 산탄| 정밀| 저소음| 장비| 채광| 채집| 기술| 스킬| 궁극기))\b/g,(k,pos)=>{
      if(k.length===1&&!controls[id]?.includes(actionKey(k)))return k;
      if(k==='A'&&/기체|형/.test(text.slice(pos+1,pos+4)))return k;
      if(k==='WASD'||k.includes('/')){
        if(controller)return k==='WASD'?(id==='flight'?'LS + RS':'LS'):
          k==='A/D'&&id==='flight'?'RS ↔':k==='W/S'?'LS ↕':'LS ↔';
        return [...k].map(x=>x==='/'?x:binding(id,x,false)).join('');
      }
      return binding(id,k,controller);
    });
  }
  let capture=null;
  function listen(callback){
    capture=callback?{callback,ready:false}:null;
  }
  function capturePad(p){
    const down=p.buttons.findIndex(b=>b?.pressed);
    if(down<0){capture.ready=true;return}
    if(!capture.ready)return;
    const cb=capture.callback;
    capture=null;blocked=true;held.clear();pad=true;
    cb(down===9?null:down);
    updateHints();
  }

  function label(k){
    if(k==='Enter'||k==='Esc')return pad?buttons[k==='Enter'?0:9]:k;
    return binding('flight',k);
  }
  function hint(s){
    return format('flight',s);
  }
  const waveHint=s=>format('wave',s,true),flightHint=s=>format('flight',s,true),
    landHint=s=>format('land',s,true),fieldHint=s=>format('field',s,true);
  function syncLabels(){
    for(const node of document.querySelectorAll('#pilotKeys kbd:not(#padKeys kbd),#pilotKeys [data-key],#levelFlight')){
      const original=node.dataset.original??=node.textContent;
      const active=controls[mode]?mode:'flight';
      node.textContent=format(node.closest('#landingKeys')?'land':active,original,false);
    }
    const doc=document.documentElement;
    const quote=(id,s)=>JSON.stringify(format(id,s));
    doc.style.setProperty('--wave-fire',quote('wave','Space 발사  /  R 전환  /  Q · T 교체'));
    doc.style.setProperty('--wave-melee',quote('wave','Space 근접  /  R 전환  /  Q · T 교체'));
    doc.style.setProperty('--suit-key',quote(mode==='wave'?'wave':'field','[ I ] 진단'));
    const suit=$('suitToggle'),suitKey=binding(mode==='wave'?'wave':'field','I');
    if(suit){suit.title='우주복 진단 · '+suitKey;suit.setAttribute('aria-label',suit.title)}
    const mapKey=$('mapToggle')?.querySelector('kbd');
    if(mapKey)mapKey.textContent=binding(mode==='wave'?'wave':'field','M');
  }
  function key(type,k,again=false){
    const event=new KeyboardEvent(type,{key:k,repeat:again,cancelable:true,bubbles:true});
    generated.add(event);
    ($('view')||document.body).dispatchEvent(event);
  }
  function release(){
    for(const k of held)key('keyup',k);
    held.clear();
  }
  function updateHints(){
    if(typeof SettingsMenu!=='undefined'&&SettingsMenu.active)SettingsMenu.hints();
    document.documentElement.dataset.input=pad?'pad':'keyboard';
    if(typeof RiskMenu!=='undefined'&&RiskMenu.open)RiskMenu.hints();
    const glyphs=[$('introKeys'),$('talkNext'),$('talkExit'),$('mapToggle'),$('leaveSignal'),$('skipSignal')];
    for(const node of glyphs)node?.querySelectorAll('kbd').forEach(el=>{
      const value=el.dataset.original??=el.textContent;
      el.textContent=pad?({'↑':'LS ↑','↓':'LS ↓','←':'←','→':'→',Esc:buttons[1],Space:buttons[0]}[value]||label(value)):value;
    });
    const guide=$('padKeys');
    if(!guide)return;
    syncLabels();
    $('guardAction').querySelector('kbd').textContent=binding('wave','G');
    guide.replaceChildren();
    const rows={
      flight:[['LS','추진 · 횡이동'],['RS ↔','선회'],[4,'부스터'],[7,'발사'],[1,'회피 · 방어'],[3,'특수'],[2,'조준 · 발사'],[10,'조종 전환'],[5,'레이저'],[11,'드론']],
      land:[['LS','기수 · 선회'],[7,'상승'],[6,'하강'],[2,'주엔진'],[1,'감속'],[4,'미세 조종']],
      field:[['LS','이동'],['RS','시선'],[4,'달리기'],[1,'점프'],[7,'장비 사용'],[mappings.field?.pad?[12,13,14,15].map(i=>button('field',i)).join(' '):'✜','장비 변경'],[3,'시점'],[10,'진단'],[5,'재탑승']],
      wave:[['LS','이동'],[4,'달리기'],[7,'발사'],[2,'근접'],[1,'방어'],[12,'전용 기술'],[14,'연계기'],[11,'연계 안내'],[10,'진단']],
      aim:[['RS','조준'],[2,'발사'],[1,'취소']]
    };
    for(const [k,name] of [...(rows[mode]||[]),[0,'상호작용'],[8,'지도'],[9,'일시정지']]){
      if(mode==='aim'&&[0,8,9].includes(k))continue;
      const item=document.createElement('span'),cap=document.createElement('kbd');
      cap.textContent=typeof k==='number'?button(mode,k):k;item.append(cap,' '+name);guide.append(item);
    }
    document.documentElement.style.setProperty('--stick-click','"'+button('wave',10)+'"');
    $('helpToggle').textContent=pad&&mode==='flight'?button('flight',14)+' 조작키':'조작키';
    for(const button of document.querySelectorAll('#fireOptions [data-slot]')){
      const k={main:'Space',laser:'L',missile:'Q',drone:'Y'}[button.dataset.slot];
      button.firstChild.nodeValue=button.firstChild.nodeValue.replace(/^[^·]+/,label(k)+' ');
    }
    $('missileGuide').querySelector('span').textContent=pad?'RS · '+label('Q')+' / '+button('flight',1):format('flight','마우스·방향키로 지정　클릭·Q 발사');
  }
  function menu(k){
    if($('frontierUI')||$('epilogue')||$('voyageReceipt')||$('stationWorks'))return key('keydown',k);
    if(typeof SettingsMenu!=='undefined'&&SettingsMenu.active)return SettingsMenu.navigate(k);
    if(!Origin.title&&$('riskScreen')?.querySelector('.loadout')&&k.startsWith('Arrow'))
      return key('keydown',k);
    if(Origin.title&&$('originFilm').hidden&&k!=='Enter'&&
       !(['ArrowLeft','ArrowRight'].includes(k)&&document.activeElement?.type==='range'))return key('keydown',k);
    if(Origin.title&&!$('originFilm').hidden)return key('keydown',k==='Enter'?' ':k);
    if(k==='Escape')return key('keydown',k);
    const root=Origin.title?$('origin'):[$('riskScreen'),$('overlay'),$('fieldLab'),$('brokerDesk')].find(el=>el&&!el.hidden);
    if(!root)return;
    const items=[...root.querySelectorAll('button:enabled,input:enabled,a[href],#labSite:enabled')].filter(el=>el.getClientRects().length);
    const selected=document.activeElement;
    if(selected?.id==='labSite'&&['ArrowLeft','ArrowRight','Enter'].includes(k)){
      const ports=[...selected.options].filter(opt=>!opt.disabled);
      if(!ports.length)return;
      const i=ports.findIndex(opt=>opt.selected);
      selected.value=ports[(i+ports.length+(k==='ArrowLeft'?-1:1))%ports.length].value;
      selected.dispatchEvent(new Event('change',{bubbles:true}));return;
    }
    if(k==='Enter'){
      const target=items.includes(selected)?selected:root.querySelector('[aria-current]')||items[0];
      target?.click();return;
    }
    if(!items.length)return;
    const forward=k==='ArrowRight'||k==='ArrowDown';
    if(selected?.type==='range'&&['ArrowRight','ArrowLeft'].includes(k)){
      if(forward)selected.stepUp();else selected.stepDown();
      selected.dispatchEvent(new Event('input',{bubbles:true}));return;
    }
    items[(items.indexOf(selected)+items.length+(forward?1:-1))%items.length].focus();
  }
  function reset(){
    release();blocked=true;
    if(pad){pad=false;updateHints()}
  }
  function poll(now){
    if(document.hidden)return;
    if(!pad&&mode!==context()){mode=context();syncLabels()}
    let pads;
    try{pads=Array.from(navigator.getGamepads?.()||[])}catch{return}
    const p=pads.find(v=>v?.connected&&v.mapping==='standard');
    if(!p){if(pad||held.size)reset();lastId='';blocked=false;return}
    if(capture){
      buttons=/054c|dualshock|dualsense|playstation|wireless controller/i.test(p.id)?sony:xbox;
      capturePad(p);return;
    }
    const next=context(),down=actions(p,next,held);
    if(next!==mode||lastId!==p.id){
      if(mode&&lastId){blocked=held.size>0;release()}
      lastId=p.id;mode=next;buttons=/054c|dualshock|dualsense|playstation|wireless controller/i.test(p.id)?sony:xbox;
      updateHints();
    }
    if(blocked){blocked=down.size>0;return}
    if(!pad&&(down.size||mode==='guide'&&p.buttons.some(b=>b?.pressed))){pad=true;updateHints()}
    for(const k of held)if(!down.has(k))key('keyup',k);
    for(const k of down){
      if(held.has(k)){
        if(mode==='aim'&&k.startsWith('Arrow')&&now>=repeat)key('keydown',k,true);
      }else if(k==='help')$('helpToggle').click();
      else if(mode==='menu')menu(k);
      else if(mode!=='guide'||k==='Enter'||k.startsWith('Arrow'))key('keydown',k);
    }
    if(now>=repeat)repeat=now+55;
    held=down;
  }
  let polling=false;
  function start(source){
    context=source;
    if(polling)return;
    polling=true;
    addEventListener('keydown',e=>{if(!generated.has(e)&&!e.repeat&&pad)reset()},true);
    addEventListener('pointerdown',()=>{if(pad)reset()},true);
    addEventListener('blur',()=>{heldKeyboard.clear();reset()});
    updateHints();
    document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
    function loop(t){requestAnimationFrame(loop);poll(t)}
    requestAnimationFrame(loop);
  }
  return {configure,assign,listen,logical,rawKey,bindings,bindingName,binding,button,format,updateHints,get revision(){return revision},get mappings(){return mappings},start,label,hint,waveHint,flightHint,landHint,fieldHint,actions,get pad(){return pad},get buttons(){return buttons}};
})();
