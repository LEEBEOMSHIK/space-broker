// Ground warnings and contact checks share the same footprints and guard rules.
const BankSignals=(()=>{
  const contact={guardable:true,radius:1.38,windup:.4};
  const surge={guardable:true,radius:1.18,windup:1.08};
  const charge={guardable:false,radius:1.18,windup:1.22};
  const slam={guardable:false,radius:5.6,windup:1.18};
  const chiefCharge={...charge,radius:1.52};
  const kind=e=>e.slam?slam:e.small?contact:e.rush||(!e.chief?.final&&e.type==='quartz')?(e.chief?chiefCharge:charge):surge;
  function guard(b){
    const s=b.swarm||b;
    if(b.stage<3||b.mode!=='combat'||b.time<s.readyAt)return false;
    s.guardUntil=b.time+.9;s.readyAt=b.time+2.6;
    b.onGear?.('guard');return true;
  }
  const active=b=>b.time<(b.swarm||b).guardUntil;
  function blocked(b,attack){
    if(!attack?.guardable||!active(b))return false;
    (b.swarm||b).blockAt=b.time;
    b.onGear?.('deflect');return true;
  }
  function status(b){
    if(active(b))return 'G 방어 중';
    const wait=(b.swarm||b).readyAt-b.time;
    return wait>0?'G 재사용 '+(Math.ceil(wait*10)/10).toFixed(1)+'초':'G 순간 방어';
  }

  const lastExit=new WeakMap();
  // Sample the footprint of the current warning in world space. Do not
  // suggest a turn across the intake, a boulder, or the edge of the field.
  function escape(b,e,canStep){
    if(!e||!(e.slam||e.rush&&(e.attack||e.dash&&!e.rammed))||!e.slam&&!e.line)return null;
    const p=b.p,line=e.line;
    function margin(x,y){
      if(e.slam)return Math.hypot(x-e.x,y-e.y)-slam.radius;
      const length=line.length-(e.dash?Math.hypot(e.x-line.x,e.y-line.y):0);
      const d=Math.max(0,Math.min(length,(x-e.x)*line.dx+(y-e.y)*line.dy));
      return Math.hypot(x-e.x-line.dx*d,y-e.y-line.dy*d)-chiefCharge.radius;
    }
    if(margin(p.x,p.y)>.05)return null;
    const threats=[];
    for(const other of b.enemies||[]){
      if(other===e||other.small||!other.line||!(other.attack||other.dash))continue;
      const radius=kind(other).radius;
      for(const track of other.lanes||[other.line]){
        const start=other.dash?Math.hypot(other.x-track.x,other.y-track.y):0;
        threats.push({track,radius,start});
      }
    }
    for(const track of b.surges||[])if(!track.hit)threats.push({track,radius:surge.radius,start:track.u*track.length});
    function unsafe(x,y){
      return threats.some(({track:l,radius,start})=>{
        const d=Math.max(start,Math.min(l.length,(x-l.x)*l.dx+(y-l.y)*l.dy));
        const bend=(l.bend||0)*Math.sin(Math.PI*d/l.length);
        return Math.hypot(x-l.x-d*l.dx+bend*l.dy,y-l.y-d*l.dy-bend*l.dx)<radius+.32;
      });
    }
    const prev=lastExit.get(e);
    const same=prev&&prev.line===line&&prev.disk===!!e.slam;
    let best=null;
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12,dx=Math.cos(a),dy=Math.sin(a);
      let clear=!unsafe(p.x,p.y),climb=0,old=PlanetSurface.height(p.x,p.y);
      for(let j=1;j<=38;j++){
        const d=j*.18,x=p.x+d*dx,y=p.y+d*dy;
        if(!canStep(x,y))break;
        const danger=unsafe(x,y);
        if(clear&&danger)break;
        clear=!danger;
        const z=PlanetSurface.height(x,y);
        climb+=Math.max(0,z-old);old=z;
        if(!clear||margin(x,y)<.38)continue;
        const cost=d+climb*1.7+(same ? .68*(1-prev.dx*dx-prev.dy*dy):0);
        if(!best||cost<best.cost)best={dx,dy,x,y,cost,d};
        break;
      }
    }
    if(best)lastExit.set(e,{...best,line,disk:!!e.slam});
    return best;
  }

  function drawExit(ctx,b,pt,k,path,canStep){
    const boss=b.swarm?.chief;
    if(!boss||b.mode!=='combat')return;
    const p=b.p,origin=pt(p.x,p.y,.08);
    if(!origin)return;
    const route=escape(b,boss,canStep);
    const ring=Array.from({length:32},(_,i)=>pt(p.x+.65*Math.cos(i*Math.PI/16),p.y+.65*Math.sin(i*Math.PI/16),.08));
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    path(ring,'#04212c',5*k,true);
    path(ring,'#90fff1',2.4*k,true);
    if(route){
      const {dx,dy,d}=route;
      const mark=(u,w=0)=>pt(p.x+dx*u-dy*w,p.y+dy*u+dx*w,.16);
      const tip=mark(d);
      if(tip){
        const points=Array.from({length:10},(_,j)=>mark(.68+(d-.68)*j/9));
        if(d>.75){
          path(points,'#052326',6*k);
          path(points,'#52ffce',3*k);
        }
        for(const distance of [Math.max(1.24,d)-.4,Math.max(1.24,d)]){
          const arrow=[mark(distance-.29,-.38),mark(distance+.06),mark(distance-.29,.38)];
          path(arrow,'#06232d',8*k);path(arrow,'#aefff1',4*k);
        }
      }
    }
    ctx.restore();
  }
  function draw(ctx,b,pt,atRoute,scale,path,bloom){
    if(b.stage<3||b.mode!=='combat')return;
    const t=b.time,k=scale,s=b.swarm||b,ink='#071626',aqua='#63f6ff',hot='#ff6640';
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    function fill(points,color){
      if(points.some(p=>!p))return;
      ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    function badge(p,allowed,txt){
      if(!p)return;
      const color=allowed?aqua:'#ff9364';
      ctx.save();ctx.font='bold '+Math.round(12*k)+'px system-ui';ctx.textBaseline='middle';ctx.textAlign='left';
      const w=ctx.measureText(txt).width+34*k;
      let x=Math.min(ctx.canvas.width-w-3,Math.max(3,p[0]-w/2)),y=Math.max(19*k,p[1]);
      // At compact widths the projected boss label can cross the objective
      // or radar. Keep it in the free space just under the leader bar.
      const width=ctx.canvas.clientWidth;
      if(b.swarm&&width&&width<1000){
        const ratio=ctx.canvas.width/width;
        if(y<ratio*165){
          const left=Math.min(width*.33,222)+Math.max(10,width*.0165)+5;
          const right=width-Math.max(126,width*.14)-Math.max(10,width*.0165)-5;
          if(right-left>w/ratio)x=Math.min(right*ratio-w,Math.max(left*ratio,x));
          else if(s.chief)return; // The HUD still carries this warning.
          y=Math.max(y,ratio*(width<=610?78:105));
        }
      }
      ctx.translate(x,y);
      ctx.fillStyle=allowed?'#051d2af2':'#311018f2';ctx.fillRect(0,-12*k,w,24*k);
      ctx.fillStyle=color;ctx.fillRect(0,-12*k,3*k,24*k);ctx.fillText(txt,25*k,0);
      ctx.translate(14*k,0);ctx.scale(k,k);
      if(allowed){
        path([[-6,-5],[0,-7],[6,-5],[5,2],[0,7],[-5,2]],color,1.8,true);
        path([[-2,0],[0,2],[3,-2]],color,1.6);
      }else{
        path([[0,-7],[7,6],[-7,6]],color,1.8,true);
        path([[0,-2],[0,1]],color,1.6);ctx.fillRect(-1,3,2,2);
      }
      ctx.restore();
    }
    function lane(line,rule,progress,start=0){
      const r=rule.radius,ok=rule.guardable,color=ok?aqua:hot;
      // Leave the pilot's silhouette clear when several lanes cross.
      ctx.save();
      const center=pt(b.p.x,b.p.y,1);
      if(center){
        ctx.beginPath();ctx.rect(0,0,ctx.canvas.width,ctx.canvas.height);
        ctx.ellipse(...center,18*k,24*k,0,0,Math.PI*2);
        ctx.clip('evenodd');
      }
      const sample=(m,offset=0)=>atRoute(line,Math.min(1,Math.max(start,m/line.length)),offset,.105);
      const rails=[-r,r].map(offset=>Array.from({length:17},(_,i)=>atRoute(line,start+(1-start)*i/16,offset,.10)));
      fill(rails[0].concat(rails[1].slice().reverse()),ok?'#16bff421':'#ff390f3e');
      for(const rail of rails){
        path(rail,'#13132391',4*k);
        ctx.setLineDash(ok?[9*k,5*k]:[]);
        ctx.lineDashOffset=-t*36*k;
        path(rail,color,(ok?2:2.7)*k);ctx.setLineDash([]);
      }
      // Only unguardable lanes get hazard hatching. Chevrons travel toward impact.
      if(!ok)for(let d=start*line.length;d<line.length;d+=.64)
        for(const side of [-1,1])path([sample(d,side*r),sample(d+.35,side*(r-.34))],'#ffb36a',2.4*k);
      for(let m=1.15+(t*2.7)%2.55;m<line.length+.1;m+=2.55){
        if(m<start*line.length+.65)continue;
        const arrow=[sample(m-.54,-.39),sample(m),sample(m-.54,.39)];
        path(arrow,ink,5.6*k);path(arrow,ok?'#b6ffff':'#ffcf8e',3.1*k);
      }
      if(progress<1){
        const d=progress*line.length;
        path([sample(d,-r),sample(d,r)],color,2*k);
      }
      ctx.restore();
    }
    const labels=[];
    let close=false;
    for(const f of b.surges)if(!f.hit)lane(f,surge,1,f.u);
    for(const e of b.enemies){
      if(e.slam){
        const u=1-e.slam/slam.windup;
        const ring=r=>Array.from({length:80},(_,i)=>{
          const a=i*Math.PI/40;
          return pt(e.x+r*Math.cos(a),e.y+r*Math.sin(a),.09);
        });
        const rim=ring(slam.radius);
        fill(rim,'rgba(246,46,7,'+(.12+.12*u)+')');
        path(rim,ink,6*k,true);path(rim,hot,3.4*k,true);
        path(ring(slam.radius*u),'#ffdb88',2*k,true);
        for(let j=0;j<80;j+=4)path([rim[j],rim[j+1]],'#ffedab',4*k);
        const p=pt(e.x,e.y,4.95);
        if(p)labels.push([p,false,'강타 · 원 밖으로']);
        continue;
      }
      if(!e.attack&&!e.dash)continue;
      if(e.type!=='brine'&&e.type!=='quartz')continue;
      const rule=kind(e),ok=rule.guardable;
      if(e.small){
        const d=Math.hypot(b.p.x-e.x,b.p.y-e.y);
        if(d>rule.radius)continue;
        const a=Math.atan2(b.p.y-e.y,b.p.x-e.x);
        const point=(dist,side)=>pt(e.x+Math.cos(a)*dist-Math.sin(a)*side,e.y+Math.sin(a)*dist+Math.cos(a)*side,.69);
        const tip=d*.72;
        const arrow=[point(tip-.38,-.23),point(tip,0),point(tip-.38,.23)];
        path(arrow,ink,k*5);path(arrow,aqua,k*2.8);close=true;
        continue;
      }
      const lead=e.attack?0:Math.min(1,Math.hypot(e.x-e.line.x,e.y-e.line.y)/e.line.length);
      for(const line of e.lanes||[e.line])lane(line,rule,1-e.attack/rule.windup,lead);
      const p=pt(e.x,e.y,(e.chief?3.3:1.92)*(e.scale||1));
      if(p)labels.push([p,ok,!ok?'방어 불가 · 회피':t<s.readyAt?'쇄파 · '+status(b):'쇄파 · G 방어']);
    }
    if(close&&!active(b)&&!(t-s.blockAt<.5))badge(pt(b.p.x,b.p.y,2.4),true,t<s.readyAt?status(b):'접촉 · G 방어');
    for(const item of labels)badge(...item);
    if(active(b)){
      const age=t-s.blockAt,hit=age<.32;
      const p=pt(b.p.x,b.p.y,.92),edge=pt(b.p.x+1.12,b.p.y,.92);
      if(p&&edge){
        const r=Math.abs(p[0]-edge[0]);
        bloom(...p,r*1.4,r*1.4,'85,226,255',hit?.46:.19);
        ctx.beginPath();ctx.arc(...p,r,0,2*Math.PI);ctx.strokeStyle='#68eeff90';ctx.lineWidth=k*1.6;ctx.stroke();
        ctx.beginPath();ctx.arc(...p,r,-Math.PI/2,-Math.PI/2+Math.PI*2*(s.guardUntil-t)/.9);
        ctx.strokeStyle=hit?'#ffffff':aqua;ctx.lineWidth=k*3;ctx.stroke();
      }
    }
    if(t-s.blockAt<.5)badge(pt(b.p.x,b.p.y,2.5),true,'방어 성공');
    ctx.restore();
  }
  return {escape,drawExit,kind,contact,surge,charge,chiefCharge,slam,guard,active,blocked,status,draw};
})();
