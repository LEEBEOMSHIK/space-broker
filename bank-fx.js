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
      else if(zone.style==='gravity')quake(zone,u,at,seed);
      else nova(zone,u,at,seed);
    }
    for(const e of b.enemies)if(e.frostUntil>time){
      ctx.globalAlpha=clamp((e.frostUntil-time)/.28);
      const at=local(e.x,e.y);
      for(let i=0;i<4;i++)facet(ctx,at(i*1.57,.41,.12),k*(8+i*2),k*3,(i-1.5)*k*2,true);
    }
    ctx.restore();
  }
  function swing(ctx,b,pt,k,path,bloom,project){
    const sw=b.swarm.sweep;
    if(!sw)return;
    const u=clamp((b.time-sw.time)/sw.duration),hammer=sw.id==='gravity',moon=sw.id==='moon';
    const at=(a,d,h)=>pt(sw.x+Math.cos(a)*d,sw.y+Math.sin(a)*d,h);
    const [f,r,z]=Surveyor.batonTip(b.g,b.kit);
    const c=Math.cos(sw.yaw),s=Math.sin(sw.yaw);
    const head=project([sw.x+c*f-s*r,sw.y+s*f+c*r,PlanetSurface.height(sw.x,sw.y)+z]);
    ctx.save();
    if(hammer){
      if(u<.56){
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
      const start=moon?(back?.49:.15):.30,stop=moon?(back?.76:.41):.72;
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
          const a=sw.yaw+angle,h=.87+.79*lift,d=reach*(1-.20*t*t);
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
          const trail=sw.trail.map(({x,y,z})=>project([x,y,z]));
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
