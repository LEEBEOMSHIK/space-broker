// Original Slo audio. Rebuild with node tools/render-slo-audio.cjs [music|hits].
// FFMPEG may point at a local ffmpeg executable with libopus support.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const out=path.resolve(__dirname,'../assets/audio');
fs.mkdirSync(out,{recursive:true});
const sr=48000,tau=2*Math.PI,{sin,exp,abs,tanh,pow}=Math,beat=60/168,step=beat/4;
let seed;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const white=()=>2*rand()-1,hz=k=>440*2**((k-69)/12),sat=x=>x/(1+abs(x));
function track(seconds){return [new Float32Array(Math.round(seconds*sr)),new Float32Array(Math.round(seconds*sr))]}
function encode(name,data,gain){
  const n=data[0].length,buf=new Float32Array(n*2);
  let energy=0,peak=0;
  for(let i=0;i<n;i++)for(let side=0;side<2;side++){
    const sample=.92*tanh(gain*data[side][i]);
    buf[2*i+side]=sample;energy+=sample*sample;peak=Math.max(peak,abs(sample));
  }
  console.log(name, (n/sr).toFixed(1)+'s', 'RMS', (10*Math.log10(energy/n/2)).toFixed(1),'peak',peak.toFixed(2));
  const pcm=path.join(out,name+'-'+process.pid+'.f32');
  fs.writeFileSync(pcm,Buffer.from(buf.buffer),{flag:'wx'});
  const result=spawnSync(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-f','f32le','-ar',String(sr),'-ac','2','-i',path.basename(pcm),'-c:a','libopus','-b:a','180k',name+'.ogg'],{cwd:out,windowsHide:true});
  if(result.status!==0)throw Error((result.error?.message||'')+result.stderr?.toString());
  fs.unlinkSync(pcm);
}
function put(bus,start,span,amp,pan,gen,send,amount=0){
  const n=bus[0].length,left=amp*Math.sqrt(1-pan),right=amp*Math.sqrt(1+pan);
  let offset=(Math.round(start*sr)+n)%n;
  for(let i=0;i<span*sr;i++){
    const t=i/sr,x=gen(t,t/span)*Math.min(1,(span-t)*350);
    bus[0][offset]+=left*x;bus[1][offset]+=right*x;
    if(send){send[0][offset]+=left*x*amount;send[1][offset]+=right*x*amount}
    if(++offset===n)offset=0;
  }
}
function hiss(band,width){
  let lo=0,hi=0;
  const a=1-exp(-tau*band/sr),b=1-exp(-tau*width/sr);
  return ()=>{hi+=b*(white()-hi);lo+=a*(hi-lo);return hi-lo};
}
function music(boss){
  seed=boss?8443:977;
  const bars=32,seconds=bars*beat*4,drums=track(seconds),synth=track(seconds),room=track(seconds),n=drums[0].length;
  const gain=new Float32Array(n).fill(1);
  const key=boss?'undertow':'escape-velocity';
  function kick(t,v){
    const tick=hiss(1500,11000);
    put(drums,t,.35,v,0,x=>.55*exp(-x*12)*sin(tau*(49*x+2.85*(1-exp(-57*x))+.32*(1-exp(-560*x))))+.22*tick()*exp(-x*280));
    for(let j=0;j<.26*sr;j++){
      const pos=(Math.round(t*sr)+j+n)%n;
      gain[pos]=Math.min(gain[pos],1-.76*exp(-Math.max(0,j/sr-.035)*16));
    }
  }
  function snare(t,v){
    const crack=hiss(930,13000),skin=hiss(230,3800);
    put(drums,t,.34,v,0,x=>tanh(1.55*(sin(tau*(179*x+1.9*(1-exp(-48*x))))*.43*exp(-x*28)
      +.14*sin(1960*x)*exp(-x*17)+skin()*.72*exp(-x*19)+crack()*.51*exp(-x*22))),room,.23);
    for(let j=0;j<3;j++){
      const noise=hiss(980,7100);
      put(drums,t+.008*j,.11,v*.20,white()*.55,x=>noise()*exp(-x*50));
    }
  }
  function cym(t,v,len){
    const sh=hiss(6200,17600);
    put(drums,t,len,v,white()*.66,x=>(sh()+.08*white()*sin(29800*x))*exp(-x*5/len),room,.11);
  }
  function tom(t,v,f){
    const grit=hiss(210,4400);
    put(drums,t,.63,v,white()*.47,x=>exp(-x*10)*(sin(tau*(f*x+1.1*(1-exp(-52*x))))+.49*sin(9.02*f*x)+.63*grit()*exp(-x*30)),room,.36);
  }
  function bass(t,m,len,v){
    const f=hz(m),a=white(),p=rand()*6;
    let lp=0,lp2=0;
    put(synth,t,len+.045,v,0,(x,u)=>{
      const r=x*f,w=tau*r,move=sin(p+x*6.2);
      const squelch=sin(2*w+1.8*sin(w*3))+.84*sin(2*w+.9*sin(w*4+x*5))+.71*sin(w*2.014+.6*a)+.5*sin(w*3.98);
      const cut=.078+.08*move+.24*exp(-x*12)+(boss?.067:.026);
      lp+=cut*(tanh(1.4*squelch)-lp);lp2+=cut*(lp-lp2);
      return (.44*sin(w)+.10*sin(2*w)+lp2*(boss?.33:.24))*Math.min(1,x*230,(1-u)*11);
    });
  }
  // Stereo stacks of drifting saws, shaped separately for bow, pluck and lead.
  function voice(t,m,len,amp,type,pan=0){
    const f=hz(m),pad=type==='pad',lead=type==='lead',pluck=type==='pluck';
    const attack=pad?.17:lead?.023:.006,tail=pad?.32:lead?.13:.058;
    for(const side of [-1,1]){
      const detune=(pad?.005:lead?.003:.002)*side;
      let ph=rand(),ph2=rand(),ph3=rand(),lp=0,lp2=0;
      const speed=f/sr;
      put(synth,t+rand()*.005,len+tail,amp,side*(pad?.82:lead?.45:.3)+pan,x=>{
        const mod=1+(lead?.0038*Math.sin(x*34)*Math.min(1,x*4)-.045*exp(-x*94):0);
        ph=(ph+speed*mod*(1+detune))%1;
        ph2=(ph2+speed*mod*(1+detune*2.13))%1;
        ph3=(ph3+speed*mod*2*(1-detune*.71))%1;
        const raw=(ph+ph2-1)+.45*(ph3-.5)+.38*sin(ph*tau);
        const cut=pad?.091:lead?.29:.08+.35*exp(-x*14);
        lp+=cut*(raw-lp);lp2+=cut*(lp-lp2);
        return tanh(2.4*lp2)*Math.min(1,x/attack)*exp(-Math.max(0,x-len)*6/tail)*(pluck?exp(-x*11):1);
      },room,lead?.64:pad?.35:.26);
    }
  }
  const harmony=[
    [29,53,56,60,67],[25,53,56,60,65],[32,51,55,60,63],[27,51,55,58,65],
    [34,53,56,61,65],[24,52,55,58,64],[30,54,58,61,65],[29,53,56,60,63]
  ];
  const route=boss?[0,0,6,1,0,7,4,5,0,1,6,5,0,4,1,5,4,1,0,3,4,1,6,5,0,6,1,3,4,1,5,5]:
    [0,1,2,3,0,1,4,3,0,1,2,3,4,1,3,5,1,3,0,2,1,4,0,3,0,1,2,3,4,1,3,5];
  const hook=[
    [[0,72,5],[6,75,2],[8,77,6],[14,79,2]],[[0,80,9],[10,77,3],[14,72,2]],
    [[0,75,5],[6,72,2],[8,70,4],[12,68,4]],[[0,70,9],[10,67,2],[12,70,2],[14,75,2]],
    [[0,77,7],[8,80,3],[11,79,3],[14,77,2]],[[0,72,6],[6,68,2],[8,73,7]],
    [[0,75,6],[6,77,2],[8,79,6]],[[0,76,7],[8,72,3],[11,67,3],[14,76,2]]
  ];
  for(let bar=0;bar<bars;bar++){
    const time=bar*16*step,[root,...chord]=harmony[route[bar]],cut=bar>=16&&bar<20,fill=bar%8===7;
    const at=j=>time+j*step;
    if(bar%8===0&&!cut){cym(time,.28,1.76);tom(time,.21,64)}
    for(const [i,m] of chord.entries())voice(time,m,3.85*beat,i===3?.040:.056,'pad');
    if(!cut){
      const pattern=boss&&bar%8<4?[0,3,6,8,11,14]:bar%4===3?[0,3,8,10]:bar%2?[0,2,7,10]:[0,7,10];
      for(const j of pattern)kick(at(j),j%4?.83:1);
      for(const j of (boss&&bar%8<4?[8]:[4,12]))snare(at(j)+.004,1);
      for(const j of (fill?[6,9,11,13,14,15]:[3,9,15]))snare(at(j)+.006,fill?.26+.035*(j-6):.14);
      for(let j=0;j<16;j++)if(j%2===0||boss||bar%2)cym(at(j)+rand()*.008,j%4===2?.23:j%2?.072:.14,j%4===2?.26:.098);
      const riff=boss?[[0,3,0],[3,3,0],[6,2,12],[8,3,0],[11,2,7],[14,2,0]]:
        bar%2?[[0,5,0],[6,2,7],[8,2,12],[10,5,0]]:[[0,3,0],[3,4,0],[7,3,7],[10,4,0],[14,2,12]];
      for(const [j,len,up] of riff)bass(at(j),root+up,step*(len-.3),up===0?.64:.39);
      if(boss||fill)for(const j of (fill?[6,10,12,13,14,15]:[0,6,11]))tom(at(j),.19,105-j*2.7);
    }else{
      bass(time,root,1.3,.48);kick(time,.72);snare(at(8),.59);
      if(bar===19)for(let j=0;j<16;j++)snare(at(j),.075+j*.036);
    }
    const order=[0,2,3,2,1,2,3,0,1,2,3,2,0,2,3,1];
    for(let j=0;j<16;j++){
      if(cut&&j%4!==0)continue;
      if(!boss&&j%2&&bar%4<2)continue;
      voice(at(j),chord[order[j]]+12,.118,j%4===0?.076:.048,'pluck',j%3?.37:-.37);
    }
    if(boss){
      for(const j of [0,3,6,10,11,14]){
        voice(at(j),root+12,.119,.097,'pluck',-.28);
        voice(at(j),root+19,.094,.056,'pluck',.28);
      }
      if(bar%2===0)voice(time,chord[1]+12,.85,.075,'lead');
      if(bar%2)for(const j of [0,6,12])voice(at(j),chord[j/6]+12,.38,.084,'lead');
    }else if((bar>=8&&bar<16)||bar>=24){
      for(const [j,m,l] of hook[bar%8])voice(at(j),m,(l-.25)*step,.087,'lead');
    }else if(bar%2===0||cut)voice(at(2),chord[2]+12,step*9,.064,'lead');
    if(fill||bar===19){
      const wind=hiss(1450,7800);
      put(synth,time,16*step,.26,0,(t,u)=>wind()*u*u,room,.35);
    }
  }
  // A wrapped stereo echo and a diffuse tail keep the loop junction continuous.
  for(let side=0;side<2;side++){
    for(let tap=0;tap<22;tap++){
      const dt=Math.round(sr*(tap<2?(3+3*tap)*step:.031+rand()*.84)),level=tap<2?.41/(tap+1):.13*exp(-dt/sr*2.8)*Math.sign(white());
      const src=room[(side+tap)%2];let lp=0;
      for(let i=0;i<n;i++){lp+=.32*(src[(i+n-dt)%n]-lp);synth[side][i]+=lp*level}
    }
    let low=0;
    for(let i=0;i<n;i++){
      const y=drums[side][i]+synth[side][i]*gain[i];low+=.003*(y-low);drums[side][i]=y-low;
    }
  }
  encode(key,drums,boss?.86:.91);
}

// Six unrelated takes per family in an indexed bank. The slot length includes the decay.
function hits(){
  seed=3607;
  const groups=['wet','crack','plate','splash','shatter','blade','smash','pulse','heavy','scatter','electric','ring','burst','block'];
  const bank=track(groups.length*6*.75);
  for(const [family,name] of groups.entries())for(let i=0;i<6;i++){
    const offset=(family*6+i)*.75+.003,pitch=[1,.81,1.22,.91,1.12,.74][i];
    const tone=(d,f,g,len,vol,pan=0,fuzz=0)=>{
      const a=2*Math.PI/sr;let phase=rand()*.8;
      put(bank,offset+d,len,vol,pan,(t,u)=>{
        phase+=a*pitch*(g+(f-g)*exp(-u*9));
        return tanh((1+fuzz)*sin(phase+fuzz*.19*sin(phase*2.63)))*exp(-u*5)*Math.min(1,t*1800);
      });
    };
    function dust(d,lo,hi,len,vol,pan=0,attack=.001){
      const h=hiss(lo*pitch,hi*pitch);
      put(bank,offset+d,len,vol,pan,(t,u)=>h()*Math.min(1,t/attack)*exp(-Math.max(0,t-attack)*5/len));
    }
    function thud(amp){
      tone(0,290,61,.23,amp,0,1.3);tone(.017,89,41,.41,amp*.64);
      dust(0,130,1750,.19,amp*1.7);
    }
    if(name==='wet'||name==='splash'){
      const big=name==='splash';
      // Suction, low membrane, individual droplets and a spray tail.
      const wet=[.49,1,.32,.65,.33,.78][i];
      tone(0,220+90*wet,63,.23,.47,0,1.1);
      tone(.007,85,42,.30,.32);
      if(i%2===0)tone(.027,125,335+i*68,.107,.21,.18);
      if(i===3||i===4)tone(.014,257,72,.21,.34,-.1,1.22);
      dust(0,180,1260,.094,.92*wet);
      dust(.018,840,6100,big?.62:.26,.49*wet,.37,.031);
      dust(.02,480,3200,big?.53:.24,.44*wet,-.44,.027);
      for(let j=0;j<(big?48:17);j++){
        const u=rand(),f=185+rand()**2*1450,pan=white()*.83,d=.006+u**1.3*(big?.39:.2)*(.52+wet);
        if(j%3===0)tone(d,f*.4,f*1.35,.07,.14*(1-u*.5),pan);
        tone(d,1.12*f,1.63*f,.012+.045*rand(),(.11+.145*rand())*(1-u*.7),pan);
        dust(d,2200,10400,.018,.125*(1-u*.7),pan);
      }
      if(big){tone(.026,285,64,.33,.36);dust(.05,170,970,.49,.61*wet)}
    }else if(['crack','shatter','plate'].includes(name)){
      const big=name==='shatter',metal=name==='plate';
      dust(0,800,15500,.043,.65+rand()*.55);tone(0,450,189,.11,.36,0,2);
      dust(.01,300,4000,.13,.45+rand()*.35);
      if(big){
        thud(.31);
        for(let k=0;k<5;k++){
          const d=.05+k*(.02+.015*rand()),f=600+rand()*2150;
          tone(d,f,f*.94,.22,.125,white()*.58);
          dust(d,500,11600,.031,.63);
        }
      }
      for(let j=0;j<(big?24:metal?6:9);j++){
        const u=rand(),pan=white()*.74;
        const d=metal?j*.001:u*u*(big?.27:.13);
        const freq=metal?[462,742,1160,1745,2740,4780][j]:1150+3600*rand();
        tone(d,freq,freq*.98,metal?.23+.18*rand():.07+.19*rand(),(metal?.119:.133)*(1-.68*u),pan);
        if(!metal)dust(d,1550,12000,.019+rand()*.043,.51*(1-u*.72),pan);
      }
      if(metal)tone(.022,1370,2380,.16,.10,-.42);
    }else if(name==='blade'||name==='ring'){
      const big=name==='ring';
      dust(0,130,1620,.30,.95,-.6,.071);dust(.052,430,4600,.21,.53,.64,.032);
      tone(.042,258,91,.24,.1,0,.66);
      if(big){
        thud(.45);
        for(let j=0;j<6;j++)tone(.019*j,680-j*60,209-j*21,.36,.105,white()*.81,.74);
        dust(.043,240,1450,.51,.74);
      }
    }else if(name==='smash'||name==='burst'){
      thud(.54);
      dust(0,740,11500,.049,1.27);
      for(let j=0;j<(name==='burst'?14:4);j++){
        const d=.005+rand()**2*.24;
        dust(d,233,4600,.074,.68,white()*.72);
        tone(d,351+rand()*610,120,.11,.107,white()*.55,1.1);
      }
      if(name==='burst')dust(.04,230,1790,.57,1.26,0,.048);
    }else if(name==='electric'||name==='block'){
      for(let j=0;j<9;j++){
        const d=j*.011+rand()*.007,pan=white()*.71;
        dust(d,920,12700,.023,.92,pan);
        tone(d,1850+rand()*920,300,.047,.092,pan,2.5);
      }
      if(name==='block'){
        tone(0,540,850,.38,.18);tone(.017,1060,1690,.24,.11);thud(.31);
      }
    }else{
      const heavy=name==='heavy',wide=name==='scatter';
      thud(heavy?.42:.31);dust(.001,1100,9500,.045,wide?1.1:.68);
      const color=[0,4,7,2,5,9][i];
      if(!wide){
        tone(.001,1030+color*48,420+color*17,.078,.16,.12,1.8);
        tone(.035,500+color*37,247,.133,.102,-.13,1.36);
      }
      tone(0,635,167,.129,.20,0,2.1);
      if(heavy||wide){
        dust(.013,340,2740,.215,wide?1.29:.56);
        for(let j=0;j<7;j++){
          const d=rand()*.068;dust(d,1460,8800,.092,.52,white()*.64);
          if(heavy)tone(d,1480+rand()*650,560+rand()*550,.096,.085,white()*.65,.98);
        }
        if(wide)dust(.135,900,5700,.113,.63,.2);
      }
    }
    // Keep variant loudness consistent while leaving their transients intact.
    let sq=0;
    const begin=Math.round((offset-.003)*sr);
    for(const ch of bank)for(let j=begin;j<begin+sr*.75;j++)sq+=ch[j]*ch[j];
    const level=Math.min(2.3,.092/Math.sqrt(sq/(2*sr*.75)));
    for(const ch of bank)for(let j=begin;j<begin+sr*.75;j++)ch[j]*=level;
  }
  encode('slo-impacts',bank,1.17);
}
if(require.main===module){
  if(!process.argv[2]||process.argv[2]==='music'||process.argv[2]==='escape')music(false);
  if(!process.argv[2]||process.argv[2]==='music'||process.argv[2]==='boss')music(true);
  if(!process.argv[2]||process.argv[2]==='hits')hits();
}
module.exports={sr,tau,rand,white,hz,track,encode,put,hiss,reseed(value){seed=value}};
