// In-game navigation, shared by the route map and the ship's sample lab.
const FrontierUI=(()=>{
  let session;
  const repairName=q=>['외판 보수','Patch hull','外板補修','修补船体'][Math.max(0,['ko','en','ja','zh-Hans'].indexOf(Origin.settings.language))]+' +'+Math.round(q.hull)+'%';
  const repairTerms=()=>['철니켈 · 합금|항로당 1회','Fe–Ni · Alloy|Once per leg','鉄ニッケル · 合金|航路ごとに1回','铁镍 · 合金|每段航程一次'][Math.max(0,['ko','en','ja','zh-Hans'].indexOf(Origin.settings.language))].split('|');
  const $=id=>document.getElementById(id);
  const left=(v,end)=>Math.max(0,Math.ceil(end-v.seconds))+'초';
  const jobName={probe:'무인 탐사',mill:'석영 정제',lab:'전투 설계 분석'};
  function caption(v,lab=false){
    const ev=Frontier.event(v),f=v.journey.frontier;
    const a=f.arc,m=a?.mission;
    if(a?.offers.length)return '희귀 장치 선택 · '+a.offers.length;
    if(!lab&&m?.leg===v.journey.sectors&&!m.done&&!m.failed)return Frontier.missions[m.id][0]+' · '+m.count+'/'+Frontier.missions[m.id][2];
    return (lab?'선내 작업':'항해 수첩')+' · '+(ev?ev.lines[0]:f.job?jobName[f.job.id]+' '+left(v,f.job.due):
      VoyageGuide.t('tab'));
  }
  function mount(v,open,b,p){
    const link=document.createElement('button');
    link.id='chartOps';
    const patch=Frontier.patchQuote(v,b,p);
    link.replaceChildren(document.createTextNode((patch&&patch.metal>=patch.price?repairName(patch):caption(v))+'　'),document.createElement('kbd'));
    link.lastChild.textContent=PilotInput.binding('chart','r');
    link.onclick=open;$('returnRoute')?.before(link);
  }
  function summary(v){
    const f=v.journey.frontier,pending=Object.values(f.scans).filter(s=>s.status==='bid').length;
    const a=f.arc;
    const report=a?'<div><dt>추적 작전 / 희귀 설계</dt><dd>'+a.completed+'건 · '+new Set([...a.blueprints,...a.gear]).size+' / 6</dd></div>'+
      (a.offers.length?'<div><dt>미선택 장치</dt><dd>'+a.offers.length+'건 · 귀환 시 소멸</dd></div>':''):'';
    return report+'<div><dt>공개 지도망</dt><dd>'+f.public.length+' / 3'+(f.public.length===3?' · 이력에서 후일담':'')+'</dd></div>'+
      (f.loss?'<div><dt>회수된 비행 기록</dt><dd>방호 '+Math.min(3,f.loss+f.archive)+' / 3</dd></div>':'')+
      (pending||f.job?'<div><dt>'+(v.completed?'귀환으로 종료':'지금 귀환 시 종료')+'</dt><dd>'+(pending?'미결 경매 '+pending+'건 유찰 ':'')+(f.job?'진행 중인 작업 취소':'')+'</dd></div>':'');
  }
  function show(v,b,p,port,save,reading=false){
    if(session||v.completed||v.returning)return;
    const f=v.journey.frontier,ev=Frontier.event(v),game=$('game'),was=game.inert;
    const root=document.createElement('section');
    root.id='frontierUI';root.setAttribute('aria-label','항해 수첩');
    const previous=document.activeElement;
    const m=f.arc?.mission,onMap=$('fieldLab').hidden;
    const trackingNow=onMap&&m?.leg===v.journey.sectors&&!m.done&&!m.failed;
    let tab=reading?'goal':f.arc?.offers.length||trackingNow?'track':ev?'signal':onMap?'plan':'work',selected=port,msg='';
    const pages={goal:VoyageGuide.t('tab'),track:'추적 작전',...(!reading?{signal:'조우 신호'}:{}),plan:'행성 정보',...(!reading?{work:'선내 작업'}:{}),log:'중계 기록'};
    const btn=(id,label,disabled=false,current=false)=>'<button data-op="'+id+'" '+(disabled?'disabled ':'')+
      (current?'aria-current="page"':'')+'>'+label+'</button>';
    const stocks=()=>'<small>화물칸　 /　 석영 '+(v.hold.quartz||0)+'　 염수 '+(v.hold.brine||0)+'　 자료 '+f.intel+'</small>';
    const mods=()=>'<p>중계기 '+(b.relay?'◆ 대함 피해 +10%':'◇')+'　 가속 코일 '+(b.coilBoost?'◆ 추력 +18%':'◇')+
      '</p><p>'+(b.echoRound?'공명 발동 · '+(b.echoPeriod||4)+'발마다 좌우 추가탄':'두 장치를 모으면 네 번째 발사체마다 좌우 추가탄')+' · 격추 기록 '+f.archive+'/3</p>';
    function tracking(){
      const {a,mission:m,options,leg}=Frontier.track(v);
      const gear=(id,action)=>{
        const [name,base,pair]=Frontier.devices[id];
        return btn(action+'/'+id,'<b>'+name+'</b><span>'+base+'</span><small>'+pair+'</small>',reading);
      };
      const paired={vector:b.coilBoost,barrage:a.gear.includes('vector'),shell:a.gear.includes('cell'),
        cell:a.gear.includes('shell'),tether:a.gear.includes('cell'),prism:b.relay};
      const offers=a.offers[0];
      const task=m&&Frontier.missions[m.id];
      const head=offers?'회수한 장치 선택':m?task[0]:'발신원 추적';
      const intro=offers?'이번 항해 동안 한 가지를 장착합니다. 정산하면 선택한 설계가 남습니다.':
        m?(m.done?'추적 완료 · 다음 항로에서 새 작전을 선택할 수 있습니다.':m.failed?'추적 종료 · 다음 항로에서 다시 시도하세요.':
          task[1]+'　'+m.count+' / '+task[2]):options.length?'하나를 선택하세요. 구역 출구를 통과해야 기록됩니다.':'다음 항로에서 새 신호를 탐색합니다.';
      const cards=offers?offers.map(id=>gear(id,'take')).join(''):options.map(id=>{
        const [name,goal]=Frontier.missions[id];
        return btn('track/'+id,'<b>'+name+'</b><span>'+goal+'</span><small>보상 · 희귀 장치 선택</small>',reading);
      }).join('');
      const inherit=!reading&&!a.legacy&&a.blueprints.length>=3&&!leg&&v.journey.route.mode==='map'&&!v.journey.route.rewards.length;
      return '<h2>'+head+'</h2><p>'+intro+'</p><div class="opPicks">'+cards+'</div>'+
        (inherit?'<p>출항 특전 · 보관된 설계 중 하나를 무료 장착하세요. 첫 구역 진입 전까지 선택할 수 있습니다.</p><div class="opPicks">'+
          a.blueprints.map(id=>gear(id,'inherit')).join('')+'</div>':'')+
        '<section><b>설계 보관 '+a.blueprints.length+' / 6　·　'+(a.blueprints.length<3?'3종 확보 후 다음 출항부터 1종 선장착':'출항 특전 해금')+
        '</b><p>현재 장착　'+(a.gear.map(k=>Frontier.devices[k][0]).join(' · ')||'없음')+'</p></section>'+
        (a.gear.length?'<p>'+a.gear.map(k=>{const [name,base,pair]=Frontier.devices[k];return name+'　'+base+' · '+(paired[k]?'<strong>◆ 연동 중　'+pair+'</strong>':pair)}).join('<br>')+'</p>':'')+mods();
    }
    function signal(){
      const e=Frontier.event(v);
      if(!e)return '<h2>교신 대기</h2><p>출항과 두 구역 통과마다 새 신호가 잡힙니다. 항로를 확정하면 해당 신호는 사라집니다.</p>'+mods();
      const cost=e.hit;
      const locked=p.hull<=cost||e.id===1&&!(v.hold.quartz>=2)||e.id===3&&!(v.hold.brine>=2);
      const track=Frontier.track(v);
      return '<small>LOCAL　 /　 '+String(e.id+1).padStart(2,'0')+'</small><h2>'+e.lines[0]+'</h2><p>'+e.lines[1]+'</p>'+
        '<div class="opActions">'+btn('take',e.lines[2],locked)+btn('strip','잔해 수거 · 석영 +2 / 염수 +2')+btn('pass','통과')+'</div>'+
        (locked?'<p>선체 또는 자재가 부족합니다.</p>':'')+mods()+'<small>중복 장치 → 자료 1 · 정산 전까지 장착</small>'+
        (track.options.length?'<p>'+btn('track','추적 작전 선택 · 희귀 장치 획득　→')+'</p>':'');
    }
    function plans(){
      return '<h2>지역별 수요</h2><p>방어를 마치거나 무인 탐사선을 보내 정보를 확보하세요. 현지 상인에게 판매, 경매 또는 공개할 수 있습니다.</p>'+
      Frontier.ports.map(id=>{
        const s=f.scans[id],w=Frontier.worlds[id],urgent=id===f.urgent;
        const status=f.public.includes(id)?'공개됨':!s?'미확인':s.status==='ready'?s.source+' · '+Frontier.quote(v,id)+' 아크':
          s.status==='bid'?'경매 '+left(v,s.due)+(s.bids?.length?' · 최고 '+s.bids.at(-1).price+' 아크':''):s.price+' 아크'+(s.leak?' · 유출':'');
        const fx=Frontier.phenomena[id],a=f.arc,price=Frontier.value(v,id);
        const obs=a?.published.includes(id)?'주민 공개':price?'현지 매입 '+price+' 아크':a?.samples[id]?.price?'판매 완료':'전투 중 빛나는 구역 안에서 관측';
        return '<section><b>'+w.name+'　 /　'+w.weather[+urgent]+'</b>　'+w.guild+(urgent?' · 위기 진행 +15% / 지도 기본가 +35%':'')+
          '<p>'+w.chart+'　·　'+status+'</p><small>'+w.boss+'　 '+w.tip+'</small><p>'+fx[0]+' · '+fx[2]+'</p><small>'+fx[1]+'　/　'+obs+'</small></section>';
      }).join('');
    }
    function works(){
      const job=f.job;
      const build=(key,label,usage,blocked)=>btn(key,f.built.includes(key)?usage:label+' 설치 · 석영 6',
        f.built.includes(key)?!!job||blocked:!(v.hold.quartz>=6));
      return '<h2>선내 작업</h2><p>'+(job?jobName[job.id]+' · '+Frontier.worlds[job.p].name+' · '+left(v,job.due):
        '시설은 귀환 정산 후 유지됩니다. 작업은 실제 항해와 탐사 중 한 건씩 진행됩니다.')+'</p>'+
        '<div class="opActions">'+Frontier.ports.map(id=>btn('to-'+id,Frontier.worlds[id].name,false,id===selected)).join('')+'</div>'+
        '<section><b>'+Frontier.worlds[selected].chart+'</b><p>현지에 남은 탐사선에서 원격 자료만 받습니다.</p>'+
        build('probe','탐사선 격납고','탐사선 파견 · 염수 2 / 45초',!!f.scans[selected]||f.public.includes(selected)||!(v.hold.brine>=2))+'</section>'+
        '<div class="opActions">'+build('mill','정제 시설','염수 4 → 석영 3 / 30초',!(v.hold.brine>=4))+
        btn('lab','미보유 장치 연구 · 자료 1 / 40초',!!job||!f.intel||f.kit.length===2)+'</div>'+mods();
    }
    function paint(focus){
      const q=reading?null:Frontier.patchQuote(v,b,p);
      const repair=q?'<div class="opRepair">'+btn('patch',repairName(q),q.metal<q.price)+'<small>'+repairTerms()[0]+'　'+q.metal+' / '+q.price+'　·　'+repairTerms()[1]+'</small></div>':'';
      const body=tab==='track'?tracking():tab==='goal'?VoyageGuide.render(BrokerDesk.state,p):tab==='signal'?signal():tab==='work'?works():tab==='plan'?plans():
        '<h2>공개 지도망　'+f.public.length+' / 3</h2><p>세 마을에 지도를 공개한 뒤 귀환하면 정거장 항해 이력에 후일담이 열립니다.</p>'+
        '<p>현상 관측망　'+(f.arc?.published.length||0)+' / 3　·　다음 항해부터 공개 지역당 측정 속도 +15%. 세 지역 공개 후에는 현상마다 보호막 +5.</p>'+
        f.public.map(id=>'<section><b>'+Frontier.worlds[id].guild+'</b><p>'+Frontier.worlds[id].reply+'</p></section>').join('')+
        f.log.map(x=>'<p>◇　'+x+'</p>').join('');
      root.innerHTML='<article><header><b>✦　ORIGIN ORBIT　 /　항해 수첩</b>'+btn('close','복귀　Esc')+'</header>'+
        '<nav>'+Object.entries(pages).map(([id,label])=>btn(id,label,false,tab===id)).join('')+'</nav>'+
        '<div class="opRead">'+repair+body+'</div><footer>'+stocks()+'<p role="status"></p></footer></article>';
      root.querySelector('[role=status]').textContent=msg||'선체 '+Math.round(p.hull)+'%　·　긴급 수요 '+Frontier.worlds[f.urgent].name;
      (root.querySelector('[data-op="'+focus+'"]:enabled')||root.querySelector('[aria-current]')).focus({preventScroll:true});
    }
    function close(){
      session=null;game.inert=was;root.remove();save();
      if(previous?.isConnected)previous.focus({preventScroll:true});
    }
    function act(cmd){
      if(cmd==='close')return close();
      msg='';
      if(Object.hasOwn(pages,cmd))tab=cmd;
      else if(cmd.startsWith('to-'))selected=cmd.slice(3);
      else if(!reading){
        const backup={cargo:structuredClone(b.cargo),hold:structuredClone(v.hold),front:structuredClone(f),hull:p.hull};
        const ok=cmd==='patch'?Frontier.patch(v,b,p):tab==='track'?Frontier.select(v,b,cmd):tab==='signal'?Frontier.choose(v,b,p,ev?.key,cmd):Frontier.order(v,selected,cmd);
        if(!ok)msg='지금 수행할 수 없습니다.';
        else if(save()===false){
          for(const key of Object.keys(f))delete f[key];
          Object.assign(f,backup.front);
          if(cmd==='patch'){b.cargo=backup.cargo;v.cargo={...b.cargo}}
          v.hold=backup.hold;p.hull=backup.hull;Frontier.tune(v,b);
          msg='저장할 수 없어 작업을 취소했습니다. 다시 시도하세요.';
        }else{
          msg=f.log[0];
          if(tab==='track'){cmd='track';DepartureAudio.cue('tune')}
        }
      }
      DepartureAudio.cue('advance');paint(cmd);
    }
    session={root,close};
    root.onclick=e=>{const el=e.target.closest('button:enabled');if(el)act(el.dataset.op)};
    game.inert=true;(document.fullscreenElement||document.body).append(root);paint(tab);
  }
  window.addEventListener('keydown',e=>{
    if(!session){
      const link=$('chartOps');
      if(e.key?.toLowerCase()==='r'&&link?.getClientRects().length&&!$('voyageReceipt')&&!$('stationWorks')&&!Epilogue.active&&!e.repeat){
        e.preventDefault();e.stopImmediatePropagation();link.click();
      }
      return;
    }
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    e.preventDefault();e.stopImmediatePropagation();
    const body=session.root.querySelector('.opRead');
    if(['PageUp','PageDown'].includes(e.key)){body.scrollBy(0,body.clientHeight*(e.key==='PageUp'?-.8:.8));return}
    if(e.repeat)return;
    if(e.key==='Escape')return session.close();
    const list=[...session.root.querySelectorAll('button:enabled')],i=list.indexOf(document.activeElement);
    if(e.key==='Enter'||e.key===' ')return list[i]?.click();
    if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown','Tab'].includes(e.key)){
      if(!body.querySelector('button:enabled')&&(e.key==='ArrowUp'||e.key==='ArrowDown')){
        const before=body.scrollTop;
        body.scrollTop+=e.key==='ArrowUp'?-100:100;
        if(before!==body.scrollTop)return;
      }
      const dir=e.key==='ArrowLeft'||e.key==='ArrowUp'||e.shiftKey?-1:1;
      list[(i+dir+list.length)%list.length].focus();
    }
  },true);
  return {show,caption,mount,summary,get active(){return !!session}};
})();
