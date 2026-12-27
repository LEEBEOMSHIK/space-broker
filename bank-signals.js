// Ground warnings and contact checks share the same footprints and guard rules.
const BankSignals=(()=>{
  const contact={guardable:true,radius:1.38,windup:1};
  const surge={guardable:true,radius:1.18,windup:1.08};
  const charge={guardable:false,radius:1.18,windup:1.22};
  const slam={guardable:false,radius:5.6,windup:1.6};
  const chiefCharge={...charge,radius:1.52};
  const steam={guardable:false,radius:1.15,windup:.94};
  const yellow='#ffe51c',red='#ff293d';
  const legend='노랑 이동 회피 · 빨강 이동 시간 부족 · 점선은 방어 가능';
  // Upper bound for ordinary movement, independent of the guard flag. Use
  // the same exponential acceleration as PlanetSurface.walk. Existing
  // velocity shifts the reachable disc, including movement away from danger.
  // Assume open terrain so obstacles alone never trigger a false red.
  function late(b,seconds,margin){
    const {p,g,kit}=b,t=Math.max(0,seconds);
    if(t>1.5||margin(p.x,p.y)>=0)return false;
    const speed=kit.winded||kit.stamina<=0?4.8:8;
    const damp=g.jump>.01?1.25:7;
    const inertia=(1-Math.exp(-damp*t))/damp;
    const reach=speed*(t-inertia);
    return margin(p.x+(g.vx||0)*inertia,p.y+(g.vy||0)*inertia)<-reach;
  }
  function contactLate(b,e){
    return late(b,e.attack,(x,y)=>Math.hypot(x-e.x,y-e.y)-contact.radius);
  }
  // Sample when the moving front passes the player, not when it launches.
  // A brine front is a narrow strip, a charging body is a disc.
  function laneLate(b,line,rule,delay,start,speed){
    const {x,y,dx,dy,length}=line;
    if(!length)return false;
    const along=(b.p.x-x)*dx+(b.p.y-y)*dy;
    const at=Math.min(length,Math.max(start*length,along));
    const time=Math.max(0,delay)+(at-start*length)/speed;
    const a=Math.PI*at/length,bend=(line.bend||0)*Math.sin(a);
    const cx=x+dx*at-dy*bend,cy=y+dy*at+dx*bend;
    if(rule!==surge)return late(b,time,(px,py)=>Math.hypot(px-cx,py-cy)-rule.radius);
    const slope=(line.bend||0)*Math.PI/length*Math.cos(a);
    const nx=(dx-dy*slope)/Math.hypot(1,slope),ny=(dy+dx*slope)/Math.hypot(1,slope);
    return late(b,time,(px,py)=>Math.max(Math.abs((px-cx)*nx+(py-cy)*ny)-.52,
                                         Math.abs((py-cy)*nx-(px-cx)*ny)-rule.radius));
  }
  // A signed clearance below zero means the pilot is inside the telegraphed floor.
  const patterns={
    trail:{label:'퇴로 절단 · 옆으로',guardable:false,windup:1.12,radius:1.55,reach:5.6,power:14,source:'퇴로 절단'},
    cross:{label:'결정 균열 · 대각선 이탈',guardable:false,windup:1.12,radius:1.12,reach:5.6,power:14,source:'결정 균열'},
    mark:{label:'수압 분출 · 원 밖으로',guardable:false,windup:1.22,radius:2.5,power:14,source:'수압 분출'},
    burst:{label:'근접 폭발 · 바깥으로',guardable:false,windup:1.22,radius:4.4,power:24,source:'근접 폭발'},
    siege:{label:'원거리 봉쇄 · 고리 이탈',guardable:false,windup:1.14,power:24,source:'원거리 봉쇄'},
    tide:{label:'역류 · 안쪽 또는 바깥으로',guardable:false,windup:1.14,inner:4.55,radius:8.7,power:18,source:'왕관 역류'}
  };
  function clearance(field,x,y){
    const rule=patterns[field.id],dx=x-field.x,dy=y-field.y;
    if(field.id==='cross'||field.id==='trail'){
      const a=Math.abs(dx*field.dx+dy*field.dy),b=Math.abs(dy*field.dx-dx*field.dy);
      if(field.id==='trail')return Math.max(b-rule.radius,a-rule.reach);
      return Math.max(Math.min(a,b)-rule.radius,Math.max(a,b)-rule.reach);
    }
    const d=Math.hypot(dx,dy);
    const inner=field.inner??rule.inner,r=field.radius??rule.radius;
    return inner?Math.max(inner-d,d-r):d-r;
  }
  const kind=e=>e.slam?slam:e.small?contact:e.rush||(!e.chief?.final&&e.type==='quartz')?(e.chief?chiefCharge:charge):surge;
  function guard(b){
    const s=b.swarm||b;
    if(b.stage<3||b.mode!=='combat'||b.time<s.readyAt)return false;
    if(s.personal)s.personal.parryUntil=b.time+.18;
    s.guardUntil=b.time+.9;s.readyAt=b.time+2.6;
    if(b.slo?.difficulty==='hard'||b.slo?.difficulty==='normal')s.manualGuardUntil=s.guardUntil;
    b.onGear?.('guard');return true;
  }
  const active=b=>b.time<(b.swarm||b).guardUntil;
  function blocked(b,attack){
    if(!attack?.guardable||!active(b))return false;
    const s=b.swarm||b;
    s.blockAt=b.time;
    // Shield attacks can extend the block past a manual guard. Only the
    // original input window can earn Teo's recovery, once per press.
    const manualWall=(b.slo?.difficulty==='hard'||b.slo?.difficulty==='normal')&&s.crew?.major==='wall';
    const windowEnd=manualWall?s.manualGuardUntil:s.guardUntil;
    if(manualWall)s.manualCatch=windowEnd>b.time;
    if(s.crew&&FieldCrew.has(s.crew,'wall')&&windowEnd>b.time&&s.crew.block!==windowEnd){
      s.crew.block=windowEnd;b.kit.shield=Math.min(100,b.kit.shield+1);
    }
    if(s.run?.picks.includes('ward')&&s.run.lastGuard!==s.guardUntil){
      s.run.lastGuard=s.guardUntil;
      b.kit.shield=Math.min(100,b.kit.shield+3);
    }
    b.onGear?.('deflect');return true;
  }
  function status(b){
    if(active(b))return 'G 방어 중';
    const wait=(b.swarm||b).readyAt-b.time;
    return wait>0?'G 재사용 '+(Math.ceil(wait*10)/10).toFixed(1)+'초':'G 순간 방어';
  }

  function chargeClearance(e,x,y){
    const line=e.line;
    const length=line.length-(e.dash?Math.hypot(e.x-line.x,e.y-line.y):0);
    const d=Math.max(0,Math.min(length,(x-e.x)*line.dx+(y-e.y)*line.dy));
    return Math.hypot(x-e.x-line.dx*d,y-e.y-line.dy*d)-chiefCharge.radius;
  }
  const lastExit=new WeakMap();
  // Sample the footprint of the current warning in world space. Do not
  // suggest a turn across the intake, a boulder, or the edge of the field.
  function escape(b,e,canStep){
    if(!e||!(e.floor||e.slam||e.line&&e.rush&&(e.attack||e.dash&&!e.rammed)))return null;
    const p=b.p,line=e.floor||e.line;
    function margin(x,y){
      if(e.floor)return clearance(e.floor,x,y);
      if(e.slam)return Math.hypot(x-e.x,y-e.y)-slam.radius;
      return chargeClearance(e,x,y);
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
    if(e.flanks?.intercept)threats.push({track:e.flanks.lines[0],radius:surge.radius,start:0});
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
  // Contact warnings clear the helmet and boots.
  const suitRadius=angle=>24+11*Math.sin(angle)**2;
  function bearing(ctx,b,project,k,coverEnd){
    if(b.mode!=='combat'||!b.swarm?.crew||b.hideGuide)return;
    // Project a short shaft of light along the upper body's heading.
    // Both ends stay at the same height so a slope cannot rotate the cue.
    const {x,y}=b.p,yaw=b.g.facing,h=PlanetSurface.height(x,y)+.94+(b.g.jump||0);
    const from=[x,y,h],to=[x+3.8*Math.cos(yaw),y+3.8*Math.sin(yaw),h];
    const center=project(from),ahead=project(coverEnd(from,to,b.cabin));
    if(!center||!ahead)return;
    const dx=ahead[0]-center[0],dy=ahead[1]-center[1];
    const length=Math.min(122*k,Math.hypot(dx,dy));
    if(length<=10*k)return;
    ctx.save();
    ctx.translate(...center);ctx.rotate(Math.atan2(dy,dx));
    ctx.globalCompositeOperation='screen';
    const space=Math.min(1,(length/k-10)/36);
    ctx.globalAlpha*=space*space*(3-2*space)*(.68+.23*(b.swarm.aimFocus||0));
    // An off-centre focus widens the penumbra away from the suit. Both
    // edges fade out, including the end of the light at a nearby wall.
    function spill(reach,width,opacity){
      ctx.save();
      ctx.scale(reach*.5,width);
      const glow=ctx.createRadialGradient(.93,0,0,1,0,1);
      glow.addColorStop(0,'rgba(146,255,248,'+opacity+')');
      glow.addColorStop(.42,'rgba(92,244,240,'+opacity*.54+')');
      glow.addColorStop(1,'rgba(88,223,232,0)');
      ctx.fillStyle=glow;ctx.fillRect(0,-1,2,2);
      ctx.restore();
    }
    spill(length,Math.min(17*k,length*.22),.26);
    spill(length*.94,Math.min(6*k,length*.09),.43);
    ctx.restore();
  }
  function draw(ctx,b,pt,atRoute,scale,path,bloom){
    if(b.mode!=='combat')return;
    const tell=b.rules?.tell??1;
    const t=b.time,k=scale,s=b.swarm||b,ink='#071626',aqua='#63f6ff';
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    function fill(points,color){
      if(points.some(p=>!p))return;
      ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    function badge(p,allowed,txt,color=yellow){
      if(!p)return;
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
      ctx.beginPath();ctx.moveTo(-4*k,0);ctx.lineTo(8*k,-12*k);ctx.lineTo(w-6*k,-12*k);
      ctx.lineTo(w+3*k,0);ctx.lineTo(w-6*k,12*k);ctx.lineTo(8*k,12*k);ctx.closePath();
      ctx.fillStyle=color===red?'#3e000bf5':'#091221f5';ctx.fill();
      ctx.strokeStyle=color;ctx.lineWidth=1.8*k;ctx.stroke();
      ctx.fillStyle=color===red?'#ffe6e6':color;ctx.fillText(globalThis.PilotInput?.format?.('wave',txt)??txt,25*k,0);
      ctx.translate(14*k,0);ctx.scale(k,k);
      if(allowed){
        path([[-6,-5],[0,-7],[6,-5],[5,2],[0,7],[-5,2]],color,1.8,true);
        path([[0,-3],[0,3]],color,1.6);
      }else{
        path([[0,-7],[7,6],[-7,6]],color,1.8,true);
        path([[0,-2],[0,1]],color,1.6);ctx.fillRect(-1,3,2,2);
      }
      ctx.restore();
    }
    function lane(line,rule,progress,start=0,speed=5.6){
      const locked=laneLate(b,line,rule,(1-progress)*rule.windup*tell,start,speed);
      const r=rule.radius,ok=rule.guardable,color=locked?red:yellow;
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
      fill(rails[0].concat(rails[1].slice().reverse()),locked?'#ff00284a':'#ffdc001e');
      for(const rail of rails){
        path(rail,ink,4*k);
        ctx.setLineDash(ok?[9*k,5*k]:[]);
        ctx.lineDashOffset=-t*36*k;
        path(rail,color,2*k);ctx.setLineDash([]);
      }
      if(line.intercept){
        // Repeated inward chevrons mark the learned flank. Retain the
        // normal lead-time colours and dashed guardable edges.
        for(let m=1;m<line.length;m+=1.12){
          if(m<start*line.length+.45)continue;
          const v=[sample(m-.43,-.65),sample(m),sample(m-.43,.65)];
          path(v,ink,5*k);path(v,color,3*k);
        }
      }
      // One tracking chevron per lane, even in a five-way volley.
      if((1-start)*line.length>.55){
        const m=progress<1 ? .48+(line.length-.48)*progress : start*line.length+.5;
        const arrow=[sample(m-.36,-.28),sample(m),sample(m-.36,.28)];
        path(arrow,ink,5*k);path(arrow,color,2.6*k);
      }
      ctx.restore();
      return locked;
    }
    // A solid rim is the actual boundary. The moving stroke counts down to contact.
    function floor(field,impact){
      const rule=patterns[field.id];
      const u=Math.min(1,Math.max(0,(t-field.start)/(impact?.38:rule.windup*tell)));
      if(u>=1&&impact)return;
      const {x,y,dx,dy}=field;
      const point=(f,r,z=.085)=>pt(x+dx*f-dy*r,y+dy*f+dx*r,z);
      const locked=!impact&&late(b,field.due-t,(x,y)=>clearance(field,x,y));
      const color=impact?'#ffedba':locked?red:yellow;
      ctx.save();
      ctx.globalAlpha=impact?1-u:1;
      const pulse=.09+.14*u;
      const face=impact?'#ffac4e77':'rgba('+(locked?'255,0,39,':'255,222,0,')+pulse+')';
      const rim=points=>{
        path(points,ink,4.8*k,true);path(points,color,2.5*k,true);
      };
      if(field.id==='cross'||field.id==='trail'){
        const r=rule.radius,d=rule.reach,strip=field.id==='trail';
        const border=strip?[[d,r],[d,-r],[-d,-r],[-d,r]]:[[r,r],[d,r],[d,-r],[r,-r],[r,-d],[-r,-d],[-r,-r],[-d,-r],[-d,r],[-r,r],[-r,d],[r,d]];
        const edge=border.map(([f,w])=>point(f,w));
        fill(edge,face);rim(edge);
        for(let j=0;j<4;j+=strip?2:1){
          const along=(n,w,h)=>j===0?point(n,w,h):j===1?point(w,-n,h):j===2?point(-n,w,h):point(w,n,h);
          if(impact)for(let i=0;i<7;i++){
            const n=d*i/7,w=(i%2?1:-1)*.29;
            const tip=along(n,w,.18+Math.sin(Math.PI*u)*(1.3+i%3*.46));
            fill([along(n-.36,w-.32),tip,along(n+.38,w+.28)],'#ce95ff');
            path([along(n-.36,w-.32),tip],'#fff4ef',k*2);
          }
          path([along(d*(1-u),-r),along(d*(1-u),r)],'#fff7d4',k*2.6);
        }
      }else{
        const inner=field.inner??rule.inner??0,r=field.radius??rule.radius;
        const polar=(a,d,h)=>point(Math.cos(a)*d,Math.sin(a)*d,h);
        const ring=d=>Array.from({length:72},(_,i)=>polar(i*Math.PI/36,d));
        const edge=ring(r);
        if(inner){
          const hole=ring(inner);
          // Fill strips individually so a clipped outer edge cannot fill the safe centre.
          for(let i=0;i<72;i++){
            const j=(i+1)%72;
            fill([hole[i],edge[i],edge[j],hole[j]],face);
          }
          rim(hole);
        }else fill(edge,face);
        rim(edge);
        const front=impact||field.id==='burst'?inner+(r-inner)*u:r-(r-inner)*u;
        if(!impact&&field.id==='siege')path(ring(inner+(r-inner)*u),color,1.6*k,true);
        path(ring(front),color,2.5*k,true);
        if(impact)for(let i=0;i<24;i++){
          const a=i*Math.PI/12;
          const h=.3+Math.sin(Math.PI*u)*(1.2+.27*(i%4));
          const tip=polar(a,front,h);
          path([polar(a,front),tip],'#80edff',k*5);
          if(tip)bloom(...tip,k*12,k*19,'176,250,255',.79);
        }
      }
      ctx.restore();
    }
    if(s.floorHit&&t-s.floorHit.start<.38)floor(s.floorHit,true);
    const labels=[];
    for(const f of b.surges)if(!f.hit)lane(f,surge,1,f.u);
    for(const e of b.enemies){
      if(e.hp<=0)continue;
      if(e.floor)floor(e.floor,false);
      if(e.flanks){
        for(const line of e.flanks.lines)lane(line,surge,1-(e.flanks.due-t)/(surge.windup*tell));
      }
      if(e.slam){
        const u=1-e.slam/(slam.windup*tell);
        const ring=r=>Array.from({length:80},(_,i)=>{
          const a=i*Math.PI/40;
          return pt(e.x+r*Math.cos(a),e.y+r*Math.sin(a),.09);
        });
        const rim=ring(slam.radius);
        const locked=late(b,e.slam,(x,y)=>Math.hypot(x-e.x,y-e.y)-slam.radius);
        const color=locked?red:yellow;
        fill(rim,locked?'#ff002844':'#ffe00022');
        path(rim,ink,5*k,true);path(rim,color,2.6*k,true);
        path(ring(slam.radius*u),color,1.6*k,true);
        // Keep the warning to one side of the rising claws.
        const p=pt(e.x,e.y,4.95);
        if(p)p[0]+=(p[0]>ctx.canvas.width*.56?-1:1)*Math.min(ctx.canvas.width*.29,239*k);
        if(p&&!b.hideGuide)labels.push([p,false,locked?'강타 · 이동 시간 부족':'강타 · 원 밖으로',color]);
        continue;
      }
      if(!e.attack&&!e.dash)continue;
      if(e.type==='steam'&&e.mark){
        const x=e.mark.x-e.x,y=e.mark.y-e.y,length=Math.hypot(x,y);
        if(length>.01)lane({x:e.x,y:e.y,dx:x/length,dy:y/length,length,bend:0},
          steam,1-e.attack/steam.windup,0,5.1/.44);
        continue;
      }
      if(e.type!=='brine'&&e.type!=='quartz')continue;
      const rule=kind(e),ok=rule.guardable;
      if(e.small){
        const d=Math.hypot(b.p.x-e.x,b.p.y-e.y);
        if(d>rule.radius)continue;
        // Project both ends at chest height, then lay out the warning in
        // screen space so a foreshortened approach never flattens the arrow.
        const center=pt(b.p.x,b.p.y,.88),src=pt(e.x,e.y,.88);
        if(center&&src){
          const dx=src[0]-center[0],dy=src[1]-center[1];
          const yaw=Math.hypot(dx,dy)>1?Math.atan2(dy,dx):Math.atan2(-Math.sin(e.yaw),Math.cos(e.yaw));
          const u=1-e.attack/(rule.windup*tell),edge=(suitRadius(yaw)+19-10*u)*k;
          const at=(r,w=0)=>[center[0]+(edge+r*k)*Math.cos(yaw)-w*k*Math.sin(yaw),
                             center[1]+(edge+r*k)*Math.sin(yaw)+w*k*Math.cos(yaw)];
          const wedge=[at(-4),at(9,10),at(6),at(9,-10)];
          path(wedge,ink,4*k,true);
          fill(wedge,contactLate(b,e)?red:yellow);
        }
        continue;
      }
      if(e.dash&&e.rammed)continue;
      const lead=e.attack?0:Math.min(1,Math.hypot(e.x-e.line.x,e.y-e.line.y)/e.line.length);
      const speed=ok?5.6:e.chief?(e.chief.final?9.6:9):8.4;
      let locked=false;
      for(const line of e.lanes||[e.line]){
        if(lane(line,rule,1-e.attack/(rule.windup*tell),lead,speed))locked=true;
      }
      const p=pt(e.x,e.y,(e.chief?3.3:1.92)*(e.scale||1));
      const breakable=s.personal&&PersonalArms.interruptible(b,e);
      const hint=!ok?(locked?'돌진 · 이동 시간 부족':'돌진 · 옆으로 회피'):t<s.readyAt?'쇄파 · '+status(b):'쇄파 · G 방어';
      if(p&&e.chief&&!b.hideGuide){
        const need=breakable&&e.chief?Math.max(1,PersonalArms.balance(e)-(e.strain||0)):0;
        const prefix=need>0?'저지 '+need+'칸  /  ':'저지 가능  /  ';
        labels.push([p,ok,breakable?prefix+hint:hint,locked?red:yellow]);
      }
    }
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
    if(t-s.blockAt<.5){
      const label=b.slo?.difficulty==='hard'&&s.crew?.major==='wall'
        ?(s.manualCatch?'순간 방어':'자동 방어'):'방어 성공';
      badge(pt(b.p.x,b.p.y,2.5),true,label,aqua);
    }
    ctx.restore();
  }
  return {escape,chargeClearance,drawExit,kind,contact,surge,charge,chiefCharge,slam,patterns,clearance,guard,active,blocked,status,draw,
    yellow,red,legend,late,contactLate,laneLate,bearing};
})();
