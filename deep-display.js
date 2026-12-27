// Optical overlays use the active flight canvas and existing ship portraits.
const DeepDisplay=(()=>{
  const {t,span}=DeepSpace;
  function workshop(a,id,active,part,confirming,msg,button,arc,label){
    const A=StationAccount,parts=A.installed(a,id),[cost,data]=A.modules[part];
    const ready=a.board.matched,unlocked=A.unlocked(a,id),owned=parts.includes(part);
    const can=ready&&unlocked&&!owned&&(part==='atlas'||parts.includes('atlas'))&&a.balance>=cost&&a.research.data>=data;
    const action=!ready?button('board',StationOrders.t('board')):!unlocked?button('lab',StationLab.requirement(id)):
      confirming?button('cancel',label('cancel'))+button('confirm',label('confirm')):
      button('develop',owned?t('fitted'):!parts.length&&part!=='atlas'?t('atlas')+' ◇':label('buy')+'　−'+arc(cost),false,!can);
    const ships=FlightCraft.ids.map(h=>button(h,h+(A.unlocked(a,h)?'':' ◇'),h===id)).join('');
    const mods=Object.keys(A.modules).map((k,i)=>{
      const [price,n]=A.modules[k],visit=a.board.arrivals?.[k];
      return button(k,'<small>0'+(i+1)+'　/　'+(parts.includes(k)?t('fitted'):arc(price)+' · '+t('data')+' '+n)+'</small><strong>'+t(k)+'</strong>'+
        (visit?'<small>'+t('first')+'　#'+visit.number+'　/　'+visit.craft+'</small>':''),k===part);
    }).join('');
    return '<div class="wsShips">'+ships+'</div><div class="wsGrid deepHangar"><div class="wsPreview"><div><small>'+id+'　/　'+Origin.t('hull'+id)+(id===active?'　 •　'+label('active'):'')+'</small>'+
      '<h2>'+(ready?t('earth')+'　·　'+span:'—　/　'+Object.keys(a.board.plates).length+' ∕ 3')+'</h2></div>'+
      '<img alt="" src="assets/orbit/portraits/'+id+'.png"><p>'+(ready?t(part+'Info'):t('locked'))+'</p></div>'+
      '<div class="jobList">'+mods+'</div></div><footer><div aria-live="polite"><small>'+t('data')+'　'+a.research.data+(confirming?' → '+(a.research.data-data)+'　 /　'+arc(a.balance)+' → '+arc(a.balance-cost):'')+'</small>'+
      '<b>'+(msg||(!ready?t('locked'):id!==active?label('note'):t('ready')))+'</b></div>'+action+'</footer>';
  }
  const tau=Math.PI*2;
  function glow(c,r,color){
    const fill=c.createRadialGradient(0,0,0,0,0,r);fill.addColorStop(0,color);fill.addColorStop(1,'transparent');
    c.fillStyle=fill;c.fillRect(-r,-r,2*r,2*r);
  }
  function dot(canvas){
    const c=canvas.getContext('2d');
    c.translate(110,110);glow(c,108,'#469ad5');glow(c,37,'#97eaff');
    c.fillStyle='#e2ffff';c.beginPath();c.arc(0,0,8,0,tau);c.fill();
  }
  function trace(c,d,q,time){
    // The split is perpendicular to the inbound leg. Gold only marks the
    // outgoing tangent, never a second gate that can be taken out of order.
    const from=d.trail[d.trace-1]||d.baseline,to=d.trail[d.trace+1]||d.mouth;
    const inbound=Math.atan2(q.y-from.y,q.x-from.x);
    const pulse=Origin.settings.motion?time:0;
    c.save();c.rotate(inbound);
    glow(c,200,'#227ad740');
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      for(let i=0;i<15;i++){
        const y=92+i*2.4+Math.sin(pulse*3+i*.6)*4;
        c.globalAlpha=1-i/16;c.strokeStyle=i===0?'#dbffff':i<5?'#56cdff':'#6857ff';
        c.lineWidth=i===0?4:1.8;
        c.beginPath();c.moveTo(-156,y+48+i);
        c.quadraticCurveTo(-30,y-46,156,y+25+i*2);c.stroke();
      }
      c.restore();
    }
    c.strokeStyle='#c5edff94';c.setLineDash([2,9]);c.lineWidth=1.5;
    c.beginPath();c.arc(0,0,128,0,tau);c.stroke();c.restore();
    c.save();c.rotate(Math.atan2(to.y-q.y,to.x-q.x));
    for(let i=0;i<7;i++){
      const f=(i/7+pulse*.42)%1;
      c.globalAlpha=1-f;c.strokeStyle='#ffcb78';c.lineWidth=3;
      const x=144+f*120;
      c.beginPath();c.moveTo(x-6,-7);c.lineTo(x,0);c.lineTo(x-6,7);c.stroke();
    }
    c.restore();
  }
  function paint(c,d,p,time){
    const q=DeepSpace.target(d,p),scan=d.stage!=='align'&&d.stage!=='transit';
    const amber=d.kind==='jump',open=!scan&&DeepSpace.windowAt(d);
    c.save();c.translate(q.x,q.y);
    const color=amber?'#ffd18b':'#83ecff';
    c.globalCompositeOperation='lighter';
    if(d.stage==='trace'){
      trace(c,d,q,time);
    }else if(scan){
      glow(c,200,'#246f8538');
      c.strokeStyle=color;
      for(let i=0;i<3;i++){
        const f=(time*.44+i/3)%1;
        c.globalAlpha=.68*(1-f);c.lineWidth=1.8-f;
        c.beginPath();c.arc(0,0,190*f,0,tau);c.stroke();
      }
      c.globalAlpha=.9;c.setLineDash([2,9]);c.beginPath();c.arc(0,0,150,0,tau);c.stroke();c.setLineDash([]);
      if(d.stage==='parallax'){
        // Prior plate and live star converge as the ship reaches the baseline.
        const gap=Math.min(76,Math.hypot(p.x-q.x,p.y-q.y)*.13);
        c.strokeStyle='#bcefff92';c.lineWidth=1;
        c.beginPath();c.moveTo(-gap,0);c.lineTo(gap,0);c.stroke();
        for(const side of [-1,1]){
          c.save();c.translate(gap*side,0);
          glow(c,35,side<0?'#ffc55d':'#7eeaff');
          c.strokeStyle='#fff';c.lineWidth=2;
          c.beginPath();c.moveTo(0,-16);c.lineTo(0,16);c.moveTo(-16,0);c.lineTo(16,0);c.stroke();
          c.restore();
        }
      }
      if(d.stage==='measuring'||d.stage==='analyze'){
        const f=d.stage==='analyze'?1:d.elapsed/6;
        c.lineWidth=4;c.beginPath();c.arc(0,0,144,-tau/4,tau*(f-.25));c.stroke();
        c.lineWidth=1.5;c.beginPath();
        for(let i=0;i<=f*224;i++){
          const a=i/224,amplitude=23*Math.sin(Math.PI*a)**2;
          c.lineTo(i-112,81+amplitude*(Math.sin(60*a)+.43*Math.sin(132*a)));
        }
        c.stroke();
      }
    }else{
      const turn=d.elapsed*.7;
      // Stretch the light into tangential arcs as the aperture opens.
      const cycle=d.elapsed%16;
      const strength=amber||d.stage==='transit'?1:Math.max(0,Math.min(1,(cycle-5)/2,(16-cycle)/.8));
      if(!amber){
        for(let i=0;i<110;i++){
          const a=i*2.39996+turn*.08;
          const radius=48+strength*43+Math.pow((i*.618+time*.18)%1,2)*83;
          c.strokeStyle=i%7?'#97ceff':'#febce0';
          c.lineWidth=1+(i%3)*.55;
          c.globalAlpha=(.2+strength*.65)*Math.max(0,1-(radius-90)/86);
          c.beginPath();c.arc(0,0,radius,a,a+.008+strength*1.4/(radius-90+50)*2);c.stroke();
        }
      }
      c.globalAlpha=1;
      glow(c,195,open?(amber?'#ffc45568':'#63bcff75'):'#6748af44');
      c.globalCompositeOperation='source-over';
      c.fillStyle=open?'#020419ef':'#0906227a';
      c.beginPath();c.arc(0,0,open?90:42,0,tau);c.fill();
      c.globalCompositeOperation='lighter';
      if(!amber&&open){
        const corona=c.createRadialGradient(0,0,54,0,0,148);
        for(const [at,color] of [[0,'#130f3900'],[.31,'#8257fc69'],[.38,'#97e8ffde'],[.41,'#579eff90'],[.62,'#354ddd39'],[1,'#12206b00']])corona.addColorStop(at,color);
        c.fillStyle=corona;c.fillRect(-148,-148,296,296);
        for(let i=0;i<90;i++){
          const a=i*2.39996+turn,r=81*((i*.618+time*.15)%1);
          c.fillStyle=i%5?'#9cbefc86':'#f2f7ffcc';
          c.fillRect(r*Math.cos(a),r*Math.sin(a),1.5,1.5);
        }
      }
      for(let i=0;i<68;i++){
        const phase=turn*(i%2?1:-1)+i*2.4;
        const radius=(open?88:45)+i*.61+5*Math.sin(i+turn);
        c.strokeStyle=i%4?color:'#b89aff';c.lineWidth=i%7?.9:2.1;c.globalAlpha=(open?.83:.34)*(1-i/70);
        c.beginPath();c.ellipse(0,0,radius,radius*(i%5?.97:.38),i%5?phase:.23,phase,phase+.3+(i%6)*.2);c.stroke();
      }
      c.globalAlpha=.95;c.strokeStyle=color;c.lineWidth=2;
      for(let i=0;i<4;i++){
        c.rotate(tau/4);c.beginPath();c.moveTo(116,0);c.lineTo(132,0);c.stroke();
      }
    }
    c.restore();
  }
  function transit(c,d,w,h){
    const f=d.elapsed/2.6,extent=Math.hypot(w,h);
    c.save();c.setTransform(1,0,0,1,w/2,h/2);
    c.fillStyle='rgba(1,5,20,'+Math.min(1,3*f)+')';c.fillRect(-w/2,-h/2,w,h);
    const k=Origin.settings.motion?Math.sin(f*Math.PI):0;
    c.globalAlpha=k;glow(c,h*.7,'#3297e0');
    for(let i=0;i<210;i++){
      c.rotate(2.4);
      const r=extent*.53*Math.pow((i*.618+f*1.7)%1,3);
      c.strokeStyle=i%4?'#acfafa99':'#ffc7a2';c.lineWidth=.4+r/280;
      c.beginPath();c.moveTo(r,0);c.lineTo(r*(1+k*.65),0);c.stroke();
    }
    c.restore();
  }
  function arrival(root,kind,home,buyer){
    root.innerHTML='<header>✦　'+t('arrived')+'　 /　 '+span+'</header><div class="paleDot" aria-hidden="true"></div>'+
      '<section><small>'+t(kind)+'</small><h1>'+t('earth')+'</h1><p>'+t(buyer?'soldThought':'thought')+'</p>'+
      '<button id="returnRoute">'+Expedition.text('home')+'</button></section>';
    root.hidden=false;
    const back=root.querySelector('button');back.onclick=home;back.focus();
  }
  return {workshop,dot,paint,transit,arrival};
})();
