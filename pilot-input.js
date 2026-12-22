// Standard Gamepad API positions. Route these through the same game actions as keys.
globalThis.PilotInput=(()=>{
  const $=id=>document.getElementById(id);
  const layout={
    flight:['e','c','q','h','Shift','l',null,' ','m','Escape','j','y','r','v','help','t'],
    land:['e','x',' ','b','Shift','c','v','r','m','Escape'],
    field:['e',' ','f','v','Shift','b',null,'f','m','Escape','i',null,'1','2','3','4'],
    wave:['e','g','f','r','Shift','t','c',' ','m','Escape','i','h','1','2','q','u'],
    talk:['Enter','Escape',null,null,null,null,null,null,null,null,null,null,'ArrowUp','ArrowDown'],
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
    }else if(mode==='menu'||mode==='talk'){
      axis(out,y,'ArrowUp','ArrowDown',held);
      if(mode==='menu')axis(out,x,'ArrowLeft','ArrowRight',held);
    }else if(mode==='aim'){
      axis(out,u,'ArrowLeft','ArrowRight',held);axis(out,v,'ArrowUp','ArrowDown',held);
    }else{
      axis(out,x,'a','d',held);axis(out,y,'w','s',held);
      if(mode==='field'){
        axis(out,u,'ArrowLeft','ArrowRight',held);axis(out,v,'ArrowUp','ArrowDown',held);
      }
    }
    layout[mode].forEach((k,i)=>{if(k&&p.buttons[i]?.pressed)out.add(k)});
    return out;
  }
  let pad=false,buttons=xbox,mode='',held=new Set(),context=()=> 'menu',lastId='',blocked=false,repeat=0;
  const generated=new WeakSet();
  function label(k){
    if(!pad)return k;
    const keys={Shift:4,J:10,M:8,H:3,SP:7,Space:7,L:5,Q:2,Y:11,C:1,Esc:9,Enter:0,E:0};
    return buttons[keys[k]]||k;
  }
  function hint(s){
    if(!pad)return s;
    return s.replace(/Z\/X/g,'LS ↔').replace(/\bC\b/g,buttons[1])
      .replace(/W(와 | and | と | 和 )S/g,'LS ↕').replace(/Z(와 | and | と | 和 )X/g,'LS ↔');
  }
  function waveHint(text){
    const keys={WASD:'LS',W:'LS ↑',Space:buttons[7],Shift:buttons[4],E:buttons[0],G:buttons[1],
      F:buttons[2],R:buttons[3],C:buttons[6],T:buttons[5],Q:'←',U:'→',H:buttons[11]};
    return text.replace('WASD / 방향키','LS').replace('1 관통 · 2 산탄','↑ 관통 · ↓ 산탄')
      .replace(/\b(WASD|W|Space|Shift|E|G|F|R|C|T|Q|U|H)\b/g,k=>keys[k]);
  }
  function flightHint(text){
    const keys={'A/D':'RS ↔','Z/X':'LS ↔','W/S':'LS ↕',WASD:'LS + RS',W:'LS ↑',S:'LS ↓',
      J:buttons[10],T:'→',Space:buttons[7],Shift:buttons[4],H:buttons[3],Q:buttons[2],C:buttons[1],E:buttons[0]};
    return text.replace(/\b(A\/D|Z\/X|W\/S|WASD|W|S|J|T|Space|Shift|H|Q|C|E)\b/g,k=>keys[k]);
  }
  function fieldHint(text){
    const keys={F:buttons[7],M:buttons[8],E:buttons[0],I:buttons[10],V:buttons[3],B:buttons[5],Space:buttons[1],Shift:buttons[4],WASD:'LS'};
    return text.replace(/\b(F|M|E|I|V|B|Space|Shift|WASD)\b/g,k=>keys[k]);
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
    document.documentElement.dataset.input=pad?'pad':'keyboard';
    if(typeof RiskMenu!=='undefined'&&RiskMenu.open)RiskMenu.hints();
    const glyphs=[$('introKeys'),$('talkNext'),$('talkExit'),$('mapToggle'),$('leaveSignal'),$('skipSignal')];
    for(const node of glyphs)node?.querySelectorAll('kbd').forEach(el=>{
      const value=el.dataset.original??=el.textContent;
      el.textContent=pad?({'↑':'LS ↑','↓':'LS ↓','←':'←','→':'→',Esc:buttons[1],Space:buttons[0]}[value]||label(value)):value;
    });
    const guide=$('padKeys');
    if(!guide)return;
    $('guardAction').querySelector('kbd').textContent=pad?buttons[1]:'G';
    guide.replaceChildren();
    const rows={
      flight:[['LS','추진 · 횡이동'],['RS ↔','선회'],[4,'부스터'],[7,'발사'],[1,'회피 · 방어'],[3,'특수'],[2,'조준 · 발사'],[10,'조종 전환'],[5,'레이저'],[11,'드론']],
      land:[['LS','기수 · 선회'],[7,'상승'],[6,'하강'],[2,'주엔진'],[1,'감속'],[4,'미세 조종']],
      field:[['LS','이동'],['RS','시선'],[4,'달리기'],[1,'점프'],[7,'장비 사용'],['✜','장비 변경'],[3,'시점'],[10,'진단'],[5,'재탑승']],
      wave:[['LS','이동'],[4,'달리기'],[7,'발사'],[2,'근접'],[1,'방어'],[12,'전용 기술'],[14,'연계기'],[11,'연계 안내'],[10,'진단']],
      aim:[['RS','조준'],[2,'발사'],[1,'취소']]
    };
    for(const [k,name] of [...(rows[mode]||[]),[0,'상호작용'],[8,'지도'],[9,'일시정지']]){
      if(mode==='aim'&&[0,8,9].includes(k))continue;
      const item=document.createElement('span'),cap=document.createElement('kbd');
      cap.textContent=buttons[k]||k;item.append(cap,' '+name);guide.append(item);
    }
    document.documentElement.style.setProperty('--stick-click','"'+buttons[10]+'"');
    $('helpToggle').textContent=pad?'← 조작키':'조작키';
    for(const button of document.querySelectorAll('#fireOptions [data-slot]')){
      const k={main:'Space',laser:'L',missile:'Q',drone:'Y'}[button.dataset.slot];
      button.firstChild.nodeValue=button.firstChild.nodeValue.replace(/^[^·]+/,label(k)+' ');
    }
    $('missileGuide').querySelector('span').textContent=pad?'RS · '+label('Q')+' / '+buttons[1]:'마우스·방향키로 지정　클릭·Q 발사';
  }
  function menu(k){
    if(!Origin.title&&$('riskScreen')?.querySelector('.loadout')&&k.startsWith('Arrow'))
      return key('keydown',k);
    if(Origin.title&&$('originFilm').hidden&&k!=='Enter'&&
       !(['ArrowLeft','ArrowRight'].includes(k)&&document.activeElement?.type==='range'))return key('keydown',k);
    if(Origin.title&&!$('originFilm').hidden)return key('keydown',k==='Enter'?' ':k);
    if(k==='Escape')return key('keydown',k);
    const root=Origin.title?$('origin'):[$('riskScreen'),$('overlay'),$('fieldLab'),$('brokerDesk')].find(el=>el&&!el.hidden);
    if(!root)return;
    const items=[...root.querySelectorAll('button:enabled,input:enabled,a[href]')].filter(el=>el.getClientRects().length);
    const selected=document.activeElement;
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
    let pads;
    try{pads=Array.from(navigator.getGamepads?.()||[])}catch{return}
    const p=pads.find(v=>v?.connected&&v.mapping==='standard');
    if(!p){if(pad||held.size)reset();lastId='';blocked=false;return}
    const next=context(),down=actions(p,next,held);
    if(next!==mode||lastId!==p.id){
      if(mode&&lastId){blocked=held.size>0;release()}
      lastId=p.id;mode=next;buttons=/054c|dualshock|dualsense|playstation|wireless controller/i.test(p.id)?sony:xbox;
      if(pad)updateHints();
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
    addEventListener('blur',reset);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
    function loop(t){requestAnimationFrame(loop);poll(t)}
    requestAnimationFrame(loop);
  }
  return {start,label,hint,waveHint,flightHint,fieldHint,actions,get pad(){return pad},get buttons(){return buttons}};
})();
