// Projected effects share the battle clock. Never sample the encounter's RNG here.
const BankFx=(()=>{
  const tau=2*Math.PI,clamp=v=>Math.min(1,Math.max(0,v)),out=v=>1-(1-clamp(v))**3;
  const noise=i=>{const n=Math.sin(i*74.23+37.91)*43758.54;return n-Math.floor(n)};
  const tones={moon:'67,255,174',gravity:'255,158,48',nova:'253,93,208',prism:'95,177,255',
    heavy:'180,126,255',scatter:'255,175,71',echo:'255,107,67',coil:'255,194,67',pulse:'96,255,239'};
  function polygon(ctx,points,fill){
    if(points.some(p=>!p))return;
    ctx.beginPath();
    for(const [i,p] of points.entries())i?ctx.lineTo(...p):ctx.moveTo(...p);
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  }
  function star(ctx,x,y,r,angle,rgb,bloom){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    bloom(0,0,r*1.15,r*.42,rgb,.72);
    ctx.globalCompositeOperation='lighter';
    ctx.scale(r,r);
    polygon(ctx,[[-1,0],[-.11,-.06],[0,-.45],[.08,-.06],[1,0],[.09,.05],[0,.45],[-.08,.05]],'#ffeacb');
    ctx.restore();
  }
  function facet(ctx,p,h,w,tilt,ice){
    if(!p)return;
    const [x,y]=p,top=[x+tilt,y-h],left=[x-w,y-h*.30],right=[x+w,y-h*.46],edge=[x+w*.22,y-h*.25];
    polygon(ctx,[top,left,p,right],ice?'#3a81c9':'#4c231c');
    polygon(ctx,[top,edge,left],ice?'#ddfcff':'#ffcb70');
    polygon(ctx,[top,right,edge],ice?'#86e3ff':'#af5733');
    polygon(ctx,[edge,right,p],ice?'#508dda':'#793527');
  }
  // All distances are projected from the actual contact, including the outlying ice branches.
  function draw(ctx,b,pt,k,path,bloom){
    const s=b.swarm,time=b.time;
    function local(x,y){
      return (a,d,h=.075)=>pt(x+Math.cos(a)*d,y+Math.sin(a)*d,h);
    }
    function light(p,size,rgb,alpha,aspect=1){
      if(p)bloom(...p,k*size,k*size*aspect,rgb,alpha);
    }
    function shatter(zone,u,at,seed){
      const fade=1-u,spread=out(u),h=Math.sin(u*Math.PI);
      ctx.globalAlpha=fade;
      const center=at(0,0,.28);
      light(center,38,tones.prism,fade*.77,.6);
      if(center)star(ctx,...center,k*37*fade**3,-.21,tones.prism,bloom);
      for(let i=0;i<12;i++){
        const a=seed+i*tau/12,len=.4+.6*noise(i+seed);
        const d=zone.r*len*(.3+.7*spread),height=.08+len*h*1.3;
        const tip=at(a,d,height);
        path([at(a,d*.68,.08),tip],'#a6ecff99',k*fade*1.7);
        facet(ctx,tip,k*len*fade*18,k*fade*3.6,k*Math.cos(a+u*5)*9*fade,true);
      }
    }
    function ice(zone,u,at,seed){
      const radius=zone.r*out(u*7),fade=clamp((1-u)*2.4);
      ctx.globalAlpha=fade;
      const rim=[];
      for(let i=0;i<18;i++)rim.push(at(i*tau/18,radius*(.76+.24*noise(i+seed))));
      polygon(ctx,rim,'#3177c132');
      light(at(0,0),42,'83,191,255',.28,.7);
      for(let i=0;i<6;i++){
        const a=seed+i*tau/6+.4*noise(seed-i),d=radius*(.72+.28*noise(i-seed));
        const bend=.32*(noise(i+seed)-.5);
        const base=at(a,d*.12),mid=at(a+bend,d*.52),tip=at(a-bend,d);
        const branch=at(a+.3,d*.76);
        polygon(ctx,[base,mid,tip,branch],i%2?'#b4efff45':'#8fccff5a');
        polygon(ctx,[base,at(a-.32,d*.61),mid],'#76ddff4c');
        path([base,mid,tip],'#4799f976',3.6*k);
        path([base,mid,tip],'#d1fbff9a',1.1*k);
        path([mid,branch,at(a+.45,d*.8)],'#90e8ffa3',1.2*k);
        const grow=out((u-.018*i)*10)*clamp((1-u)*5);
        if(grow>0){
          const size=k*grow*(7+14*noise(i+seed));
          facet(ctx,at(a,d*.83),size,size*.22,Math.sin(a)*size*.32,true);
          facet(ctx,at(a+.10,d*.78),size*.71,size*.17,Math.cos(a)*size*.31,true);
          const spark=Math.max(0,Math.cos(i*4+seed+u*10))**12;
          if(tip&&spark>.1)star(ctx,...tip,8*k*spark,.25,tones.prism,bloom);
        }
      }
    }
    function quake(zone,u,at,seed){
      const radius=zone.r*out(u*2.5),lift=Math.sin(u*Math.PI),fade=clamp(1.6-1.6*u);
      ctx.globalAlpha=fade;
      light(at(0,0),85,tones.gravity,.68*(1-u),.6);
      for(let i=0;i<11;i++){
        const a=seed+i*tau/11,d=radius*(.66+.34*noise(seed+i));
        const crack=[at(a,0)];
        for(let j=1;j<=6;j++)crack.push(at(a+.42*(noise(i*9+j+seed)-.5),d*j/6));
        path(crack,'#401d18ba',3.7*k);
        path(crack.slice(0,5),'#ff7530',3.4*k);
        path(crack.slice(0,4),'#fff1ac',1.35*k);
        path([crack[3],at(a+.34,d*.7),at(a+.43,d*.87)],'#e7833c',1.15*k);
        const dust=at(a,d*(.53+.56*u),.12+.48*u);
        light(dust,12+24*u,'255,175,103',.56*(1-u),.72);
        const flight=clamp(u*(1+.52*noise(i))),z=4*flight*(1-flight)*(1.03+noise(i*3)*1.25);
        const dist=d*(.28+flight*.72),w=k*(2.2+3.7*noise(i+seed));
        light(at(a,dist),6,'42,25,17',.57,.46);
        facet(ctx,at(a,dist,z),w*1.88,w,w*Math.cos(i+flight*6),false);
        path([at(a,d*.65,.1+lift*.31),at(a,d*.76,.12+lift*.74)],'#ffea95',1.8*k);
      }
      const p=at(0,0,.2);
      if(p&&u<.34)star(ctx,...p,82*k*(1-u/.34),-.12,tones.gravity,bloom);
    }
    // Swing-relative coordinates keep the effects aligned with a moving pilot's
    // original impact. None of these paths modify actors, cover or the combat RNG.
    function hammer(zone,u,at,seed){
      const {stroke:id,yaw,beat}=zone,hero=FieldCrew.roster[id];
      const tint=hero.color,rgb=hero.trim.join(','),c=Math.cos(yaw),sn=Math.sin(yaw);
      const point=(f,r,h=.11)=>pt(zone.x+f*c-r*sn,zone.y+f*sn+r*c,h);
      const grow=out(3.35*u),fade=clamp((1-u)*1.65),side=beat===2?-1:1;
      const trace=(pts,width=1,alpha=1)=>{
        ctx.globalAlpha=fade*alpha;
        path(pts,tint+'40',k*width*9);
        path(pts,tint,k*width*3);
        path(pts,'#fff9e9',k*width);
      };
      const glint=(p,r,a=0)=>{
        if(!p||r<=0)return;
        ctx.globalAlpha=fade;
        star(ctx,...p,k*r,a,rgb,bloom);
      };
      const curve=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      if(id==='rush'){
        // A hot, tapered crescent follows the waist-high cross cut.
        for(let j=0;j<3;j++){
          const sweep=out(u*4-j*.24);
          const edge=curve(24,t=>{
            const a=1.36-2.72*t*sweep,d=2.85+.62*grow-j*.37;
            return point(Math.cos(a)*d-2.15,Math.sin(a)*d,.23+j*.17+.25*Math.sin(t*Math.PI));
          });
          const inside=curve(24,t=>{
            const a=1.36-2.72*t*sweep,d=2.85+.62*grow-j*.37-.64*Math.sin(t*Math.PI);
            return point(Math.cos(a)*d-2.15,Math.sin(a)*d,.14+j*.17);
          });
          ctx.globalAlpha=fade;
          polygon(ctx,edge.concat(inside.reverse()),'#ff591937');
          trace(edge,1.8-.36*j,1-.22*j);
          glint(edge.at(-1),28*(1-u),-.35);
        }
      }else if(id==='gun'){
        // A short lateral vent flares behind the central lance.
        const tip=3.2*grow;
        for(const sign of [-1,1]){
          trace([point(-1.85,sign*.18,.64),point(.22,sign*.38,.66),point(tip,0,.65)],1.2);
          trace([point(-.24,0),point(-1.42,sign*2.05*grow),point(-2.15,sign*2.34*grow)],.82,.78);
        }
        trace([point(-1.65,0,.64),point(tip,0,.65)],2.1);
        glint(point(tip,0,.65),39*(1-u),-.12);
      }else if(id==='bot'){
        // Alternating mechanical stamps with piston-like corner returns.
        for(let i=0;i<4;i++){
          const a=yaw+i*tau/4+side*.29,d=.55+1.18*grow;
          trace([at(a-.5,d*.79),at(a,d),at(a+.5,d*.79)],1.52);
          const p=at(a,d,.18+1.06*Math.sin(Math.PI*u));
          trace([at(a,d),p],.83,.82);glint(p,11,.78);
        }
        for(let j=-1;j<=1;j++)trace([point(-.76,j*.32),point(.76,j*.32)],1,.83);
      }else if(id==='matter'){
        // The rising blow peels a fan of faceted mineral fins from the ground.
        for(let i=-3;i<=3;i++){
          const a=yaw+i*.30,v=clamp(u*1.24-.064*Math.abs(i));
          const lift=Math.sin(Math.PI*v),d=(2.28-.17*Math.abs(i))*out(3*v);
          if(lift<=0)continue;
          const start=at(a,.6*d),tip=at(a,d,(2.65-.38*Math.abs(i))*lift);
          const left=at(a-.17,d,.32*lift),right=at(a+.17,d,.32*lift);
          ctx.globalAlpha=fade;
          polygon(ctx,[start,left,tip],tint+'58');polygon(ctx,[start,right,tip],'#1ecfb33e');
          trace([left,tip,start],1.08);glint(tip,18*lift,.85);
        }
      }else if(id==='well'){
        const fall=clamp(u/.54),pinch=clamp((u-.54)*5);
        const core=point(0,0,.42);
        for(let i=0;i<4;i++){
          const spiral=curve(21,t=>{
            const a=yaw+i*tau/4+2.9*fall+2.5*t;
            const d=.16+(1-fall*fall)*3.07*(1-.78*t);
            return at(a,d,.14+.56*t);
          });
          trace(spiral,1.34,1-pinch);
          glint(spiral[0],15*(1-pinch),fall*2);
        }
        ctx.globalCompositeOperation='source-over';
        light(core,42*(1-pinch),rgb,.78);
        light(core,24*(1-pinch),'8,2,30',.97);
        if(pinch>0)glint(core,94*Math.sin(pinch*Math.PI),.05);
      }else if(id==='life'){
        // Branch by distance from the stem. Buds stay low to the ground.
        for(let i=-2;i<=2;i++){
          const a=yaw+i*.7+.29,d=grow*(2.2+.82*noise(i+seed));
          const stem=curve(10,t=>at(a-.55*t,d*t,.13+.18*Math.sin(Math.PI*t)));
          trace(stem,1.1);
          for(const sign of [-1,1]){
            const end=at(a-.4+.36*sign,d*.83,.24);
            polygon(ctx,[stem[4],end,stem[8]],tint+'45');
            trace([stem[4],end,stem[8]],.62,.85);
          }
          glint(stem.at(-1),16*fade,-.7);
        }
      }else if(id==='wall'){
        // Heavy vertical impact. Three staggered ridges rise across the front.
        ctx.globalCompositeOperation='source-over';
        for(let j=0;j<3;j++){
          const v=clamp(1.36*u-j*.155),lift=Math.sin(Math.PI*v);
          if(lift<=0)continue;
          const x=-.85+j*1.15,width=(2.82-.19*j)*out(v*5);
          const ridge=curve(14,t=>point(x+.45*noise(seed+j+14*t),width*(2*t-1)));
          path(ridge,'#441e15',8*k);trace(ridge,1.7);
          for(let i=1;i<14;i+=2){
            const size=k*lift*(11+16*noise(i+j+seed));
            facet(ctx,ridge[i],size,size*.46,size*(noise(i)-.5),false);
          }
        }
        glint(point(0,0,.55),86*(1-u)**3,Math.PI/2);
      }else if(id==='time'){
        const line=(offset,v)=>curve(12,t=>{
          const x=(t-.5)*5.36*out(v*5);
          return point(x,-side*.55*x+offset,.25+.35*t);
        });
        const split=clamp(u*2.7);
        trace(line(0,u),1.65);
        for(const sign of [-1,1])trace(line(sign*split*.48,Math.max(0,u-.10)),.85,.7);
        glint(line(0,u)[beat===2?0:12],27*fade,.68*side);
        if(u>.70)glint(point(0,0,.3),35*Math.sin((u-.7)*Math.PI/.3),-.68*side);
      }
      // Brief hot fragments, weighted toward the force of this particular strike.
      ctx.globalCompositeOperation='lighter';
      for(let i=0;i<13;i++){
        const a=yaw+(noise(i+seed)-.5)*(id==='gun'?1.1:5.6);
        const v=clamp(u*(1+.47*noise(seed-i))),radius=.48+noise(i*3+seed)*2.2;
        const tip=t=>at(a,radius*(id==='well'?1-t:out(t)),.17+4*t*(1-t)*(.25+noise(i+seed)));
        if(v<1)trace([tip(Math.max(0,v-.096)),tip(v)],.6,1-v);
      }
      if(id!=='well')glint(point(0,0,.38),44*clamp(1-u*3.8),seed);
      ctx.restore();
    }
    function nova(zone,u,at,seed){
      const flash=clamp(1-u*3),end=clamp((1-u)*1.65),d=zone.r*out(u*1.6),h=.74+.32*u;
      const center=at(0,0,h);
      ctx.globalAlpha=end;
      light(center,88,tones.nova,.32+.4*flash);
      // A tilted disc peels into two streams. The core collapses inside the ejected sparks.
      for(const sign of [-1,1]){
        const ribbon=[],inner=[];
        for(let i=0;i<=32;i++){
          const f=i/32,angle=(sign<0?Math.PI:0)+seed+5.1*u-3.8*f;
          const r=d*(.13+.87*f),z=h+.38*Math.sin(angle)*f;
          ribbon.push(at(angle,r,z));
          inner.push(at(angle,r*(1-.42*Math.sin(f*Math.PI)),z));
        }
        polygon(ctx,[...ribbon,...inner.reverse()],'#b046fd66');
        path(ribbon,'#ff47c466',7*k*end);
        path(ribbon,'#ffe0ff',1.65*k*end);
      }
      for(let i=0;i<22;i++){
        const a=seed+i*2.4+u*.52,r=d*(.63+.44*noise(i));
        const z=h+Math.sin(i*6.7)*u*1.3;
        const tip=at(a,r,z);
        path([at(a-.21,r*.81,z),tip],i%2?'#ffc5eb':'#c39aff',1.45*k);
        if(tip&&i%5===0)star(ctx,...tip,(3+6*noise(i))*k,.3,tones.nova,bloom);
      }
      if(center){
        light(center,25*end,'125,50,255',.95);
        star(ctx,...center,k*(69*flash+18*end),-.24,tones.nova,bloom);
      }
    }
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    for(const zone of s.fields){
      const u=clamp((time-zone.time)/zone.life),at=local(zone.x,zone.y);
      const seed=noise(zone.x+3*zone.y+zone.time)*tau;
      if(zone.style==='prism')ice(zone,u,at,seed);
      else if(zone.style==='shatter')shatter(zone,u,at,seed);
      else if(zone.style==='gravity'&&zone.stroke)hammer(zone,u,at,seed);
      else if(zone.style==='gravity')quake(zone,u,at,seed);
      else nova(zone,u,at,seed);
    }
    // Use the same world-space endpoints and release clock as the ability.
    function follow(v){
      const {p,z,r,kind}=v,{color,trim}=FieldCrew.roster[v.id];
      const u=clamp((time-v.start)/(v.at-v.start)),fade=1-clamp((time-v.at)/.38);
      const a=Math.atan2(z.y-p.y,z.x-p.x),at=local(z.x,z.y);
      const point=(f,d=0,h=.67)=>pt(p.x+(z.x-p.x)*f-d*Math.sin(a),p.y+(z.y-p.y)*f+d*Math.cos(a),h);
      const beam=(points,size=1)=>{
        path(points,color+'54',11*k*size);
        path(points,color,3.7*k*size);
        path(points,'#ffffed',1.4*k*size);
      };
      const flash=(q,size)=>{if(q)star(ctx,...q,k*size*fade,-.29,trim,bloom)};
      const curve=fn=>Array.from({length:17},(_,i)=>fn(i/16));
      ctx.globalAlpha=fade*(.38+.62*u);
      if(kind==='cut'){
        const h=out(u);
        for(const side of [-1,1]){
          const blade=curve(f=>point(h*f,side*Math.sin(f*Math.PI)*r*.6,.23+.6*f));
          beam(blade,.88);
          flash(blade.at(-1),13);
        }
      }else if(kind==='push'){
        for(let i=0;i<3;i++){
          const f=out(u)-i*.11;
          if(f>0)beam(curve(t=>point(f*(1-.16*(2*t-1)**2),r*(2*t-1),.35+i*.26)),1-i*.24);
        }
      }else if(kind==='freeze'||kind==='crystal'||kind==='break'){
        for(let j=0;j<9;j++){
          const angle=j*tau/9,d=r*(.56+.4*noise(j));
          const q=at(angle,d*(v.fired?1.15-.32*fade:.82),v.fired?(1-fade)*1.56:.02);
          facet(ctx,q,(9+12*noise(j))*k*u,k*4,k*Math.cos(angle)*8,true);
          if(v.fired)path([at(angle,d*.36,.05),q],color,1.65*k);
        }
        if(v.fired)flash(at(0,0,.36),35);
      }else if(kind==='pull'||kind==='collapse'){
        for(let i=0;i<5;i++){
          const angle=i*tau/5+u*2;
          beam(curve(t=>at(angle+t*2.5,r*(1-t*.87)*(1-.7*u),.14+.48*t)),.52);
        }
        light(at(0,0,.23),30,trim,.87);
        if(v.fired)flash(at(0,0,.31),37);
      }else if(kind==='drain'){
        const bend=f=>point(f,.56*Math.sin(f*Math.PI),.62+Math.sin(f*Math.PI)*.54);
        beam(curve(t=>bend(t*u)),.62);flash(bend(u),10);
        if(v.returnTo)flash(pt(z.x*fade+v.returnTo.x*(1-fade),z.y*fade+v.returnTo.y*(1-fade),1),14);
      }else if(kind==='wing'){
        const q=point(0,0,1.62);flash(q,16);
        beam([q,point(u,0,1.62-u)],.72);
        flash(point(u,0,1.62-u),9);
      }else if(kind==='replay'){
        // Preview the exact lane before release. Its bright edges last for the damage window.
        const active=v.fired&&time<=v.trailUntil;
        for(const side of [-1,1]){
          const edge=side*r;
          path([point(0,edge,.14),point(1,edge,.14)],color+(active?'d9':'70'),k*(active?2.2:1));
          if(active)beam([point(0,edge*.55,.48),point(1,edge*.55,.48)],.39);
        }
        light(point(0,0,.86),23,trim,.65,1.45);
        beam([point(0,0,.83),point(u,0,.83)],active?1.02:.31);
        if(active)flash(point(1,0,.83),15);
      }else if(kind==='sight'){
        for(const side of [-1,1])path([point(0,side*r*(1-u)),point(1,side*r*(1-u))],color,1.5*k);
        if(v.fired){beam([point(0),point(1)],r);flash(point(1),15)}
      }
    }
    for(const shot of s.crew?.arts?.linkShots||[])follow(shot);
    for(const e of b.enemies)if(e.frostUntil>time){
      ctx.globalAlpha=clamp((e.frostUntil-time)/.28);
      const at=local(e.x,e.y);
      for(let i=0;i<4;i++)facet(ctx,at(i*1.57,.41,.12),k*(8+i*2),k*3,(i-1.5)*k*2,true);
    }
    ctx.restore();
  }
  function swing(ctx,b,pt,k,path,bloom,project){
    const sw=b.swarm.sweep;
    if(b.swarm.personal)return;
    if(!sw)return;
    const u=clamp((b.time-sw.time)/sw.duration),hammer=sw.id==='gravity',moon=sw.id==='moon';
    const at=(a,d,h)=>pt(sw.x+Math.cos(a)*d,sw.y+Math.sin(a)*d,h);
    const [f,r,z]=Surveyor.batonTip(b.g,b.kit);
    const c=Math.cos(sw.yaw),s=Math.sin(sw.yaw);
    const head=project([sw.x+c*f-s*r,sw.y+s*f+c*r,PlanetSurface.height(sw.x,sw.y)+z]);
    ctx.save();
    if(hammer){
      if(sw.stroke){
        const trail=sw.trail||[],ink=FieldCrew.roster[sw.stroke].color;
        ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
        for(let i=1;i<trail.length;i++){
          const a=trail[i-1],z=trail[i],weight=i/trail.length;
          const from=project([a.x,a.y,a.z]),to=project([z.x,z.y,z.z]);
          if(!from||!to)continue;
          const speed=Math.min(1,Math.hypot(z.x-a.x,z.y-a.y,z.z-a.z)/(Math.max(.001,z.time-a.time)*8));
          ctx.globalAlpha=speed*weight*.54;ctx.strokeStyle=ink;ctx.lineWidth=k*(1+weight*6);
          ctx.beginPath();ctx.moveTo(...from);ctx.lineTo(...to);ctx.stroke();
          ctx.lineWidth=k*1.55;ctx.strokeStyle='#fcfaff';ctx.stroke();
        }
        ctx.restore();
      }else if(u<.56){
        ctx.globalAlpha=clamp(u*4);
        const center=at(sw.yaw,2.15,.085);
        if(center)bloom(...center,k*37,k*22,tones.gravity,.52);
        for(let i=0;i<13;i++){
          const a=2.4*i+u*1.4,q=clamp((u-noise(i)*.16)/.39);
          const d=(.68+noise(i+3)*1.42)*(1-q*q);
          const p=pt(sw.x+2.15*c+d*Math.cos(a),sw.y+2.15*s+d*Math.sin(a),.12+Math.sin(Math.PI*q)*.74);
          facet(ctx,p,k*(4+i%4),2.8*k,k*Math.cos(a)*3,false);
        }
        if(head){
          star(ctx,...head,k*(7+u*28),-.65,tones.gravity,bloom);
        }
      }
    }else{
      const back=moon&&u>=.46;
      const baton=sw.id==='baton';
      const start=moon?(back?.49:.15):baton?.36:.30,stop=moon?(back?.76:.41):.72;
      const aura=clamp((u-start)*14)*clamp(1-(u-stop)*11);
      const reach=moon?3.43:sw.coil?4.78:3.68;
      const tint=moon?tones.moon:tones.coil;
      if(head&&moon)star(ctx,...head,k*(7+8*aura),back?.49:-.49,tint,bloom);
      if(aura>0){
        const rim=[],core=[],cut=[],haze=[];
        // Sample the same curve as collision. The trailing edge falls away at each reversal.
        for(let i=0;i<=24;i++){
          const t=i/24,age=Math.max(start,u-t*(moon?.20:.225));
          const [angle,lift]=FieldKit.batonPose(Math.min(stop,age),sw.id);
          // Keep the outer ribbon in the same plane as the baton tip.
          // Interpolate the measured trail in world space across uneven terrain.
          let a=sw.yaw+angle;
          const d=reach*(1-.20*t*t);
          let h=.87+.79*lift;
          if(baton&&sw.trail?.length){
            const time=sw.time+age*sw.duration,trail=sw.trail;
            const j=trail.findIndex(v=>v.time>=time);
            const end=trail[j<0?trail.length-1:j],prev=j>0?trail[j-1]:end;
            const alpha=prev===end?1:clamp((time-prev.time)/(end.time-prev.time));
            a=sw.yaw+prev.angle+(end.angle-prev.angle)*alpha;
            h=prev.z+(end.z-prev.z)*alpha-PlanetSurface.height(sw.x+d*Math.cos(a),sw.y+d*Math.sin(a));
          }
          const w=(moon?.76:.45)*Math.sin(Math.PI*t)**.76;
          rim.push(at(a,d,h));core.push(at(a,d-w*.21,h));
          cut.push(at(a,d-w,h));haze.push(at(a,d-w*1.84,h));
          if(i%4===1){
            const p=at(a,d+.18+.29*noise(i),h+.28*noise(i*7));
            if(p)star(ctx,...p,aura*k*5,.35,tint,bloom);
          }
        }
        ctx.globalAlpha=.74*aura;
        polygon(ctx,[...rim,...haze.reverse()],moon?'#0fd8a138':'#ff7f2738');
        polygon(ctx,[...rim,...cut.reverse()],moon?'#1fffc483':'#ffb32d85');
        polygon(ctx,[...rim,...core.reverse()],'#ecfff6e6');
        path(rim,moon?'#66ffbe83':'#ffbb5290',6*k);
        path(rim,'#fbfff6',1.7*k);
        // The inner trail follows the real attachment point, even on the return stroke.
        if(head&&sw.trail?.length>1){
          const trail=sw.trail.filter(p=>p.time>=b.time-.09).map(({x,y,z})=>project([x,y,z]));
          path(trail,moon?'#72f2c560':'#ffbf6755',6*k);
          path(trail,'#ffffe7',1.35*k);
        }
      }
    }
    ctx.restore();
  }
  function head(ctx,ray,tip,tail,k,time,bloom){
    const ice=ray.style==='prism',nova=ray.style==='nova';
    if(!tip||!tail||(!ice&&!nova))return;
    const a=Math.atan2(tip[1]-tail[1],tip[0]-tail[0]);
    ctx.save();ctx.translate(...tip);ctx.rotate(a);ctx.scale(k,k);
    if(ice){
      bloom(-8,0,22,8,tones.prism,.72);
      polygon(ctx,[[4,0],[-10,-4],[-27,0],[-10,4]],'#9ce7ff');
      polygon(ctx,[[4,0],[-10,-4],[-19,0]],'#faffff');
      polygon(ctx,[[-27,0],[-10,4],[-5,1]],'#498fff');
    }else{
      bloom(0,0,27,24,tones.nova,.84);
      for(const sign of [-1,1]){
        ctx.beginPath();ctx.ellipse(0,0,15,4.5,sign*(time*4.5),0,tau);
        ctx.lineWidth=1.6;ctx.strokeStyle=sign>0?'#ffb5f7':'#bdb4ff';ctx.stroke();
      }
      ctx.fillStyle='#44155a';ctx.beginPath();ctx.arc(0,0,7,0,tau);ctx.fill();
      star(ctx,0,0,12,-a-.24,tones.nova,bloom);
    }
    ctx.restore();
  }
  return {draw,swing,head,tones};
})();
