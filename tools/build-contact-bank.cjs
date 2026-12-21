// Run node tools/build-contact-bank.cjs <directory containing Freesound HQ mp3s> [ffmpeg path].
// Source credits, file names and license links are in assets/audio/field-recordings.md.
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path');
const source=process.argv[2],ffmpeg=process.argv[3]||'ffmpeg',sr=48000;
if(!source)throw Error('Expected directory of CC0 recordings');
const output=path.join(__dirname,'../assets/audio/field-recordings.ogg');
const ff=(args,input)=>cp.execFileSync(ffmpeg,['-nostdin','-v','error','-y',...args],
  {input,windowsHide:true,maxBuffer:24*1024*1024});
// Each row is one material with three takes. ID, transient marker in ms,
// end window after onset in ms.
const cuts={
  pipe:[[271170,40,452],[271170,775,450],[271170,8825,438]],
  plate:[[784152,0,592],[870774,2020,377],[870774,3135,575]],
  steel:[[321481,40,405],[612081,10,399],[271170,12940,412]],
  links:[[108265,3850,358],[108265,17085,339],[108265,19650,484]],
  glass:[[273647,600,682],[607910,50,660],[735633,10,603]],
  stone:[[512243,400,438],[512243,2675,533],[512243,4220,531]],
  debris:[[350750,455,659],[711657,30,652],[512243,6690,675]],
  wet:[[679391,385,344],[511645,35,322],[495117,35,358]],
  air:[[802462,100,314],[802451,125,342],[802463,140,315]],
  body:[[378360,355,237],[378360,825,258],[378360,2630,217]]
};
const decoded=new Map(),slot=sr*.75,bank=new Float32Array(slot*Object.keys(cuts).length*3);
let k=0;
for(const [name,takes] of Object.entries(cuts)){
  for(const [id,peak,ms] of takes){
    if(!decoded.has(id)){
      const raw=ff(['-i',path.join(source,id+'.mp3'),'-ac','1','-af','highpass=f=65','-ar',String(sr),'-f','f32le','-']);
      decoded.set(id,new Float32Array(raw.buffer,raw.byteOffset,raw.length/4));
    }
    const a=decoded.get(id),marker=peak*48;
    let target=0;
    for(let i=Math.max(0,marker-480);i<Math.min(a.length,marker+720);i++)target=Math.max(target,Math.abs(a[i]));
    if(target<.01)throw Error('Missing attack '+id);
    let start=Math.max(0,marker-48*20);
    while(start<marker+720&&Math.abs(a[start])<target*.12)start++;
    start=Math.max(0,start-72);
    // Keep the leading air. Every recorded pass peaks about 90 ms into its slot.
    if(name==='air')start=marker-90*48;
    const len=Math.min(ms*48,a.length-start);
    let power=0;
    const windowStart=start+(name==='air'?48*53:0);
    for(let j=0;j<3840;j++)power+=a[windowStart+j]**2;
    // Equalize the early body, retain the attack and let the natural room tail fall away.
    const gain=Math.min(2.2/target,.225/Math.sqrt(power/3840));
    for(let j=0;j<len;j++){
      const fade=Math.min(1,j/30,Math.max(0,(len-j)/Math.min(len*.42,7500)));
      bank[slot*k+j]=.935*Math.tanh(a[start+j]*gain)*fade;
    }
    console.log(name,k,id,start/48,len/48,gain.toFixed(2));k++;
  }
}
fs.writeFileSync(output,ff(['-f','f32le','-ar','48000','-ac','1','-i','-','-c:a','libopus','-b:a','128k','-application','audio','-f','ogg','-'],Buffer.from(bank.buffer)));
