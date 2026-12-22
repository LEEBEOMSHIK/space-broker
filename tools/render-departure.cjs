// node tools/render-departure.cjs  (FFMPEG with libopus, same as render-slo-audio)
// Departure: 75 bpm in D minor. Redline takes over in double time on contact.
const {sr,tau,rand,white,hz,track,encode,put,hiss,reseed}=require('./render-slo-audio.cjs');
const {sin,cos,min,max,tanh,exp,PI}=Math;
const beat=.8,bars=16,seconds=4*beat*bars;
reseed(61023);
// Cross-fed, damped reflections. Render the tail into the start of each loop.
function hall(dry,send){
  for(let side=0;side<2;side++){
    const n=dry[0].length;
    for(let d of [.061,.079,.113,.139,.174,.197]){
      const delay=Math.round(sr*(d+side*.0043)),buf=new Float32Array(delay);
      let lo=0;
      for(let i=-sr*3;i<n;i++){
        const j=(n+i)%n,k=(i+sr*3)%delay;
        const v=buf[k];lo+=.34*(v-lo);
        buf[k]=send[side][j]*.74+send[1-side][j]*.26-lo*(.8-d*.86);
        if(i>=0)dry[side][j]+=v*.21;
      }
    }
  }
}
function score(){
  reseed(61023);
  const bed=track(seconds),pulse=track(seconds),room=track(seconds),space=track(seconds);
  const chords=[
    [38,45,53,64,69],[34,41,53,62,69],[36,43,52,62,67],[33,40,50,60,64],
    [38,45,53,64,69],[41,48,57,64,72],[31,43,53,58,69],[33,45,52,62,67],
    [34,41,53,60,69],[36,43,55,62,64],[38,45,53,60,65],[41,48,57,64,67],
    [31,43,53,58,65],[34,41,50,60,69],[33,40,55,62,64],[33,45,52,61,67]
  ];
  // Swelling bowed layers with independent pitch drift and stereo placement.
  function bow(t,len,note,amp,pan){
    const f=hz(note)*(1+white()*.002),phase=rand()*tau,breathe=hiss(400,3800);
    put(bed,t,len,amp,pan,(x,u)=>{
      const p=tau*f*x+phase+.19*sin(3*x+phase)+.045*sin(30*x+phase);
      const env=min(1,x/.86,(len-x)/1.32);
      const col=.48+.25*sin(tau*u-1.1+phase);
      return env*(.8+.15*sin(x*3+phase))*(sin(p)+col*(.69*sin(2*p)+.46*sin(3*p)+.27*sin(4*p)+.14*sin(5*p)+.1*sin(7*p)+.12*breathe()));
    },room,.52);
  }
  // Hammered strings, with the same two notes answering each other across the deck.
  function harp(t,note,amp,pan){
    const f=hz(note),noise=hiss(1100,5600);
    put(bed,t,2.45,amp,pan,(x,u)=>{
      const p=tau*f*x;
      return min(1,x*180)*(exp(-2.35*x)*(.58*sin(p)+.38*sin(p*1.002))+
        exp(-5*x)*(.38*sin(2.002*p)+.21*sin(3.008*p)+.15*sin(4.016*p))+.36*noise()*exp(-74*x));
    },room,.83);
  }
  for(const [b,c] of chords.entries()){
    const t=b*4*beat;
    for(let j=0;j<5;j++){
      for(const side of [-1,1])bow(t-.48+rand()*.12,4.58,c[j],[.11,.058,.053,.036,.026][j],side*(.13+.15*j));
    }
    // Tonic pedal and a low, breathing octave.
    put(bed,t-.06,3.5,.14,0,(x,u)=>sin(tau*hz(c[0]-12)*x)*min(1,x*3,(1-u)*4),room,.14);
    const phrase=[[3,2,4,3],[2,3,4,1],[4,3,2,3],[2,1,3,4]][b%4];
    [0,1.5,2.25,3.5].forEach((a,j)=>{
      if(b%4===3&&j===3)return;
      harp(t+a*beat,c[phrase[j]]+(j===1?12:0),[.136,.075,.111,.058][j],.48*sin(b+j*2.3));
    });
    if(b%2===0)harp(t+.017,c[1],.16,-.2);
    if(b>=4&&b<15){
      const melody=[76,77,74,72,69,76,77,81,79,77,76];
      for(const s of [-1,1])bow(t+.23,3.7,melody[b-4],.041,s*.54);
    }
    // Second stem follows the risk dial, phase locked to the first.
    for(let i=0;i<8;i++){
      const at=t+i*beat/2,key=c[[0,1,2,1,0,2,1,2][i]]+12,f=hz(key);
      const rasp=hiss(500,2600);
      put(pulse,at,.39,i%3===0?.21:.12,i%2?.28:-.28,(x,u)=>{
        const p=tau*f*x;
        return min(1,35*x)*exp(-u*4.6)*tanh(1.45*sin(p)+.7*sin(2*p)+.45*sin(3*p)+.23*sin(5*p)+.33*rasp());
      },space,.34);
    }
    for(const a of [0,1.75,2.5,...(b%4===3?[3,3.5]:[])]){
      const breath=hiss(100,1900);
      put(pulse,t+a*beat,.99,a===0?.39:.21,0,(x,u)=>min(1,x*350)*exp(-6*x)*
        (sin(tau*(55*x+1.35*(1-exp(-46*x))))+.42*sin(534*x)+.84*breath()*exp(-21*x)),space,.4);
    }
    for(let j=0;j<16;j++){
      const tick=hiss(2800,12400);
      put(pulse,t+j*beat/4,.11,j%4===2?.16:.05,j%2?.52:-.45,x=>tick()*exp(-54*x),space,.2);
    }
  }
  hall(bed,room);hall(pulse,space);
  encode('departure',bed,1.28);encode('departure-pulse',pulse,1.46);
}

// Isolated 2.5 s takes. No part of a tail is allowed into the next cue.
function hardware(){
  const cues=['easy','normal','hard','advance','back','engage','release','chart','course','launch','tick','wake','board',...'ABCDFGHIJKL','focus','open','close','tune'];
  const titleCue=require('./hangar-sounds.cjs')();
  const bank=track(2.5*cues.length);
  for(let n=0;n<cues.length;n++){
    const orig=n*2.5;
    function strike(t,f,amp,decay,pan=0){
      for(const [i,r] of [1,1.497,2.013,2.731,4.065,6.22].entries()){
        put(bank,orig+t,min(1.83,2.45-t),amp*[1,.18,.46,.28,.17,.1][i],pan,
          x=>sin(tau*f*r*x)*exp(-x*decay*(1+i*.27))*min(1,x*620));
      }
    }
    function latch(t,pitch,amp,pan=0){
      const snap=hiss(1900,12500),iron=hiss(380,4500);
      put(bank,orig+t,.17,amp,pan,x=>tanh(2*(
        (snap()*exp(-x*205)+iron()*exp(-x*64))*1.75+
        .75*sin(tau*(pitch*x+.38*(1-exp(-x*187))))*exp(-x*47))));
      strike(t,pitch*4.32,amp*.21,26,pan);
    }
    function impact(t,pitch,amp){
      const knock=hiss(180,980),boom=hiss(45,210);
      put(bank,orig+t,1.2,amp,0,x=>min(1,x*400)*tanh(1.4*sin(tau*(pitch*x+1.68*(1-exp(-x*50))))
        *exp(-x*7)+2.3*knock()*exp(-x*29)+4*boom()*exp(-x*4)));
    }
    function wash(t,len,amp,reverse=false){
      for(const side of [-1,1]){
        const air=hiss(1100,7400),gale=hiss(170,1800);
        put(bank,orig+t,len,amp,side*.74,(x,u)=>{
          const age=reverse?1-u:u;
          return min(1,u*20,(1-u)*14)*exp(-age*4)*(gale()*2.4+air()*.62);
        });
      }
    }
    const ratchet=(t,gap,count,v)=>{for(let i=0;i<count;i++)latch(t+gap*i,330+i*38,v*(1-.1*i),i%2?.46:-.42)};
    switch(cues[n]){
      case 'easy': case 'normal': case 'hard':{
        const chord=[[62,69,76],[57,65,74],[38,45,53,64]][n];
        ratchet(0,.034,n+1,.14);impact(.04,83-13*n,.22+.061*n);
        wash(.015,.66,.27);
        chord.forEach((k,i)=>strike(.042+.061*i,hz(k),.24-i*.032,3+i*.15,(i-1)*.24));
        break;
      }
      case 'advance':case 'chart':
        ratchet(0,.034,4,.134);wash(0,.21,.24,true);impact(.175,64,.37);latch(.18,308,.22);
        [50,57,n===7?76:69].forEach((k,i)=>strike(.18+.064*i,hz(k),.235,3.8,i*.3-.3));break;
      case 'engage':
        latch(0,460,.15,-.27);latch(.052,366,.09,.21);wash(.005,.15,.105,true);
        impact(.137,87,.235);latch(.142,203,.23);
        strike(.14,440,.15,6.2);strike(.152,662,.087,4.8);break;
      case 'release':latch(0,360,.2);wash(.01,.29,.2);latch(.114,224,.14);
        strike(.012,587,.097,11);strike(.117,293.66,.135,7.6);break;
      case 'back':wash(0,.32,.24);latch(.018,390,.29);strike(.028,293.66,.105,7);strike(.105,146.83,.18,5);break;
      case 'course':latch(.002,274,.21);strike(.012,587.33,.161,5);strike(.097,880,.11,6);wash(.03,.49,.17);break;
      case 'launch':
        latch(0,302,.5,-.4);latch(.048,308,.45,.4);impact(.078,63,.53);
        wash(0,.39,.45,true);wash(.33,1.86,.53);impact(.35,48,.88);
        for(const s of [-1,1]){
          const engine=hiss(34,350);
          put(bank,orig+.08,2.28,.47,s*.68,(x,u)=>min(1,x*3.3)*exp(-x*1.18)*
            tanh(6*engine()+sin(tau*(55*x+39*x*x+s*.45*x))*.55));
        }
        [50,57,62,76].forEach((k,i)=>strike(.31+i*.047,hz(k),.2,2.65,i*.28-.4));break;
      default:titleCue(bank,orig,cues[n]);break;
      case 'tick':latch(0,520,.087);strike(.012,882,.044,13);break;
    }
    for(let side=0;side<2;side++){
      const ch=bank[side],start=orig*sr,end=(orig+2.5)*sr;
      for(let i=start;i<end;i++){
        const delay1=Math.round(sr*(side?.103:.082)),delay2=Math.round(sr*(side?.042:.053));
        ch[i]=min(1,(end-i)/2400)*(ch[i]+(i>=start+delay1?.23*ch[i-delay1]:0)-(i>=start+delay2?.14*ch[i-delay2]:0));
      }
    }
  }
  encode('nav-brass',bank,1.18);
}
if(!process.argv[2]||process.argv[2]==='hardware')hardware();
if(!process.argv[2]||process.argv[2]==='score')score();
