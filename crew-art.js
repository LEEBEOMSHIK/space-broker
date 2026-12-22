// Hand-drawn flight patches, shared by the crew manifest and suit instrument.
const CrewArt=(()=>{
  const paths={
    rush:'M4 26 14 16H7L23 5l-7 9h9z M5 7h6 M3 12h5',
    gun:'M3 16h9m8 0h9M16 3v8m0 10v8M8 9a11 11 0 1 0 16 0M16 14v4',
    bot:'M5 11 16 6l11 5-2 11H7zM10 15h12M1 9v10m30-10v10M10 25h12',
    matter:'M16 2 5 13l11 17 11-17zM5 13h22M16 2l-5 11 5 17 5-17z',
    well:'M26 7C21 1 3 5 7 17s20 5 14-3-12 4-3 4 M5 24q16 12 23-6',
    life:'M16 29V13M16 22Q2 21 4 8q12 1 12 14M16 17Q16 4 28 3q0 13-12 14',
    wall:'M16 3 4 7v9q0 7 12 13 12-6 12-13V7zM9 14l7-5 7 5m-14 6 7-5 7 5',
    time:'M5 3h22M5 29h22M9 3v6l14 14v6M23 3v6L9 23v6M12 25l4-4 4 4'
  };
  const portraits={};
  function portrait(id){
    if(portraits[id])return portraits[id];
    const col=FieldCrew.roster[id].color;
    const details={
      rush:'<path fill="currentColor" d="M20 52 8 12 36 37V60Z M80 52 92 12 64 37V60Z"/><path fill="#172330" d="M21 32 50 46 79 32 69 54 50 60 31 54Z"/><path d="M28 42 50 52 72 42" stroke="#ffeabc" stroke-width="3" fill="none"/>',
      gun:'<path fill="#162635" d="M72 50 75 5 79 48M11 34h78v20H11z"/><path fill="currentColor" d="M16 42h68v4H16z"/><circle cx="68" cy="44" r="13" fill="url(#metal)"/><circle cx="68" cy="44" r="9" fill="url(#lens)"/><circle cx="68" cy="44" r="3" fill="white"/>',
      bot:'<path fill="#d1dee1" d="M8 60V28H21v32ZM79 60V28H92v32Z M21 39V29H79V39Z"/><rect x="22" y="35" width="56" height="26" rx="8" fill="#041527"/><path stroke="currentColor" stroke-width="6" d="M35 43v10M65 43v10"/><path d="M13 29V12M87 29V12"/><circle cx="13" cy="12" r="4" fill="currentColor"/><circle cx="87" cy="12" r="4" fill="currentColor"/>',
      matter:'<path fill="url(#lens)" d="M50 8 82 37 68 64 50 79 32 64 18 37Z"/><path stroke="currentColor" fill="none" d="M50 8 37 37 50 79 63 37Z M18 37H82"/><path fill="white" opacity=".54" d="M50 8 37 37H22Z"/>',
      well:'<ellipse cx="50" cy="44" rx="46" ry="14" transform="rotate(-31 50 44)" stroke="currentColor" stroke-width="3" fill="none"/><circle cx="50" cy="44" r="25" fill="#090b1c"/><circle cx="50" cy="44" r="18" fill="none" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="M7 72Q46 61 93 16Q51 66 7 72"/>',
      life:'<path fill="currentColor" d="M46 29Q16 5 8 9Q16 30 46 29M54 29Q84 5 92 9Q84 30 54 29"/><path fill="#19404b" d="M50 48 71 64 62 79H38L29 64Z"/><g fill="url(#metal)"><circle cx="29" cy="65" r="11"/><circle cx="71" cy="65" r="11"/></g><path stroke="currentColor" stroke-width="4" d="M23 65h12m30 0h12"/>',
      wall:'<path fill="url(#metal)" d="M14 23 50 9 86 23V66L64 79V44H36V79L14 66Z"/><path fill="#0b1324" d="M17 28 50 38 83 28V43L56 51V74H44V51L17 43Z"/><path d="M19 36 50 46 81 36M50 46V71" stroke="currentColor" fill="none" stroke-width="4"/>',
      time:'<path fill="#201431" d="M12 69Q10-4 50 4Q90-4 88 69L71 50 50 21 29 50Z"/><path stroke="currentColor" fill="none" d="M11 77Q4 14 50 6Q96 14 89 77M32 36H68L36 65H64Z" stroke-width="3"/><circle fill="#fff" cx="50" cy="51" r="4"/>'
    };
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" color="${col}">
      <defs>
      <linearGradient id="metal" x2=".24" y2="1"><stop stop-color="#fef1d1"/><stop offset=".4" stop-color="#969da7"/><stop offset=".5" stop-color="#364459"/><stop offset=".8" stop-color="#1d344a"/><stop offset="1" stop-color="#667b81"/></linearGradient>
      <linearGradient id="lens" x2=".18" y2="1"><stop stop-color="${col}"/><stop offset=".31" stop-color="#283354"/><stop offset=".61" stop-color="#071122"/><stop offset=".68" stop-color="${col}"/><stop offset=".82" stop-color="#182237"/></linearGradient>
      </defs><g stroke="#081221" stroke-width="2" stroke-linejoin="round">
      <path fill="url(#metal)" d="M1 99 5 83 30 70H70L95 83 99 99Z"/>
      <path fill="currentColor" d="M4 95 27 78 37 96 19 88Z M96 95 73 78 63 96 81 88Z"/>
      <path fill="url(#metal)" d="M16 49Q14 10 50 10Q86 10 84 49L76 72 60 84H40L24 72Z"/>
      <path fill="url(#lens)" d="M21 42Q21 25 50 25Q79 25 79 42T56 67H44Q21 62 21 42"/>
      <path fill="none" stroke="#d8fdfe" opacity=".7" d="M29 37Q36 29 53 30"/>
      <path fill="currentColor" d="M37 70H63L56 76H44Z"/>${details[id]}
      <path fill="none" stroke="#f5ca82" d="M25 74Q50 101 75 74"/><path fill="currentColor" d="M50 83 55 90 50 98 45 90Z"/></g></svg>`;
    return portraits[id]='data:image/svg+xml,'+encodeURIComponent(svg);
  }
  // Cache turbulent edges at several cooling stages. All puffs share these small tiles.
  let cinders;
  function fireTiles(){
    if(cinders)return cinders;
    const size=96,field=new Float32Array(size*size);
    function noise(x,y){
      const ix=Math.floor(x),iy=Math.floor(y);
      const hash=(i,j)=>{const v=Math.sin(i*43.21+j*78.13)*17934;return v-Math.floor(v)};
      const mix=(a,b,f)=>a+(b-a)*f*f*(3-2*f);
      return mix(mix(hash(ix,iy),hash(ix+1,iy),x-ix),mix(hash(ix,iy+1),hash(ix+1,iy+1),x-ix),y-iy);
    }
    for(let j=0;j<field.length;j++){
      const x=j%size/size,y=Math.floor(j/size)/size;
      let v=1-2.32*Math.hypot(x-.5,y-.5);
      for(let f=5;f<85;f*=2)v+=(noise(x*f,y*f)-.5)*.47*(5/f)**.67;
      field[j]=v;
    }
    const ramp=[[27,17,23],[63,34,32],[137,41,23],[248,70,13],[255,141,19],[255,214,82],[255,248,193],[255,255,247]];
    return cinders=Array.from({length:12},(_,i)=>{
      const tile=document.createElement('canvas');tile.width=tile.height=size;
      const ctx=tile.getContext('2d'),pixels=ctx.createImageData(size,size);
      field.forEach((v,j)=>{
        const heat=Math.min(6.99,Math.max(0,v*7.5+3-i*.96)),a=Math.floor(heat);
        for(let ch=0;ch<3;ch++)pixels.data[4*j+ch]=ramp[a][ch]+(ramp[a+1][ch]-ramp[a][ch])*(heat-a);
        pixels.data[4*j+3]=Math.min(255,Math.max(0,v*950),Math.hypot(j%size-48,Math.floor(j/size)-48)>47?0:255);
      });
      ctx.putImageData(pixels,0,0);return tile;
    });
  }
  let ionTiles;
  function ionClouds(){
    if(ionTiles)return ionTiles;
    const tile=fireTiles()[6];
    return ionTiles=['#6526cd','#0c84ba'].map(tint=>{
      const c=document.createElement('canvas');c.width=c.height=tile.width;
      const ctx=c.getContext('2d');
      ctx.drawImage(tile,0,0);
      ctx.globalCompositeOperation='source-in';ctx.fillStyle=tint;ctx.fillRect(0,0,c.width,c.height);
      return c;
    });
  }
  function effects(ctx,b,pt,k){
    const c=b.swarm.crew,a=c.active;
    if(!a&&!c.marks.length&&!c.arts?.fx.length&&!c.arts?.second&&!c.arts?.ult&&!c.arts?.chain&&!c.arts?.repeller)return;
    ctx.save();
    const color=FieldCrew.roster[c.major].color,t=b.time;
    ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowColor=color;ctx.shadowBlur=8*k;
    function path(points,width,ink=color,fill=false){
      if(points.some(p=>!p))return;
      ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);
      if(fill){ctx.fillStyle=ink;ctx.fill()}
      else{ctx.strokeStyle=ink;ctx.lineWidth=width*k;ctx.stroke()}
    }
    function ring(o,r,ink=color,angle=0,length=6.29,width=1.8){
      path(Array.from({length:43},(_,i)=>{
        const u=angle+length*i/42;
        return pt(o.x+r*Math.cos(u),o.y+r*Math.sin(u),.14);
      }),width,ink);
    }
    function light(p,r){
      if(!p)return;
      const [x,y]=p;
      ctx.beginPath();ctx.arc(x,y,r*k,0,6.29);ctx.fillStyle='#fbffff';ctx.fill();
      path([[x-3*r*k,y],[x+3*r*k,y]],1);
    }
    const a2=c.arts;
    if(a2){
      const u=a2.ult,o=b.p,yaw=b.g.facing;
      const offset=(p,r,a)=>({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r});
      const ground=(p,z=.13)=>pt(p.x,p.y,z);
      function streak(p,q,f=1){
        const v=Math.atan2(q.y-p.y,q.x-p.x),d=Math.hypot(p.x-q.x,p.y-q.y);
        const xyz=(x,y,z)=>ground(offset(offset(p,d*x,v),y,v+Math.PI/2),z);
        path([xyz(0,0,.1),xyz(.28,.4,.3),xyz(1,0,.16),xyz(.53,-.31,.2)],1,color+'57',true);
        path([xyz(0,0,.13),xyz(1,0,.13)],5*f,color);
        path([xyz(0,0,.16),xyz(1,0,.16)],1.5,'#fff6db');
        for(const sign of [-1,1])for(let j=1;j<5;j++){
          const l=j*.19;
          path([xyz(l-.06,sign*.44,.1),xyz(l,0,.16)],1.4,color);
        }
      }
      // Fixed seeds keep debris and shards on continuous paths at any frame rate.
      const tau=Math.PI*2,curve=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
      const sat=v=>Math.min(1,Math.max(0,v));
      const interp=(p,q,f)=>({x:p.x+(q.x-p.x)*f,y:p.y+(q.y-p.y)*f});
      const ink=c.major==='time'?'#70edff':color;
      function flare(p,r,shade,strength=1){
        if(!p||r<=0||strength<=0)return;
        const [x,y]=p,d=k*r;
        const g=ctx.createRadialGradient(x,y,0,x,y,d);
        g.addColorStop(0,'#fff8ed');g.addColorStop(.19,shade+'df');
        g.addColorStop(.5,shade+'52');g.addColorStop(1,shade+'00');
        ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=sat(strength);ctx.shadowBlur=0;
        ctx.fillStyle=g;ctx.fillRect(x-d,y-d,d*2,d*2);ctx.restore();
      }
      function spray(p,f,shade,amount,span,v=0,arc=tau){
        ctx.save();ctx.shadowBlur=0;
        for(let i=0;i<amount;i++){
          const seed=(i*.61803399)%1,angle=v+(seed-.5)*arc;
          const t=sat(f*(1.03+(i%7)*.109)-(i%5)*.02),dist=span*(.37+.62*((i*.793)%1));
          if(t<=0||t>=1)continue;
          const node=l=>ground(offset(p,dist*(1-(1-l)**2),angle),.12+9*l*(1-l)*(.32+(i%6)*.16));
          const tip=node(t),base=node(Math.max(0,t-.083));
          if(i%4===0){
            const corner=ground(offset(p,dist*(1-(1-t)**2)+.06,angle+.1),.11+7*t*(1-t)*(.32+(i%6)*.16));
            path([tip,base,corner],1,'#482331',true);path([tip,corner],1.4,shade);
          }else{
            path([base,tip],i%2?1.4:2.2,i%3?shade:'#fffce4');
          }
        }
        ctx.restore();
      }
      function rupture(p,q,f,shade,wide){
        const v=Math.atan2(q.y-p.y,q.x-p.x),normal=v+1.57;
        const spine=curve(22,l=>ground(offset(interp(p,q,l),Math.sin(l*97)*.125,normal)));
        path(spine,12,'#331525b9');path(spine,6,shade);path(spine,1.7,'#fffde7');
        for(let i=0;i<13;i++){
          const l=(i+.5)/13,side=i%2?1:-1,e=sat(f*1.32-l*.27);
          if(e===0)continue;
          const root=interp(p,q,l),extent=(.48+(i%4)*.22)*wide;
          const peak=Math.sin(Math.sqrt(e)*Math.PI);
          const node=(x,y,h)=>ground(offset(offset(root,x,v),side*y*extent,normal),h);
          const a=node(-.18,.06,.1),b=node(.26,.11,.16),apex=node(.36,.66,peak*extent*1.85+.1);
          path([a,b,apex],1,'#511827ce',true);
          path([a,apex,b],1.7,shade);
          path([node(0,0,.11),node(.18,.54,.12),node(.08,.75,.12),node(.33,1,.12)],1.8,'#ffeaba');
        }
        flare(ground(interp(p,q,sat(f*3)),.32),87,shade,1-f);
      }
      const seed=n=>{const x=Math.sin(n*43.741+7.2)*17943;return x-Math.floor(x)};
      function shadeScene(amount,ink){
        ctx.save();ctx.globalAlpha=sat(amount);ctx.fillStyle=ink;
        ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore();
      }
      function arcGlow(points,w,hue,lit='#fffeee'){
        path(points,w*7,hue+'23');path(points,w*3,hue+'69');path(points,w,lit);
      }
      function glint(point,r,tint,alpha){
        if(!point||alpha<=0)return;
        const [x,y]=point,d=r*k;
        ctx.save();ctx.globalAlpha*=sat(alpha);ctx.globalCompositeOperation='lighter';
        const grad=ctx.createLinearGradient(x-d,y,x+d,y);
        grad.addColorStop(0,tint+'00');grad.addColorStop(.48,tint);grad.addColorStop(.5,'#ffffff');
        grad.addColorStop(.52,tint);grad.addColorStop(1,tint+'00');
        path([[x-d,y],[x,y-d*.023],[x+d,y],[x,y+d*.023]],0,grad,true);ctx.restore();
      }
      function gravityCore(q,sign,growth,pressure){
        const p=ground(q,1.54),rim=ground(offset(q,.74,0),1.54);
        if(!p||!rim||growth<=0)return;
        const tint=sign>0?'#ab62ff':'#42dfff';
        const R=Math.hypot(rim[0]-p[0],rim[1]-p[1])*growth*(1-pressure*.58);
        const v=(t*2.75+pressure*6)*sign;
        ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(sign*-.32+.09*Math.sin(t*2));
        const disk=(a,r)=>[R*r*Math.cos(a),R*(r*.236*Math.sin(a)+.075*Math.sin(a*2+v))];
        flare([0,0],R*3.9/k,tint,.8);
        // Different angular velocities, with the rear half occluded by the core.
        const band=side=>{
          for(let j=0;j<25;j++){
            const a=side*Math.PI+((seed(j)+v/(4+j*.23))%1+1)%1*Math.PI;
            const r=1.06+2.19*seed(j+55)**2;
            const alpha=(1-.27*(r-1))*(.45+.47*Math.sin(4*a+j)**2);
            const strip=curve(18,l=>disk(side*Math.PI+Math.PI*l,r+.042*Math.sin(l*11+v+j)));
            ctx.globalAlpha=alpha*.38;
            path(strip,2.3,tint);
            ctx.globalAlpha=alpha;
            const segment=curve(12,l=>disk(a+l*Math.min(.86,Math.PI*(side+1)-a),r));
            path(segment,1.32,j%3?tint:'#f9f5ff');
          }
          ctx.globalAlpha=1;
          arcGlow(curve(28,l=>disk((l+side)*Math.PI,1.16)),1.9,tint);
        };
        band(1);
        const halo=ctx.createRadialGradient(0,0,0,0,0,R*1.85);
        for(const [l,c] of [[0,'#030216'],[.43,'#0a031e'],[.493,'#411b74'],[.52,'#ffffff'],[.543,tint],[.65,tint+'7c'],[1,tint+'00']])halo.addColorStop(l,c);
        ctx.fillStyle=halo;ctx.fillRect(-2*R,-2*R,4*R,4*R);
        for(let i=0;i<7;i++){
          const a=v*.6+i*1.79;
          path(curve(18,l=>[Math.cos(a+l*1.6)*R*(1+i*.037),Math.sin(a+l*1.6)*R*(1+i*.037)]),1.35,i%3?tint:'#fffffe');
        }
        band(0);
        flare(disk(v,1.43),28,tint,.98);ctx.restore();
        glint(p,124*growth,tint,.6+pressure*.36);
      }
      function binaryField(u){
        ctx.save();ctx.shadowBlur=0;
        const {grow:rise,f,mid,a,z,second}=FieldAtmosphere.binary(u,t);
        const pressure=Math.sqrt(f);
        shadeScene(rise*(.12+.38*f),'#130833');
        if(z){
          const v=Math.atan2(z.y-a.y,z.x-a.x);
          // Tidal filaments peel off the disks and narrow as the cores meet.
          for(let j=0;j<13;j++){
            const speed=1.4+seed(j)*1.3,phase=j*2.4+t*speed+f*4;
            const link=x=>{
              const width=Math.sin(x*Math.PI)**.7*(1.27-.97*f)*(.36+seed(42+j));
              const h=x*(4.4+3.2*seed(j+15))+phase;
              const y=width*(Math.sin(h)+.17*Math.cos(21*x+phase));
              return ground(offset(interp(a,z,x),y,v+1.57),1.54+width*.76*Math.cos(h));
            };
            const ribbon=curve(44,link),blue=j%2;
            ctx.globalAlpha=second*(.45+.54*seed(j+1));
            path(ribbon,4.3,blue?'#6289ff48':'#a241f84a');
            path(ribbon,.96,blue?'#9cdeffa1':'#ce91ffae');
            const u=(j*.46+t*speed*.37)%1,tip=blue?1-u:u;
            const segment=curve(9,l=>link(sat(tip+(blue?1:-1)*l*.16)));
            ctx.globalAlpha*=Math.sin(u*Math.PI);
            arcGlow(segment,1.2,blue?'#41caff':'#bb46fa');
            flare(link(tip),20,blue?'#62cfff':'#b768ff',.72);
          }
          for(let j=0;j<95;j++){
            const p=interp(u.p,u.z,seed(j+20)),side=j%2?1:-1;
            const progress=(seed(j)+t*(.44+.43*seed(j+23))+pressure*.63)%1;
            const trace=x=>ground(offset(interp(p,mid,f*x),side*4.9*(1-x*x),v+1.57),.09+x*x*1.36);
            ctx.globalAlpha=Math.sin(progress*Math.PI);
            if(j%4===0){
              const point=trace(progress);
              if(!point)continue;
              const d=2.2+seed(j+72)*4.2;
              ctx.save();ctx.translate(point[0],point[1]);ctx.rotate(t*(seed(j)*5+1));ctx.scale(k,k);
              path([[-d,-d*.48],[-d*.3,-d],[d,-d*.34],[d*.52,d],[-d*.6,d*.73]],0,'#352336',true);
              path([[-d,-d*.48],[-d*.3,-d],[d,-d*.34],[0,0]],0,j%3?'#ad80c3':'#85d8ed',true);
              ctx.restore();
            }else path([trace(progress),trace(sat(progress+.024+.052*f))],1.46,j%3?'#dcbeff':'#aef6ff');
          }
          ctx.globalAlpha=1;
          gravityCore(z,-1,second,f);
          flare(ground(mid,1.5),164,'#6e47ff',f);
        }
        gravityCore(a,1,rise,f);
        ctx.restore();
      }
      function binaryBlast(m,age){
        const o=interp(m.p,m.z,.5),p=ground(o,1.32);
        const f=sat(age/m.life),open=1-(1-sat(age/.72))**3,jet=(1-sat(age/.72))**2;
        ctx.save();ctx.shadowBlur=0;
        shadeScene(.36*(1-f)**3,'#110f39');
        // Curling filaments surge away from the merger plane and linger after the flash.
        const cloud=ionClouds();
        ctx.save();ctx.globalCompositeOperation='lighter';
        for(let i=0;i<48;i++){
          const a=i*tau/48+.22*seed(i+23)+open*.95;
          const d=(1-(1-f)**4)*(2.2+3.24*seed(i+11));
          const q=ground(offset(o,d,a),.38+1.45*(1-f)*seed(i+3));
          if(!q)continue;
          const r=k*(31+seed(i+38)*59)*(.51+open*.65);
          ctx.save();ctx.globalAlpha=.197*sat(age*3.2)*(1-f)**1.64;
          ctx.translate(q[0],q[1]);ctx.rotate(-a-.37);ctx.scale(1,.55);
          ctx.drawImage(cloud[i%2],-r,-r,r*2,r*2);
          ctx.restore();
        }
        ctx.restore();
        for(let j=0;j<4;j++){
          const angle=t*.55+j*Math.PI*.5;
          ctx.globalAlpha=(1-f)**2*.85;
          const wave=curve(57,l=>{
            const a=angle+l*2.52;
            const d=(.26+open*4.9)*(.47+.61*l);
            return ground(offset(o,d,a),.69+Math.sin(l*5+j+f*5)*.51);
          });
          arcGlow(wave,1.87,j%2?'#8742ff':'#29bbff');
        }
        ctx.globalAlpha=1;
        // Polar jets, narrow hot spine and ionised spray.
        if(p){
          for(const sign of [-1,1]){
            const length=k*(sign>0?338:102)*(1-(1-open)**5);
            const beam=(l,w)=>[p[0]+l*length*.155*sign+w*k,p[1]-l*length*sign];
            for(let j=0;j<30;j++){
              const q=seed(j+14),v=(q-.5)*96;
              ctx.globalAlpha=jet*(.17+seed(j)*.6);
              path([beam(0,0),beam(.28,v*.33),beam(seed(j+2),v),beam(.14,v*.34+6)],1,j%2?'#8160ff':'#84eaff',true);
            }
            ctx.globalAlpha=jet;
            arcGlow([p,beam(1,0)],5,'#a758ff');
          }
          ctx.globalAlpha=1;
          glint(p,485,'#8bbcff',jet*1.6);
          flare(p,265,'#8a44ff',jet*1.4);flare(p,137,'#80dfff',jet*1.4);
        }
        for(let j=0;j<86;j++){
          const v=tau*seed(j),r=3.6+4.3*seed(j+38);
          const u=sat(f*(1.03+seed(j+8)*1.56));
          const ray=l=>ground(offset(o,r*l*(2-l),v+.55*l),1.25*(1-l)+Math.sin(Math.PI*l)*seed(j+41)*2.2);
          ctx.globalAlpha=(1-u)**1.35;
          const trail=curve(7,l=>ray(u*(.48+.52*l)));
          ctx.save();ctx.globalCompositeOperation='lighter';
          path(trail,3,'#5535c842');path(trail,1.23,j%3?'#b898eb':'#7ed2ff');ctx.restore();
          if(j%6===0)flare(ray(u),15,'#a663ff');
        }
        for(let j=0;j<8;j++){
          const phi=t*.9+j*.83;
          const point=l=>ground(offset(o,(open*6.4+j*.13)*(.98+.053*Math.sin(7*l+phi)),phi+l),.21+.8*Math.sin(l*2+phi)**2);
          ctx.globalAlpha=(1-f)**2;
          arcGlow(curve(23,l=>point(l*(.33+seed(j)))),1.55,j%2?'#4abfff':'#934eff');
        }
        ctx.restore();
      }
      function bastion(origin,yaw,r,level,raise,hit=0,side=yaw,thrust=0){
        // Blocking covers 120 degrees. The released front expands to a semicircle.
        const pitch=(thrust?Math.PI:CrewArts.barrierArc)/9;
        ctx.save();ctx.shadowBlur=0;
        for(let j=-4;j<=4;j++){
          const v=yaw+j*pitch;
          const active=Math.abs(j)<=level;
          const lock=sat(raise*1.55-.137*Math.abs(j));
          if(lock<.04)continue;
          const a=hit*Math.max(0,Math.cos(v-side))**10;
          const h=(2.5+.62*Math.cos(j*.65)+.17*level)*lock;
          const pos=(l,z,push=0)=>ground(offset(origin,r+push+z*thrust*.36-a*.29,v+l*pitch),.08+z*h);
          const panel=(w,b,top)=>[[0,b],[w,b+.11],[w,top-.09],[w*.66,top],[-w*.66,top],[-w,top-.09],[-w,b+.11],[0,b]].map(([x,z])=>pos(x,z));
          const edges=panel(.487,0,1),inner=panel(.385,.086,.918);
          if(edges.some(x=>!x))continue;
          const g=ctx.createLinearGradient(...edges[0].slice(0,2),...edges[3].slice(0,2));
          for(const [stop,c] of [[0,'#fff1a9da'],[.15,'#f1860d9a'],[.43,'#62200945'],[.85,active?'#ffb100bc':'#ab673a6a'],[1,'#fff2c1dc']])g.addColorStop(stop,c);
          path(edges,0,g,true);
          path(edges,4,'#301606de');path(edges,1.7,'#ffa626');
          path(inner,1.1,active?'#ffefc6':'#ec9847');
          for(let l=0;l<9;l++)path([pos(-.34,.22+l*.072),pos(.34,.22+l*.072)],.87,'#ffcc6949');
          for(const s of [-1,1]){
            const rib=[pos(s*.46,.15),pos(s*.46,.9),pos(s*.31,1)];
            path(rib,3.7,'#52332e');path(rib,1.26,'#fff3d2');
          }
          for(let i=0;i<3;i++){
            const z=.26+i*.155;
            const arrow=[pos(-.31,z+.1),pos(0,z),pos(.31,z+.1)];
            path(arrow,4,'#9a380db3');
            path(arrow,active?2.6:1.34,i<level?'#ffffd9':'#ffc35b');
          }
          arcGlow(edges.slice(2,6),active?2.6:1.2,'#ff9826');
          path([pos(-.28,.045,.26),pos(.28,.045,.26),pos(.4,.13),pos(-.4,.13)],1,'#612d18',true);
          flare(pos(0,.09),active?38:18,'#ff8a17',.76);
          if(active)flare(pos(0,.81),35,'#ffae24',.58+.3*Math.sin(t*7+j));
          if(a>.02||thrust){
            flare(pos(0,.55),61,'#ffaf18',a*.65+thrust*.33);
            glint(pos(0,.65),90,'#ffc456',a+thrust*.56);
          }
        }
        ctx.restore();
      }
      function shieldBlow(m,age){
        if(age>=1.53)return;
        const p=m.p,v=m.yaw,r=CrewArts.front(m,t),progress=r/m.r;
        const f=sat((age-.16)/1.37),fade=(1-f)**1.7;
        ctx.save();ctx.shadowBlur=0;
        if(age<.16){
          bastion(p,v,3.22*(1-.78*age/.16),m.level,1,1);
          flare(ground(p,1.1),125,'#ffb319',age*5);
          ctx.restore();return;
        }
        const tiles=fireTiles();
        for(let j=0;j<33;j++){
          const a=v+Math.PI*((j+seed(j+33))/33-.5);
          const trail=(s,w,z=.11)=>ground(offset(offset(p,s,a),w,a+1.57),z);
          ctx.globalAlpha=fade;
          const d=r*(.75+.25*seed(j+8)),w=.14+.17*seed(j+41);
          path([trail(.6,0),trail(d,-w),trail(d+.18,0),trail(d,w)],1,'#431e1a91',true);
          const start=.14+.49*seed(j+77);
          const cut=curve(12,l=>trail(d*(start+l*(1-start)),.65*l*(seed(j+l)-.5)));
          path(cut,3.4,'#a02d16');path(cut,1.64,'#ffbb2d');
          if(j%3===0)arcGlow(cut.slice(4),1.42,'#ff9100');
          // Chunks of turf and turbulent dust swept up by the travelling plates.
          const puff=trail(r+f*seed(j)*1.1,0,.18+.49*seed(j)*f);
          if(puff){
            const rad=k*(.31+f)*(24+23*seed(j+9));
            ctx.save();ctx.globalAlpha=.43*fade;ctx.translate(puff[0],puff[1]);ctx.rotate(j);
            ctx.drawImage(tiles[Math.min(10,Math.floor(5+f*9))],-rad,-rad,rad*2,rad*2);
            ctx.restore();
          }
          const u=sat((f-seed(j+2)*.14)*1.54);
          const chunk=(l,h)=>trail(d+u*1.94+l,0,.2+Math.sin(u*Math.PI)*(1.23+1.77*seed(j+91))+h);
          path([chunk(-w,0),chunk(0,w),chunk(w,.08),chunk(.05,-w)],1,'#341d1e',true);
          path([chunk(-w,0),chunk(0,w),chunk(w,.08)],2,'#ffdd8e');
        }
        const crush=sat((age-.57)/.24);
        ctx.globalAlpha=1-crush;
        if(crush<1)bastion(p,v,.61+.92*r,m.level,1-crush,0,v,1);
        ctx.globalAlpha=fade;
        for(let j=0;j<93;j++){
          const a=v+Math.PI*(seed(j)-.5);
          const d=r*(.61+.37*seed(j+4)),h=(1.2+2.54*seed(j+57));
          const u=sat(f*(1.08+seed(j+63))-.06*seed(j+89));
          const tip=l=>ground(offset(p,d+3.63*l,a),.13+h*4*l*(1-l));
          if(u>0&&u<1){
            const points=[tip(Math.max(0,u-.084)),tip(u)];
            path(points,4,'#ff8b149c');path(points,1.7,'#ffffb3');
          }
        }
        // Larger fragments erupt at the edge of the moving wall, after the latch opens.
        const elapsed=age-.5;
        if(elapsed>0){
          for(let j=-8;j<=8;j++){
            const a=v+j*.18+.13*(seed(j+69)-.5);
            const u=sat((elapsed-.087*seed(j+32))/.91);
            const at=(d,h)=>ground(offset(p,d,a),h);
            if(!u||u>=1)continue;
            const rad=m.r+u*(.93+seed(j+1))-.58*seed(j+13);
            const col=(.6+seed(j+17)*2.2)*Math.sin(Math.PI*Math.sqrt(u));
            const base=at(rad,.23+col*.54);
            if(!base)continue;
            const w=k*(23+seed(j)*23)*(.76+u);
            ctx.save();ctx.translate(base[0],base[1]);ctx.rotate(.26*j+u);
            ctx.globalAlpha=(1-u)**1.23*.82;
            ctx.drawImage(tiles[Math.floor(1+10*u)],-w,-w,2*w,2*w);
            ctx.restore();
            ctx.globalAlpha=(1-u)**2;
            arcGlow([at(m.r-.4,.18),at(rad,.38+col*.77),at(rad+.44,.32+col)],1.93,'#ff6a03');
            for(let i=0;i<5;i++){
              const h=col*(.72+seed(i*31+j)*1.58);
              const d=rad+u*(1.38+seed(i+j)*3.42);
              path([at(d-.49,h*.71),at(d,h)],1.76,i%2?'#ffb63d':'#fffccc');
            }
          }
          ctx.globalAlpha=fade;
        }
        const flash=sat(1-Math.abs(age-.57)*4);
        for(let j=-3;j<=3;j++){
          const q=offset(p,r,v+j*.43);
          flare(ground(q,.38),73,'#ff9911',flash);
          if(flash>.04)glint(ground(q,.82),84,'#ffb634',flash);
        }
        flare(ground(offset(p,1+progress,v),1.1),164,'#ff8c11',sat(1-f*3.7));
        ctx.restore();
      }
      function launchTrails(){
        ctx.save();ctx.shadowBlur=0;
        for(const e of b.swarm.falling)if(e.art){
          const f=sat((t-e.t0)/e.air),violet=e.art==='binary';
          const hue=SpecialistArt.palette[c.major]||(violet?'#8646ff':'#ff8509');
          const trail=l=>{
            const q=offset({x:e.x0,y:e.y0},e.distance*l*(1.68-.68*l),e.angle);
            return ground(q,.26+(e.initialZ||0)*(1-l)+4*l*(1-l)*e.lift);
          };
          ctx.globalAlpha=1;
          if(!e.landed){
            const points=curve(9,l=>trail(Math.max(0,f-(1-l)*.26)));
            for(let j=1;j<=9;j++){
              ctx.globalAlpha=(1-f*f)*j/9;
              path([points[j-1],points[j]],j*1.45,hue+'94');
              path([points[j-1],points[j]],j*.34,violet?'#cefaff':'#fff6ac');
            }
            flare(trail(f),31,hue,.5);
            ctx.globalAlpha=.34;
            path([ground(offset(e,.42,0)),ground(offset(e,.42,Math.PI))],6,'#22162a');
          }else{
            const s=sat((t-e.t0-e.air)/.21);
            flare(ground(e,.15),50,hue,1-s);
            spray(e,s,violet?'#b2faff':'#ffde7a',10,1.4);
          }
        }
        ctx.restore();
      }
      const replay=CrewArts.echoActors(b);
      for(const echo of replay){
        const shade=echo.tone===1?'#64eaff':'#ff86de';
        ring(echo,.71,shade+'bc',t*3,5.2,1.4);
        const fx=echo.kit.fx;
        if(fx?.variant==='gravity'){
          const phase=1-fx.life/fx.duration;
          if(phase>.27&&phase<.72){
            // Sample the same virtual handle used by the skinned gloves.
            const trail=curve(6,l=>{
              const frame={...fx,life:Math.min(fx.duration,fx.life+l*.112)};
              const actor={...echo.pose,gasBattle:{p:echo,swarm:{crew:{major:'time'}},time:echo.t-l*.112}};
              const [x,y,z]=Surveyor.mount(actor,{...echo.kit,fx:frame}).at(1.06);
              return ground(offset(offset(echo,x,echo.yaw),y,echo.yaw+Math.PI/2),z);
            });
            path(trail,7,shade+'8f');path(trail,1.8,'#fffcff');flare(trail[0],18,shade,.71);
          }
        }
      }
      if(a2.second?.path){
        const route=a2.second.path;
        path(route.map(p=>ground(p)),1.6,color+'ac');
        ring(route[0],.91,color,t*3,5.4);light(ground(route[0]),3);
      }
      if(u?.id==='time'){
        const trail=u.track.filter((p,i)=>i%3===0);
        for(const side of [-1,1]){
          path(trail.map((p,i)=>ground(offset(p,.21*side,p.yaw+1.57),.45+.23*side+.16*Math.sin(t*11-i*.55))),1.8,side<0?'#64eaff99':'#ff9ae3b3');
        }
        for(let i=1;i<trail.length;i+=4){
          const p=trail[i];path([ground(p,.11),ground(p,.44)],1,'#96efff');
        }
      }
      if(u?.id==='rush'||a2.chain){
        ctx.save();ctx.shadowBlur=0;
        const tiles=fireTiles(),chain=a2.chain;
        const rand=i=>{const v=Math.sin(i*472.674+1.89)*34952;return v-Math.floor(v)};
        const pressure=chain?sat((t-chain.start)/.34):0;
        const fade=chain?sat((chain.end+1.32-t)/.85):1;
        // Break up the furrow with side fissures and retreating ribbons of plasma.
        (chain||u).lines.forEach(([p,q],leg)=>{
          const v=Math.atan2(q.y-p.y,q.x-p.x),axis=v+Math.PI/2;
          const end=chain?.nodes.find(n=>n.leg===leg&&n.last);
          const burned=end?sat((t-end.at+.22)/.35):0;
          const charge=pressure*(1-burned);
          const progress=!chain&&a2.motion&&!a2.motion.back&&leg===u.lines.length-1?
            1-(1-sat((t-a2.motion.start)/.23))**2:1;
          const at=(l,y=0,z=.095)=>ground(offset(interp(p,q,l*progress),y,axis),z);
          const seam=curve(32,l=>at(l,.126*(rand(l+leg)-.5)));
          ctx.globalAlpha=fade;
          path(seam,12+6*charge,'#2b0916ad');
          path(seam,7+6*charge,'#ff310baf');
          path(seam,2.6+2*charge,burned>.65?'#ff762a':'#fffac6');
          for(let i=0;i<18;i++){
            const f=rand(i+leg*29),s=i%2?1:-1;
            const d=(.23+rand(i+82)*.53)*s;
            const r=[at(f),at(f+.026,d*.41),at(f-.005,d*.6),at(f+.05,d)];
            path(r,3.6,'#42151aaa');path(r,1.3,burned>.4?'#ea5120':'#ffb849');
            const h=(f+t*1.7)%1;
            path([at(f,d*.35,h*.68),at(f,d*.4,h*.68+.059)],1.65,'#ffdd82');
          }
          if(!burned){
            for(const sign of [-1,1]){
              const d=sign*(.46-.4*pressure);
              path(curve(22,l=>at(l,d*Math.sin(l*3.14),.15+.15*Math.sin(5*l-7*t)**2)),1.8,'#ffba6a');
            }
            for(let j=0;j<4;j++)flare(at((j+.5)/4),46,'#ff490d',.23+charge*.64);
            flare(at(progress?1:0),43,'#ff8034',.8);
          }
        });
        for(const e of b.enemies)if(e.fuse&&e.hp>0){
          const f=(t-e.fuse.at)*6+e.seed;
          const base=ground(e,.29);
          flare(base,27,'#ff4012',.57+.28*Math.sin(f));
          for(let i=0;i<3;i++){
            const a=f*.45+i*tau/3;
            path([ground(offset(e,.66,a),.12),ground(offset(e,.48,a+.85),.46)],1.9,'#ffc05e');
          }
        }
        if(chain){
          // The flash moves with the damage front. Older eruptions cool into smoke.
          for(const [i,n] of chain.nodes.entries()){
            const age=t-n.at,big=n.final,life=big?1.55:.87;
            if(age<-.16||age>life)continue;
            const v=Math.atan2(n.end.y-n.start.y,n.end.x-n.start.x);
            const scale=big?2.43:n.last?1.37:1.04;
            const s=j=>rand(103*i+j+9);
            const f=sat(age/life),p=n.p;
            ctx.globalAlpha=1;
            if(age<0){
              flare(ground(p,.23),scale*69,'#ff5419',sat(1+age/.16));continue;
            }
            const hot=(1-sat(age/(big?.43:.25)))**2;
            if(big){
              // A broken skirt of dust spreads low, with a separate, faster incandescent rim.
              const front=1-(1-sat(age/.65))**3;
              for(let j=0;j<48;j++){
                const theta=tau*j/48+.15*s(j);
                const d=front*(3.05+1.32*s(j+20));
                const tip=ground(offset(p,d,theta),.15);
                if(!tip)continue;
                const radius=k*front*(24+30*s(j+33));
                ctx.save();ctx.translate(tip[0],tip[1]);ctx.scale(1,.51);ctx.rotate(theta);
                ctx.globalAlpha=.47*(1-f)**2;
                ctx.drawImage(tiles[10],-radius,-radius,radius*2,radius*2);
                ctx.restore();
                ctx.globalAlpha=.7*(1-front);
                const edge=ground(offset(p,d+.25,theta+.12),.19);
                path([ground(offset(p,d-.8,theta+.03)),tip,edge],1,'#ffb245ab',true);
                path([tip,edge],2.1,'#ffedb3');
              }
              ctx.globalAlpha=1;
            }
            for(let j=0;j<(big?17:8);j++){
              const a=s(j+4)*tau,delay=s(j+2)*.092;
              const u=sat((f-delay)*(1+s(j+1)*.43));
              if(!u||u===1)continue;
              const d=(.22+.86*s(j+21))*(1-(1-u)**6);
              const q=offset(p,scale*d,a);
              const z=scale*(.16+Math.sqrt(u)*(.38+1.56*s(j+44)));
              const center=ground(q,z);
              if(!center)continue;
              const r=k*scale*(13+27*s(j+3))*(.45+Math.sqrt(u));
              ctx.save();ctx.translate(...center.slice(0,2));ctx.rotate(a+u*(j%2?1:-1));
              ctx.globalAlpha=(1-u)**1.55;
              ctx.drawImage(tiles[Math.floor(u*12)],-r,-r,r*2,r*2);
              ctx.restore();
            }
            flare(ground(p,.46),scale*110,'#ff410a',.99*hot);
            flare(ground(p,.2),scale*71,'#ff9f17',.82*(1-f)**3);
            // Jets of ejecta lead the slower incandescent fragments.
            for(let j=0;j<(big?91:30);j++){
              const a=v+tau*s(70+j);
              const u=sat(f*(1.15+s(25+j)*1.38));
              const span=scale*(1.05+s(j)*2.38),h=scale*(.11+1.54*s(j+9));
              const point=(x,y=0)=>ground(offset(offset(p,span*x*(2-x),a),y,a+1.57),.19+4*h*x*(1-x));
              const head=point(u),tail=point(Math.max(0,u-.2*(1-u)));
              ctx.globalAlpha=(1-u)**.75;
              if(j%4===0){
                const d=.05+.095*s(j+4);
                path([head,point(u,d),point(u*.87,-d),point(u*.88,d)],1,'#371921',true);
                path([head,point(u,d)],1.7,'#ffbe57');
              }else{
                path([tail,head],3.5,'#ff470987');
                path([tail,head],1.2+s(j+11),j%3?'#ffde86':'#fffce1');
              }
            }
            ctx.globalAlpha=(1-f)**1.25;
            for(let j=0;j<(big?69:13);j++){
              const angle=tau*s(j+105),speed=s(j+211);
              const u=sat(f*(1.18+speed)-s(j+78)*.16);
              const at=l=>ground(offset(p,(1.18+2.5*speed)*scale*l*(1.52-.52*l),angle),.18+4*l*(1-l)*scale*s(j+44));
              if(u>0&&u<1)path([at(Math.max(0,u-.036)),at(u)],1+speed,'#ffdc70');
            }
            const center=ground(p,.56);
            if(center&&hot>0){
              const [x,y]=center,w=scale*k*(85+50*hot);
              ctx.globalAlpha=hot;
              path([[x-w,y],[x,y-4*k],[x+w,y],[x,y+4*k]],1,'#fff8bf',true);
              if(big){
                const top=ground(p,5.8);
                path([[x-26*k,y],top,[x+26*k,y]],1,'#ffffebaf',true);
                flare(top,88,'#ffba56',hot);
              }
            }
          }
          for(const e of b.swarm.falling)if(e.launched&&!e.landed){
            const f=sat((t-e.t0)/e.air);
            const trace=l=>{
              const d=e.distance*l*(1.68-.68*l);
              return ground(offset({x:e.x0,y:e.y0},d,e.angle),.21+4*e.lift*l*(1-l));
            };
            ctx.globalAlpha=.83*(1-f*f);
            const tail=curve(7,l=>trace(Math.max(0,f-(1-l)*.29)));
            for(let i=1;i<tail.length;i++){
              ctx.globalAlpha=(1-f*f)*i/7;
              path([tail[i-1],tail[i]],1+i*1.4,'#ff591da6');
              path([tail[i-1],tail[i]],.46*i,'#fff0ad');
            }
            flare(trace(Math.max(0,f-.037)),22,'#ff781c',.56*(1-f));
            const shadow=ground(e,.035);
            if(shadow){
              ctx.save();ctx.translate(shadow[0],shadow[1]);ctx.scale(1,.46);
              const radius=(32-e.z*3.5)*k;
              const blur=ctx.createRadialGradient(0,0,0,0,0,radius);
              blur.addColorStop(0,'#15091a');blur.addColorStop(1,'#25001400');
              ctx.globalAlpha=.72;ctx.fillStyle=blur;ctx.fillRect(-radius,-radius,radius*2,radius*2);
              ctx.restore();
            }
          }
        }
        ctx.restore();
      }
      if(u?.id==='well')binaryField(u);
      if(c.major==='wall'){
        if(u)bastion(o,yaw,3.22,u.level,sat((t-u.start)*3.4),sat(1-(t-(u.flash??-1))*4),u.side);
        else if(a2.second){
          for(let i=-2;i<=2;i++){
            const q=f=>offset(o,1.96,yaw+(i+f)*CrewArts.barrierArc/5);
            const plate=[ground(q(-.46)),ground(q(-.46),1.38),ground(q(0),1.62),ground(q(.46),1.38),ground(q(.46)),ground(q(-.46))];
            path(plate,0,'#ffbd6229',true);path(plate,1.5);
          }
        }
      }
      // Smaller than the signature arts: show the footprint, pulse direction and delay.
      function basicTrail(m){
        const p=m.p,q=m.z,v=m.yaw,r=m.r;
        const f=sat((t-m.start)/m.life),ease=1-(1-f)**3;
        ctx.save();ctx.shadowBlur=0;ctx.globalAlpha=1-f*f;
        if(m.type==='wind'){
          ctx.globalAlpha=.62*f;
          if(c.major==='time')path([ground(p,.48),ground(q,.48)],2,'#fda2e9');
          else ring(p,r*(1-.45*f),color,v+f,4.7);
        }else if(c.major==='rush'){
          const head=interp(p,q,sat(ease*1.5));
          streak(p,head,1-f*.47);
          for(const s of [-1,1]){
            const joint=offset(interp(p,head,.65),r*.55,v+s*1.59);
            arcGlow([ground(head),ground(joint),ground(offset(joint,r*.47,v+s*2.32))],1.4,color);
          }
          flare(ground(head),24,color,1-f);
        }else if(c.major==='gun'){
          const h=m.melee?.42:.79;
          const tip=interp(p,q,sat(f*6));
          arcGlow([ground(p,h),ground(tip,h)],2.1,color);
          for(const s of [-1,1])path([ground(offset(p,.18,v+s*1.57),h),ground(tip,h)],1.3,color);
          glint(ground(tip,h),48,color,1-f);
        }else if(c.major==='bot'){
          const drone=ground(p,1.63+f*.55);
          const target=ground(q,.59);
          arcGlow([drone,target],1.55,color);
          for(const s of [-1,1])path([drone,ground(offset(p,.57,v+s*1.7),2+f*.55),ground(offset(p,.34,v+s*2.6),1.68+f*.55)],1,color,true);
          flare(drone,17,color,.9);glint(target,32,color,1-f);
        }else if(c.major==='matter'){
          for(let j=0;j<11;j++){
            const dir=v+(m.stone?j*.287-1.43:j*2.4);
            const end=offset(p,r*ease*(.6+.4*(j%3)/2),dir);
            const h=m.stone?1.03:.23;
            const mid=interp(p,end,.53);
            const pts=[ground(mid),ground(offset(mid,.15,dir+1.57),h*.5),ground(end,h),ground(offset(mid,.15,dir-1.57))];
            path(pts,0,color+'8d',true);path(pts,1.2,'#dcffff');
          }
        }else if(c.major==='well'){
          for(let j=0;j<4;j++)arcGlow(curve(12,l=>ground(offset(p,r*(1-ease*.94)*(.15+.85*l),v+j*1.571+l*1.64+f*2),.16+.2*(1-l))),1.5,color);
          flare(ground(p),35,color,ease);
          if(m.slam&&f>.45){
            const implosion=(f-.45)/.55;
            ctx.globalAlpha=1-implosion;
            for(let j=0;j<5;j++)ring(p,3.3*Math.sqrt(implosion),color,j*tau/5+implosion,.89,2.3);
          }
        }else if(c.major==='life'){
          const stem=x=>ground(interp(p,q,x),.42+.88*Math.sin(x*Math.PI));
          for(let j=0;j<2;j++)path(curve(14,l=>ground(offset(interp(p,q,l),.18*Math.sin(l*tau*2+j*Math.PI),v+1.57),.42+.88*Math.sin(l*Math.PI))),1.8,color);
          flare(stem(ease),21,color,1);ring(q,.73*ease,color,v+3*f,4);
        }else if(c.major==='wall'){
          for(let i=0;i<5;i++){
            const mid=offset(p,1.6*ease,v);
            const point=(l,h)=>ground(offset(mid,(i+l-2)*.81,v+1.571),h);
            const pts=[point(-.46,.1),point(-.46,.82),point(0,1.04),point(.46,.82),point(.46,.1)];
            path(pts,0,color+'46',true);path(pts,1.4,color);
          }
        }else{
          const end=interp(p,q,ease);
          arcGlow([ground(p,.38),ground(end,.38)],1.7,'#80edff');
          for(let i=0;i<3;i++)ring(end,r*ease,color,v+i*2.094+f,1.31,2);
          glint(ground(end,.38),38,color,1-f);
        }
        ctx.restore();
      }
      const specialist=SpecialistArt.owns(c.major);
      if(c.major==='well'||c.major==='wall'||specialist)launchTrails();
      if(specialist)SpecialistArt.paint(ctx,b,k,{path,ground,flare,glint,seed,sat,offset,interp,curve,spray,arcGlow,fireTiles});
      if(a2.repeller){
        const field=a2.repeller,age=t-field.start;
        const pulse=field.deflected?sat(1-(t-field.spark)/.38):0;
        ctx.save();ctx.globalAlpha=sat((field.until-t)*4);
        for(let i=0;i<8;i++){
          const v=i*tau/8+age*.86,h=field.r;
          const phase=(age*2.35+i*.25)%1;
          ring(o,h,'#582993',v,.63,5);
          ring(o,h,field.deflected?'#9894c1':'#d6b5ff',v,.63,1.9);
          if(pulse>0){
            ring(o,h*(1.2-.92*pulse),'#8afaff',v,.67,4*pulse);
            flare(ground(offset(o,h*(1.2-.92*pulse),v),.42),32,'#88ecff',pulse);
          }
          const arrow=(r,w)=>ground(offset(o,r,v+.3+w),.29+.33*phase);
          const d=h-.95+phase*.95;
          arcGlow([arrow(d-.28,-.12),arrow(d,0),arrow(d-.28,.12)],1.5,'#b46eff');
          flare(ground(offset(o,h,v),.18),21,'#a357ff',.46);
        }
        ctx.restore();
      }
      for(const m of a2.fx){
        if(m.type==='recharge'){
          const f=sat((t-m.start)/m.life);
          ctx.save();ctx.globalAlpha=1-f*f;
          for(let i=0;i<10;i++){
            const v=i*tau/10+f*.6,d=offset(o,.82,v);
            arcGlow([ground(d,.1+f),ground(d,.55+f*1.25)],1.3,'#56ffe4');
          }
          ctx.restore();continue;
        }
        if(m.type==='basic'||m.type==='wind'){basicTrail(m);continue}
        if(specialist&&m.type!=='awake')continue;
        const f=Math.min(1,(t-m.start)/m.life),q=m.p,r=m.r;
        ctx.globalAlpha=1-f*f;
        if(m.type==='awake'){
          flare(ground(q,.9),95,color,(1-f)*.78);
          for(let i=0;i<14;i++){
            const v=i*tau/14+t*.52,d=offset(q,r*(1.16-f*.9),v);
            path([ground(d,.2),ground(d,.3+Math.sin(Math.PI*f)*(i%3+1))],1.6,ink);
          }
        }else if(m.type==='binary'){
          binaryBlast(m,t-m.start);
        }else if(m.type==='fan'){
          shieldBlow(m,t-m.start);
        }else if(m.type==='echo'||m.type==='copy'){
          const shade=m.type==='copy'?'#67e8ff':'#ff86de';
          const z=ground(q,.2);flare(z,86*(1-f),shade,1-f);
          spray(q,f,shade,29,r*1.2);
          for(let i=0;i<12;i++){
            const v=i*tau/12,base=offset(q,r*(1-(1-f)**4),v);
            const peak=ground(base,Math.sin(Math.PI*f)*(i%3?1:1.7));
            path([ground(base),peak,ground(offset(base,.34,v+1.57))],1,shade+'8f',true);
            path([ground(base),peak],1.3,'#fef5ff');
          }
          if(Math.hypot(q.x-m.z.x,q.y-m.z.y)>.12)streak(q,m.z);
        }else if(m.type==='slash'){
          const v=Math.atan2(m.z.y-q.y,m.z.x-q.x);
          for(const sign of [-1,1]){
            const head=ground(interp(q,m.z,sat(f*2.3)),.84);
            const tail=ground(offset(q,sign*1.15,v+1.57),sign>0?1.9:.3);
            path([tail,head,ground(q,.6)],1,'#ff5c297d',true);path([tail,head],3,'#fff4ca');
            flare(head,64,'#ff6022',.83*(1-f));
          }
          spray(m.z,f,'#ffad4b',24,3.3,v,2.4);
        }else if(m.type==='rift'||m.type==='fault'){
          rupture(q,m.z,f,m.type==='rift'?'#ff6425':'#ffba49',1.22);
          spray(interp(q,m.z,.55),f,'#ffbb69',32,4.25);
        }else if(m.type==='repel'){
          const radius=r*(1-(1-f)**3);
          for(let i=0;i<12;i++){
            const v=i*tau/12;
            const lip=Array.from({length:9},(_,j)=>ground(offset(q,radius,v+j*.059),.19+.84*Math.sin(Math.PI*f)*Math.sin(Math.PI*j/8)));
            arcGlow(lip,2.2,'#b669ff');
            const ray=d=>ground(offset(q,d,v),.45);
            path([ray(radius*.58),ray(radius)],1.8,'#efd3ff');
          }
          spray(q,f,'#cbabff',38,r);
        }else if(m.type==='parry'){
          for(let j=0;j<3;j++)ring(q,r*Math.max(.1,1-(1-f)**3-j*.11),j===1?'#fff8bd':color,m.yaw-.63,1.26,3);
        }else if(m.type==='reversal'){
          path(Array.from({length:30},(_,i)=>ground(offset(m.z,r,Math.atan2(q.y-m.z.y,q.x-m.z.x)+i*.157+f*1.4),.34+i*.035)),5,'#fff0d2');
        }else if(m.type==='crack'){
          ctx.globalAlpha=.55+.4*f;
          for(let i=0;i<6;i++)ring(q,r*(1-f*.8),color,i*1.047+f,.78,1.6);
        }else{
          const radius=m.type==='implosion'?r*(1-f):r*(1-(1-f)**3);
          for(let j=0;j<10;j++){
            const v=j*.628+f*.45;
            ring(q,radius,color,v,.49,2.4);light(ground(offset(q,radius,v),.22+f*(j%3)*.4),1.5);
          }

        }
      }
      ctx.globalAlpha=1;
    }
    if(a){
      if(a.id==='time'&&a.lane){
        const l=a.lane,dx=Math.cos(a.yaw),dy=Math.sin(a.yaw);
        const point=(x,y,h=.11)=>pt(a.p.x+dx*x-dy*y,a.p.y+dy*x+dx*y,h);
        const left=l.at-t,live=l.at<a.start+a.duration;
        const phase=live?Math.max(0,Math.min(1,1-left/l.window)):0;
        const hue=l.armed?'#85fffa':color;
        if(live&&l.length>.1){
          ctx.save();
          ctx.shadowColor=hue;ctx.shadowBlur=5*k;
          const w=l.width,d=l.length;
          path([point(0,w),point(d,w),point(d,-w),point(0,-w)],1,hue+(l.armed?'42':phase?'29':'10'),true);
          for(const sign of [-1,1]){
            const y=sign*w;
            path([point(0,y),point(d,y)],1.25,hue+'af');
            path([point(d-.4,y),point(d,y),point(d,y*.7)],2.1,hue);
            if(phase){
              const v=y*(1-phase);
              path([point(.05,v),point(d,v)],3,hue+'77');
              path([point(.05,v),point(d,v)],1.2,'#fffaff');
              light(point(d,v),2);
            }
          }
          ctx.restore();
        }
      }else if(['well','matter'].includes(a.id)){
        const o=a.end,r=a.id==='well'?(a.master?7:5):4.2;
        ring(o,r,color+'88');
        if(a.id==='well'){
          for(let i=0;i<4;i++)ring(o,r*(1-((t+i*.25)%1)),color,t*4+i*1.57,3.9);
          light(pt(o.x,o.y,.3),5);
        }else for(let i=0;i<18;i++){
          const x=o.x+Math.cos(i*2.4)*Math.sqrt(i),y=o.y+Math.sin(i*2.4)*Math.sqrt(i);
          path([pt(x,y,0),pt(x,y,.28+.22*Math.sin(i+t*5))],2);
        }
      }
    }
    for(const m of c.marks){
      const u=Math.min(1,(t-m.t)/m.life);
      ctx.globalAlpha=1-u*u;
      if(m.type==='sporeBurst'){
        // Seed husks curl out from the cast position while the spores drift up.
        ctx.save();ctx.shadowColor='#3bff94';ctx.shadowBlur=9*k;
        for(let j=0;j<11;j++){
          const a=j*2.39996,phase=(j%4)*.042;
          const v=Math.max(0,(u-phase)/(1-phase)),r=(1-(1-v)**4)*(2.25+j%3*.54);
          if(!v)continue;
          const tip=(f,w,h)=>pt(m.x+r*f*Math.cos(a+w),m.y+r*f*Math.sin(a+w),h);
          const head=tip(1,.13,.28+v*.64),tail=tip(.25+v*.65,0,.17);
          path([tail,tip(.72,-.15,.6),head,tip(.79,.22,.34)],1,'#44ff9885',true);
          path([tail,tip(.74,0,.42),head],1.8,'#caffa9');
          light(head,2.5*(1-v)+.6);
          light(tip(.66,.18,v*1.75),1.45);
        }
        ctx.restore();
      }else if(m.type==='railStep'){
        const dx=b.p.x-m.x,dy=b.p.y-m.y,len=Math.hypot(dx,dy);
        if(len<.1)continue;
        ctx.save();ctx.shadowColor='#57cfff';ctx.shadowBlur=7*k;
        for(const side of [-1,1]){
          const point=(f,w,h)=>pt(m.x+dx*f-side*dy*w/len,m.y+dy*f+side*dx*w/len,h);
          const start=point(u**2,.5,.19),end=point(1,.26,.54);
          path([start,point(.83,.49,.34),end],4,'#50c9ff98');
          path([start,point(.83,.49,.34),end],1.3,'#d7faff');
          for(let i=0;i<5;i++)light(point((i+u)/5,.48+i*.035,.18+.19*(i%2)),1.35);
        }
        ctx.restore();
      }else if(m.type==='waveLock'){
        // A single broken clock face expands from contact, not the player.
        const r=m.r*(1-(1-u)**5),step=Math.PI/12;
        ctx.save();ctx.shadowColor='#47e9ff';ctx.shadowBlur=6*k;
        ctx.globalAlpha=(1-u)**1.4;
        ring(m,r,'#51dfff5c',0,6.29,7);
        for(let i=0;i<24;i++){
          const a=i*step,major=i%3===0;
          const point=d=>pt(m.x+Math.cos(a)*d,m.y+Math.sin(a)*d,.14);
          ring(m,r,major?'#f1ffff':'#7af4ff',a+.024,step-.048,major?2:1);
          path([point(r),point(r*(major?.89:.96))],major?2:1,'#c4ffff');
        }
        ctx.restore();
      }else if(m.type==='lock'){
        // A broken dial and still hands are attached to the affected
        // body. Do not tint or pause the rest of the battlefield.
        const age=t-m.t,release=Math.max(0,(age-m.duration)/.19);
        const snap=Math.min(1,age/.085),turn=Math.PI*2;
        const center=pt(m.x,m.y,.7*m.scale),rim=pt(m.x,m.y,1.7*m.scale);
        if(!center||!rim)continue;
        const r=Math.max(13*k,Math.hypot(rim[0]-center[0],rim[1]-center[1])*.86)*(1.25-.25*snap);
        const dial=(a,v)=>[center[0]+r*Math.cos(a)*v,center[1]+r*Math.sin(a)*v];
        ctx.save();ctx.globalAlpha=1-release;ctx.shadowColor='#50edff';ctx.shadowBlur=6*k;
        const ice=m.fallen?'#ffb0ea':'#91fbff',white='#f2ffff';
        if(m.nearby){
          // Keep the frozen silhouette readable even inside a pack.
          const x=center[0],y=center[1]-r-6*k;
          for(const s of [-1,1]){
            const dx=s*k*(3.3+13*release**2);
            const bar=[[x+dx,y-5*k],[x+dx,y+5*k]];
            path(bar,6,'#092840');path(bar,3.3,white);
            const a=s===1?0:Math.PI;
            path(Array.from({length:12},(_,j)=>dial(a-.86+j*.156,1+release**2*.5)),2,ice);
          }
          ctx.restore();continue;
        }
        if(m.fallen)ctx.shadowColor='#f078cd';
        for(let j=0;j<12;j++){
          const a=j*turn/12-Math.PI/2,scatter=release*release*(.5+(j%5)*.23);
          const arc=Array.from({length:6},(_,n)=>dial(a+.046+n*.085,1+scatter));
          path(arc,3.5,'#092d49ac');path(arc,1.45,j%3?ice:white);
          path([dial(a,.98+scatter),dial(a,(j%3?.90:.76)+scatter)],j%3?1:2,white);
          if(release)light(dial(a,1+scatter),1.5*(1-release));
        }
        if(!release){
          const v=-Math.PI/2-(1-snap)**2*2.4;
          path([dial(v,.74),center,dial(v+2,.5)],4,'#102849');path([dial(v,.74),center,dial(v+2,.5)],1.8,ice);
          light(center,2.4);
          if(m.interrupted){
            const x=center[0],y=center[1]-r-9*k;
            for(const s of [-1,1])path([[x+s*3*k,y-4*k],[x+s*3*k,y+4*k]],3.4,white);
          }
        }
        ctx.restore();
      }else if(m.type==='beat'){
        const dx=m.tx-m.x,dy=m.ty-m.y;
        const hue=m.armed?'#7efffc':color;
        const blade=(x,s)=>pt(m.x+dx*x-Math.sin(m.yaw)*s,m.y+dy*x+Math.cos(m.yaw)*s,.42+.35*x);
        const span=Math.min(1,u*5+.2);
        ctx.save();ctx.shadowColor=hue;
        for(const s of m.armed?[-1,1]:[1]){
          const edge=Array.from({length:15},(_,i)=>{
            const x=span*i/14;
            return blade(x,s*((x-.5)*1.7+Math.sin(x*Math.PI)*.37));
          });
          path(edge,m.hits?10:3,hue+'63');path(edge,m.hits?4:1.5,hue);
          if(m.hits){path(edge,1.65,'#fffaff');light(edge.at(-1),3*(1-u))}
        }
        ctx.restore();
      }else if(m.r){
        const r=m.r*(1-(1-u)**3);
        ring(m,r,color,0,6.29,3);ring(m,r*.93,'#ffffff88');
        if(m.type==='shards'||m.type==='barrier')for(let i=0;i<16;i++){
          const x=m.x+r*Math.cos(i*Math.PI/8),y=m.y+r*Math.sin(i*Math.PI/8);
          path([pt(x,y,.12),pt(x,y,1.4*(1-u))],m.type==='shards'?3:6);
        }
      }else{
        const from=pt(m.x,m.y,m.type==='drone'?2:1),to=pt(m.tx,m.ty,.72);
        if(!from||!to)continue;
        const w=m.type==='slash'?21:m.type==='ray'?10:5;
        path([from,to],w,color+'79');path([from,to],w*.4,color);path([from,to],1.5,'#fff');
        light(m.type==='siphon'?to.map((v,i)=>v+(from[i]-v)*u):to,2.6);
      }
    }
    ctx.restore();
  }
  return {paths,portrait,effects};
})();
