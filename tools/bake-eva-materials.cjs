// Deterministic tileable material maps for the EVA shader. No external assets.
// R,G,B on detail = tangent-space normal XY, alloy scratch depth.
// R,G,B on finish = woven albedo, micro-roughness, iron-oxide deposits.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
// --inspection bakes the close-up material set at the same physical scale.
const density=process.argv.includes('--inspection')?2:1;
const size=2048*density,N=size*size,mask=size-1,tau=Math.PI*2;
let seed=324901;
const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const clamp=x=>Math.max(0,Math.min(1,x));
const byte=x=>Math.round(clamp(x)*255);
const at=(x,y)=>(x&mask)+size*(y&mask);
function noise(count){
  const cells=Float32Array.from({length:count*count},rand);
  const out=new Float32Array(N);
  const sample=(x,y)=>cells[x%count+count*(y%count)];
  const fade=t=>t*t*(3-2*t);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x*count/size,v=y*count/size,a=u|0,b=v|0,t=fade(u-a),s=fade(v-b);
    out[y*size+x]=(1-s)*((1-t)*sample(a,b)+t*sample(a+1,b))+s*((1-t)*sample(a,b+1)+t*sample(a+1,b+1));
  }
  return out;
}
const cloudy=noise(14),soil=noise(59),abrasion=noise(191),fibres=noise(475);
const cuts=new Float32Array(N),height=new Float32Array(N);
for(let i=0;i<2450;i++){
  const x=rand()*size,y=rand()*size,a=rand()*Math.PI,dx=Math.cos(a),dy=Math.sin(a);
  const len=(4+rand()**5*143)*density,w=(rand()**3*2.7+.7)*density;
  for(let k=0;k<len;k+=.72){
    const power=Math.sin(Math.PI*k/len)*(.46+.54*rand());
    for(let h=-w;h<=w;h+=.6){
      const p=at(Math.round(x+dx*k-dy*h),Math.round(y+dy*k+dx*h));
      cuts[p]=Math.max(cuts[p],power*(1-h*h/(w*w)));
    }
  }
}
const detail=Buffer.alloc(N*3),finish=Buffer.alloc(N*3);
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=at(x,y),u=x/density+1.8*soil[i],v=y/density+1.4*abrasion[i];
  const warp=Math.sin(tau*(u/8+v/16)),weft=Math.cos(tau*(v/8-u/16));
  const twill=Math.max(warp,weft)+.42*Math.cos(tau*(u-v)/16);
  const wear=.26*cloudy[i]+.32*soil[i]+.24*abrasion[i]+.18*fibres[i];
  const dirt=clamp((wear-.60)*5.6);
  // Fine twisted filaments follow the thread crossing on top of the weave.
  const strands=density===1?0:Math.sin(tau*(warp>weft?u/2+v/4:v/2-u/4)+fibres[i]*2);
  const h=.28*twill+.13*fibres[i]+.04*rand()+.048*strands;
  height[i]=h;
  finish[i*3]=byte(.68+.24*h+.22*(wear-.5)-.21*dirt);
  finish[i*3+1]=byte(.35+.4*wear+.18*h-.29*cuts[i]);
  finish[i*3+2]=byte(dirt*(.65+.35*fibres[i]));
  detail[i*3+2]=byte(Math.max(cuts[i],clamp((abrasion[i]+fibres[i]-1.58)*3.5)));
}
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=at(x,y);
  detail[i*3]=byte(.5+.61*density*(height[at(x-1,y)]-height[at(x+1,y)]));
  detail[i*3+1]=byte(.5+.61*density*(height[at(x,y-1)]-height[at(x,y+1)]));
}
// Lossless RGB, no gamma conversion of linear shader data.
function png(name,bytes){
  function u32(n){const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b}
  function chunk(type,data){
    const raw=Buffer.concat([Buffer.from(type),data]);
    let crc=-1;
    for(const v of raw){crc^=v;for(let j=0;j<8;j++)crc=crc&1?(crc>>>1)^0xedb88320:crc>>>1}
    return Buffer.concat([u32(data.length),raw,u32(~crc)]);
  }
  const stride=size*3,scan=Buffer.alloc(N*3+size);
  for(let y=0;y<size;y++){
    const start=y*(stride+1);
    scan[start]=1;
    for(let x=0;x<stride;x++){
      const i=y*stride+x;
      scan[start+1+x]=(bytes[i]&248)-(x<3?0:bytes[i-3]&248);
    }
  }
  fs.writeFileSync(path.join(__dirname,'../assets/eva/'+name+(density===2?'-4k':'')+'.png'),Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([u32(size),u32(size),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',zlib.deflateSync(scan)),chunk('IEND',Buffer.alloc(0))]));
}
png('finish',finish);png('detail',detail);
