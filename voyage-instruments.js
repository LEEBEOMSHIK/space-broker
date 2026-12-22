// Engraved plates shared by the departure screens. Keep all selection state in the menus.
const VoyageInstruments=(()=>{
  const svg=(size,art)=>'<svg aria-hidden="true" viewBox="'+[-size,-size,2*size,2*size].join(' ')+'" fill="none" stroke="currentColor" stroke-linejoin="round">'+art+'</svg>';
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const ring=(r,attrs='')=>'<circle r="'+r+'" '+attrs+'/>';
  const scale=(r,n)=>repeat(n,i=>'<path transform="rotate('+i*360/n+')" d="M0 -'+r+'v'+(i%5?2.4:6)+'" stroke-width="'+(i%5?.65:1.35)+'"/>');
  const star='<path fill="currentColor" stroke="none" d="M0-10 2-2 9 0 2 2 0 10-2 2-9 0-2-2Z"/>';
  const compass=repeat(4,i=>'<g transform="rotate('+90*i+') translate(0 -84)">'+star+'</g>');
  const half=d=>'<path d="'+d+'"/><path transform="scale(-1 1)" d="'+d+'"/>';
  const crests={
    easy:`<g fill="url(#easyMetal)">${half('M-34 -9 Q-60 -21 -105 -26 L-80 -7 -43 1 Z M-39 5 -83-2 -64 10 -35 15Z M-34 20 -63 15 -40 31 -25 28Z')}</g>
      ${ring(39,'fill="#092237" stroke-width="3"')}${ring(33)}
      <g transform="rotate(24)" fill="url(#easyMetal)">${repeat(4,i=>'<path transform="rotate('+90*i+')" d="M0-61 9-10 0 0-9-10Z"/>')}</g>
      ${ring(10,'fill="#092438"')}${ring(5,'fill="#b9fff5"')}`,
    normal:`<g stroke-width="2" fill="url(#normalMetal)">${half("M0-68 -12-29 0-33 12-29Z M0 68 -12 29 0 33 12 29Z M-85 0 Q-43-15-34-31 Q-54-24-66-23 L-60-16Z M-85 0 Q-43 15-34 31 Q-54 24-66 23 L-60 16Z")}</g>
      <path d="M-69 0Q0-73 69 0Q0 73-69 0Z" stroke-width="2.5" fill="#1d1629"/>
      ${ring(29,'stroke-width="3" fill="url(#normalMetal)"')}${ring(22,'fill="#281b3d"')}
      <ellipse rx="96" ry="18" transform="rotate(-23)" stroke-width="1.6"/>
      <g transform="scale(1.6 2.3)">${star}</g>${ring(4,'fill="#fffbe3"')}`,
    hard:`<g fill="url(#hardMetal)">${half('M-93-49 -75-8 -46 9 -27 43 -21 21 -40-11 -70-16Z M-71-43 -51-18 -39-16 -29-29Z M-48 26 -53 11 -66 6Z M-33-15 -10-6 0-28 -16-18Z M0 66 -17 17 -8 1 0-3Z')}</g>
      <path d="M-24 0 -8 4 -14 12Z M24 0 8 4 14 12Z" fill="#fff3d9"/>
      <path d="M-19-31 0-61 19-31 0-38Z" fill="url(#hardMetal)"/>
      <path d="M0-52 0-39 M0 2V50" stroke="#411620" stroke-width="2"/>`
  };
  function emblem(id){
    return svg(110,`<defs><linearGradient id="${id}Metal" x1="0" y1="0" x2=".24" y2="1">
      <stop stop-color="#fff9db"/><stop offset=".38" stop-color="currentColor"/><stop offset=".65" stop-color="#583d36"/><stop offset="1" stop-color="currentColor"/></linearGradient></defs>
      <g opacity=".58">${ring(83)}${ring(79)}${scale(77,100)}${ring(64,'stroke-dasharray="1 4"')}
      <ellipse rx="94" ry="47" transform="rotate(36)"/><ellipse rx="94" ry="47" transform="rotate(-36)"/></g>
      ${compass}<g class="nav-gem">${crests[id]}</g>`);
  }
  const paths={
    flank:'M-14-10-5 0-14 10M14-10 5 0 14 10M-14 0H-6 M14 0H6M0-9V9',
    elite:'M-12-10-3-6 3 6 12 10M-12 10-3 6 3-6 12-10M-7-13 0-10 7-13 M-7 13 0 10 7 13M-11-3-8 0-11 3 M11-3 8 0 11 3',
    shortage:'M-9-4V-10H-4V-13H4V-10H9V-4M-9 3V12H9V3M-13 1-4-2-5 3 12-1M-5 8H5',
    armor:'M0-14 12-8 10 3 0 14-10 3-12-8Z M0-8 6-5 5 1 0 7-5 1-6-5Z M0-14V-8 M0 7V14',
    tempo:'M-13 9-7 3-1 9M-13 1-7-5-1 1M1 2 7-4 13 2M1-6 7-12 13-6M-7 11V13M7 4V10',
    drain:'M-4 9A11 11 0 0 1-6-10M4-10A11 11 0 0 1 6 9 M2-14-6 2H1L-2 14 7-3H0Z',
    lethal:'M-13 1-7 1-3-10 2 11 6-2 9 1H14M-10-5A11 11 0 0 1-7-9M2-11Q8-11 11-5M-11 6Q-9 11-3 11M8 8 10 6',
    crown:'M-14-9-6-3 0-13 6-3 14-9 9 6H-9Z M-7 11H7 M0-3 2 0 0 3-2 0Z'
  };
  const seal=id=>svg(24,ring(22)+ring(19,'stroke-dasharray="1 3"')+'<path class="nav-gem" stroke-width="2" d="'+paths[id]+'"/>');
  function gauge(){
    const bars=repeat(20,i=>'<path transform="rotate('+(-130+i*13)+')" d="M0-70 A70 70 0 0 1 13.36 -68.71"/>');
    return '<div class="risk-dial">'+svg(100,ring(92)+ring(89)+scale(87,100)+ring(60)+
      '<g class="risk-segments" stroke-width="9">'+bars+'</g><g class="risk-hand"><path fill="currentColor" d="M-4-55 0-70 4-55Z"/></g>'+
      '<g transform="translate(0 71) scale(.85)">'+star+'</g>')+'<div><span>'+RiskMenu.t('risk')+'</span><b></b><small></small></div></div>';
  }
  function updateGauge(root,risk,cap){
    const dial=root.querySelector('.risk-dial');
    dial.querySelector('b').textContent=String(risk).padStart(2,'0');
    dial.querySelector('small').textContent=RiskMenu.t('unlock')+' '+cap;
    dial.querySelector('.risk-hand').style.transform='rotate('+(-130+13*risk)+'deg)';
    dial.querySelectorAll('.risk-segments path').forEach((p,i)=>p.setAttribute('stroke',i<risk?'var(--heat)':i<cap?'#4c5263':'#242c39'));
  }
  function header(step,site,title,sub,chart){
    const steps=['title','ship','crew','head',...(chart?['chart']:[])];
    return `<div class="nav-heading"><div class="nav-stage"><div class="nav-brand">${svg(14,ring(10)+star)} ORIGIN ORBIT　 /　${site}</div>
      <div class="nav-steps">${steps.map((key,i)=>`<span ${i===step-1?'aria-current="step"':''}><i>0${i+1}</i>${RiskMenu.t(key)}</span>`).join('')}</div></div>
      <div class="nav-title"><h1>${title}</h1><p>${sub}</p></div></div>`;
  }
  function hull(root,id,max=false){
    const box=document.createElement('div');
    box.className='nav-hull';
    box.innerHTML='<canvas width="300" height="300" aria-hidden="true"></canvas><span>'+id+'　/　'+Origin.t('hull'+id)+'</span>';
    root.querySelector('.nav-title').append(box);
    if(max)BrokerArt.preview(box.querySelector('canvas'),id,true,276);
    else BrokerArt.thumbnail(box.querySelector('canvas'),id,276);
  }
  return {emblem,seal,gauge,updateGauge,header,hull};
})();
