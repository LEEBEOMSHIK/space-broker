// Original orbit score & contact samples. Rebuild with node tools/render-orbit-audio.cjs [music|hits].
const {sr,tau,rand,white,hz,track,encode,put,hiss,reseed}=require('./render-slo-audio.cjs');
const {sin,exp,tanh,min,max}=Math;
const saw=p=>2*(p-Math.floor(p)) - 1;

function music(){
  reseed(84048);
  const beat=60/150,step=beat/4,bars=32,seconds=bars*16*step;
  const drums=track(seconds),band=track(seconds),space=track(seconds),n=drums[0].length;
  const pump=new Float32Array(n).fill(1);
  function kick(t,v){
    const click=hiss(2700,12000);
    put(drums,t,.39,v,0,x=>tanh(1.63*sin(tau*(50*x+2.42*(1-exp(-58*x))+.39*(1-exp(-730*x))))*exp(-x*12))*.62+.37*click()*exp(-x*235));
    for(let i=0;i<sr*.29;i++){
      const j=(Math.round(t*sr)+i)%n;
      pump[j]=min(pump[j],1-.73*exp(-max(0,i/sr-.026)*15));
    }
  }
  function snare(t,v){
    const wire=hiss(1400,12000),head=hiss(320,4050);
    put(drums,t,.34,v,0,x=>.59*tanh((sin(tau*(185*x+.67*(1-exp(-106*x))))+.64*sin(2031*x))*exp(-x*28)
      +1.18*wire()*exp(-x*20)+1.17*head()*exp(-x*17)),space,.29);
    for(const p of [-.76,.72]){
      const clap=hiss(1100,7200);
      put(drums,t+.011+rand()*.013,.19,v*.39,p,x=>clap()*exp(-x*24));
    }
  }
  function metal(t,len,vol,pan){
    const shimmer=hiss(6300,18500),body=hiss(3400,9000);
    put(drums,t,len,vol,pan,(x,u)=>(shimmer()+.39*body()+.064*sin(36306*x)*sin(13246*x))*exp(-u*5),space,.18);
  }
  // Double-tracked, detuned fifths. Overdrive comes before the cabinet filters.
  function riff(t,key,len,v){
    const f=hz(key);
    for(const side of [-1,1]){
      const pluck=hiss(1550,7300),pitch=f*(1+side*.0036);
      let lp=0,lo=0;
      put(band,t+.004+side*.003,len,v*.196,side*.79,(x,u)=>{
        const p=pitch*x+.022*(1-exp(-x*120)),hit=pluck()*exp(-x*95);
        const raw=sin(tau*p)+.67*sin(tau*p*1.498)+.32*saw(p*2.003)+.29*saw(p)+hit;
        lp+=.3*(tanh(3.8*raw)-lp);lo+=.044*(lp-lo);
        return (lp-lo)*min(1,x*510,(1-u)*8)*(.45+.55*exp(-u*5));
      },space,.085);
    }
    put(band,t,len,.345*v,0,(x,u)=>{
      const a=tau*f*x*.5;
      return tanh(1.47*sin(a)+.29*sin(a*2)+.18*sin(a*3))*min(1,x*310,(1-u)*8);
    });
  }
  function lead(t,key,len,v){
    const freq=hz(key);
    for(const p of [-.62,.62]){
      put(band,t,len,v,p,(x,u)=>{
        const a=tau*(freq*x+.033*sin(x*35)+p*1.76*x);
        return (.61*sin(a)+.25*sin(2*a)+.16*sin(3*a)+.089*sin(4*a))*min(1,x*81,(1-u)*6)*exp(-u*.91);
      },space,.58);
    }
  }
  const roots=[38,38,34,36,38,41,34,33,38,36,34,36,38,41,43,36,
               34,36,38,38,34,36,33,33,38,41,34,36,38,41,43,33];
  const theme=[[74,77,81,79],[76,74,69,72],[70,74,77,81],[79,76,72,76],
    [74,77,81,84],[81,77,72,69],[70,74,81,79],[76,73,69,73]];
  for(let b=0;b<bars;b++){
    const bar=b*16*step,root=roots[b],half=b>=16&&b<24,fill=b%8===7;
    const at=i=>bar+i*step;
    const hits=half?[0,3,6,11,14]:b%2?[0,2,6,8,11,14]:[0,3,6,8,10,15];
    for(const i of hits)if(!fill||i<12)kick(at(i),i%4?.74:1);
    for(const i of half?[8]:[4,12])snare(at(i),.85);
    if(!half)snare(at(b%2?9:7),.19);
    for(let i=0;i<16;i++){
      const open=i%4===2;
      if(i%2===0||i>=12||b%2)metal(at(i),open?.28:.095,open?.167:i%2?.071:.091,i%3?.39:-.32);
    }
    if(b%4===0||b===30)for(const p of [-.82,.82])metal(bar,1.73,.255,p);
    if(fill)for(let i=12;i<16;i++)snare(at(i),.33+(i-12)*.15);
    const pattern=half?[[0,6,0],[6,2,7],[8,5,0],[14,2,7]]:
      b%2?[[0,2,0],[2,2,0],[5,3,0],[8,2,0],[11,2,7],[14,2,5]]:
      [[0,3,0],[3,2,0],[6,2,12],[8,1,0],[9,1,0],[10,3,0],[14,1,7],[15,1,0]];
    for(const [i,d,k] of pattern)if(!fill||i<12)riff(at(i),root+k,d*step*.95,k?.78:1);
    const phrase=theme[b%8];
    if(half||b>=24||b%4<2){
      for(const [j,i] of [0,6,8,14].entries())lead(at(i),phrase[j],(j%2?.18:.51),half?.098:.078);
    }
    // Answer the melodic hook with a syncopated sequencer in the opposite register.
    for(const i of [1,3,5,7,9,11,13,15]){
      const key=root+[12,19,24,26,19,24,31,24][(i-1)/2];
      lead(at(i),key,.143,half?.031:b%4<2?.035:.061);
    }
    if(b%8===7){
      for(const pan of [-.7,.7]){
        const rise=hiss(1600,8600);
        put(band,at(4),1.2,.25,pan,(x,u)=>rise()*u**3);
      }
    }
  }
  for(let c=0;c<2;c++)for(let i=0;i<n;i++){
    let echo=0;
    for(const [delay,mix] of [[.059,.24],[.3,.48],[.6,.26],[.9,.14]])
      echo+=space[c^(delay===.6?0:1)][(i+n-Math.round(delay*sr))%n]*mix;
    drums[c][i]+=(band[c][i]+echo)*pump[i];
  }
  encode('redline',drums,1.2);
}
if(!process.argv[2]||process.argv[2]==='music')music();

// Four one-second stereo variations per event, with enough silence for an
// independently pitched playback to stop cleanly before the next slice.
function hits(){
  reseed(54055);
  const groups=['counter','nova','shear','snap','rupture','impact','ripple','pierce','rush','break',
    'tune','resonate','chime','discharge','ratchet','surge','sear','salvage','crush'];
  const bank=track(groups.length*4);
  for(const [index,id] of groups.entries())for(let i=0;i<4;i++){
    const offset=index*4+i,base=offset+.004,detune=[1,.91,1.07,.96][i];
    function grit(at,lo,hi,len,level,pan=0,attack=.001){
      const band=hiss(lo,hi);
      put(bank,base+at,len,level,pan,(x,u)=>band()*min(1,x/attack)*exp(-4*u));
    }
    function drop(at,from,to,len,level,pan=0,drive=1){
      const rate=8/len;
      put(bank,base+at,len,level,pan,(x,u)=>{
        const phase=tau*detune*(to*x+(from-to)*(1-exp(-x*rate))/rate);
        return tanh(drive*sin(phase))*min(1,x*850)*exp(-u*5);
      });
    }
    function slam(t,amount,low){
      drop(t,246,low,.52,amount*.66,0,1.7);
      drop(t+.016,114,low*.92,.64,amount*.5);
      drop(t+.008,380,low*2.7,.21,amount*.23,0,3);
      grit(t,1800,14200,.084,amount*1.18);
      grit(t+.008,230,2650,.29,amount*1.48);
    }
    function chips(t,count,amp){
      for(let j=0;j<count;j++){
        const p=white()*.9,d=t+rand()**2*.29,f=560+rand()*4200;
        grit(d,f*.48,12800,.04+rand()*.055,amp*(.4+rand()),p);
        drop(d,f,f*(.47+rand()*.51),.079+rand()*.1,amp*.18,p,1.4);
      }
    }
    if(id==='tune'||id==='resonate'||id==='chime'){
      // B: an ascending glass triad, its release and a pitched return.
      const scan=id==='tune',release=id==='resonate';
      const f=[293.66,349.23,440,523.25][i];
      for(const [j,ratio] of [1,1.5,2,3.01].entries()){
        const p=j%2?.54:-.54,d=(scan?.092:release?.023:.008)*j;
        const freq=(scan?293.66:release?220:f)*ratio;
        drop(d,scan?freq*.68:freq*1.25,freq,.61,.19/(1+.24*j),p,1.19);
        drop(d+.029,2.005*freq,2*freq,.54,.05,-p);
      }
      if(release){drop(0,446,63,.56,.46,0,1.5);grit(.012,790,7900,.51,.82)}
      if(!scan&&!release){grit(0,1700,9800,.099,.58);drop(.003,740,149,.23,.21)}
    }else if(id==='discharge'||id==='ratchet'){
      // C: short dry cycles followed by off-beat metal ticks.
      const shot=id==='discharge';
      grit(0,shot?900:3300,12800,.052,1.37);
      drop(0,shot?472:2300,shot?99:615,.082,.51,0,2.35);
      drop(.007,shot?174:273,shot?65:119,.14,.34);
      for(let j=0;j<3;j++){
        const t=.023+j*.012;
        grit(t,1850,8600,.041,.72,white()*.54);
        drop(t,1610+j*390,820+j*185,.043,.125);
      }
    }else if(id==='surge'){
      // The overcharge lasts for the beam's full sweep.
      for(const p of [-.69,.69]){
        const hissBand=hiss(1300,9500);
        put(bank,base,.86,.46,p,(x,u)=>{
          const a=tau*(99*x+p*2.4*x+1.43*(1-exp(-x*32)));
          return min(1,x*105,(1-u)*13)*(.7+.3*sin(132*x))*
            (.59*tanh(2*sin(a)+sin(a*3))+.23*sin(5*a)+hissBand()*.49);
        });
      }
      drop(0,1740,181,.26,.39,0,2);
    }else if(id==='sear'){
      grit(0,450,10900,.23,1.27);chips(0,8,.37);
      drop(0,773,234,.14,.33,0,2.8);
    }else if(id==='salvage'){
      // D: two vents open, then the heavy intake cycles shut.
      slam(0,1.05,47);
      for(const p of [-.72,.72]){
        grit(.024,170,4150,.44,1.6,p);drop(.05,126,53,.51,.3,p);
        grit(.312,1160,5400,.115,.96,p);drop(.326,374,104,.125,.36,p,2.3);
      }
    }else if(id==='crush'){
      slam(.006,.86,71);chips(.003,18,.45);
      for(let j=0;j<6;j++)drop(rand()*.06,310+rand()*300,93+rand()*132,.28,.21,white()*.6,2);
      grit(.075,230,3150,.37,1.15);
    }else if(id==='counter'){
      drop(0,4100,195,.14,.32,0,3);slam(.009,.94,57);
      for(const p of [-.73,.73]){
        drop(.02,1890+p*300,403,.19,.18,p,1.7);
        grit(.058,650,6100,.41,1.1,p);
        drop(.115,463,94,.47,.15,p);
      }
      chips(.04,8,.23);
    }else if(id==='nova'){
      slam(0,1,43);
      for(const p of [-.81,.81]){
        drop(.023,[972,1320,721,1690][i]+p*60,111,.41,.32,p,2.1);
        grit(.031,123,2310,.8,1.15,p,.052);
        grit(.062,2800,9300,.46,.32,p,.084);
        drop(.083,134+p*5,61,.71,.32,p);
        drop(.096,144+p*14,330+i*85,.49,.128,p,1.8);
      }
    }else if(id==='rupture'||id==='break'){
      const big=id==='rupture';
      slam(0,.84,big?42:87);
      for(let j=0;j<(big?8:3);j++){
        const p=white()*.77,t=.046+rand()*(big?.32:.18);
        grit(t,167,1800,big?.53:.24,1.7,p);
        drop(t,140+rand()*110,51,.29,.32,p,2.2);
      }
      chips(.012,big?24:11,.34);
    }else if(id==='rush'){
      for(const p of [-.84,.84]){
        grit(0,140,2400,.81,2,p,.055);
        grit(.08,1720,9000,.41,.72,p,.09);
        drop(.016,60,250+p*24,.58,.23,p);
      }
      drop(0,200,47,.46,.42);
    }else if(id==='shear'||id==='snap'){
      const cut=id==='shear';
      slam(.008,.84,cut?52:79);
      drop(0,cut?6200:2920,cut?482:142,.093,.27,0,3);
      for(let j=0;j<5;j++){
        const p=(j-2)*.42;
        grit(j*.013,780+j*740,13300,.19,.97,p);
        drop(j*.014,1440+j*345,430+j*170,.21,.13,p);
      }
      chips(.032,11,.27);
    }else if(id==='impact'){
      slam(0,.84,66);
      for(const f of [203,319,637,1260])drop(rand()*.035,f*1.2,f,.46,.23,white()*.6,2);
      chips(.007,9,.31);
    }else if(id==='pierce'){
      slam(0,.54,90);chips(.006,13,.3);drop(.007,2210,730,.144,.18);
    }else{
      drop(0,930,154,.14,.32,0,1.6);drop(.004,188,53,.32,.45);
      grit(.005,720,6000,.14,.68);
    }
    let sum=0;
    for(const c of bank)for(let j=offset*sr;j<(offset+1)*sr;j++)sum+=c[j]*c[j];
    const gain=min(3,.155/Math.sqrt(sum/(2*sr)));
    for(const c of bank)for(let j=offset*sr;j<(offset+1)*sr;j++)c[j]*=gain;
  }
  encode('orbit-impacts',bank,1.22);
}
if(!process.argv[2]||process.argv[2]==='hits')hits();
