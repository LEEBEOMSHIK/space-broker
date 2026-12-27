// Cargo loading and repair crews in the pressurized part of the hangar.
// Visitor hulls are separate meshes, never switch the pilot's active vessel.
const StationShift=(()=>{
  const pi=Math.PI,unit=[1,1,1],clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const steel=[68,89,105],ink=[21,34,45],brass=[237,145,39],aqua=[83,230,235],white=[210,218,207];
  const lines=[
    {id:'carrier',a:-6.2,b:.05,y:-3.19,steps:16,stance:.20,period:15,offset:1.22},
    {id:'heru',a:9.76,b:13.3,y:-4.25,steps:10,stance:.225,period:14,offset:6.7}
  ];
  const posts=lines.flatMap(({a,b,y})=>[a,b].map(x=>[x,y+.65,.81,.6]));
  posts.push([2.9,-1.8,1.49,1.13],[-4.6,2.67,1.34,.8]);
  function walk(q){
    const k=.12;
    if(q<k)return q*q/(2*k*(1-k));
    if(q>1-k)return 1-(1-q)**2/(2*k*(1-k));
    return (q-k/2)/(1-k);
  }
  // Six beats to turn at the two cargo lifts. Turn twice as slowly with a load.
  function loadAt(line,time){
    const {a,b,y,steps:n,period,offset}=line;
    const u=((time+offset)%period)/period;
    const beat=3*ease((u-.09)/.067)+n*walk(clamp((u-.157)/.34))+3*ease((u-.497)/.065)
      +3*ease((u-.66)/.059)+n*walk(clamp((u-.719)/.225))+3*ease((u-.944)/.056);
    function path(k){
      const s=clamp((k-3)/n)-clamp((k-n-9)/n);
      // Beat already eases into each pivot. Keep the feet and torso on the same turn.
      const yaw=pi/2*(1-clamp(k/3)+clamp((k-n-3)/3)+clamp((k-n-6)/3)-clamp((k-2*n-9)/3));
      return [a+(b-a)*s,y,yaw];
    }
    const lift=ease((u-.032)/.053)-ease((u-.565)/.057);
    const grip=ease(u/.033)-ease((u-.621)/.039);
    return {u,beat,lift,grip,path,pose:path(beat)};
  }
  function build(q){
    const {box,cylinder}=q;
    for(const [x,y] of posts.slice(0,4)){
      box(x,y,0,.99,.58,.46,steel);
      box(x,y,.46,1.1,.62,.075,ink);
      for(let i=-3;i<=3;i++)cylinder([x+i*.138,y-.28,.54],[x+i*.138,y+.28,.54],.043,white,8);
      for(const sign of [-1,1])box(x+sign*.43,y-.32,.06,.06,.04,.32,brass);
      box(x,y-.30,.3,.36,.045,.043,aqua);
    }
    // A turbine under overhaul in a striped cradle.
    box(2.9,-1.46,0,2.28,.79,.59,steel);
    for(const x of [2.14,3.66]){
      box(x,-1.46,.56,.25,.9,.49,brass);
      box(x,-1.94,.23,.16,.07,.42,ink);
    }
    for(let j=0;j<13;j++){
      const x=1.93+j*.15;
      cylinder([x,-1.36,1.2],[x+.15,-1.36,1.2],j%3?.51:.58,j%3?steel:j%2?brass:white,16);
    }
    for(const x of [1.91,3.89]){
      const side=x<2?-1:1;
      for(const [d,r,color] of [[0,.47,ink],[.025,.35,steel],[.05,.25,ink],[.07,.12,aqua]]){
        cylinder([x+side*d,-1.36,1.2],[x+side*(d+.025),-1.36,1.2],r,color,20);
      }
    }
    box(2.9,-1.92,1.05,1.12,.13,.45,ink);
    for(let i=0;i<7;i++)box(2.49+i*.132,-1.997,1.12,.057,.02,.31,brass);
    box(-4.6,2.89,0,2.11,1.27,.75,steel);
    box(-4.6,2.89,.75,2.16,1.32,.12,brass);
    for(const [x,y,z] of [[-11.93,6.6,2.93],[-4.8,6.5,3.12]]){
      for(const sign of [-1,1]){
        const sx=x+sign*1.55;
        box(sx,y,0,1,1.8,.28,ink);
        cylinder([sx,y,.22],[sx,y,z-.24],.18,white,10);
        box(sx,y,z-.63,.89,1.4,.35,brass);
        box(sx,y-1.24,5.66,.14,.15,2.62,steel);
        box(sx,y-1.24,5.61,1.78,.31,.19,brass);
        box(sx,y-1.24,5.55,1.62,.3,.065,aqua);
      }
    }
    // Hose reels on the service tower.
    box(-4.6,3.69,.52,1.62,.45,2.55,ink);
    for(const x of [-5.34,-3.86])box(x,3.43,1.22,.07,.09,1.79,brass);
    for(let j=0;j<8;j++)box(-5.1+j*.146,3.43,1.88,.068,.12,.85,steel);
  }
  const neighbors=craft=>[craft==='B'?'H':'B',craft==='F'?'K':'F'];
  function create(craft,geometry){
    const gfx=SceneGraphics,cache=new Map();
    const visitors=neighbors(craft).map(id=>gfx.build(ShipModules.get(id)));
    const freight=geometry(({box})=>{
      box(0,0,-.21,.47,.68,.42,brass);
      for(const s of [-1,1]){
        box(0,s*.278,-.23,.52,.078,.46,ink);
        box(0,s*.35,0,.32,.08,.06,white);
        box(s*.245,0,.03,.017,.27,.105,steel);
        box(s*.254,.05,.05,.02,.107,.05,aqua);
      }
      box(0,0,.20,.5,.7,.052,steel);
    });
    const torch=geometry(({cylinder})=>{
      cylinder([0,0,0],[.18,0,0],.064,brass,10);
      cylinder([.17,0,0],[.31,0,0],.04,ink,10,.024);
    });
    function submit(name,pos,size,pitch,yaw,roll=0){
      if(!cache.has(name))cache.set(name,WorldAssets.meshBuffer());
      gfx.draw(cache.get(name)(RiverVillage.model(name)),pos,size,pitch,roll,yaw);
    }
    function render(t,p){
      gfx.draw(visitors[0],[-4.8,6.5,3.12],[.084,.084,.084],.045,0,-.06);
      gfx.draw(visitors[1],[-11.93,6.6,2.93],[.072,.072,.072],.02,0,pi+.17);
      const flashes=[],shadows=[];
      const {point,person,footfalls}=RiverVillage.performers(t,()=>0,submit);
      for(const line of lines){
        const {beat,grip,lift,path,pose,u}=loadAt(line,t);
        const [x,y,yaw]=pose,heavy=line.id==='heru';
        const stride=Math.sin(beat*pi),bob=stride**2*(.047-.027*lift);
        // Keep both hands aligned with the loading lift at each end.
        const avoid=.82*ease((1.6-Math.hypot(p.x-x,p.y-y))/1.06)*ease(Math.min(x-line.a,line.b-x)/.85);
        const detour=k=>{const a=path(k);a[1]-=avoid;return a};
        const pos=point(x,y-avoid,0,yaw,0,.036*stride,0);
        shadows.push(pos);
        const pack=point(...pos,yaw,.65-.10*lift,0,.814+lift*(.24+bob*.6));
        const hand=side=>point(...pos,yaw,.04+grip*(.61-.10*lift)+(1-grip)*side*stride*.255,
          side*(.40-.035*grip),.71+grip*(pack[2]-.71)+bob*(1-grip));
        const feet=footfalls(beat,2*line.steps+12,detour,line.stance,heavy?.088:.116);
        person(line.id,pos[0],pos[1],yaw,stride*(1-.69*lift),bob,hand,
          .57*(grip-lift)+.12*lift,feet,()=>grip,-.065*lift);
        if(u<.622)gfx.draw(freight,pack,unit,0,stride*.023,yaw);
        else{
          const release=clamp((u-.67)*6.3),feed=clamp((u-.82)*6.2);
          if(release<1)gfx.draw(freight,[line.b,line.y+.65,.814-.55*release],[1,1,1-release],0,0,pi/2);
          if(feed>0)gfx.draw(freight,[line.a,line.y+.65,.56+.254*feed],[1,1,feed],0,0,pi/2);
        }
      }
      for(const [id,x,y,z,phase] of [['fisher',-4.6,2.75,.87,0],['vendor',2.9,-2.68,0,2.4]]){
        const crew=RiverVillage.performers(t,()=>z,submit);
        const clock=(t+phase)%5.6,cut=ease(clock/.55)-ease((clock-3.05)/.58);
        const yaw=pi/2,aim=.34+.107*Math.cos(1.84*clock),high=1.0+.24*cut+.06*Math.sin(clock*3.2);
        const handle=point(x,y,z,yaw,.31+.115*cut,aim,high);
        const brace=point(x,y,z,yaw,.45,.35,high-.19);
        crew.person(id,x,y,yaw,0,0,side=>side<0?handle:brace,.24*cut,null,()=>.96,-.085*cut);

        gfx.draw(torch,handle,unit,.19,0,yaw);
        if(clock>.53&&clock<3.14&&Math.sin(11*clock)>-.8)flashes.push([handle[0],handle[1]+.29,handle[2]+.062]);
      }
      // The dispatcher scans an inventory slate as freight passes the radio booth.
      const nod=.5+.5*Math.sin(t*1.66);
      const pad=point(-10.95,1.14,0,-.89,.41,.03,1.05+.12*nod);
      person('buyer',-10.95,1.14,-.89,0,0,side=>point(...pad,-.89,side>0?0:-.05,side*.16,.05*nod),
        nod*.16,null,()=>.74,-nod*.08);
      gfx.draw(freight,pad,[.12,.55,.7],-.44,0,-.89);

      gfx.villageShadows([shadows[0][0],shadows[0][1],shadows[1][0],shadows[1][1],2.9,-2.68]);
      return flashes;
    }
    return {render};
  }
  function weld(c,project,beacon,flashes,t){
    c.save();c.globalCompositeOperation='lighter';
    for(const [x,y,z] of flashes){
      c.globalAlpha=1;beacon(x,y,z,'#75dfff',.46+.17*Math.sin(t*83));
      const [ax,ay]=project(x,y,z),r=Math.max(1.6,c.canvas.height*.004);
      c.fillStyle='#cdffff';c.beginPath();c.arc(ax,ay,r,0,2*pi);c.fill();
      c.lineWidth=r*.38;
      for(let i=0;i<25;i++){
        const age=(t*2.5+i*.618)%1;
        const arc=u=>project(x+u*.94*Math.cos(i*4),y-.47*u,z+u*.56*Math.sin(i*2.6)-.94*u*u);
        c.globalAlpha=1-age;c.strokeStyle=i%2?'#ff9d37':'#ffde84';
        c.beginPath();c.moveTo(...arc(age));c.lineTo(...arc(age+.055));c.stroke();
      }
      c.globalAlpha=1;
    }
    c.restore();
  }
  return {create,build,weld,posts,loadAt,lines,neighbors};
})();
