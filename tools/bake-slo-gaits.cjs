// Convert two CMU subject 02 captures to suit-space cycles at heel strike.
// See assets/motion/README.md for data attribution and source hashes.
const fs=require('node:fs');
const {decode,sub}=require('./cmu-skeleton.cjs');
function bake(trial,start,end){
  const frames=decode('playtest/02.asf','playtest/02_0'+trial+'.amc');
  const N=64;
  const groups=[0,1,2,3,4,5,6,7];
  function sample(i){
    const p=frames[i];
    const axis=k=>sub(p['r'+k],p['l'+k]);
    const yaw=v=>Math.atan2(-v[0],v[1]);
    const pitch=v=>Math.atan2(v[0],-v[2]);
    const slope=k=>Math.atan2(axis(k)[2],axis(k)[1]);
    const spine=sub(p.thorax,p.root),head=sub(p.head,p.thorax);
    const t=(i-start)/(end-start);
    // Remove floor slope, global translation and the actor's heading bias.
    const root=sub(p.root,frames[start].root).map((v,j)=>v-t*(frames[end].root[j]-frames[start].root[j]));
    const body=[root[1],root[2],yaw(axis('hipjoint')),yaw(axis('clavicle')),slope('hipjoint'),slope('clavicle'),
      -pitch(spine.map(x=>-x)),-pitch(head.map(x=>-x))];
    const limb=side=>{
      const d=(a,b)=>sub(p[side+a],p[side+b]);
      const foot=d('toes','tibia'),ankle=sub(p[side+'tibia'],p.root);
      const upper=d('humerus','clavicle'),lower=d('wrist','humerus');
      const thigh=d('femur','hipjoint'),shin=d('tibia','femur');
      return [ankle[0],ankle[1],ankle[2],Math.atan2(foot[2],foot[0]),thigh[1],pitch(thigh)-pitch(shin),
        pitch(upper),pitch(lower),upper[1],lower[1],pitch(d('hand','wrist'))];
    };
    return [...body,...limb('l'),...limb('r')];
  }
  function interpolate(i){
    const a=Math.floor(i),t=i-a,x=sample(a),y=sample(a+1);
    return x.map((v,k)=>v+(y[k]-v)*t);
  }
  const first=sample(start),last=sample(end);
  const raw=Array.from({length:N},(_,j)=>{
    const t=j/N;
    // Match both ends over a short window, not across the whole step.
    const e=Math.min(1,Math.min(t,1-t)*7);
    const blend=(t<.5?1:-1)*.5*(1-e*e*(3-2*e));
    return interpolate(start+t*(end-start)).map((v,k)=>v+blend*(last[k]-first[k]));
  });
  const mean=groups.map(k=>raw.reduce((s,row)=>s+row[k]/N,0));
  return raw.map((row,j)=>row.map((v,k)=>{
    const near=offset=>raw[(j+N+offset)%N][k];
    return Math.round(1000*((near(-2)+4*near(-1)+6*v+4*near(1)+near(2))/16-(mean[k]||0)));
  }));
}
const data={walk:bake(1,68,200),run:bake(3,6,97)};
fs.writeFileSync('assets/motion/slo-gaits.js','// Generated from CMU 02_01 and 02_03. See tools/bake-slo-gaits.cjs.\nconst SloGaits='+JSON.stringify(data).replaceAll('],[','],\n[')+';\n');
