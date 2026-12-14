// 120 Hz CMU captures. Keep root travel and facing independent so boots
// can brake across the direction of travel. See assets/motion/README.md.
const fs=require('node:fs');
const {decode,sub,scale}=require('./cmu-skeleton.cjs');
const length=v=>Math.hypot(...v);
const unit=v=>scale(v,1/length(v));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
function rotate([x,y,z],a){
  const c=Math.cos(a),s=Math.sin(a);
  return [x*c-y*s,y*c+x*s,z];
}
function take(id,start,end,heading,type){
  const frames=decode('playtest/'+id.split('_')[0]+'.asf','playtest/'+id+'.amc');
  const ref=frames[0];
  const size=.85/(length(sub(ref.rhipjoint,ref.rfemur))+length(sub(ref.rfemur,ref.rtibia)));
  const first=frames[start].root;
  const source=frames.map(p=>{
    const diff=(a,b)=>rotate(scale(sub(p[a],p[b]),size),-heading);
    const hip=diff('rhipjoint','lhipjoint'),chest=diff('rclavicle','lclavicle');
    const facing=Math.atan2(-hip[0]*2-chest[0],hip[1]*2+chest[1]);
    return {p,diff,facing};
  });
  const rows=[];
  for(let i=start;i<=end;i+=2){
    const {p,diff}=source[i];
    const t=(i-start)/(end-start);
    const path=rotate(scale(sub(p.root,first),size),-heading);
    let yaw=0,total=0;
    for(let j=-7;j<=7;j++){
      const weight=8-Math.abs(j);
      yaw+=weight*source[clamp(i+j,0,source.length-1)].facing;
      total+=weight;
    }
    yaw/=total;
    if(type==='sprint'||type==='start')yaw=0;
    else yaw=yaw*smooth(t*10)*(1-smooth((t-.89)/.11))+(type==='cut'?-Math.PI/2:0)*smooth((t-.89)/.11);
    const d=(a,b='root')=>rotate(diff(a,b),-yaw);
    const axis=k=>d('r'+k,'l'+k);
    const angle=v=>Math.atan2(-v[0],v[1]);
    const slope=v=>Math.atan2(v[2],Math.hypot(v[0],v[1]));
    const trunk=d('thorax'),head=d('head','thorax');
    const lean=Math.atan2(trunk[0],trunk[2]);
    const hip=axis('hipjoint'),chest=axis('clavicle');
    const pelvis=(d('lhipjoint')[2]+d('rhipjoint')[2])/2;
    const limbs=['l','r'].map((side,index)=>{
      const sign=index?1:-1;
      const ankle=d(side+'tibia'),toe=d(side+'toes',side+'tibia');
      const knee=d(side+'femur',side+'hipjoint');
      const shin=d(side+'tibia',side+'femur');
      const bend=Math.acos(clamp(unit(knee).reduce((s,v,k)=>s+v*unit(shin)[k],0),-1,1));
      const upper=unit(d(side+'humerus',side+'clavicle')),fore=unit(d(side+'wrist',side+'humerus'));
      const roll=clamp((slope(toe)+.28)*.90,-1.28,.39);
      // Toe direction is unreliable when the instep is near vertical.
      const straight=type==='sprint'||type==='start';
      const maxYaw=straight?.26:.88;
      const footYaw=clamp(Math.atan2(toe[1],toe[0]),-maxYaw,maxYaw)*(1-.7*smooth((-roll-.4)/.58));
      // Decode foot clearance from the ankle and the end of the toes.
      const ground=id.startsWith('16')?.031:.019;
      const floor=Math.min(p[side+'tibia'][2]*size-.063,p[side+'toes'][2]*size);
      const lift=Math.max(0,floor-ground-.009);
      // Offset the arm swing to clear the chest module and oxygen pack.
      if(straight){
        const drive=smooth((path[0]+(type==='sprint'?2:0))/2);
        const reach=drive*(.20+.25*smooth((upper[0]+.77)/.44));
        for(const [v,a] of [[upper,reach],[fore,reach*.7]]){
          const [x,,z]=v;
          v[0]=x*Math.cos(a)-z*Math.sin(a);
          v[2]=z*Math.cos(a)+x*Math.sin(a);
        }
      }
      return [ankle[0]-.037,ankle[1]+sign*.049,roll,lift,footYaw,knee[1],bend,...upper,...fore];
    });
    const height=clamp(p.root[2]*size+pelvis+(type==='stop'?.055:type==='sprint'?.064:.04),.618,.982);
    const body=[path[0],path[1],yaw,height,angle(hip),angle(chest),slope(hip),slope(chest),
      lean,Math.atan2(trunk[1],trunk[2]),Math.atan2(head[0],head[2])];
    rows.push([...body,...limbs.flat()]);
  }
  // A short zero-phase filter removes marker noise without shifting strikes.
  return rows.map((row,i)=>row.map((v,k)=>{
    const at=j=>rows[clamp(i+j,0,rows.length-1)][k];
    return Math.round(1000*(i===0||i===rows.length-1?v:(at(-1)+2*v+at(1))/4));
  }));
}
// 16_57 decelerates in the direction of travel. Fit the final two foot
// placements to the width of the suit before the soles touch down.
function brake(){
  const rows=take('16_57',0,216,0,'stop');
  return rows.map((r,i)=>{
    const settle=smooth((i-80)/28);
    const load=smooth(i/12)*(1-smooth((i-42)/36));
    r[2]=Math.round(r[2]*.42*(1-settle));
    r[3]=Math.round(r[3]-45*load-39*(1-smooth(i/20)));
    r[8]+=Math.round(335*(1-smooth(i/27))+105*load);
    for(const [k,sign,plant] of [[11,-1,88],[24,1,63]]){
      const reach=smooth((i-plant+16)/16);
      r[k+1]=Math.round(r[k+1]*(1-reach)+sign*203*reach);
      r[k+4]=Math.round(r[k+4]*(1-reach));
      // Leave the small forward roll onto the lead foot intact.
      r[k]=Math.round(r[k]+(k===24?54:-14)*reach);
    }
    return r;
  });
}
const clips={
  start:take('127_03',150,330,Math.PI,'start'),
  sprint:take('127_08',78,124,Math.PI,'sprint'),
  stop:brake(),
  cut:take('16_51',0,176,0,'cut')
};
for(const [name,rows] of Object.entries(clips)){
  if(rows.some(row=>row.length!==37||!row.every(Number.isFinite)))throw Error(name);
}
fs.writeFileSync('assets/motion/slo-sprint-takes.js','// Generated by tools/bake-sprint.cjs. CMU 127 and 16, 60 samples/s.\nconst SloSprintTakes='+JSON.stringify(clips).replaceAll('],[','],\n[')+';\n');
