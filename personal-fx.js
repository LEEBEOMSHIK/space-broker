const PersonalFx=(()=>{
  function draw(ctx,b,pt,k,bloom){
    const s=b.swarm,w=s.personal,id=s.crew.major,ink=PersonalModels.emit[id].join(','),now=b.time;
    const tau=Math.PI*2,{cos,sin}=Math;
    const rgb=a=>'rgba('+ink+','+a+')';
    const at=(p,h=.75)=>pt(p.x,p.y,h);
    const mix=(p,q,t)=>({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t});
    const off=(p,a,r)=>({x:p.x+r*cos(a),y:p.y+r*sin(a)});
    function line(points,width=2,c='#fff9ee',glow=true){
      if(points.some(q=>!q))return;
      ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);
      if(glow){
        ctx.strokeStyle=rgb(.23);ctx.lineWidth=width*k*4;ctx.stroke();
        ctx.strokeStyle=rgb(.86);ctx.lineWidth=width*k*1.9;ctx.stroke();
      }
      ctx.lineWidth=width*k;ctx.strokeStyle=c;ctx.stroke();
    }
    const curve=(n,f)=>Array.from({length:n+1},(_,j)=>f(j/n));
    function dot(q,r,color='#fff',halo=0){
      if(!q)return;
      if(halo)bloom(...q,halo*k,halo*k,ink,.82);
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(...q,r*k,0,tau);ctx.fill();
    }
    function bits(p,h,r,n,phase){
      for(let j=0;j<n;j++){
        const a=2.399*j+phase,f=(j*.618+phase)%1;
        dot(at(off(p,a,r*(.35+.65*f)),h+sin(f*3.14)*.42),.8+1.4*f,rgb(.95));
      }
    }
    ctx.save();ctx.lineJoin=ctx.lineCap='round';
    if(id==='bot'&&b.kit.tool!==0&&!s.crew.active){
      for(const side of [-1,1]){
        const d=at(off(b.p,b.g.facing+side*1.84,1.65),2.12+.06*sin(5*now+side));
        if(!d)continue;
        const [x,y]=d;
        const node=(i,j)=>[x+i*k,y+j*k];
        for(const dir of [-1,1]){
          line([node(0,1),node(dir*10,-4),node(dir*17,-6)],6,'#162336',false);
          line([node(dir*6,-1),node(dir*17,-6)],3,'#a2daf1',false);
          line([node(dir*15,-4),node(dir*15,3)],2,'#6be4ff');
        }
        dot(d,7,'#162437');dot(d,3.5,'#85faff',13);
      }
    }
    // A tapered fan between actual blade positions. Brightness follows
    // edge velocity, so a stationary weapon never leaves a floating arc.
    const lerp=(a,z,f)=>[a[0]+(z[0]-a[0])*f,a[1]+(z[1]-a[1])*f];
    function facet(points,color){
      ctx.beginPath();
      for(const p of points)ctx.lineTo(...p);
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    if(id==='rush'&&b.kit.tool===0&&!b.g.first){
      // Restrained bloom follows the curved cutting land, not the hilt.
      const m=Surveyor.mount(b.g,b.kit);
      const yaw=b.kit.fx?.yaw??b.g.facing;
      const base=PlanetSurface.height(b.p.x,b.p.y)+(b.g.jump||0)+(b.g.deckLift||0);
      for(const blade of [m.at,m.other]){
        const points=curve(14,u=>{
          const [x,y,h]=blade(...PersonalRig.edgePoint(u));
          const p=off(off(b.p,yaw,x),yaw+tau/4,y);
          return at(p,h+base-PlanetSurface.height(p.x,p.y));
        });
        if(points.some(p=>!p))continue;
        const [x,y]=points[0],end=points.at(-1);
        const width=Math.min(1.55,Math.hypot(x-end[0],y-end[1])/(132*k));
        if(width<.19)continue;
        ctx.globalAlpha=.86;
        for(const [size,color] of [[26,'#ff38000b'],[14,'#ff360017'],[8,'#ff450022'],[4,'#ff5c0035']]){
          line(points,size*width,color,false);
        }
      }
    }
    for(const ribbon of w.traces||[]){
      if(!ribbon)continue;
      // Smooth the projected sweep through simulation samples. Limit each
      // tangent at a hit stop so the ribbon cannot jump ahead of the blade.
      const samples=ribbon.samples.map(s=>({time:s.time,tip:at(s.tip,s.tip.h),heel:at(s.heel,s.heel.h)}));
      const control=(a,p,b,len)=>{
        const dx=b[0]-p[0],dy=b[1]-p[1];
        const w=Math.min(1/6,len/(2.4*Math.hypot(dx,dy)||1));
        return [a[0]+dx*w,a[1]+dy*w];
      };
      ctx.lineCap='butt';
      for(let j=1;j<samples.length;j++){
        const a=samples[j-1],z=samples[j];
        const strength=Math.max(0,1-(now-a.time)/(id==='rush'?.108:.147));
        const {tip:start,heel:back}=a,{tip:end,heel:root}=z;
        if(!start||!end||!root||!back||!strength)continue;
        const span=Math.hypot(start[0]-end[0],start[1]-end[1]);
        if(span<.35)continue;
        const before=samples[j-2],after=samples[j+1];
        const t1=control(start,before?.tip||start,end,span),t2=control(end,after?.tip||end,start,span);
        const len=Math.hypot(back[0]-root[0],back[1]-root[1]);
        const h1=control(back,before?.heel||back,root,len),h2=control(root,after?.heel||root,back,len);
        ctx.globalAlpha=strength**1.5*Math.min(1,span/(5*k));
        const wash=ctx.createLinearGradient(...root,...end);
        wash.addColorStop(0,rgb(0));wash.addColorStop(.71,rgb(.22));
        wash.addColorStop(.96,rgb(.67));wash.addColorStop(1,'#fff9d3c9');
        ctx.beginPath();ctx.moveTo(...start);ctx.bezierCurveTo(...t1,...t2,...end);
        ctx.lineTo(...root);ctx.bezierCurveTo(...h2,...h1,...back);
        ctx.closePath();ctx.fillStyle=wash;ctx.fill();
        const band=(v,size,color)=>{
          ctx.beginPath();ctx.moveTo(...lerp(back,start,v));
          ctx.bezierCurveTo(...lerp(h1,t1,v),...lerp(h2,t2,v),...lerp(root,end,v));
          ctx.lineWidth=size*k;ctx.strokeStyle=color;ctx.stroke();
        };
        band(1,6*strength,rgb(.28));
        band(1,.77+1.02*strength,'#fffbee');
        band(.87,1.15,rgb(.75));
        if(id==='time'||id==='matter')band(.61,.8,rgb(.7));
      }
    }
    ctx.restore();
    // Draw the energy carried past the steel in world space. Taper the
    // two contours independently to leave a bright moving edge, not a fan.
    const noise=j=>{const r=sin(127.13*j+31.7)*43758.54;return r-Math.floor(r)};
    function ribbon(path,width,color){
      const left=[],right=[];
      for(let i=0;i<path.length;i++){
        const p=path[i],q=path[Math.max(0,i-1)],z=path[Math.min(path.length-1,i+1)];
        if(!p||!q||!z)return;
        const dx=z[0]-q[0],dy=z[1]-q[1],t=i/(path.length-1);
        const d=width*k*Math.sin(t*Math.PI)**.72*(.28+1.03*t)/Math.max(1,Math.hypot(dx,dy));
        left.push([p[0]-dy*d,p[1]+dx*d]);right.push([p[0]+dy*d,p[1]-dx*d]);
      }
      facet(left.concat(right.reverse()),color);
    }
    function haze(q,r,color,alpha){
      if(!q||!Number.isFinite(r)||r<=0)return;
      const [x,y]=q,g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'rgba('+color+','+alpha+')');
      g.addColorStop(.47,'rgba('+color+','+alpha*.46+')');
      g.addColorStop(1,'rgba('+color+',0)');
      ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    function cutting(v,u){
      const {p,yaw,size:r,span,sign,last,shape,stage}=v;
      const spin=shape==='spin',stab=shape==='stab',ram=shape==='ram';
      const force=last?1.23:1;
      const end=1-(1-Math.min(1,u*1.81+.14))**2;
      const tail=Math.max(0,(u-.12)/.88)**1.33;
      const scaleAt=at(off(p,yaw,1),1.2),foot=at(off(p,yaw,1),0);
      if(!scaleAt||!foot)return;
      const scale=Math.max(.45,Math.min(1.83,Math.hypot(scaleAt[0]-foot[0],scaleAt[1]-foot[1])/(100*k)));
      function stroke(side,offset,factor){
        const trail=(t,dr=0,dh=0)=>{
          const f=tail+(end-tail)*t;
          if(stab||ram){
            const depth=(.28+.72*f)*(ram?.79:1);
            const h=(ram?.76:.94)-f*(ram?.28:.45);
            return at(off(off(p,yaw,r*depth),yaw+tau/4,offset*(.24+.63*f)+dr),h+dh+offset*.21);
          }
          const a=yaw+side*(2*f-1)*(spin?Math.PI:Math.min(1.56,span));
          const height=spin?.71+.21*sin(a*2+u):id==='time'&&stage===1?.18+f*1.51:
            id==='matter'?.67+.32*cos(f*4+stage*3):.96+side*(.49-f)*.77-.31*sin(f*3.14);
          const radius=r*factor*(.53+.24*sin(f*3.14)+.12*end)+dr;
          return at(off(p,a,radius),height+dh+offset);
        };
        const power=scale*force*(1-.8*u)*(ram?.75:1);
        const blade=curve(spin?46:29,t=>trail(t));
        ctx.globalCompositeOperation='source-over';
        ctx.globalAlpha=(1-u)**1.35;
        ribbon(blade,17*power,'rgba(13,11,28,.34)');
        ctx.globalCompositeOperation='lighter';
        ribbon(blade,30*power,rgb(.105));
        ribbon(blade,13*power,rgb(.34));
        ribbon(blade,6*power,rgb(.8));
        ribbon(blade,2.35*power,'#fff8db');
        for(let j=0;j<5;j++){
          const dir=j%2?-1:1,s=dir*(.048+j*.039);
          const path=curve(17,t=>trail(.06*j+t*(.93-.075*j),s*(.29+.9*sin(t*3.14)),s*.39));
          ribbon(path,power*(j===0?1.85:.88),rgb(.74));
        }
        // Shear fragments skim along the cut, drifting off the trailing edge.
        for(let j=0;j<19;j++){
          const h=(noise(j)-.5)*(.38+u),rr=.15*noise(j+42);
          const t=noise(j+62)*.83+.09;
          const q=trail(t,rr,h),z=trail(t+.025+noise(j+20)*.034,rr,h+.022);
          if(q&&z)line([q,z],.58+1.5*noise(j),j%3?rgb(.92):'#ffffe7',false);
        }
      }
      ctx.save();
      if(ram){stroke(1,.61,1);stroke(1,-.61,1)}
      else if(id==='rush'&&stage===2){stroke(-1,.12,.97);stroke(1,-.09,.96)}
      else if(id==='time'&&stage===2){stroke(sign,0,.99);stroke(-sign,.39,.87)}
      else stroke(sign,0,1);
      ctx.restore();
    }
    function eruption(v,u){
      const {z,yaw,shape}=v,spore=shape==='spore';
      const center=at(z,.16),peak=at(z,1.16);
      if(!center||!peak)return;
      const px=Math.min(204*k,Math.hypot(center[0]-peak[0],center[1]-peak[1]));
      const burst=1-(1-u)**5;
      ctx.save();
      if(!spore){
        for(let j=0;j<11;j++){
          const a=yaw+j*2.399,r=(.75+1.88*noise(j))*burst;
          const cracks=curve(7,t=>at(off(off(z,a,t*r),a+tau*.25,(noise(j+11*t)-.5)*.22*t),.044));
          ctx.globalAlpha=1-u;
          line(cracks,5.3,'#210e18da',false);
          line(cracks,1.7,rgb(1-u),false);
        }
      }
      for(let i=0;i<30;i++){
        const f=noise(i+7),a=yaw+i*2.399,life=Math.min(1,u*(1+f*.72));
        const d=(.29+1.98*noise(i+44))*(1-(1-life)**2);
        const q=at(off(z,a,d),.065+Math.sin(life*Math.PI)*(.14+.91*f));
        if(!q)continue;
        ctx.globalAlpha=(1-life)**.83;
        haze(q,px*(.23+.48*life),spore?ink:'200,122,78',.35);
        const height=4*life*(1-life)*(.42+1.15*f),top=at(off(z,a,d),height+.09);
        if(!top)continue;
        if(spore){dot(top,(2+f*3)*(1-life),'#ecffd6',13);continue}
        const radius=px*(.024+.075*noise(i+67))*(1-life);
        ctx.save();ctx.translate(...top);ctx.rotate(a+life*13);
        facet([[-radius,0],[0,-radius*.63],[radius,.21*radius],[0,radius]],'#3d1c1d');
        facet([[-radius,0],[0,-radius*.63],[radius,.21*radius]],rgb(.78));
        ctx.restore();
      }
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=(1-u)**2;
      haze(center,px*1.51,ink,.79);
      for(let i=0;i<14;i++){
        const a=i*2.4,h=(1.42+noise(i)*1.24)*burst,r=.35+noise(i+7);
        ribbon(curve(9,t=>at(off(z,a,t*r*burst),.054+h*t*(1-.38*t))),px*.06/k,rgb(.7));
      }
      ctx.restore();
    }
    function impact(v,u){
      const {p,sign,seed,yaw,size,first,liquid,last}=v;
      const h=v.height,q=at(p,h),up=at(p,h+.88),front=at(off(p,yaw,.6),h);
      if(!q||!up||!front)return;
      const px=Math.max(22*k,Math.min(165*k,Math.hypot(up[0]-q[0],up[1]-q[1])))*size;
      const hue=liquid?'90,241,255':'223,155,255';
      const dir=Math.atan2(front[1]-q[1],front[0]-q[0]);
      const burst=1-(1-u)**4;
      ctx.save();ctx.translate(...q);ctx.rotate(dir);
      // Darken the contact for two frames so the hot core reads on bright terrain.
      haze([0,0],px*.74,'25,6,31',.88*(1-u)**4);
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=1-u;
      haze([0,0],px*(.19+.68*(1-u)**3),ink,.9);
      const angle=id==='gun'?.06:id==='wall'?-.13:id==='bot'||id==='well'?1.08:sign*.71;
      ctx.rotate(angle);
      if(u<.34){
        const d=px*(.28+.72*burst)*(1-u/.34);
        facet([[-d*.45,0],[-.06*d,-.115*d],[1.61*d,0],[0,.078*d]],'#fffadc');
        facet([[-.072*d,0],[0,-d*.56],[.072*d,0],[0,d*.56]],rgb(.86));
      }
      for(let j=0;j<(first?31:14);j++){
        const f=noise(seed*73+j),g=noise(seed*14+j+2);
        const a=(f-.5)*(last?4:2.11)+(j%5?0:Math.PI)-angle*.68;
        const d=(.22+1.42*g)*burst,drag=.82*u*u;
        const ray=(x,y)=>[px*(x*cos(a)-y*sin(a)+drag*sin(dir+angle)),px*(x*sin(a)+y*cos(a)+drag*cos(dir+angle))];
        const thick=(.005+.015*f)*(liquid?.78:1.24)*(1-u),len=(.058+.35*f)*(1-u)**2;
        facet([ray(d,0),ray(d-len*.74,thick),ray(d-len,0),ray(d-len*.62,-thick)],j%4===0?'#fff7d9':j%2?rgb(.95):'rgba('+hue+',.84)');
      }
      ctx.restore();
    }
    // A linked finisher uses a gold core inside the pilot's individual colour.
    // All ribbons and fracture points are projected from simulation coordinates.
    function finishFx(v,u){
      const {p,z,size:r,yaw:a,type}=v,fade=1-u,burst=1-fade**3;
      const ivory='#fff6d0',gold='#ffca69';
      const point=(q,d,l,h)=>at(off(q,d,l),h);
      const edge=(path,width,colour=ivory)=>{
        ribbon(path,width*3.1,rgb(.18*fade));ribbon(path,width*1.63,rgb(.74*fade));
        ribbon(path,width*.68,colour);
      };
      const jets=(q,n,length,up=1)=>{
        for(let j=0;j<n;j++){
          const d=a+j*2.399+noise(j)*.34,b=length*(.26+.74*noise(j+18)),s=burst*b;
          const h=.23+4*u*fade*(.21+noise(j+61)*up);
          line([point(q,d,Math.max(0,s-b*.21*fade),h+.08),point(q,d,s,h)],(.8+noise(j)*2)*fade,j%3?ivory:gold,false);
        }
      };
      const spiral=(q,dir,radius,h,len,width)=>{
        const path=curve(28,x=>point(q,dir-len*(1-x),radius*(.62+.38*x),h+.31*sin(x*PI)));
        edge(path,width);dot(path.at(-1),width*.62,ivory,12*fade);
      };
      const PI=Math.PI;
      ctx.save();ctx.globalCompositeOperation='lighter';
      if(type==='break'){
        // Give every contact its own direction and a short, coloured hot core.
        // Many simultaneous hits should not add up to one white disc.
        ctx.globalCompositeOperation='source-over';
        const spark=at(p,.76);
        if(spark)haze(spark,24*k*fade,'14,10,28',.83*fade);
        jets(p,9,1.65,.93);
        const hit=at(p,.76);
        haze(hit,25*k,ink,.73*fade**3);
        if(hit){
          const [x,y]=hit,d=23*k*fade**3;
          ctx.translate(x,y);ctx.rotate(.44*sin(a*3.1+p.x));ctx.translate(-x,-y);
          facet([[x-d,y],[x-2*k,y-2*k],[x,y-d*.68],[x+2*k,y-2*k],[x+d,y],[x+2*k,y+2*k],[x,y+d*.68],[x-2*k,y+2*k]],ivory);
        }
      }else if(type==='drive'||type==='wake'){
        for(const side of [-1,1]){
          const l=a+side*PI/2;
          if(type==='drive'){
            const end=off(b.p,l,.42);
            edge(curve(14,t=>at(off(mix(p,end,t),l,.69*sin(PI*t)),1.36-t*.91)),3.7*fade);
          }else{
            line([point(p,l,r*.65,.12),point(z,l,r*.65,.12)],3*fade,gold);
          }
        }
      }else if(type==='crescent'){
        for(const side of [-1,1]){
          const phase=burst*v.spread,tail=u*u*v.spread;
          const path=curve(42,x=>{
            const d=a+side*(tail+x*(phase-tail));
            return point(p,d,r*(.48+.52*burst)*(.86+.14*x),.82+side*(.47-.87*x));
          });
          edge(path,9*fade);
          dot(path.at(-1),3.5*fade,ivory,31*fade);
          for(let j=0;j<13;j++){
            const d=a+side*v.spread*noise(j+7);
            if(Math.abs(d-a)>phase)continue;
            line([point(p,d,r*burst*.71,.59),point(p,d,r*burst,.74)],1.6*fade,ivory,false);
          }
        }
      }else if(type==='lock'){
        const enemy=b.enemies.find(e=>e.weaponKey===v.key);
        const q=at(enemy||p,.76);
        if(q){
          ctx.translate(...q);ctx.rotate(.78*burst);ctx.scale(k,k);
          const d=12+26*fade**3;
          for(let j=0;j<4;j++){
            line([[d-9,-d],[d,-d],[d,-d+9]],1.69,gold,false);
            ctx.rotate(PI*.5);
          }
          dot([0,0],2,ivory,13);
        }
      }else if(type==='rail'||type==='burst'){
        const rail=type==='rail',end=Math.min(1,u*12+.31);
        const path=curve(22,x=>{
          const t=u*u+x*(end-u*u);
          return at(mix(p,z,t),(v.height??1.28)*(1-t)+.59*t);
        });
        line(path,(rail?5.3:2.6)*fade**2,ivory);
        if(rail)for(const side of [-1,1]){
          const helix=curve(52,x=>{
            const turn=x*32-9*u;
            return at(off(mix(p,z,x),a+PI/2,side*.29*sin(turn)),1.28-.69*x+side*.29*cos(turn));
          });
          line(helix,1.55*fade,rgb(.78),false);
        }
        haze(path[1],38*k,ink,.74*fade**4);
      }else if(type==='hook'||type==='bomb'){
        if(type==='hook'){
          for(const side of [-1,1])edge(curve(18,t=>at(off(mix(p,z,t),a+side*PI/2,.51*sin(PI*t)),.76+1.8*t*burst)),3.2*fade);
        }else{
          const top=at(p,4.51),base=at(z,.53+v.h);
          if(top&&base){
            const [x,y]=top;
            line([[x-19*k,y-5*k],top,[x+19*k,y-5*k]],7,'#163443',false);
            dot(top,4,ivory,24);
            line([top,base],5*fade**2,ivory);
            haze(base,78*k,ink,.75*fade);jets(z,24,2.34,2.6);
          }
        }
      }else if(type==='frostfront'){
        ctx.globalCompositeOperation='source-over';
        for(let j=0;j<19;j++){
          const d=a+j*tau/19,rad=r*(.88+.12*noise(j));
          const path=curve(12,x=>point(p,d+.06*sin(19*x+j),(.05+.95*x)*rad*burst,.14+.09*x));
          line(path,2.7*fade,'rgba(7,54,78,.62)',false);
          edge(path,1.65*fade,'#d6ffff');
          haze(path.at(-1),22*k,'159,228,251',.34*fade);
        }
      }else if(type==='ice'||type==='shards'){
        const crack=type==='shards';
        ctx.globalCompositeOperation='source-over';
        const twist=p.x*2.13+p.y*3.8;
        for(let j=0;j<(crack?11:5);j++){
          const d=a+j*2.399+twist,q=off(p,d,crack?burst*(.8+2.2*noise(j)):.48);
          const base=crack?4*u*fade*1.69*noise(j+11):.13;
          const sz=crack?.69*fade:Math.min(1,u*6)*(1.12+.69*noise(j+15));
          const l=point(q,d+PI/2,.21*sz,base),r=point(q,d-PI/2,.21*sz,base);
          const top=point(q,d,.36*sz,base+sz),centre=at(q,base+.19*sz);
          if(l&&r&&top&&centre){
            facet([l,top,centre],'rgba(12,67,121,.83)');
            facet([centre,top,r],'rgba(35,203,225,.71)');
            facet([l,centre,r],'#9ff3ff');
            line([l,top,r],1.04,'#98d8f4',false);
            line([centre,top],1.13,'#efffff',false);
          }
        }
      }else if(type==='gravity'){
        const lift=Math.min(1,4*u)*Math.min(1,Math.max(0,(.83-u)*7));
        const radius=r*(1-.85*burst);
        for(let j=0;j<4;j++)spiral(p,a+j*PI/2+u*6,radius,.24+lift*1.76,j%2?2.32:1.71,4.1);
        const core=at(p,.35+2*lift);
        haze(core,k*76,ink,.63);
        if(core){
          ctx.globalCompositeOperation='source-over';dot(core,18*lift,'#110b21');
          ctx.globalCompositeOperation='lighter';
        }
        for(let j=0;j<30;j++){
          const d=a+j*2.399+u*4,rad=r*(.6+.4*noise(j))*(1-u);
          line([point(p,d,rad,2*lift*noise(j+1)),point(p,d+.11,rad*.94,2*lift*noise(j+1)+.18)],1.65,ivory,false);
        }
      }else if(type==='collapse'){
        jets(p,40,r,2.1);
        for(let j=0;j<10;j++){
          const d=a+j*tau/10;
          edge(curve(13,t=>point(p,d+.09*sin(18*t+j),r*burst*t,.14)),4.7*fade);
          if(j%2===0)line([point(p,d,.6,4.31),at(p,.31)],6.4*fade**5,ivory);
        }
        haze(at(p,.29),140*k,ink,.74*fade**3);
      }else if(type==='vine'||type==='spores'){
        const sap=type==='spores';
        ctx.globalCompositeOperation='source-over';
        if(sap)jets(p,7,1.22,.78);
        const path=curve(22,x=>{
          const t=sap?u*u+x*(burst-u*u):Math.min(1,u*4)*x;
          return at(off(mix(p,z,t),a+PI/2,.43*sin(PI*t)*sin(8*t+u*5)),.69+.8*sin(PI*t));
        });
        ribbon(path,sap?4.8:4.1,'#163e30');
        edge(path,sap?2.6:1.9,'#fffacd');
        if(!sap)for(let i=5;i<=17;i+=6){
          const l=path[i],m=path[i+3];
          if(!l||!m)continue;
          const side=i===11?-1:1,ang=Math.atan2(m[1]-l[1],m[0]-l[0])+side*.85;
          const len=k*(6+6*fade)*Math.min(1,u*7);
          const tip=(t,w)=>[l[0]+len*(t*cos(ang)-w*sin(ang)),l[1]+len*(t*sin(ang)+w*cos(ang))];
          facet([l,tip(.43,.31),tip(1,0),tip(.53,-.34)],'#285232');
          facet([l,tip(.43,.22),tip(1,0)],'#e2ff7e');
          facet([l,tip(.51,-.29),tip(1,0)],'#7eb634');
        }
        dot(path.at(-1),3*fade,'#fdffce',10);
        if(!sap)for(let j=0;j<5;j++){
          dot(point(z,j*2.4+u*4,.48+.36*u,.85+.43*sin(j+u*6)),2.55*fade,ivory,12);
        }
      }else if(type==='shield'){
        const centre=off(b.p,a,1.33),grow=Math.min(1,u*6)*Math.min(1,fade*6);
        for(let j=-2;j<=2;j++)for(let row=-1;row<=1;row++){
          const h=1.2+(.74*row+.36*(j%2))*grow;
          const q=off(centre,a+PI/2,j*.67*grow);
          const hex=curve(6,t=>point(off(q,a,-.095*j*j),a+PI/2,.44*cos(t*tau)*grow,h+.42*sin(t*tau)*grow));
          if(hex.every(Boolean))facet(hex,rgb(.1+.08*cos(j+u*11)));
          line(hex,1.37,ivory,false);
        }
        for(const side of [-1,1])for(let j=0;j<5;j++){
          const q=off(centre,a+PI/2,side*(.76+j*.19));
          line([at(q,.32),point(q,a+PI,1.3+.7*sin(j+u*26),.18)],1.8*grow,gold);
        }
      }else if(type==='clock'){
        const rad=r*Math.min(1,burst*2);
        for(let j=0;j<36;j++){
          const d=a+j*tau/36+burst*.53;
          line([point(p,d,rad-(j%3?.23:.63),.15),point(p,d,rad,.15)],j%3?1:2.9,j%3?rgb(.8):gold,false);
        }
        for(const side of [-1,1])spiral(p,a+side*PI/2+burst*4,rad,.15,1.71,2.44);
      }
      ctx.restore();
    }
    // The last weapon in a link determines the silhouette at contact.
    // A dark bevel keeps the coloured edge visible against brine and quartz.
    const sat=x=>Math.max(0,Math.min(1,x));
    function edgeLight(path,size,tone,core='#fff8d7'){
      if(size<=0||path.some(p=>!p))return;
      ribbon(path,size*1.72,'rgba(6,13,32,.28)');
      ctx.save();
      const alpha=ctx.globalAlpha;
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=alpha*.13;
      ribbon(path,size*3.4,tone);
      ctx.globalAlpha=alpha*.26;
      ribbon(path,size*1.65,tone);
      ctx.restore();
      ribbon(path,size*.86,tone);
      ribbon(path,size*.31,core);
    }
    function contactMark(v,u){
      const {m,z,p,yaw}=v;
      const a=at(z,.8),src=at(p,1.15);
      if(!a||!src)return;
      const d=at(off(z,yaw,1),.8);
      if(!d)return;
      const axis=Math.atan2(d[1]-a[1],d[0]-a[0]);
      const unit=Math.max(.72*k,Math.min(1.6*k,Math.hypot(d[0]-a[0],d[1]-a[1])/31));
      const reach=1-(1-u)**4,fade=1-u*u;
      const tone=m?'#ffad46':'#4af3ff';
      const polar=(x,y)=>[a[0]+unit*(x*cos(axis)-y*sin(axis)),a[1]+unit*(x*sin(axis)+y*cos(axis))];
      ctx.save();ctx.globalCompositeOperation='source-over';
      haze(a,68*unit,'10,9,30',.8*fade);
      if(m){
        // Two blades close across the impact, one beating the other.
        for(const sign of [-1,1]){
          const t=sat(u*1.36-(sign+1)*.1);
          if(!t||t>=1)continue;
          const blade=curve(24,x=>{
            const s=t*t*.98+(1-(1-t)**4-t*t*.98)*x;
            return polar((s-.5)*124+19*sin(s*Math.PI),sign*(s-.5)*147);
          });
          edgeLight(blade,10*(1-t*t),tone);
          dot(blade.at(-1),2.8*fade,'#ffedbd',15*fade);
        }
      }else{
        // A split jet leaves the actual impact along the firing direction.
        for(const sign of [-1,1]){
          const rail=curve(14,x=>{
            const f=u*u+(reach-u*u)*x;
            return polar(105*f-28,sign*(4+32*f*f));
          });
          edgeLight(rail,6.6*fade,tone);
          line([src,polar(0,sign*5)],1.6*fade,tone,false);
        }
        edgeLight(curve(7,x=>polar(-21+132*(x*reach+(1-x)*u),0)),4.6*fade,'#a9faff');
      }
      for(let j=0;j<12;j++){
        const dir=m?j*2.399:(noise(j)-.5)*1.6;
        const r=reach*(22+58*noise(j+70));
        const along=t=>polar(cos(dir)*t,sin(dir)*t+15*u*u);
        line([along(r*(.55+.45*u)),along(r)],(1+noise(j)*2)*fade,j%3?tone:'#fffbda',false);
      }
      ctx.globalCompositeOperation='lighter';
      haze(a,48*unit,ink,.86*(1-u)**3);
      dot(a,6*fade**4,'#fff',12*fade);
      ctx.restore();
    }
    // Q keeps the actual cast position, direction, and phase clock. No
    // independent timer: interruptions and pauses affect the entire image.
    function signature(f,t){
      const {from,focus,yaw}=f,side=yaw+tau/4;
      const lift=sat(t*6),tail=sat((f.len-t)*3.4),grow=1-(1-lift)**3;
      const centre=['rush','wall'].includes(id)?b.p:['gun','matter'].includes(id)?from:focus;
      const origin=at(centre,.85);
      if(!origin)return;
      const gold='#ffcc62',pearl='#fff6ce',tone=rgb(.96);
      const rim=(path,w,c=tone)=>edgeLight(path,w,c,pearl);
      const world=(p,x,y,h)=>at(off(off(p,yaw,x),side,y),h);
      const spark=(q,r)=>{if(q){haze(q,r*k,ink,.66);dot(q,2.3,pearl,9)}};
      ctx.save();ctx.globalCompositeOperation='source-over';
      ctx.globalAlpha=tail;
      // A localized light well, confined to the cast. Keep distant attack
      // telegraphs and the edges of the screen at normal brightness.
      haze(origin,208*k,'10,12,34',.37*grow);
      ctx.save();ctx.globalCompositeOperation='lighter';
      for(let i=0;i<28;i++){
        const a=noise(i+30)*tau,life=(noise(i+17)+t*1.26)%1;
        const r=(.6+noise(i+1)*3.8)*grow;
        const point=u=>at(off(centre,a+.16*u,r*(.78+.28*u)),u*(1.25+noise(i+5)*2.7));
        ctx.globalAlpha=tail*grow*sin(life*Math.PI)**2;
        line([point(life),point(life+.055)],1.25,i%3?tone:gold,false);
      }
      ctx.restore();
      if(id==='rush'){
        // Dash ribbons stay pinned to the travelled path. Each swing cuts
        // a separate curved plane, then the trails burn away from the rear.
        for(let i=0;i<2;i++){
          const u=sat((t-(i?.43:.07))/.57);
          if(!u||u>=1)continue;
          const sign=i?-1:1;
          const path=curve(38,x=>{
            const phase=u*u+(1-(1-u)**4-u*u)*x;
            return world(b.p,-2.3+4.3*sin(phase*Math.PI),sign*(phase-.5)*7.1,.28+1.9*phase);
          });
          rim(path,13*(1-u*u),'#ff702d');spark(path.at(-1),28);
        }
        for(const sgn of [-1,1]){
          const wake=curve(30,x=>{
            const p=mix(from,b.p,x+(1-x)*sat((t-.68)*2));
            return at(off(p,side,sgn*(.42+.54*sin(x*3.14))),.62+.18*cos(x*tau));
          });
          rim(wake,3.2,gold);
        }
      }else if(id==='gun'){
        // Converging sights on the real lock points, then a long rail pulse.
        for(const [i,q] of (f.locks||[]).entries()){
          const a=at(q,.8),left=.31+i*.223-t;
          if(!a||left<0)continue;
          const r=k*(15+22*sat(left*2)**2);
          for(let j=0;j<4;j++){
            const ang=j*tau/4+left;
            const tick=(l,v)=>[a[0]+r*(l*cos(ang)-v*sin(ang)),a[1]+r*(l*sin(ang)+v*cos(ang))];
            facet([tick(.68,0),tick(1.34,-.18),tick(1.15,0),tick(1.34,.18)],gold);
          }
        }
        for(const shot of w.fx)if(shot.type==='rail'){
          const u=sat((now-shot.time)/shot.life);
          const trace=(s)=>curve(24,x=>{
            const m=x*sat(u*9+.16)+(1-x)*u*u;
            return at(off(mix(shot.p,shot.z,m),shot.yaw+tau/4,s*.43*sin(m*Math.PI)),1.32-.7*m);
          });
          rim(trace(0),12*(1-u*u),gold);
          for(const s of [-1,1])rim(trace(s),3.1*(1-u),'#ff7855');
          // The pressure cones follow the clipped beam, including shots
          // that stop short against cover.
          for(let j=0;j<3;j++){
            const q=mix(shot.p,shot.z,(.09+j*.23)*sat(u*9+.16));
            const ring=curve(25,x=>at(off(q,shot.yaw+tau/4,cos(x*tau)*(.62+u)),1.23-.17*j+sin(x*tau)*(.62+u)));
            rim(ring,2.8*(1-u),gold);
          }
        }
      }else if(id==='bot'){
        // Four overhead emitters descend and fire in bombardment order.
        for(let i=0;i<4;i++){
          const a=yaw+i*1.57,dt=t-.57-i*.158;
          const source=off(focus,a,3.25*grow);
          const h=4.51+1.7*(1-grow),top=at(source,h);
          if(!top||dt>.25)continue;
          for(const s of [-1,1]){
            const blade=curve(12,x=>at(off(source,a+tau/4,x*1.1*s),h+.38*x-.25*sin(Math.PI*x)));
            rim(blade,7.5,'#39dbff');
          }
          spark(top,26);
          const impact=w.fx.find(v=>v.type==='bomb'&&Math.abs(v.time-(f.start+.57+i*.158))<.06);
          if(impact)rim(curve(12,x=>at(mix(impact.p,impact.z,x),4.51+(impact.h-3.98)*x)),10*sat(1-dt*4),gold);
          else if(dt<0)line([top,at(focus,.8+1.8*sat(t*2))],1.4,'#b3faff',false);
        }
      }else if(id==='matter'){
        // Branched rime advances with the freeze front, then fractures.
        const r=6.25*(1+.05*f.level)*sat(t/.47),shatter=sat((t-.78)/.42);
        for(let i=0;i<6;i++){
          const a=yaw+i*tau/6;
          const frost=(x,y)=>at(off(off(from,a,r*x),a+tau/4,r*y),.13+shatter*(1.1+sin(7*x+i)));
          rim(curve(15,x=>frost(.11+.89*x,0)),5*(1-shatter),'#59dcff');
          for(const s of [-1,1])for(let j=0;j<2;j++){
            const start=.37+j*.27;
            rim(curve(8,x=>frost(start+x*.19,s*x*.17)),3.3*(1-shatter),'#76d7ff');
          }
          spark(frost(1,0),19);
        }
      }else if(id==='well'){
        // A tilted accretion disc shrinks into the lifted mass, then ejects
        // two jets at the exact collapse beat.
        const c=at(focus,.43+1.93*sat(t/.45)*(1-sat((t-.66)/.18)));
        if(c){
          const R=k*grow*(1-sat((t-.73)/.12));
          const orbit=(a,r)=>[c[0]+R*r*(cos(a)+.12*sin(a)),c[1]+R*r*(.29*sin(a)-.26*cos(a))];
          if(R>0){
            haze(c,110*R,'40,9,72',.98);
            for(let j=0;j<5;j++){
              const a=t*(6+j*.51)+2.4*j;
              rim(curve(38,x=>orbit(a+x*4.1,102-13*j-24*x)),5.5,j%2?gold:'#bc77ff');
            }
            dot(c,23*R/k,'#110823');
            rim(curve(24,x=>orbit(tau*x*.5,69-16*x)),6,'#f2b5ff');
          }
          const j=sat((t-.84)/.48);
          if(j>0)for(const s of [-1,1])
            rim(curve(18,x=>[c[0]+s*x*193*k*sat(j*6),c[1]-s*x*52*k*sat(j*6)]),13*(1-j),gold);
        }
      }else if(id==='life'){
        // Petals unfold along the chain of living targets and drain back.
        const drain=sat((t-.78)/.48);
        for(let i=0;i<7;i++){
          const a=yaw+i*tau/7+t*.46,r=(2.35+1.2*noise(i))*sat((t-i*.037)*3)*(1-drain);
          if(r<.02)continue;
          const petal=s=>curve(16,x=>at(off(focus,a+s*.29*sin(x*Math.PI),r*x),.36+x*x*(1.6+.8*noise(i+4))));
          const l=petal(-1),z=petal(1);
          if(l.every(Boolean)&&z.every(Boolean))facet(l.concat(z.slice().reverse()),'rgba(14,70,43,.53)');
          rim(l,3.6,'#86ef53');rim(z,2.3,gold);spark(l.at(-1),15);
        }
        if(drain>0)for(const node of (f.nodes||[]).slice(1,10)){
          const path=curve(13,x=>{
            const u=drain*drain+(Math.sqrt(drain)-drain*drain)*x;
            return at(mix(node,b.p,u),.78+1.66*sin(u*Math.PI));
          });
          rim(path,3.8,'#95ff4e');spark(path.at(-1),13);
        }
      }else if(id==='wall'){
        // A folded armoured prow travels with the shield. Trails describe
        // the lane already crossed, rather than a second damage radius.
        for(const s of [-1,1]){
          for(let i=0;i<3;i++){
            const wing=curve(21,x=>world(b.p,1.66-1.17*x*x,s*x*2.64*grow,.24+i*.91+.46*x));
            rim(wing,i===1?4.2:6.5,i===1?gold:tone);
          }
          for(let j=0;j<4;j++){
            const x=j/4,u=x+.21;
            const plate=[world(b.p,1.66-x*x,s*x*2.64*grow,.24+.46*x),world(b.p,1.66-u*u,s*u*2.64*grow,.24+.46*u),
              world(b.p,1.66-u*u,s*u*2.64*grow,2.06+.46*u),world(b.p,1.66-x*x,s*x*2.64*grow,2.06+.46*x)];
            if(plate.every(Boolean))facet(plate,'rgba(16,50,74,.39)');
            line(plate.slice(1,3),1.7,pearl,false);
          }
          rim(curve(22,x=>at(off(mix(from,b.p,x),side,2.2*s),.22)),4.1,gold);
        }
      }else if(id==='time'){
        const radius=(f.clockRadius||0)*grow;
        for(let j=0;j<12;j++){
          const a=yaw+j*tau/12,drift=sat((t-.81)*2.4);
          const tick=(u,d)=>at(off(focus,a+d+drift*.38,radius*u),.18+drift*noise(j)*2);
          const shard=[tick(.79,0),tick(.95,-.043),tick(1.03,0),tick(.95,.043)];
          if(shard.every(Boolean))facet(shard,j%3?tone:gold);
          rim(curve(9,x=>tick(1,(x-.5)*.43)),2.6,j%3?tone:gold);
        }
        for(const s of [-1,1]){
          const a=yaw+s*(.5+Math.min(.58,t)*5.1-2.7*sat((t-.81)/.24));
          rim(curve(20,x=>at(off(focus,a,x*radius*(s===1?.95:.67)),.36)),6,s===1?gold:tone);
        }
      }
      ctx.restore();
    }
    function finishCue(){
      const f=w.finish,ready=PersonalArms.finishReady(b);
      if(!ready&&!f)return;
      const dt=f?now-f.start:0;
      const h=(b.g.jump||0)+(b.g.deckLift||0);
      const root=at(b.p,h+.08);
      if(!root)return;
      ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='lighter';
      if(f){
        const ratio=Math.max(0,1-dt/f.len);
        for(const d of [-1,1]){
          const a=b.g.facing+d*1.58;
          ribbon(curve(14,x=>at(off(b.p,a+d*(x-.5)*1.38,1.24),h+.13)),4*ratio+1,'#ffe59a');
        }
      }
      if(dt<.2&&!b.g.first)readyAura(h,dt);
      ctx.restore();
    }
    function readyAura(h,dt){
      const caster=at(b.p,h+.95);
      if(!caster)return;
      const drag=at({x:b.p.x-(b.g.vx||0)*.044,y:b.p.y-(b.g.vy||0)*.044},h+.95)||caster;
      const used=w.finish;
      const age=Math.max(0,4-(used?used.remaining:w.readyUntil-now));
      const clock=age+Math.max(0,age-3)*1.3;
      const pulse=.5-.5*cos(clock*tau*1.25);
      const flash=Math.exp(-age*6),release=dt/.2,fade=1-release;
      // Size from two projected axes, independent of resolution or lens.
      const radius=Math.max(...[0,tau/4].map(a=>{
        const q=at(off(b.p,a,1),h+.95);
        return q?Math.hypot(q[0]-caster[0],q[1]-caster[1]):0;
      }));
      if(radius<2)return;
      // Scale negative space, not bloom, at the normal high combat camera.
      const compact=Math.min(1,Math.max(0,(82-radius/k)/42));
      const unit=Math.max(.76*k,Math.min(2*k,radius*.016));
      const gain=fade*Math.min(1,(4-age)*14);
      const gold='255,174,47',pearl='#fff4bd';
      const flare=(p,size)=>{
        const [x,y]=p;
        haze(p,size*2.1,gold,.47);
        for(const s of [1,-1]){
          const a=s>0?.36:1.93,c=cos(a),v=sin(a),r=size*(s>0?1.2:.73);
          facet([[x-r*c,y-r*v],[x+v*unit,y-c*unit],[x+r*c,y+r*v],[x-v*unit,y+c*unit]],pearl);
        }
        dot(p,1.64*unit/k,'white');
      };
      // The same readiness clock drives eight distinct silhouettes. Keep the
      // core clear so the suit lighting and the weapon grip remain readable.
      const R=radius*(1+compact*.24+.12*flash-.66*release),t=clock,white='#fff9ec';
      const point=(x,y)=>[caster[0]+R*x,caster[1]+R*y];
      const polar=(a,r,z=1)=>point(cos(a)*r,sin(a)*r*z);
      const stroke=(path,size=1,strength=1,core=white)=>{
        ctx.globalAlpha=gain*strength;
        const n=size*unit/k;
        if(size>1&&compact>0){
          ctx.globalCompositeOperation='source-over';
          ribbon(path,n*2.8+1.2,'rgba(10,13,33,'+(.74*compact)+')');
          ctx.globalCompositeOperation='lighter';
        }
        ribbon(path,n*5,rgb(.09));ribbon(path,n*2.25,rgb(.56));ribbon(path,n,core);
      };
      const poly=(path,fill,alpha=1)=>{
        ctx.globalAlpha=gain*alpha;
        ctx.globalCompositeOperation='source-over';
        if(compact>0)line([...path,path[0]],3.9,'rgba(7,14,30,'+(.85*compact)+')',false);
        facet(path,fill);
        ctx.globalCompositeOperation='lighter';
        line([...path,path[0]],1.08*unit/k,white,false);
      };
      const spark=(q,s=1,a=1)=>{
        ctx.globalAlpha=gain*a;
        haze(q,unit*11*s,ink,.48);
        dot(q,s*unit/k*1.68,white);
      };
      // Fine motes moving off the shell follow the release of the stored energy.
      for(let i=0;i<14;i++){
        const u=(clock*(.63+.28*noise(i))+noise(i+17))%1,d=(i%2?1:-1);
        const spread=.38+noise(i+71)*.33;
        const p=point(d*(spread+.13*sin(t*4+i)),.76-1.64*u);
        const q=point(d*(spread+.13*sin(t*4+i))-.02*d,.76-1.64*u+.09);
        ctx.globalAlpha=gain*sin(u*Math.PI)*.78;
        line([p,q],1.06,white,false);
        if(!(i%3))haze(p,5*unit,ink,.6);
      }
      if(id==='rush'){
        // Two scissor cuts. Their opposing wakes bend with lateral motion.
        for(const d of [-1,1]){
          const phase=(t*1.55+(d>0?.5:0))%1;
          const cut=(x,l=0)=>{
            const u=2*x-1;
            return [caster[0]+R*d*(u*1.09+.34*sin(x*Math.PI)+l)+(drag[0]-caster[0])*(1-x),
              caster[1]+R*(-.13-u*.86+.24*(phase-.5))+(drag[1]-caster[1])*(1-x)];
          };
          stroke(curve(22,u=>cut(u)),1.3,.51,'#ffbe54');
          const head=Math.min(1,phase*1.32);
          for(let i=0;i<3;i++){
            const path=curve(17,x=>cut(head-Math.min(.59,head)*(1-x),i*.087));
            stroke(path,i?.8:2.23,(1-phase**3)*(i?.54:.87));
          }
          flare(cut(head),unit*11*(1-phase**3));
          for(let j=0;j<10;j++){
            const u=(noise(j+33*d)+t*1.7)%1;
            const p=cut(u,.21+.21*noise(j));
            ctx.globalAlpha=gain*sin(u*Math.PI);
            line([[p[0]-d*R*.15,p[1]+R*.13],p],1.38,'#ffb041',false);
          }
        }
      }else if(id==='gun'){
        // Four marks converge and latch in the order the railgun will fire.
        for(let j=0;j<4;j++){
          const a=tau*(j+.5)/4,phase=(t*.83+j*.25)%1;
          const lock=Math.min(1,phase*2.4);
          const r=.72+.31*(1-lock)**2+.29*phase**7;
          const x=Math.sign(cos(a)),y=Math.sign(sin(a));
          const q=(u,v)=>point(x*(r+u),y*(r+v));
          const mark=[q(-.37,0),q(-.09,0),q(0,-.09),q(0,-.37)];
          ctx.globalAlpha=gain;
          ctx.globalCompositeOperation='source-over';
          line(mark,5,'#49281c',false);ctx.globalCompositeOperation='lighter';
          stroke(mark,1.38,.86);
          line(mark,1.4,pearl,false);
          line([q(-.18,-.08),q(-.08,-.08),q(-.08,-.18)],1.1,white,false);
          spark(q(-.046,-.046),.9+1.28*sin(phase*Math.PI)**6);
          stroke(curve(12,u=>polar(a-.39+u*.78,r+.15)),1.13,.66);
        }
        const scan=.69*sin(t*5.2);
        stroke([point(-1,scan),point(-.45,scan),point(.45,scan),point(1,scan)],.82,.88,'#ffc542');
        for(const d of [-1,1])spark(point(d*.93,scan));
      }else if(id==='bot'){
        // A formation of three hovering emitters sweeps three tractor cones.
        for(let j=0;j<3;j++){
          const a=t*2.47+j*tau/3,x=1.08*cos(a),y=-.97+.34*sin(a)+.067*sin(t*8+j);
          const q=(u,v)=>point(x+u,y+v),p=q(0,0);
          const down=1.52+.24*sin(a),s=.2+.058*cos(t*6+j);
          ctx.globalAlpha=gain*(.68+.27*sin(a));
          facet([p,q(-s,down),q(s,down)],rgb(.19));
          for(const d of [-1,1]){
            stroke([q(d*.06,.04),q(d*.08,down*.5),q(d*s,down)],.85,.69);
            poly([q(d*.055,0),q(d*.22,-.09),q(d*.17,.055),q(d*.065,.075)],'#136589');
          }
          const ky=down*(1-(t*1.64+j/3)%1);
          stroke(curve(8,u=>q((u-.5)*.43,ky+.063*sin(Math.PI*u))),1.32);
          spark(p,1.72);
          stroke(curve(16,u=>point(1.08*cos(a-u*1.01),-.97+.34*sin(a-u*1.01))),1.27,.68);
        }
      }else if(id==='matter'){
        // Faceted frozen needles grow outwards, then fracture independently.
        for(let j=0;j<12;j++){
          const a=j*tau/12+t*.24,r=.69+.037*sin(t*4+j);
          const life=(t*.86+noise(j+1))%1;
          const size=(j%2?.3:.57)*(.46+.54*sin(life*Math.PI));
          const v=(l,d)=>point(cos(a)*(r+l)-sin(a)*d,sin(a)*(r+l)+cos(a)*d);
          const base=v(0,0),tip=v(size,0),knee=v(.23*size,0);
          for(const d of [-1,1]){
            const side=v(.32*size,d*size*.23);
            poly([base,side,tip,knee],d>0?'#165774':'#65ceea',.92);
            if(!(j%2))stroke([side,v(size*.61,d*.14),v(size*.67,d*.21)],.8,.96);
          }
          spark(tip,.93);
          const chip=v(size+life*.28,.07*sin(6*life));
          spark(chip,1.47*(1-life));
        }
      }else if(id==='well'){
        // An inclined accretion disk: matter accelerates towards the core.
        const orbit=(a,r,y=0)=>point(cos(a)*r,sin(a)*r*.46-.31*r*cos(a)+y);
        for(let j=0;j<3;j++){
          const a=t*2.9+tau*j/3;
          stroke(curve(38,u=>orbit(a+u*3.25,1.55-u*.8)),1.83,.74);
          stroke(curve(38,u=>orbit(a+u*3.25,1.46-u*.8,.03)),.75,.59);
        }
        for(let j=0;j<21;j++){
          const u=(noise(j)+.61*t)%1,a=noise(j+37)*tau+u*u*5;
          const trail=curve(8,x=>orbit(a-.47*(1-x),1.61-1.17*u+.083*(1-x),.54*(1-u)*sin(j)));
          stroke(trail,1.15,.74*sin(Math.PI*u));
          spark(trail.at(-1),1.2,sin(Math.PI*u));
        }
      }else if(id==='life'){
        // Branches follow the same wave of growth, from roots to buds.
        for(const d of [-1,1]){
          const stem=(u,v=0)=>point(d*(.21+.58*sin(Math.PI*u*.78)+.125*sin(u*7-t*2.6)+v),.91-u*1.81);
          stroke(curve(28,u=>stem(u)),1.6,.95,'#e8ffad');
          for(let j=0;j<6;j++){
            const side=j%2?-1:1,u=.17+.144*j;
            const phase=(t*.87+1-u+.07*d)%1;
            const size=(.21+.19*sin(phase*Math.PI))*(side<0?.65:1);
            const mid=stem(u+size*.22,side*size*.38),tip=stem(u+size*.65,side*size);
            const leaf=[stem(u),stem(u+size*.33,side*size*.18),tip,stem(u+size*.09,side*size*.64)];
            poly(leaf,side>0?'#629b23':'#1b6142',.9);
            stroke([leaf[0],mid,tip],1.05);
            spark(tip,1.06*sin(phase*Math.PI));
          }
          const u=(t*.86)%1;
          spark(stem(u),2.1);
          for(let j=0;j<9;j++){
            const v=(noise(j+44)+.48*t)%1;
            spark(stem(v,.34+.15*sin(j+v*6)),.72+noise(j),sin(v*Math.PI));
          }
        }
      }else if(id==='wall'){
        // Armoured cells interlock in staggered rows. Keep a gap between
        // panels so this charge is distinct from the solid active barrier.
        for(const d of [-1,1])for(let j=0;j<5;j++){
          const phase=(t*.96+1-j*.13)%1;
          const hit=Math.exp(-phase*6);
          const size=(j%2?.253:.31)*(.91+.14*hit);
          const x=d*((j%2?1.065:.61)+.16*hit),y=.62-j*.295-.11*hit;
          const cell=s=>curve(6,u=>point(x+s*cos(tau*u),y+s*sin(tau*u))).slice(0,6);
          poly(cell(size),'#522b1a',.84);
          const inset=cell(size*.77);
          ctx.globalAlpha=gain*(.45+.54*hit);
          line([...inset,inset[0]],1.52,'#ffbd47',false);
          const plate=cell(size*.61);
          facet([plate[3],plate[4],plate[5],plate[0]],'rgba(255,223,152,.51)');
          stroke([plate[2],plate[3],plate[4]],1.64,.74);
          if(hit>.1)spark(point(x,y),2,hit);
        }
      }else if(id==='time'){
        // Two delayed pilot silhouettes are drawn from the actual suit layer.
        // The clock runs backwards in discrete sixths of a second.
        const step=t*6,turn=(Math.floor(step)+Math.min(1,step%1*4)**.5)*tau/36;
        for(let j=0;j<36;j++){
          const a=j*tau/36-turn;
          const q=polar(a,1.16);
          ctx.globalAlpha=gain*(j%3?.55:1);
          line([polar(a,j%3?1.07:.955),q],j%3?1:2.2,j%3?rgb(.98):pearl,false);
          if(j%9===0)spark(q,1.37);
        }
        for(const d of [-1,1]){
          const a=-turn*2+(d>0?Math.PI:0);
          stroke(curve(19,u=>polar(a+u*1.46,1.22)),1.32);
          stroke(curve(14,u=>polar(a+.04*u,.38+.76*u)),1.78,.83);
        }
      }
      // Follow the grip in pilot space, including left-hand dual wield.
      const hands=Surveyor.mount(b.g,b.kit);
      const y=b.kit.fx?.yaw??b.g.facing;
      ctx.globalAlpha=gain;
      for(const joint of [hands.at,hands.other]){
        if(!joint)continue;
        const [f,r,z]=joint(0,0,0);
        const p=off(off(b.p,y,f),y+tau/4,r);
        const q=at(p,h+z+PlanetSurface.height(b.p.x,b.p.y)-PlanetSurface.height(p.x,p.y));
        if(!q)continue;
        haze(q,unit*13,ink,.21+.13*pulse);
        flare(q,unit*(4+5*pulse+6*flash));
      }
    }
    function linked(v,u){
      const {p,z,yaw:a,kind,m,id:style}=v;
      const f=1-(1-u)**3,fade=1-u;
      const arc=(r,start,end,h,width,col='#fff8dc')=>line(curve(21,t=>
        at(off(z,start+(end-start)*t,r),h+.17*sin(t*Math.PI))),width*fade,col);
      const stroke=(src,dst,h0,h1,w=2,colour='#fff6d3')=>line(curve(10,i=>{
        const t=u*u+(f-u*u)*i;
        return at(mix(src,dst,t),h0+(h1-h0)*t);
      }),w*fade,colour);
      ctx.save();ctx.globalCompositeOperation='lighter';
      if(kind==='lunge'||kind==='echoEdge'){
        for(const sign of [-1,1])for(let j=0;j<3;j++){
          const r=a+sign*Math.PI/2;
          stroke(off(p,r,.39+j*.13),off(z,r,.32),.25+j*.38,.64+j*.25,j===1?3:1.34);
        }
      }else if(kind==='intercept'){
        stroke(p,z,3.35,.64+v.h,4);
        dot(at(p,3.35),4*fade,'#fff',24);
      }else if(kind==='break'||kind==='crash'||kind==='deflect'){
        const shield=kind==='deflect',c=shield?'#b8fffe':'#ffe19c';
        if(shield)for(const sign of [-1,1])arc(1.21+f*.89,a,a+sign*1.19*f,.84,4,c);
        for(let j=0;j<16;j++){
          const dir=a+(shield?sin(j*2.71)*1.34:j*2.4),radius=(.65+1.43*(j%7)/7)*f;
          const h=(shield?.85:.33)+(.82+sin(j)*.6)*4*u*fade;
          line([at(off(z,dir,radius*.77),h*.92),at(off(z,dir,radius),h)],1.9*fade,c);
        }
        haze(at(z,.83),65*k*fade,'255,198,93',.85*fade);
      }else if(style==='rush'){
        for(const side of [-1,1]){
          if(m)stroke(off(z,a+side*1.57,2.1),off(z,a-side*1.57,2.1),.12,1.96,5);
          else for(let i=1;i<4;i++)stroke(p,off(z,a+side*1.57,i*.79),1.36,.51,2);
        }
      }else if(style==='wall'){
        if(m){
          for(let j=0;j<3;j++){
            const q=off(z,a,2.82*f-j*.37);
            line(curve(26,t=>{
              const side=(t-.5)*(2.2+f*2.4);
              return at(off(off(q,a,-.26*side*side),a+1.57,side),.22+.77*sin(t*Math.PI)-.13*j);
            }),fade*(j?.97:3.25),'#fff2bd');
          }
          for(let i=0;i<16;i++){
            const dir=a+.95*sin(i*3.73);
            const d=f*(1.83+.82*cos(i*2.48));
            line([at(off(z,dir,d),.45+fade*.4),at(off(z,dir,d+fade*.63),.24)],fade*1.9);
          }
        }else for(const q of v.arms.slice(0,5))stroke(p,q,1.21,.6,3);
      }else if(style==='gun'){
        for(let j=0;j<4;j++){
          const d=a+j*1.57;
          stroke(off(z,d,1.62),z,.85,.85,2.7);
        }
        stroke(p,z,1.4,.83,3.5);
      }else if(style==='well'){
        for(let j=0;j<3;j++)arc(3.1*(1-f)+.42,j*2.09+u*5,j*2.09+1.74+u*5,.2+j*.28,3.1);
        if(m)stroke(z,z,3.8,.2,6);
      }else if(style==='bot'){
        for(const side of [-1,1]){
          const r=a+side*1.57;
          stroke(off(z,r,.44),off(m?p:z,r,.29),.59,m?1.11:2.24,3.7);
        }
      }else if(style==='matter'){
        for(const q of v.arms.slice(0,9))for(let j=0;j<4;j++){
          const d=j*1.57+a;
          const tip=off(q,d,.47+f*(m?1.21:.19));
          line([at(off(q,d+.52,.38),.13),at(tip,(1.13+.28*j)*f),at(off(q,d-.52,.38),.13)],2.15*fade,'#d5fffe');
        }
      }else if(style==='life'){
        for(const q of (m?[p]:v.arms.slice(0,7))){
          const vine=curve(16,t=>at(off(mix(z,q,t),a+1.57,.33*sin(Math.PI*t)*sin(t*7+u*6)),.77+.49*sin(t*3.14)));
          line(vine,1.78*fade);dot(vine[Math.round(16*f)],3,'#efffbc',12);
        }
      }else if(style==='time'){
        for(let j=0;j<3;j++){
          const q=mix(p,z,.34*j+.2*u);
          stroke(off(q,a-1.4,1.47),off(q,a+1.4,1.47),.23,1.82,3.6);
        }
      }
      ctx.restore();
    }
    // Stagger is a posture change on the actual enemy. Keep the poise
    // segments close to its body so the ground warnings remain readable.
    for(const e of b.enemies){
      if(e.chief&&s.personal){
        const q=at(e,e.chief.final?2.88:2.27);
        if(q){
          const n=PersonalArms.balance(e);
          for(let i=0;i<n;i++){
            const x=q[0]+(i-n*.5)*15*k,y=q[1];
            line([[x,y],[x+12*k,y]],6,'#091729',false);
            line([[x,y],[x+12*k,y]],3,e.resistUntil>now?'#718091':i<(e.strain||0)?'#ffc177':'#b7d3e4',false);
          }
        }
      }
      if(!(e.staggerEnd>now)||e.small)continue;
      const h=1.67+(e.throwZ||0);
      for(let j=0;j<3;j++)dot(at(off(e,now*7+2.09*j,.49),h),2.4,'#ffdb87',6);
    }
    let muzzle;
    const port=()=>{
      if(!muzzle){
        const [f,r,h]=Surveyor.muzzle(b.g,b.kit),yaw=b.g.facing;
        const p=off(off(b.p,yaw,f),yaw+tau/4,r);
        // The hand is in pilot space, while pt measures height above the
        // ground under each point. Compensate for the bank slope at the muzzle.
        const ground=PlanetSurface.height;
        muzzle=at(p,h+(b.g.jump||0)+(b.g.deckLift||0)+ground(b.p.x,b.p.y)-ground(p.x,p.y));
      }
      return muzzle;
    };
    function evolved(v,u){
      const {form,p,z,yaw,size:r,rank}=v;
      const age=now-v.time,t=Math.min(1,age/v.travel);
      const rim=rank>=3?'#ffdc93':'#dcfaff',hot='#fff9ee';
      ctx.save();
      ctx.globalAlpha=Math.min(1,(v.life-age)/.21);
      const head=mix(p,z,t),side=yaw+tau/4;
      if(v.circle){
        const impact=form==='crush'||form==='collapse';
        const center=at(p,.19);
        if(center){
          if(form==='orbit'||form==='collapse'){
            const radius=at(off(p,0,.51),.19);
            if(radius){
              const scale=Math.hypot(radius[0]-center[0],radius[1]-center[1]);
              const reach=Math.max(k*7,scale*(form==='orbit'?.95:1.65));
              const g=ctx.createRadialGradient(...center,0,...center,reach);
              g.addColorStop(0,'#08051d');g.addColorStop(.26,'#171231');
              g.addColorStop(.33,rim);g.addColorStop(.46,rgb(.83));g.addColorStop(1,rgb(0));
              ctx.fillStyle=g;ctx.fillRect(center[0]-reach,center[1]-reach,reach*2,reach*2);
            }
            for(let j=0;j<3;j++){
              const spiral=v=>at(off(p,tau*(j/3+v*.57+age*.84),r*(.15+.84*v)*(.5+.5*t)),.24+.27*(1-v));
              line(curve(21,spiral),1.1,rim);dot(spiral(1-u),2.6,hot,11);
            }
          }
          if(impact){
            for(let i=0;i<12;i++){
              const a=tau*i/12+.09*sin(i*27),len=r*t*(.68+.31*sin(i*7.1)**2);
              const tip=off(p,a,len);
              line([at(off(p,a,.22),.13),at(off(p,a+.14,len*.55),.21),at(tip,.13)],1.6,rim);
              dot(at(tip,.24+sin(u*3.14)*(.36+i%4*.22)),1.6,hot,8);
            }
            line([at(p,.08),at(p,2.9*(1-u)+.1)],3.5,rim);
          }
          if(form!=='orbit'){
            for(let j=0;j<6;j++)line(curve(10,f=>{
              const a=(j+f*.89)*tau/6+age;
              return at(off(p,a,r*t*(form==='shard'?1-.16*sin(f*3.14):1)),.1+.12*sin(f*3.14));
            }),impact?1.8:1.2,rim);
            bits(p,.25,r*t,impact?15:7,u);
          }
        }
      }else if(form==='fault'){
        const ground=f=>off(mix(p,z,t*f),side,.105*sin(f*19));
        const seam=curve(13,f=>at(ground(f),.075));
        line(seam,7,'#2c1934',false);line(seam,2.3,rim);
        for(let j=0;j<8;j++){
          const base=ground((j+.4)/8),sign=j%2?1:-1;
          const tip=off(base,side,sign*r*(.47+.46*sin(j*4.4)**2));
          line([at(base,.11),at(off(mix(base,tip,.64),yaw,-.22),.17),at(tip,.11)],1,rim);
          dot(at(tip,.1+.57*sin(u*3.14)),1.6,hot,6);
        }
        dot(at(head,.12),3.4,hot,25);
      }else if(form==='shield'||form==='clamp'||form==='blade'){
        for(const h of [.32,.64]){
          line(curve(14,f=>at(off(off(head,side,r*(f*2-1)),yaw,-r*.42*(f*2-1)**2),
            h+(form==='blade'?f*.76:0))),h<.5?2.5:1.15,rim);
        }
        bits(head,.5,r,5,u);
      }else{
        const tail=mix(p,z,Math.max(0,t-(form==='needle'?.95:.44)));
        line(curve(13,f=>at(off(mix(tail,head,f),side,form==='vine'?.21*sin(f*12):0),.76)),1.5,rim);
        dot(at(head,.76),2,hot,11);
        if(form==='disc')line(curve(14,f=>at(off(head,tau*f,.53),.72+.24*sin(tau*f+20*age))),1.6,rim);
        if(form==='ice')bits(head,.48,r,7,u);
      }
      ctx.restore();
    }
    for(const v of w.fx){
      // Regroup advances the world clock without ticking weapons. Old
      // effects may survive in the queue until the next combat update.
      const u=(now-v.time)/v.life,{p,z,size,yaw}=v;
      if(!(v.life>0&&u>=0&&u<1))continue;
      ctx.globalAlpha=Math.min(1,(1-u)*2);
      if(v.kind==='evolution'){evolved(v,u);continue}
      if(v.kind==='finish'){finishFx(v,u);continue}
      if(['tech','lunge','echoEdge','intercept','break','crash','deflect'].includes(v.kind)){
        linked(v,u);continue;
      }
      if(v.kind==='reclaim'){
        // Two strands peel away from the actual contact and reel back to
        // the moving pilot, even if they have already started retreating.
        ctx.save();ctx.globalCompositeOperation='lighter';
        for(const side of [-1,1]){
          const head=Math.min(1,(u+(side>0?.07:0))*1.12);
          const tail=Math.max(0,1.55*u-.55);
          const strand=curve(14,f=>{
            const t=tail+(head-tail)*f,arc=sin(Math.PI*t);
            const a=off(mix(p,b.p,t),yaw+side*Math.PI/2,arc*.87);
            return at(a,.62+.43*t+arc*(side===1?1.14:-.25));
          });
          line(strand,1.9,'#fff5cf');
          dot(strand.at(-1),3.4,'#fffbe6',19);
        }
        haze(at(b.p,1.1),43*k,ink,.76*Math.max(0,1-Math.abs(u-.8)*6));
        ctx.restore();continue;
      }
      if(v.kind==='crosscut'){
        ctx.save();ctx.globalCompositeOperation='lighter';
        const ext=1-(1-Math.min(1,u*3.6))**3;
        const root=Math.max(0,(u-.22)/.78);
        for(const side of [-1,1]){
          const tip=side>0?z:p;
          const arc=(t,h)=>at(mix(v.center,tip,t),.74+side*.41*t+h*sin(t*Math.PI));
          // Show both edges of the cut as it travels across staggered ranks.
          for(const edge of [-1,1]){
            const rim=curve(13,t=>{
              const f=root+(ext-root)*t;
              const spread=edge*size*Math.sin(Math.PI*f)**.48;
              return at(off(mix(v.center,tip,f),yaw+Math.PI/2,spread),.74+side*.41*f);
            });
            line(rim,1.55*(1-u),'#ffebbf');
          }
          const blade=curve(15,t=>arc(root+(ext-root)*t,.13));
          line(blade,6*(1-u),rgb(.44),false);
          line(blade,2.4*(1-u),'#fff9db');
          for(let i=0;i<8;i++){
            const f=i*.127+.04,h=(i%2?1:-1)*(.26+u*(.38+f));
            line([arc(f*ext,h),arc(Math.min(1,f*ext+.09),h+.05)],1.25,'#fff7e9',false);
          }
          dot(blade.at(-1),2.9*(1-u),'#fffce9',23*(1-u));
        }
        haze(at(v.center,.75),72*k,ink,.87*(1-u)**3);
        ctx.restore();continue;
      }
      if(v.kind==='strikeJet'){
        // Fragments keep their own velocity after the target has gone.
        const q=at(p,v.height),tip=at(off(p,yaw,.8),v.height),up=at(p,v.height+.8);
        if(!q||!tip||!up)continue;
        const r=size*Math.min(140*k,Math.max(21*k,Math.hypot(up[0]-q[0],up[1]-q[1])));
        ctx.save();ctx.translate(...q);ctx.rotate(Math.atan2(tip[1]-q[1],tip[0]-q[0]));
        ctx.globalCompositeOperation='lighter';
        haze([0,0],r*(.37+.51*u),ink,.87*(1-u)**3);
        const sweep=id==='time',radial=id==='well'||id==='life',ice=id==='matter';
        for(let j=0;j<(radial?22:11);j++){
          const f=(j*.618+v.seed*.317)%1,g=(j*.31+v.seed*.233)%1;
          const a=radial?j*2.4:sweep?(j%2?3.76:.62)+.27*g:
            (j%4===0?Math.PI:0)+(f-.5)*(id==='gun'?.54:ice?3.2:1.98);
          const d=r*(.2+g)*(1-(1-u)**3),l=r*(1-u)*(sweep||id==='gun'?.74:.21);
          const x=d*cos(a),y=d*sin(a)+r*u*u*(ice?.92:.34);
          const h=r*(ice||v.liquid?.047:.017)*(1-u);
          facet([[x,y],[x-.67*l*cos(a)+h*sin(a),y-.67*l*sin(a)-h*cos(a)],
            [x-l*cos(a),y-l*sin(a)],[x-.64*l*cos(a)-h*sin(a),y-.64*l*sin(a)+h*cos(a)]],
            j%3?rgb(1-u):'#fff6d2');
        }
        ctx.restore();continue;
      }
      if(v.kind==='impact'){impact(v,u);continue}
      if(v.kind==='swing'){
        if(v.shape==='slam'||v.shape==='spore')eruption(v,u);
        else cutting(v,u);
        continue;
      }
      if(v.kind==='brass'){
        const t=now-v.time;
        const loc=off(off(p,yaw,-.226-t*v.back),yaw+tau*.25,v.side*t*.65);
        const h=v.height+2.12*t-5.4*t*t;
        const q=at(loc,h),tip=at(loc,h+.047);
        if(!q||!tip)continue;
        const r=Math.max(1.3,Math.hypot(tip[0]-q[0],tip[1]-q[1])*.57);
        if(r<2)continue;
        ctx.save();ctx.translate(...q);ctx.rotate(v.side*22*t+v.back);
        const brass=ctx.createLinearGradient(0,-r*.36,0,r*.36);
        [[0,'#4a2918'],[.27,'#ffebae'],[.47,'#c17a38'],[1,'#33190e']].forEach(([stop,c])=>brass.addColorStop(stop,c));
        ctx.fillStyle=brass;ctx.fillRect(-r,-r*.36,r*2,r*.72);
        ctx.fillStyle='#ffe4a8';ctx.fillRect(r*.69,-r*.4,r*.15,r*.8);
        ctx.fillStyle='#37180d';ctx.beginPath();ctx.ellipse(-r,0,.15*r,.35*r,0,0,tau);ctx.fill();
        ctx.restore();
      }else if(v.kind==='rail'){
        // Expanding ion wake stays behind the projectile, not on the recoiling barrel.
        const head=Math.min(1,u*.21*79/Math.max(.01,Math.hypot(z.x-p.x,z.y-p.y)));
        const a=at(p,v.height),end=at(mix(p,z,head),v.height+(.54-v.height)*head);
        if(a&&end){
          ctx.globalAlpha=(1-u)**2;
          line([a,end],1.7+5*(1-u)**4);
          for(const sign of [-1,1])line(curve(13,t=>[a[0]+(end[0]-a[0])*t,a[1]+(end[1]-a[1])*t+sign*k*(2+20*u)*sin(t*23)]),1.2);
        }
      }
      else if(v.kind==='cut'){
        // The bright edge is drawn by the physical ribbon above.
        if(id==='time'&&u<.64){
          const echo=off(p,yaw,size*.71);
          bits(echo,.61,.35+u*.45,7,u);
        }
      }else if(v.kind==='crater'){
        for(let i=0;i<8;i++){
          const a=yaw+i*2.4,r=size*(.25+.53*((i*.61)%1))*Math.sqrt(u);
          line(curve(7,t=>at(off(z,a+.14*sin(t*14+i),r*t),.046)),1.2*(1-u)+.32);
        }
      }else if(v.kind==='frost'){
        const source=b.kit.tool===1?port():at(p,v.height||1);
        if(!source)continue;
        ctx.save();ctx.globalCompositeOperation='lighter';
        for(let j=0;j<55;j++){
          const end=v.rays[j%v.rays.length],f=u*1.47-(j*.618%1)*.55;
          if(f<0||f>1)continue;
          const target=at(end,.17+.26*sin(j*2.6));if(!target)continue;
          const dx=target[0]-source[0],dy=target[1]-source[1],r=Math.hypot(dx,dy);
          const q=[source[0]+dx*f,source[1]+dy*f-r*.053*f*sin(8*f+j)];
          haze(q,(.027+.087*f)*r,'92,216,255',.33*(1-f*f));
          if(j%2)line([q,[q[0]-.044*dx,q[1]-.044*dy]],1.5,'#ccffffc9',false);
        }
        ctx.restore();
      }else if(v.kind==='mark'){
        if(b.kit.tool===1)line([port(),at(z)],1.2,'#ffdfa6');
        line(curve(20,t=>at(off(z,tau*t,.55-u*.29))),1.6);
      }else if(v.kind==='flare'){
        const q=b.kit.tool===1?port():at(p,v.height);
        if((id==='rush'||id==='wall')&&q){
          // The flash travels with the barrel. Shells and projectiles no longer do.
          const dir=Math.atan2(z.y-p.y,z.x-p.x);
          const tip=at(off(p,dir,.42),v.height),base=at(p,v.height);
          if(!tip||!base)continue;
          const scale=Math.min(1.65,Math.max(.25,Math.hypot(tip[0]-base[0],tip[1]-base[1])/128));
          const d=scale*(1-u*.86)*(id==='wall'?1.57+.31*sin(51*v.time):1);
          ctx.save();ctx.translate(...q);ctx.rotate(Math.atan2(tip[1]-base[1],tip[0]-base[0])+(id==='wall'?.105:-.056));
          ctx.scale(d,d);
          ctx.globalCompositeOperation='lighter';
          const haze=ctx.createRadialGradient(21,0,0,21,0,66);
          haze.addColorStop(0,'#ffcd74');haze.addColorStop(.28,'#ff66168c');haze.addColorStop(1,'#ff540000');
          ctx.fillStyle=haze;ctx.fillRect(-45,-66,132,132);
          for(let j=0;j<13;j++){
            const a=2.4*j+v.time*5,dx=.29+.89*cos(a),dy=.68*sin(a),l=21+14*sin(v.time*9+j*47);
            ctx.fillStyle=j%2?'#ff8427ad':'#ffdc829a';
            ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(22+dx*l*1.28,dy*l);
            ctx.lineTo(24-dy*6,dx*6);ctx.fill();
          }
          ctx.fillStyle='#fff7c9';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(26,-9);ctx.lineTo(65,0);
          ctx.lineTo(27,10);ctx.fill();ctx.restore();
        }else{dot(q,4*size,'#fff',21*size);line([q,at(z,v.height)],2*size)}
      }
    }
    ctx.globalAlpha=1;
    if(w.charge){
      const [f,r,h]=Surveyor.muzzle(b.g,b.kit),y=b.g.facing,p=off(off(b.p,y,f),y+tau/4,r);
      dot(at(p,h),3+5*w.charge,'#fff',39*w.charge);
      bits(p,h,.66*(1-w.charge),9,now*4);
    }
    for(const a of w.shots){
      const {kind,p,z,q}=a,age=now-a.time;
      if(kind==='tether'){
        if(b.kit.tool!==0)continue;
        const phase=PersonalRig.phase(b.kit.fx,now);
        const hand=Surveyor.mount(b.g,b.kit);
        const [f,r,h]=hand.at(...PersonalRig.lash(1,phase,b.kit.fx));
        const tip=off(off(b.p,b.g.facing,f),b.g.facing+tau/4,r);
        const height=h+PlanetSurface.height(b.p.x,b.p.y)-PlanetSurface.height(tip.x,tip.y);
        const toward=Math.atan2(z.y-tip.y,z.x-tip.x);
        const strand=t=>at(off(mix(tip,z,t),toward+tau/4,.076*sin(8*t-age*17)*sin(t*Math.PI)),
          height+(.67-height)*t-.08*sin(t*Math.PI));
        line(curve(24,strand),2.1,'#efff9b');
        for(let j=0;j<6;j++)dot(strand((age*1.6+j/6)%1),1.6,'white',5);
        continue;
      }
      if(kind==='echo')continue;
      const u=Math.min(1,age*a.speed/(a.len||1));
      const h=a.height+(.64-a.height)*u+(kind==='pod'?2.56*sin(Math.PI*u):0);
      const head=at(q,h);
      if(kind==='rush'){
        // Draw only the leading streak, clear of the moving frame and
        // ports. The swept hit test still covers the entire path.
        const start=Math.max(u*.62,u-.52/a.len);
        line([at(mix(p,z,start),a.height+(.64-a.height)*start),head],2.05,'#fff2c7');
        dot(head,2.1,'#fff',10);continue;
      }

      if(kind==='disc'){
        const theta=22*age;
        for(let i=0;i<3;i++){
          line(curve(14,t=>{
            const ang=theta+i*tau/3+1.94*t;
            return at(off(q,ang,.51-.13*t),h+.2*sin(ang));
          }),3);
        }
        const origin=a.returning?z:p;
        line([at(origin,.8),head],1.5,rgb(.8));
      }else if(kind==='void'){
        dot(head,18,'#0b0018',49);
        for(let j=0;j<5;j++)line(curve(19,t=>at(off(q,now*5+j*1.256+3*t,.43+t*t*(a.landed?2.9:1.1)),h+.29*sin(t*6+j))),1.25);
        bits(q,h,a.landed?2.88:1.34,21,age);
      }else if(kind==='pod'){
        if(!a.landed){
          line(curve(12,t=>{const f=u*(.58+.42*t);return at(mix(p,z,f),a.height+(.64-a.height)*f+2.56*sin(Math.PI*f))}),1.7);
          dot(head,7,'#f4ff8a',24);
        }else{
          const f=Math.min(1,(now-a.landed)*4);
          for(let j=0;j<13;j++){
            const v=off(z,j*2.4,(.32+j*.16)*f);
            line([at(v,.04),at(off(v,j,.11),.42*f)],1.55);
            dot(at(v,.42*f),3.2,'#baff47',9);
          }
          bits(z,.14,2.5,42,now*.7);
        }
      }else{
        if(kind==='drone'){
          const o=at(p,a.height);if(o){
            const [x,y]=o;
            line([[x-14*k,y-6*k],o,[x+14*k,y-6*k]],6,'#233343');
            dot(o,4,'#94ffff',16);
          }
        }
        const headLen=kind==='gun'||kind==='drone'?0:Math.max(0,u-1.65/a.len);
        line([at(mix(p,z,headLen),a.height+(.64-a.height)*headLen),head],kind==='gun'?3:1.8);
        dot(head,2,'white',12);
      }
    }
    for(const v of w.fx)if(v.kind==='tech')contactMark(v,sat((now-v.time)/v.life));
    if(w.finish)signature(w.finish,now-w.finish.start);
    finishCue();
    ctx.restore();
  }
  return {draw};
})();
