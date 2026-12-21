// World-space effects for the four ranged and support disciplines.
const SpecialistArt=(()=>{
  const palette={gun:'#ff971d',bot:'#2ccaff',matter:'#33e8f7',life:'#9df448'};
  const owns=id=>Object.hasOwn(palette,id);
  function paint(ctx,b,k,brush){
    const {path,ground,flare,glint,seed,sat,offset,interp,curve,spray,arcGlow,fireTiles}=brush;
    const c=b.swarm.crew,a=c.arts,id=c.major,t=b.time,p=b.p,u=a.ult,s=a.second;
    const color=palette[id],tau=Math.PI*2,point=(q,z=.18)=>ground(q,z);
    const alpha=v=>ctx.globalAlpha=sat(v);
    const stroke=(pts,w,shade)=>path(pts,w,shade);
    const fill=(pts,shade)=>path(pts,1,shade,true);
    const glow=(pts,w,hue=color)=>arcGlow(pts,w,hue);
    function sheen(q,r,shade,amount){
      if(!q)return;
      ctx.save();ctx.translate(q[0],q[1]);ctx.scale(1,.46);
      flare([0,0],r,shade,amount);ctx.restore();
    }
    function plasma(q,z,h,r,shade,f){
      const foot=point(q,z),top=point(q,z+h);
      if(!foot||!top)return;
      const [x,y]=foot;
      const beam=ctx.createLinearGradient(x,y,top[0],top[1]);
      beam.addColorStop(0,'#ffffff');beam.addColorStop(.23,shade+'c9');beam.addColorStop(1,shade+'00');
      ctx.save();ctx.globalAlpha*=sat(f);ctx.globalCompositeOperation='lighter';
      fill([[x-r*k,y],[x+r*k,y],[top[0]+r*k*.42,top[1]],[top[0]-r*k*.42,top[1]]],beam);
      stroke([top,foot],2,beam);ctx.restore();
    }
    function reticle(q,r,v,hue,n=4){
      for(let i=0;i<n;i++){
        const angle=v+i*tau/n;
        const at=(d,x)=>point(offset(q,d,angle+x));
        stroke(curve(8,l=>at(r,(l-.5)*3.3/n)),2.1,hue);
        stroke([at(r+.16,0),at(r-.16,0)],1.6,'#ffffdc');
        fill([at(r-.22,0),at(r-.03,.108),at(r-.03,-.108)],hue);
      }
    }
    function lance(q,z,f,r,windup){
      const v=Math.atan2(z.y-q.y,z.x-q.x),len=Math.hypot(q.x-z.x,q.y-z.y);
      const pt=(l,d,h)=>point(offset(interp(q,z,l),d,v+1.57),h);
      if(windup){
        for(const j of [-1,1]){
          const y=r*j;
          stroke([pt(0,y,.11),pt(1,y,.11)],1.6,'#ffb34c');
          for(let i=0;i<16;i++){
            const x=(i+f*2)%16/16;
            stroke([pt(x,y,.15),pt(x+.017,y*.82,.15)],2,'#fff4ad');
          }
        }
        fill([pt(0,r),pt(1,r),pt(1,-r),pt(0,-r)],'#ff681028');
        glow([pt(0,0,.71),pt(1,0,.71)],1+f);
        reticle(z,1.4-f*.93,t*4,color);
        flare(pt(0,0,.7),71,color,f);
        return;
      }
      const hot=(1-sat(f*2.3))**2,reach=sat(f*12),tiles=fireTiles();
      const seam=curve(58,x=>pt(x*reach,(seed(x)-.5)*.31,.14));
      alpha(1-f);stroke(seam,13,'#36101de8');stroke(seam,6,'#f44108');stroke(seam,2.2,'#ffed83');
      for(let i=0;i<Math.ceil(len);i++){
        const x=(i+.35)/len,age=sat(f-x*.081);
        if(x>reach)continue;
        const node=interp(q,z,x),puff=pt(x,0,.1+.62*age);
        if(puff){
          ctx.save();ctx.translate(...puff.slice(0,2));ctx.rotate(i+f);
          ctx.globalAlpha=.81*(1-age)**2;
          const w=k*(22+24*seed(i))*(.42+age);
          ctx.drawImage(tiles[Math.min(11,Math.floor(2+age*14))],-w,-w,w*2,w*2);ctx.restore();
        }
        if(i%3===0){
          plasma(node,.1,5.5+seed(i+3)*3,15,'#ff6d16',hot);
          flare(pt(x,0,.68),97,color,hot*.88);
          spray(node,age,'#ffbb32',22,4.12,v,3.2);
        }
      }
      alpha(1-sat(f*1.83));glow([pt(0,0,.72),pt(reach,0,.72)],2+hot*10,'#ff7414');
      for(const j of [-1,1])glow([pt(0,j*f*2,.7),pt(reach,j*f*2,.7)],1.6,'#ffce39');
      alpha(1);glint(pt(reach,0,.72),190,color,hot);
    }
    function robot(q,i,h,elite,bank){
      const origin=point(q,h);
      if(!origin)return;
      const [x,y]=origin;
      ctx.save();ctx.translate(x,y);ctx.rotate(bank);ctx.scale(k*(elite?1.28:1),k*(elite?1.28:1));
      const hull=ctx.createLinearGradient(0,-12,0,10);
      for(const [l,c] of [[0,'#9ab8cf'],[.23,'#f1fcff'],[.34,'#5984a7'],[.55,'#0b223b'],[.85,'#305272'],[1,'#0e1621']])hull.addColorStop(l,c);
      for(const sign of [-1,1]){
        ctx.save();ctx.scale(sign,1);
        const fin=[[3,2],[9,-6],[20,-11],[18,0],[12,6],[5,5],[3,2]];
        stroke(fin,3,'#061829');fill(fin,hull);
        stroke([[17,-8],[14,0],[8,3]],1.6,'#53faff');
        fill([[10,5],[15,4],[13,14+3*Math.sin(t*19+i)]],'#71f5ffbc');
        flare([12,6],14,'#00adff',.93);ctx.restore();
      }
      fill([[-9,-2],[-4,-10],[5,-10],[9,-2],[6,7],[0,10],[-6,7]],hull);
      stroke([[-6,1],[0,4],[6,1]],3,'#001530');
      stroke([[-4,1],[0,3],[4,1]],1.6,'#d3fcff');
      flare([0,1],12,'#39ccff');ctx.restore();
    }
    function fleet(){
      if(s||u?.remote){
        const q=s?.p||u.beacon;
        reticle(q,.94,t*1.53,color,3);
        plasma(q,.12,2.46,8,color,.83);
        const v=point(q,1.68);
        if(v)glint(v,54,color,.87);
      }
      if(c.active)for(let i=0;i<(c.active.master?3:2);i++)robot(FieldCrew.orbit(b,c.active,i),i,2.04,false,.13*Math.cos(t*4+i));
      if(!u)return;
      const d=CrewArts.swarmCenter(b);
      for(const [i,q] of u.ships.entries()){
        const angle=Math.atan2(q.y-d.y,q.x-d.x),h=2.14+.34*Math.cos(t*3+i);
        const span=Math.hypot(q.x-d.x,q.y-d.y);
        const trail=curve(18,x=>point(offset(d,span,angle-x*.95),h+x*.25));
        alpha(sat((t-u.start)*2)*.6);stroke(trail,5,'#0e8dff62');stroke(trail,1.45,color);
        alpha(1);robot(q,i,h,true,.21*Math.cos(angle));
      }
    }
    function ice(q,r,f,burst){
      const reach=r*(burst?1-(1-sat(f*3))**3:sat(f*4));
      const decay=burst?1-f*f:1;
      alpha(decay);sheen(point(q),r*44,'#0ccfd5',.43);
      for(let i=0;i<17;i++){
        const v=i*2.399,span=reach*(.55+.48*seed(i+42));
        const at=(d,l=0)=>point(offset(offset(q,span*d,v),l,v+1.57),.09);
        const seam=curve(9,x=>at(x,.54*(seed(x+i)-.5)));
        alpha(decay*(burst?.75:.44));stroke(seam,5.6,'#236f7b71');stroke(seam,1.32,'#bdfff9');
        for(let j=2;j<8;j+=2)stroke([seam[j],at(j/9+.12,.46),at(j/9+.21,.54)],1.24,'#9cfdf2');
      }
      alpha(decay);
      for(let i=0;i<32;i++){
        const v=i*2.4,dist=reach*(.22+seed(i+8)*.8),base=offset(q,dist,v);
        const a=seed(i+20),w=(.08+.33*a)*(burst?1:.62);
        const life=burst?sat((f-.1*seed(i))*1.18):.22;
        const lift=burst?Math.sin(Math.PI*life)*2.4*a:0;
        const height=burst?(.46+2.36*a)*Math.sin(Math.PI*Math.sqrt(life)):(.21+.42*a)*sat(f*5);
        const tip=point(offset(base,height*.48,v),lift+height);
        const foot=l=>point(offset(base,w*l,v+1.57),lift+.13);
        const facet=point(offset(base,w*.56,v),lift+height*.46);
        const root=point(base,lift);
        const left=foot(-1),right=foot(1);
        if(!root||!tip||!left||!right)continue;
        const g=ctx.createLinearGradient(root[0],root[1],tip[0],tip[1]);
        g.addColorStop(0,'#17478e');g.addColorStop(.31,'#2facc9');g.addColorStop(.55,'#91f9ff');g.addColorStop(.76,'#2187cb');g.addColorStop(1,'#fbffff');
        fill([left,facet,tip],g);fill([tip,facet,right],'#39c9ddc7');fill([left,right,facet],'#1e5583');
        stroke([left,facet,tip],.93,'#cdffff');
        stroke([foot(-1),tip,foot(1)],1.12,'#a0ffef');
        if(i%4===0)flare(tip,30,'#36dbff',burst?.72:.31);
      }
      if(burst){
        flare(point(q,1),181,'#4feeff',sat(1-f*2.3));glint(point(q,1),237,color,1-f*2);
        spray(q,f,'#d5ffff',69,r*1.47);
      }
      alpha(1);
    }
    function tendril(q,z,v,phase,hot=false){
      const angle=Math.atan2(z.y-q.y,z.x-q.x);
      const at=l=>{
        const f=Math.sin(Math.PI*l),bend=Math.sin(l*6+v+t*2)*.43;
        return point(offset(interp(q,z,l),bend*f,angle+1.57),1-.4*l+f*(hot?1.61:.18+.21*Math.cos(l*9+t*3)));
      };
      const pts=curve(25,at);
      stroke(pts,hot?8:4,hot?'#50ff777f':'#126e3abd');stroke(pts,hot?3.5:1.75,hot?'#fcffb5':'#bafa73');
      for(let l=3;l<25;l+=5){
        const a=pts[l],z=pts[l+2];
        if(!a||!z)continue;
        const dx=z[0]-a[0],dy=z[1]-a[1],len=Math.hypot(dx,dy)||1;
        const d=(l%2?1:-1)*k*(hot?5:3)/len;
        fill([a,[a[0]+dx*.58-dy*d,a[1]+dy*.58+dx*d],z],'#d3fc79ad');
      }
      const head=at(phase);
      flare(head,hot?76:23,'#8ef648',.95);
      if(hot)glint(head,74,'#e4ff94',1);
    }
    function blossom(q,r,f,pulse){
      const size=pulse?r*(1-(1-sat(f*2))**3):r;
      const decay=pulse?1-f*f:1;
      for(let j=0;j<9;j++){
        const angle=j*tau/9+t*.12;
        const petal=(l,sign)=>{
          const x=Math.sin(l*Math.PI);
          return point(offset(q,size*l,angle+sign*x*.29+.14*l),.15+x*(pulse?1.4*(1-f):.16));
        };
        const blade=[...curve(11,x=>petal(x,1)),...curve(11,x=>petal(1-x,-1))];
        alpha(decay);fill(blade,pulse?'#70f48f42':'#7cfc6112');
        stroke(blade,pulse?1.85:1,pulse?'#dbff91':'#d8ff7665');
        if(pulse)glow(curve(13,x=>petal(x,0)),1.26,'#cbff4f');
      }
      for(let i=0;i<43;i++){
        const h=pulse?f:(seed(i)+t*.57)%1,base=offset(q,size*(.42+.57*seed(i+7)),i*2.399+h*.21);
        alpha(decay*Math.sin(Math.PI*h));
        const head=point(base,.18+2.67*h*seed(i+46));
        flare(head,9+5*seed(i),'#bdff49',.93);
      }
      alpha(decay);
      if(pulse){
        plasma(q,.1,4,15,'#83ff63',1-f);
        flare(point(q,.71),126,color,1-f);spray(q,f,'#d3ff86',27,r);
      }
      alpha(1);
    }
    ctx.save();ctx.shadowBlur=0;
    if(s?.target){
      reticle(s.p,1.02,-t*1.4,color);
      flare(point(s.p,.72),32,color,.67);
    }
    if(id==='bot')fleet();
    if(id==='life'&&u){
      blossom(p,7.6,0,false);
      CrewArts.linkList(b).forEach((e,i)=>{
        tendril(p,e,i,(t*1.84+i*.3)%1);
        reticle(e,.67,t+i,color,3);
      });
    }
    if(id==='matter'&&u){
      if(u.phase==='ice')ice(u.p,5.35,t-u.flip,false);
      else{
        alpha(sat((t-u.flip)*3));
        for(let j=0;j<27;j++){
          const v=j*2.4+t*.31,d=4.9+.31*Math.sin(t*3+j);
          const q=offset(u.p,d,v);
          alpha(.65);
          const h=1.35+.61*Math.sin(t*2+j);
          fill([point(q,h),point(offset(q,.17,v)),point(offset(q,.24,v+2))],'#9efff5bb');
          stroke([point(q,h),point(q)],1.56,'#d3ffff');
          flare(point(q,h),16,color,.64);
        }
        alpha(1);
      }
    }
    if(a.hammerSpot)reticle(a.hammerSpot,.55,t,color);
    for(const m of a.fx){
      const f=sat((t-m.start)/m.life),q=m.p,z=m.z;
      alpha(1);
      switch(m.type){
        case 'lane':case 'orbital':lance(q,z,f,m.r,m.type==='lane');break;
        case 'sidestep':{
          const v=Math.atan2(z.y-q.y,z.x-q.x);
          for(let i=-1;i<=1;i++){
            const p=u=>point(offset(interp(q,z,u),i*.34,v+Math.PI/2),.51+i*.22);
            alpha(1-f);glow([p(f*f),p(1-(1-f)**3)],2.5,color);
            flare(p(1-(1-f)**3),28,color);
          }
          break;
        }
        case 'refract':case 'wingRay':{
          const h=m.height??(m.type==='wingRay'?2.2:.93);
          const from=m.ship!=null&&u?.ships?.[m.ship]||q;
          const beam=[point(from,h),point(z,.52)];
          alpha((1-f)**1.4);glow(beam,3.2,color);flare(beam[1],64,color);
          if(m.height!=null)flare(beam[0],30*(1-f),color);
          if(m.type==='refract'){
            const v=Math.atan2(z.y-from.y,z.x-from.x);
            const tip=interp(from,z,sat(.08+f*2.7));
            const tail=offset(tip,.46,v+Math.PI);
            glow([point(offset(tail,.29,v+1.57),.76),point(tip,.76),point(offset(tail,.29,v-1.57),.76)],2.6,color);
          }
          spray(z,f,color,13,1.93);break;
        }
        case 'uplink':case 'dive':{
          alpha(1-f);reticle(q,m.r*(.28+.72*Math.sin(Math.PI*.83*f)),t*2,color,6);
          plasma(q,.1,6.5,16,color,1-f);
          if(m.type==='dive'){
            for(let j=0;j<4;j++){
              const from=offset(q,4.3,j*1.57+t*.42);
              glow([point(from,4.7),point(q,.32)],3.12,color);
            }
            spray(q,f,'#9deaff',54,5.1);flare(point(q,.45),166,color,1-f);
          }
          break;
        }
        case 'geode':case 'freeze':ice(q,m.r,f,true);break;
        case 'seedPulse':blossom(q,m.r||2.45,f,true);break;
        case 'transfer':
          alpha(1-f*f);tendril(q,z,2,sat(f*3.2),true);
          if(m.returnTo&&f>.31)tendril(z,m.returnTo,0,sat((f-.31)*1.6),true);
          break;
      }
    }
    ctx.restore();
  }
  return {paint,owns,palette};
})();
