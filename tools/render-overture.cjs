// Original title arrangement in D minor, sharing Departure's 16 bar grid.
// node tools/render-overture.cjs <folder of VSCO WAVs, see assets/audio/overture.md>
const fs=require('node:fs'),path=require('node:path');
const {sr,track,hz,encode,put,reseed,rand,tau}=require('./render-slo-audio.cjs');
const {min,max,abs,sin,cos,exp,round,sqrt}=Math;
const {files}=require('./orbit-samples.json');
const score=track(51.2),send=track(51.2),N=score[0].length;
reseed(4578);
const library={};
for(const [file,size] of Object.entries(files)){
  const name=path.basename(file),data=fs.readFileSync(path.join(process.argv[2],name));
  if(data.length!==size||data.readUInt16LE(20)!==1||data[22]!==2||data.readUInt32LE(24)!==44100)
    throw Error('Unexpected sample '+name);
  let p=12;
  while(data.toString('ascii',p,p+4)!=='data')p+=8+data.readUInt32LE(p+4);
  const w=data[34]/8,n=data.readUInt32LE(p+4)/(2*w);
  const l=new Float32Array(n),r=new Float32Array(n);
  let power=0,peak=0;
  for(let i=0,j=p+8;i<n;i++,j+=2*w){
    l[i]=data.readIntLE(j,w)/2**(8*w-1);r[i]=data.readIntLE(j+w,w)/2**(8*w-1);
    power+=.00043*((l[i]*l[i]+r[i]*r[i])*.5-power);peak=max(peak,power);
  }
  const id=name.split('_')[0],inst=({UR1:'p',KSHarp:'h',ViolaEns:'a',VlnEns:'v',MOHorn:'br',susvib:'c',BDrumNewhit:'d'})[id]||'sh';
  const key=name.match(/_([A-G])(\d)_/);
  // The string & horn libraries label middle C as C3, piano and harp as C4.
  const midi=key?(Number(key[2])+('ph'.includes(inst)?1:2))*12+'C D EF G A B'.indexOf(key[1]):48;
  (library[inst]??=[]).push({l,r,midi,scale:1/sqrt(peak)});
}
function play(inst,at,key,duration,level,pan,room=.53,attack=.004,release=.45,cutoff=8700){
  const {l,r,midi,scale}=library[inst].reduce((a,b)=>abs(a.midi-key)<abs(b.midi-key)?a:b);
  const rate=44100/sr*2**((key-midi)/12),len=min(round(duration*sr),Math.floor((l.length-2)/rate));
  const width=.52,alpha=1-exp(-tau*cutoff/sr),g=level*scale;
  let left=0,right=0,pos=(round(at*sr)+N)%N;
  const gl=g*sqrt(1-pan),gr=g*sqrt(1+pan);
  for(let i=0;i<len;i++){
    const j=i*rate|0,f=i*rate-j;
    left+=alpha*(l[j]+(l[j+1]-l[j])*f-left);
    right+=alpha*(r[j]+(r[j+1]-r[j])*f-right);
    const a=min(1,i/(sr*attack),(len-i)/(sr*release));
    const env=a*a*(3-2*a),mid=(left+right)*.5,side=(left-right)*.5*width;
    const x=(mid+side)*gl*env,y=(mid-side)*gr*env;
    score[0][pos]+=x;score[1][pos]+=y;
    send[0][pos]+=x*room;send[1][pos]+=y*room;
    if(++pos===N)pos=0;
  }
}
const chords=[
  [38,45,53,64,69],[34,41,53,62,69],[36,43,52,62,67],[33,40,50,60,64],
  [38,45,53,64,69],[41,48,57,64,72],[31,43,53,58,69],[33,45,52,62,67],
  [34,41,53,60,69],[36,43,55,62,64],[38,45,53,60,65],[41,48,57,64,67],
  [31,43,53,58,65],[34,41,50,60,69],[33,40,55,62,64],[33,45,52,61,67]
];
const piano=(b,k,v)=>play('p',b*.8,k,4.8,v,-.22+(k-50)*.012,.76,.003,1.55,4100);
const harp=(b,k,v)=>play('h',b*.8,k,3.5,v,.48,.94,.005,1.26,5200);
const dynamics=[.51,.64,.75,.52,.8,.83,.87,.96,1,1.08,1.16,1.03,.95,.78,.56,.36];
for(let b=0;b<16;b++){
  const t=b*3.2,c=chords[b],v=dynamics[b];
  // A slow low-frequency swell under the orchestra, kept central for headphones.
  put(score,t-.08,3.52,.088*v,0,(x,u)=>{
    const p=hz(c[0])*tau*x;
    return min(1,x*3,(1-u)*4.5)*(sin(p*.5)+.46*sin(p)+.14*sin(1.5*p));
  });
  play('c',t-.14,c[0],3.93,.051*v,.27,.55,.66,1.14,3800);
  play('c',t+.025,c[2],3.68,.036*v,-.13,.68,.83,1.03,4400);
  play('a',t-.13,c[3],4,.032*v,.46,.7,.97,1.02,5300);
  play('v',t+.04,c[4],3.78,.026*v,-.5,.87,.94,1.23,4700);
  piano(b*4+.035,c[0],.054*v+.018);
  if(b<14)harp(b*4+.53,c[1]+12,.031*v);
  if(b>=3&&b<14){
    const pattern=[1,2,3,4,2,3,1,2];
    for(let j=0;j<8;j++){
      if((b===3&&j<3)||(b<8&&j%4===3))continue;
      const k=c[pattern[j]]+(j===0||j===6?12:0);
      harp(4*b+j*.5+.018*rand(),k,(j%3===0?.031:.018)*v);
    }
  }
  if([0,4,6,8,10,11,12].includes(b))play('d',t,45,3.7,b===0?.057:.084*v,0,.62,.003,.91);
  if([4,8,12].includes(b))play('sh',t-2.16,47,4.48,.026,-.16,1,.85,1.4,8500);
}
// A three-note call, octave answer, then the strings carry it beyond the hangar.
for(const [b,k,v] of [
  [.08,74,1],[.83,69,.68],[1.55,76,.85],[3,77,.93],[3.74,76,.61],[4.05,74,.95],
  [6.5,69,.57],[7.5,72,.63],[8,79,1],[9.46,76,.76],[10,74,.64],[11.48,69,.61],
  [12,72,.88],[14,64,.63],[15,69,.73],[15.53,72,.54],
  [16,74,.89],[18.52,81,.6],[20,76,.89],[22,77,.55],[24,74,.83],[26.5,70,.57],[28,69,.85],[30,67,.6],
  [32,65,.88],[34,69,.55],[36,67,.88],[39,72,.67],[40,74,.92],[43.54,76,.69],[44,77,.81],[46,72,.55],
  [48,70,.79],[50,65,.62],[52,69,.79],[54,62,.5],[56,64,.68],[58.46,67,.5],[60,69,.69],[62,61,.46]
])piano(b,k,.065*v);
for(const [b,k,d] of [[1,50,3],[4,53,3.6],[8,55,3.5],[12,52,2.7],[16,57,4],[20,60,3.4],[24,58,3.6],[28,57,3.6],[32,53,2.9],[35,57,1.1],[36,55,3.7],[40,57,3.3],[44,60,3.8],[48,58,3.4],[52,53,3.7],[56,52,3.6],[60,49,2.9]]){
  play('br',b*.8-.13,k,d*.8+.45,.039*dynamics[b>>2],.21,.87,.44,.64,2900);
}
for(const [b,k,d] of [[15,69,1.1],[16,74,2.6],[18.5,76,1.5],[20,77,3],[23,72,1.2],[24,74,3.2],[27,70,1],[28,69,3.2],[31,72,1],[32,77,3],[35,76,1],[36,79,3],[39,76,1.2],[40,81,3.2],[43,79,1],[44,77,3.6],[48,74,2.5],[50.5,70,1.5],[52,69,3.2],[55,65,1.1],[56,64,4.2]]){
  play('v',b*.8-.12,k,d*.8+.46,.046*dynamics[b>>2],-.18,.71,.39,.62,5500);
}
// Diffuse, damped eight-line hall. Prime the network with the preceding tail.
const delays=[2243,2753,3203,3821,4253,4657,5231,5903].map(n=>new Float32Array(n));
const low=new Float32Array(8),feedback=delays.map(d=>10**(-3*d.length/(sr*3.7)));
for(let i=-sr*6;i<N;i++){
  const pos=(i+N)%N,l=send[0][pos],r=send[1][pos];
  let sum=0;
  for(let d=0;d<8;d++){
    const a=delays[d];low[d]+=.57*(a[(i+sr*6)%a.length]-low[d]);sum+=low[d];
  }
  for(let d=0;d<8;d++){
    const a=delays[d];
    a[(i+sr*6)%a.length]=(d%2?l:r)*(d%3?1:-1)+(low[d]-.25*sum)*feedback[d];
  }
  if(i>=0){
    score[0][i]+=(low[0]+low[3]-low[5]+low[6])*.245;
    score[1][i]+=(low[1]-low[2]+low[4]+low[7])*.245;
  }
}
encode('orbital-dawn',score,2.41);
