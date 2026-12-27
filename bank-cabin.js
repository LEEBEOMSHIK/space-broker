const BankCabin=(()=>{
  // The aft equipment bay and the landing ramp share the bank's world coordinates.
  const cx=26,hatch=4.6,foot=7.8,deck=3.45,halfDoor=1.22;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const smooth=t=>t*t*(3-2*t);
  function board(b){
    b.cabin={slide:0,opening:false,atLocker:false,lockerSlide:0,outside:false,stepDistance:0,drawAge:1,primary:b.kit.ranged};
    b.kit.aimPitch=-.57;
    b.cabin.location={x:cx,y:.3};
    Object.assign(b.p,b.cabin.location);b.g.deckLift=deck-PlanetSurface.height(b.p.x,b.p.y);
  }
  function station(b){
    if(Math.hypot(b.p.x-28.55,b.p.y-1.5)<1.5)return 'locker';
    if(Math.abs(b.p.x-cx)<1.35&&b.p.y>hatch-1.55&&b.p.y<=hatch-.26)return 'door';
    return null;
  }
  function use(b){
    const c=b.cabin;
    if(station(b)==='locker'){c.atLocker=!c.atLocker;return}
    if(station(b)==='door')c.opening=!c.opening;
  }
  function step(b,input,dt){
    const c=b.cabin,p=b.p,g=b.g,ox=p.x,oy=p.y;
    c.slide=clamp(c.slide+(c.opening?dt:-dt)/.95,0,1);
    c.lockerSlide=clamp(c.lockerSlide+(c.atLocker?dt:-dt)*3.2,0,1);
    c.drawAge=Math.min(1,c.drawAge+dt/.42);
    const lowReady=-.57-.38*smooth(c.lockerSlide)-.27*(1-smooth(c.drawAge));
    b.kit.aimPitch+=(lowReady-b.kit.aimPitch)*(1-Math.exp(-dt*16));
    const speed=(input.run?4:2.8)*dt/Math.max(1,Math.hypot(input.side,input.forward));
    const corridor=y=>y>hatch-.29;
    const gap=halfDoor*travel(c.slide)-.27;
    let nx=p.x-input.side*speed,ny=p.y+input.forward*speed;
    nx=corridor(p.y)?clamp(nx,cx-halfDoor+.22,cx+halfDoor-.22):clamp(nx,22.98,28.95);
    // The cabinet and wall ribs are solid. Slide along their inner edges.
    if(Math.abs(p.y-1.5)<1.14)nx=Math.min(nx,28.55);
    if(Math.abs(ny-1.5)<1.14&&nx>28.55)ny=p.y;
    if(ny>hatch-.29&&p.y<hatch+.30&&Math.abs(nx-cx)>gap)ny=Math.min(ny,hatch-.30);
    if(corridor(ny)&&Math.abs(nx-cx)>halfDoor-.22)ny=p.y;
    p.x=nx;p.y=Math.max(-.84,ny);
    if(station(b)!=='locker')c.atLocker=false;
    const dist=Math.hypot(nx-ox,p.y-oy);g.speed=dt?dist/dt:0;g.stride+=dist*2.8;
    c.stepDistance+=dist;
    if(dist>.0001){
      const d=Math.atan2(p.y-oy,nx-ox)-g.facing;
      g.facing+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*13));
    }
    if(c.atLocker&&dist<.0001){
      const d=Math.atan2(1.5-p.y,28.52-p.x)-g.facing;
      g.facing+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*8));
    }
    const u=clamp((p.y-hatch)/(foot-hatch),0,1);
    // The sight line crosses the lintel as the camera rises through the doorway.
    c.onRamp=u>0&&u<1;
    const z=deck+(PlanetSurface.height(p.x,foot)-deck)*u;
    g.deckLift=z-PlanetSurface.height(p.x,p.y);
    if(p.y>=foot){g.deckLift=0;b.kit.aimPitch=-.09;c.outside=true;return true}
    return false;
  }
  function framing(b){
    const u=smooth(clamp((b.p.y-hatch+1)/(foot-hatch+1),0,1));
    b.g.tilt=.30+.42*u;
    return 3.65+(13.7-3.65)*u;
  }
  // Rotate around the pilot instead of zooming out through the hatch roof.
  // Use distance, not time, so backing up the ramp is continuous as well.
  function clearance(b){
    const u=clamp((b.p.y-hatch+.65)/(foot-hatch+.65),0,1);
    const d=Math.hypot(b.p.x-cx,Math.max(0,b.p.y-foot));
    return .38*smooth(u)*smooth(clamp((8-d)/5,0,1));
  }
  const travel=t=>smooth(clamp((t-.16)/.84,0,1));
  const plate=[145,153,145],steel=[71,86,89],dark=[35,44,47],rim=[181,183,165],
    amber=[192,128,65],lamp=[171,229,217],glass=[58,111,126],brass=[162,128,85];
  let structure,lintel,leaves,shutter,ceiling,storedGuns,latch;
  function frontPanel(q,x,y,z,w,h,tile){
    CabinFinish.decal(q,[[x+w/2,y,z+h],[x-w/2,y,z+h],[x-w/2,y,z],[x+w/2,y,z]],tile);
  }
  function sidePanel(q,x,y,z,w,h,tile){
    CabinFinish.decal(q,[[x,y-w/2,z+h],[x,y+w/2,z+h],[x,y+w/2,z],[x,y-w/2,z]],tile);
  }
  function build(){
    const q=SloCrawler.shapes(),box=(x,y,z,l,w,h,col)=>q.box(x,y,deck+z,l,w,h,col);
    // Cutaway nearest the camera, with an intact aft pressure bulkhead.
    box(cx,1.6,-.42,7.1,6.48,.37,dark);
    for(let i=-2;i<=2;i++)for(let j=0;j<6;j++){
      const x=cx+i*1.35,y=-.94+j*1.04;
      box(x,y,-.062,1.328,1.02,.062,steel);
      CabinFinish.decal(q,[[x+.65,y+.50,deck+.003],[x-.65,y+.50,deck+.003],[x-.65,y-.50,deck+.003],[x+.65,y-.50,deck+.003]],0);
    }
    for(const side of [-1,1]){
      const x=cx+side*3.42;
      box(x,1.64,-.60,.30,6.5,2.20,steel);
      // Sloping inner lining, light coves and structural arches below the hull skin.
      const section=[[x-side*.12,deck+1.54],[x-side*.13,deck+2.22],
        [x-side*.74,deck+2.92],[x-side*1.24,deck+3.10],[x-side*1.24,deck+3.28],[x+side*.23,deck+3.12],[x+side*.23,deck+1.54]];
      q.profile(section,-1.60,4.65,plate);
      for(const y of [-1.30,.13,1.58,3.03,4.44]){
        const rib=section.map(([a,b])=>[a-side*.07,b-.06]);
        q.profile(rib,y,y+.11,steel);
        q.cylinder([x-side*.25,y+.12,deck+2.29],[x-side*.68,y+.12,deck+2.77],.036,lamp,8);
      }
      box(x,1.64,1.56,.39,6.55,.13,rim);
      for(const z of [1.79,1.90]){
        const xx=x-side*.19;
        q.cylinder([xx,-1.48,deck+z],[xx,4.39,deck+z],.044,z>1.8?brass:dark,12);
        for(const y of [-.67,.93,2.53,4.12])q.cylinder([xx,y,deck+z],[xx,y+.065,deck+z],.062,rim,12);
      }
      for(const y of [-.87,.7,2.27,3.84]){
        box(x-side*.14,y,.1,.24,.14,1.56,rim);
        box(x-side*.19,y+.72,1.15,.10,1.15,.13,lamp);
      }
      const a=cx+side*2.35;
      box(a,hatch,.00,2.23,.34,2.54,steel);
      box(a,hatch-.21,.92,1.64,.12,1.02,dark);
      frontPanel(q,a,hatch-.284,deck+.95,1.59,.98,side===1?3:6);
      for(const dx of [-.86,.86]){
        const v=a+dx,y=hatch-.29;
        q.cylinder([v,y,deck+.34],[v,y,deck+2.22],.060,side===1?brass:rim,12);
        for(const z of [.42,1.86,2.14])q.cylinder([v,y,deck+z],[v,y,deck+z+.07],.079,dark,12);
      }
      for(const dz of [1.99,2.10,2.21])box(a,hatch-.207,dz,1.44,.07,.035,rim);
      box(a,hatch-.25,.18,1.98,.14,.10,amber);
      box(cx+side*1.32,hatch,.0,.18,.54,2.57,rim);
      box(cx+side*1.42,hatch-.33,.86,.23,.14,.39,dark);
      box(cx+side*1.42,hatch-.42,1.04,.15,.04,.10,lamp);
      frontPanel(q,cx+side*1.43,hatch-.451,deck+.91,.23,.33,5);
      // Angled gussets frame the seal without narrowing the walking clearance.
      const post=cx+side*1.31;
      q.profile([[post,deck+2.53],[post+side*.48,deck+2.53],[post+side*.12,deck+2.12],[post,deck+2.12]],hatch-.32,hatch+.18,rim);
      // Hull shoulder and parallel external coolant lines.
      q.cylinder([x+side*.51,-1,deck-.16],[x+side*.51,4.3,deck-.16],.51,plate,18);
      for(const y of [-.57,1.0,3.5])q.cylinder([x+side*.51,y,deck-.16],[x+side*.51,y+.14,deck-.16],.55,amber,18);
      box(cx+side*.80,1.52,.004,.035,5.55,.012,amber);
    }
    const lintelStart=q.faces.length;
    box(cx,hatch,2.50,2.82,.52,.2,dark);
    box(cx,hatch-.29,2.54,1.39,.035,.055,lamp);
    box(cx,hatch,2.72,6.45,.51,.40,plate);
    box(cx,hatch+.15,2.51,6.44,.19,.25,dark);
    for(const side of [-1,1]){
      const x=cx+side*2.31;
      for(let i=0;i<8;i++)box(x-.55+i*.155,hatch-.27,2.74,.075,.045,.20,dark);
    }
    lintel=finish(q.faces.splice(lintelStart));
    // Open-front equipment rack: two cradles, stocks, receivers and barrels.
    box(29.05,1.5,.02,.76,1.84,1.95,steel);
    box(28.63,1.5,.25,.08,1.63,1.55,dark);
    for(const z of [.69,1.29]){
      box(28.52,1.5,z-.16,.24,1.54,.06,rim);
      for(const y of [.98,1.94])box(28.42,y,z-.09,.13,.10,.19,brass);
    }
    box(28.58,1.5,1.83,.18,1.54,.07,lamp);
    sidePanel(q,28.535,1.5,deck+1.93,1.76,.32,4);
    // Pressure tanks and tie-downs on the opposite wall.
    for(const y of [-.28,.46,1.20]){
      q.cylinder([23.1,y,deck+.12],[23.1,y,deck+1.25],.255,plate,24);
      q.bulb(23.1,y,deck+1.24,.255,.255,.18,plate);
      q.cylinder([23.1,y,deck+1.38],[23.1,y,deck+1.57],.075,brass,14);
      q.cylinder([23.12,y,deck+1.56],[22.86,y,deck+1.62],.045,dark,10);
      q.cylinder([23.10,y,deck+1.54],[23.30,y,deck+1.54],.093,brass,16);
      q.cylinder([23.30,y,deck+1.54],[23.32,y,deck+1.54],.077,rim,16);
      q.cylinder([23.326,y,deck+1.54],[23.326,y+.043,deck+1.58],.007,dark,6);
      for(const z of [.29,1.04])q.cylinder([23.1,y,deck+z],[23.1,y,deck+z+.079],.265,dark,24);
      sidePanel(q,23.359,y,deck+.44,.29,.46,7);
    }
    function rampPoint(x,y){const u=(y-hatch)/(foot-hatch);return [x,y,deck+(PlanetSurface.height(x,foot)-deck)*u]}
    for(let j=0;j<11;j++){
      const y0=hatch+(foot-hatch)*j/11,y1=hatch+(foot-hatch)*(j+1)/11;
      q.face([rampPoint(cx-halfDoor,y0),rampPoint(cx+halfDoor,y0),rampPoint(cx+halfDoor,y1),rampPoint(cx-halfDoor,y1)],j%2?plate:steel);
      for(const side of [-1,1]){
        const x=cx+side*(halfDoor-.08);
        q.cylinder(rampPoint(x,y0),rampPoint(x,y1),.055,amber,8);
      }
    }
    // Use the same brushed alloy and emissive surfaces as the field equipment.
    function finish(faces){
      for(const f of faces)if(!f.uv)f.mat=f.color===lamp?6:f.color===glass?7.48:f.color===dark?10:9;
      return {faces};
    }
    structure=finish(q.faces);
    const roof=SloCrawler.shapes();
    for(let j=0;j<6;j++){
      const y=-2.12+j*1.18;
      roof.box(cx,y,deck+3.15,6.02,1.175,.1,steel);
      roof.box(cx,y,deck+3.125,1.78,.91,.035,dark);
      roof.box(cx,y,deck+3.115,1.65,.80,.035,plate);
      roof.box(cx,y-.54,deck+3.10,6.0,.07,.055,rim);
      for(const sign of [-1,1]){
        roof.box(cx+sign*1.45,y,deck+3.085,.23,1.01,.10,dark);
        roof.box(cx+sign*1.45,y,deck+3.075,.12,.87,.04,lamp);
      }
    }
    ceiling=finish(roof.faces);
    leaves=[-1,1].map(sign=>{
      const q=SloCrawler.shapes();
      q.box(0,0,0,halfDoor,.22,2.49,dark);
      q.profile([[-.57,.13],[.57,.13],[.57,2.28],[.42,2.43],[-.42,2.43],[-.57,2.28]],-.153,-.10,plate);
      frontPanel(q,0,-.156,.17,1.10,2.10,sign===1?1:2);
      q.box(sign*.47,-.19,.33,.086,.10,1.35,rim);
      for(const z of [.42,1.55])q.box(sign*.47,-.18,z,.16,.10,.12,dark);
      q.box(0,-.171,1.24,.77,.045,.40,steel);q.box(0,-.20,1.31,.63,.04,.24,glass);
      q.box(-sign*.578,-.143,.06,.04,.06,2.34,brass);
      return finish(q.faces);
    });
    storedGuns=[false,true].map(scatter=>{
      const q=SloCrawler.shapes();
      q.box(0,-.29,0,.10,.31,.13,dark);q.box(0,-.47,-.012,.13,.10,.18,steel);
      q.box(0,.01,.02,.15,.43,.19,scatter?amber:plate);
      q.box(0,-.11,-.10,.10,.115,.20,dark);q.box(0,.17,-.06,.14,.14,.12,brass);
      for(const x of scatter?[-.052,.052]:[0])q.cylinder([x,.19,.115],[x,.55,.115],.045,rim,12);
      q.box(0,.09,.15,.075,.13,.054,lamp);
      return finish(q.faces);
    });
    const dog=SloCrawler.shapes();dog.box(0,0,0,.21,.09,.10,brass);latch=finish(dog.faces);
    const slat=SloCrawler.shapes();
    slat.box(0,0,0,.09,1.71,.13,rim);shutter=finish(slat.faces);
  }
  function draw(c,eyeZ,submit){
    if(!structure)build();
    function part(asset,origin){
      if(submit){for(const face of asset.faces)submit({...face,p:face.p.map(v=>v.map((n,i)=>n+origin[i]))});return}
      asset.mesh??=SceneGraphics.build(asset.faces);SceneGraphics.draw(asset.mesh,origin);
    }
    part(structure,[0,0,0]);
    if(!c.onRamp)part(lintel,[0,0,0]);
    if(eyeZ<deck+3.10)part(ceiling,[0,0,0]);
    for(let i=0;i<10;i++)part(shutter,[28.29,1.5,deck+1.74-i*.145*(1-smooth(c.lockerSlide))]);
    for(let i=0;i<2;i++){
      if((i===1)!==(c.primary==='scatter'))part(storedGuns[i],[28.40,1.50,deck+(i===0?.73:1.32)]);
      const sign=i*2-1,origin=cx+sign*halfDoor*(.5+travel(c.slide));
      part(leaves[i],[origin,hatch,deck]);
      for(const z of [.31,2.14])part(latch,[origin-sign*(.52-.18*smooth(clamp(c.slide/.16,0,1))),hatch-.21,deck+z]);
    }
  }
  function exteriorFaces(){
    if(!structure)build();
    return structure.faces.concat(lintel.faces,...[-1,1].map((sign,i)=>leaves[i].faces.map(face=>({...face,
      p:face.p.map(([x,y,z])=>[cx+sign*halfDoor*1.5+x,hatch+y,deck+z])}))));
  }
  return {board,station,use,step,framing,clearance,draw,exteriorFaces};
})();
