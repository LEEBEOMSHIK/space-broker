// Two carried runs captured on video, with CMU transitions and alternate loadouts.
// The prop and both gloves share one rigid frame in Surveyor. Never move the
// player root, change the aim vector or wait for a clip to accept an input.
const SloRanged=(()=>{
  // run/stop source, upper body, time to present, braking span, release span
  const casts={
    pulse:['143_02','80_03',.31,.48,.27],
    scatter:['104_56','79_96',.49,.62,.44],
    heavy:['16_08','79_96',.43,.55,.38],
    echo:['104_57','79_96',.53,.67,.45],
    nova:['143_02','79_96',.55,.72,.48],
    prism:['104_57','80_03',.29,.45,.26],
    hush:['16_08','80_03',.27,.43,.22],
    lance:['104_56','80_03',.40,.54,.34]
  };
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const kind=k=>k?.tool===1?(k.echo?'echo':k.heavySelected?'heavy':k.ranged||'pulse'):null;
  function tick(s,k,input,dt){
    const id=kind(k),cast=casts[id];
    if(!cast){s.ranged=null;return}
    const [, ,raise,brake,lower]=cast;
    if(s.ranged?.id!==id)s.ranged={id,lift:0,linger:0};
    const a=s.ranged;
    // Let the braking step start the lift. Continue holding the pose between shots.
    const stopping=s.stop&&s.stop.time>brake*.16&&s.stop.time<brake+.24&&s.stop.force>.48;
    const firing=k.fx?.tool===1||input.fire;
    a.linger=firing?.27:Math.max(0,a.linger-dt);
    const ready=input.holdAim||a.linger>0||stopping;
    a.lowering=!ready;
    a.lift=firing?1:clamp(a.lift+dt*(ready?1/raise:-1/lower));
  }
  function row(clip,t){
    const f=clamp(t)*(clip.length-1),i=Math.min(clip.length-2,Math.floor(f));
    return clip[i].map((v,j)=>.001*mix(v,clip[i+1][j],f-i));
  }
  // One timeline for the torso, both arms and knees. The tracks contain
  // normalized deviations, so the suit proportions and both contacts survive
  // retargeting. Phase zero corresponds to the left foot plant.
  function carried(s,k){
    const id=kind(k),clip=id&&SloCarried[id];
    if(!clip||!s.run)return null;
    const t=row(clip,s.phase),heavy=id==='scatter';
    const amount=smooth(s.run)*s.move*(1-smooth((s.stop?.time||0)/.21));
    const reach=.56*t[18]+.28*t[14]+.16*t[8];
    const fold=.6*t[20]+.4*t[11];
    return {id,amount,reach,fold,knee:t[23],hip:t[24],
      yaw:.108*t[0]+.036*t[22],bank:.058*t[1],lean:.095+.041*t[2],
      head:.03*t[3],bob:.032*t[4],side:.5*(t[9]+t[15]),
      pitch:(heavy?-.60:-.40)+.113*t[17]+.027*(t[10]-t[16]),
      lift:.64*t[19]+.36*t[16],
      left:[.25+.22*t[5],-.30+.13*t[6],-.87+.13*t[7]],
      right:[-.34+.26*fold,.43+.18*t[12],-.76+.15*t[21]+.06*t[13]]};
  }
  function sample(s,k){
    const a=s.ranged;
    if(!a||a.id!==kind(k))return null;
    const [legs,arms,,duration]=casts[a.id],body=SloRangedTakes[legs],upper=SloRangedTakes[arms];
    const running=row(body.run,s.phase),time=(s.stop?.time||0)/duration;
    const stop=s.stop?s.stop.force*smooth(time/.23)*(1-smooth((time-.76)/.24)):0;
    const braking=row(body.stop,time);
    // Reflect a stop about the sagittal plane when the other boot lands first.
    if(s.stop?.lead===1){
      for(const i of [0,1])braking[i]*=-1;
      for(let j=5;j<11;j++){
        const m=j===6||j===9?-1:1,v=braking[j];
        braking[j]=m*braking[j+6];braking[j+6]=m*v;
      }
    }
    const step=running.map((v,i)=>mix(v*s.move,braking[i],stop));
    const shot=k.fx?.tool===1?k.fx:null;
    const progress=shot?clamp(1-shot.life/shot.duration):0;
    const lift=shot?1:a.lift,ready=smooth(lift);
    const raised=row(upper.raise,lift);
    const action=row(upper.action,progress),lower=row(upper.rest,1-lift);
    const release=a.lowering?Math.sin(Math.PI*lift)**2:0;
    // Retain the actor's small changes around the action, removing the
    // net change of facing so a repeating action returns to its first pose.
    const pose=raised.map((v,i)=>mix(v,lower[i],release*.48)+
      action[i]-.001*mix(upper.action[0][i],upper.action.at(-1)[i],progress));
    const held=mix(.39,.91,ready);
    const pole=j=>[0,1,2].map(i=>mix(step[i+j],pose[i+j],held));
    const brace=1-.71*ready;
    const result={
      left:pole(5),right:pole(11),ready,
      yaw:.43*step[0]*brace+.57*pose[0],
      bank:.58*step[1]*brace+.42*pose[1],
      lean:.52*step[2]*brace+.79*pose[2],head:.37*step[3]+.48*pose[3],
      bob:.53*step[4],lift:pose[10]-pose[16],
      forward:(step[8]+step[14])*.5,side:(step[9]+step[15])*.5,
      swing:step[14]-step[8],rise:step[10]-step[16]
    };
    const track=s.track;
    if(track?.id===a.id){
      const blend=track.amount*(1-ready);
      result.track=track;
      result.blend=blend;
      for(const key of ['yaw','bank','head','lean','bob','side'])result[key]=mix(result[key],track[key],blend);
      result.forward=mix(result.forward,track.reach,blend);
      result.swing=mix(result.swing,track.fold,blend);
      for(const key of ['left','right'])result[key]=result[key].map((v,j)=>mix(v,track[key][j],blend));
    }
    return result;
  }
  return {tick,sample,carried};
})();
