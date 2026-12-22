// The hangar uses the CC0 mono takes already shipped with the game.
// Build offline so no decoding, filtering or procedural synthesis runs in the UI.
const {spawnSync}=require('node:child_process');
const {sr,put,hz,reseed,hiss,tau}=require('./render-slo-audio.cjs');
const {sin,cos,min,max,exp,PI}=Math;
function hangar(){
  const wav=spawnSync(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-i','../assets/audio/field-recordings.ogg','-ac','1','-ar','48000','-f','f32le','-'],{cwd:__dirname,maxBuffer:6000000,windowsHide:true});
  if(wav.status!==0)throw Error(wav.stderr?.toString()||'FFmpeg unavailable');
  const takes=new Float32Array(wav.stdout.buffer,wav.stdout.byteOffset,wav.stdout.length/4);
  reseed(8301);
  return (bank,at,id)=>{
    function take(n,t,rate,len,amp,pan=0,cut=5000){
      const start=n*sr*.75,alpha=1-exp(-tau*cut/sr);
      let f=0;
      put(bank,at+t,len,amp,pan,(x,u)=>{
        const k=start+sr*x*rate,j=k|0;
        f+=alpha*(takes[j]+(takes[j+1]-takes[j])*(k-j)-f);
        return f*min(1,x*950,(1-u)*2.3);
      });
    }
    // Soft relay, damped keybed and a spring return.
    function key(t,weight=1,pan=0){
      take(2,t,1.43/weight,.083,.51,pan,7200);
      take(28,t+.013,1.37/weight,.153,.56,pan,2800);
      take(9,t+.048*weight,.96/weight,.086,.115,-pan,8400);
    }
    function glass(t,note,amp,pan=0,decay=3.6){
      const f=hz(note);
      for(const s of [-1,1]){
        put(bank,at+t,1.58,amp*.63,pan+s*.24,(x,u)=>{
          const p=tau*(f+s*.61)*x;
          return min(1,x*54,(1-u)*4)*exp(-decay*x)*
            (sin(p)+.4*sin(p*2.001)+.13*sin(p*3.998)*exp(-8*x)+.078*sin(p*6.72)*exp(-24*x));
        });
      }
    }
    // Traveling resonance in a band of air, with a short sub tail.
    function air(t,d,from,to,amp,pan=0){
      const wind=hiss(65,5800),jet=hiss(1700,10200),bearing=hiss(130,1550);
      let band=0,low=0;
      put(bank,at+t,d,amp,pan,(x,u)=>{
        const q=2*sin(PI*(from+(to-from)*u)/sr);
        low+=q*band;band+=q*(wind()-low-.92*band);
        const env=sin(PI*u)**1.65;
        return (.24*band+.36*low+.48*bearing()+.16*jet())*env;
      });
    }
    function mass(t,f,amp,d=.7){
      const rumble=hiss(44,300);
      put(bank,at+t,d,amp,0,(x,u)=>{
        const p=tau*(x*f+.84*(1-exp(-32*x)));
        return min(1,x*95,(1-u)*4)*exp(-u*4.6)*(.82*sin(p)+.26*sin(2*p)+rumble()*2.3);
      });
    }
    switch(id){
      case 'wake':
        glass(.02,86,.043,-.38);glass(.29,93,.028,.48);
        air(0,1.28,420,2180,.058,.24);break;
      case 'board':
        key(0,1.34);air(0,.54,3100,230,.28,-.16);air(.12,.73,900,140,.24,.3);
        mass(.21,55,.28,1.48);take(4,.22,.68,.65,.24,0,1500);
        glass(.25,69,.059,-.26);glass(.32,76,.035,.15);break;
      case 'focus':
        take(2,0,1.81,.055,.33,0,6200);take(27,.005,2.02,.077,.17,0,2800);break;
      case 'open':key(0,.95);air(.016,.32,435,1620,.21);glass(.046,81,.046);break;
      case 'close':key(0,1.07);air(.01,.25,1500,370,.21);glass(.033,74,.045);break;
      case 'tune':take(9,0,1.31,.079,.16);glass(.01,86,.037);break;
      case 'A': // Side vents sweep past in opposite channels.
        key(0,.8);air(0,.29,680,3800,.31,-.57);air(.073,.43,2350,230,.38,.47);
        mass(.122,97,.165);take(25,.01,.71,.5,.32);take(10,.08,1.42,.13,.27,.53);break;
      case 'B':
        key(0,1);air(0,.45,1100,300,.18);glass(.069,76,.092,-.47);glass(.217,81,.073,.45);break;
      case 'C':
        key(0,1.12);take(5,.088,.86,.38,.25,.3,2100);air(.06,.45,440,1240,.21);
        mass(.125,73,.178);glass(.19,74,.049);break;
      case 'D': // Heavy carriage slides, two spaced interlocks seat.
        take(10,0,.74,.26,.53,-.5);air(0,.3,1700,235,.36,-.22);
        take(4,.047,.78,.46,.3,-.23,1700);mass(.04,73,.18);
        take(2,.201,.64,.19,.55,.34,3100);take(27,.194,.66,.43,.68,.26);
        mass(.205,49,.239,1.04);air(.21,.57,540,130,.21,.43);break;
      case 'F':
        air(0,.75,310,1700,.25);mass(.021,55,.16,1.43);
        for(let i=0;i<4;i++)glass(.03+i*.074,[62,81,86,93][i],.062-i*.009,.42*cos(i*3),2.4);
        break;
      case 'G':
        for(const side of [-1,1]){
          key((side+1)*.045,.78,.59*side);
          air(.08+side*.042,.27,560,2560,.31,.52*side);
        }break;
      case 'H': // Focus ring and a slowly resolving stereo beat.
        take(2,0,1.13,.084,.42,.2);take(9,.056,1.28,.14,.27,-.41);air(0,.37,400,2360,.215,.28);
        glass(.051,86,.072,-.38,3);glass(.17,81,.068,.32,3.4);
        glass(.242,69,.05,0,2.7);break;
      case 'I':
        key(0,1.37);mass(.09,62,.21,1.14);
        for(let i=0;i<3;i++)air(.081+i*.092,.4,930-i*230,173,.226,i*.52-.52);
        break;
      case 'J':
        take(26,0,.87,.49,.25);air(.025,.54,3000,580,.19,-.58);
        air(.11,.58,680,3100,.15,.58);glass(.13,88,.045,.3);break;
      case 'K':
        for(let i=0;i<3;i++)take(2,i*.082,1.5-i*.28,.072,.22+i*.05,i*.28-.25);
        mass(.175,92,.2);air(.105,.29,2350,360,.3);break;
      case 'L':
        key(0,.91);take(11,.045,1.17,.21,.168);
        for(let i=0;i<4;i++)glass(.018+i*.06,[81,86,88,93][i],.046-i*.004,sin(i*1.8)*.65,5);
        break;
      default:throw Error('Unknown hangar cue '+id);
    }
  };
}
module.exports=hangar;
