// Brass astrolabes. Only the engraved parts are static. The pointers, arcs
// and recording trace read the same values as the numerical instruments.
const SurfaceDials=(()=>{
  const $=id=>document.getElementById(id);
  const brass='url(#castBrass)';
  const star=(x,y,s)=>'<use href="#atlasStar" transform="translate('+x+' '+y+') scale('+s+')"/>';
  const svg=(cls,view,body)=>'<svg class="etch '+cls+'" viewBox="'+view+'" aria-hidden="true">'+body+'</svg>';
  const defs=`<defs>
    <linearGradient id="castBrass" x1="0" y1=".15" x2=".24" y2="1">
      <stop stop-color="#a4602a"/><stop offset=".23" stop-color="#fff4bd"/><stop offset=".43" stop-color="#d99448"/>
      <stop offset=".53" stop-color="#ffe7a0"/><stop offset=".79" stop-color="#9e592c"/><stop offset="1" stop-color="#ffda8a"/>
    </linearGradient>
    <radialGradient id="nightGlass" cx=".38" cy=".18" r=".9">
      <stop stop-color="#23405b"/><stop offset=".64" stop-color="#091627"/><stop offset="1" stop-color="#020914"/>
    </radialGradient>
    <linearGradient id="visor" x2=".08" y2="1">
      <stop stop-color="#4b7c99"/><stop offset=".34" stop-color="#0c1934"/><stop offset=".56" stop-color="#281c2b"/>
      <stop offset=".61" stop-color="#ffcf78"/><stop offset=".69" stop-color="#bb521e"/><stop offset="1" stop-color="#200f1d"/>
    </linearGradient>
    <g id="atlasStar">
      <path d="M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10Z" fill="url(#castBrass)" stroke="#754422" stroke-width=".5"/>
      <path d="M0-8V0H6L0 1-6 0Q-1-1 0-8" fill="#fff5c1"/>
    </g>
  </defs>`;
  const helmet=`<g stroke-linejoin="round" stroke-width="1.3" stroke="#0c1523">
    <path fill="#6b8495" d="M-32 28Q-28 18-15 17L14 17Q27 20 32 28L20 33H-20Z"/>
    <path fill="#dac4a0" d="M-22 15Q-17 9 20 14V25Q0 33-22 25Z"/>
    <path fill="#253748" d="M-24-3L-21 17Q-14 28 13 23L23 13V-5Z"/>
    <path fill="#ebd6ad" d="M-23 2Q-28-28-6-31Q15-35 23-16L25 1L16 17Q1 24-12 17Z"/>
    <path fill="#8797a0" d="M-18-20Q-2-35 16-22L9-17L-10-12L-14 11L-22 1Z"/>
    <path d="M-9-18Q3-23 21-17Q31-9 25 7Q21 17 1 16Q-13 13-14 0Q-15-13-9-18Z" fill="url(#visor)" stroke="#10131e" stroke-width="4"/>
    <path d="M-11-9Q-8-23 21-16M-9 7Q-3 18 18 13" fill="none" stroke="#ffc476"/>
    <path d="M-8-10Q-1-18 14-15L-1-13L-9-4Z" fill="#d0fbff" stroke="none"/>
    <path fill="#795539" d="M-26-8H-18L-15 8L-23 12H-27Z"/><rect x="-28" y="-7" width="7" height="15" rx="2" fill="#f4e4c3"/>
    <path d="M-22 16L-12 14L-4 20L17 17L14 22L-7 24Z" fill="url(#castBrass)"/>
    <path d="M-9 27L8 27" stroke="#80fcff" stroke-width="2.5"/>
  </g>`+star(17,2,.68);
  function dial(kind){
    const map=kind==='radar',r=map?89:85;
    let ring='<circle r="94" fill="'+(map?'none':'url(#nightGlass)')+'" stroke="'+brass+'" stroke-width="2"/>'+
      '<circle r="'+(r-5)+'" stroke="#bd8c4d" fill="none"/>';
    for(let i=0;i<80;i++)ring+='<path transform="rotate('+i*4.5+')" d="M0 -92v'+(i%5?3:8)+'" stroke="'+(i%5?'#b18759':'#ffe2a0')+'" stroke-width="'+(i%5?1:2)+'"/>';
    if(map)ring+='<g stroke="#82cbdb" opacity=".34" fill="none"><circle r="59"/><circle r="30" stroke-dasharray="2 3"/><path d="M-80 0H80M0-70V80"/></g>'+
      '<text y="-66" fill="#ffe8b2" text-anchor="middle" font-size="16" font-family="Georgia">N</text>';
    else ring+='<circle r="69" fill="none" stroke="#95704b" stroke-width=".9"/>';
    return svg('astrolabe '+kind,'-106 -106 212 212',ring+star(0,-94,1.45)+star(0,94,1.35)+star(-94,0,1)+star(94,0,1)+
      (kind==='evaface'?'<g transform="scale(1.79)">'+helmet+'</g>':''));
  }
  let installed=false;
  function install(){
    $('gasHUD').insertAdjacentHTML('afterbegin',svg('definitions','0 0 1 1',defs));
    $('fieldMap').insertAdjacentHTML('beforeend',dial('radar')+'<i id="courseNeedle"></i>');
    $('wavePlanet').insertAdjacentHTML('afterend','<div id="cycleDial">'+dial('orrery')+'</div>');
    $('suitToggle').insertAdjacentHTML('afterbegin','<span class="suitLens">'+dial('evaface')+'</span>');
    $('gearHud').insertAdjacentHTML('beforeend','<div class="ammoLens">'+dial('drum')+'</div>');
    for(const id of ['aux','crew','guard']){
      const node=$(id+'Action');
      const lens=document.createElement('div');
      lens.className='skillLens';
      lens.innerHTML=dial('seal');
      lens.append(node.querySelector('svg'));
      node.prepend(lens);
    }
    $('fieldDps').insertAdjacentHTML('beforebegin',svg('recorder','0 0 80 22',
      '<path d="M0 11H80" stroke="#8257aa"/><path id="pulseInk" stroke="#dfb3ff" stroke-width="1.6" fill="none"/>'));
    installed=true;
  }
  const histories=new WeakMap();
  function update(b){
    if(!installed)install();
    const s=b.swarm;
    if(PilotInput.pad){
      const buttons=PilotInput.buttons,gear=$('gearHud');
      if(gear.dataset.pad!==buttons[7]){
        gear.dataset.pad=buttons[7];
        const guide=action=>JSON.stringify(buttons[7]+' '+action+'  /  '+buttons[3]+' 전환  /  ← · '+buttons[5]+' 교체');
        gear.style.setProperty('--pad-fire',guide('발사'));
        gear.style.setProperty('--pad-melee',guide('근접'));
      }
    }
    const progress=Math.min(1,s.age/BankEvents.duration(s));
    const fraction=b.slo?(b.slo.active?(b.slo.round+progress)/b.slo.rounds:0):(s.wave+progress)/4;
    $('cycleDial').style.setProperty('--phase',(fraction*360).toFixed(1)+'deg');
    const needle=$('courseNeedle');
    needle.style.transform='rotate('+(b.g.facing+Math.PI/2+(b.patrol?Math.PI:0)).toFixed(3)+'rad)';
    if(b.mode!=='combat')return;
    // Three seconds of actual DPS history, sampled independently of render FPS.
    const tick=Math.floor(s.clock*10);
    if(!histories.has(s))histories.set(s,{values:Array(30).fill(0)});
    const last=histories.get(s);
    if(last.tick===tick)return;
    last.tick=tick;
    const values=last.values;
    values.shift();values.push(CombatRate.read(b));
    const peak=Math.max(3,...values);
    $('pulseInk').setAttribute('d',values.map((v,i)=>(i?'L':'M')+(i*2.75).toFixed(1)+' '+(11+(i%2?-1:1)*v*10/peak).toFixed(1)).join(''));
  }
  return {update};
})();
