// node tools/build-weapon-takes.cjs <CC0 mp3 directory> [ffmpeg]
// Recipe order is part of the playback contract in slo-soundtrack.js.
// All markers and envelopes below are milliseconds. Sources in weapon-takes.md.
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path');
const dir=process.argv[2],bin=process.argv[3]||'ffmpeg',sr=48000;
if(!dir)throw Error('Expected a folder containing the numbered recordings');
const ff=(args,input)=>cp.execFileSync(bin,['-loglevel','error','-nostdin','-y',...args],
  {input,windowsHide:true,maxBuffer:24*1024*1024});
const raw=new Map();
const sources={
  pistol:[707777,195,2856,3108,4879,5089,5286,5463],m9:[151065,192],rifle:[712577,10,343],cannon:[668071,20],
  maul:[351312,1684,3447,4937,6785,8713,10552],mass:[369326,505,1530,3755,5130,6160,7295,8395],
  floor:[570003,140],concrete:[755522,1448,4975,6885,8105],blade:[519413,21810,24115,26825,28725,31770,43275],
  cut:[504615,167],pass:[802462,40],air:[60013,14],broad:[855719,180],
  weld:[396240,785,1660,1060],arc:[210878,1245,2250,3505,4185],
  point:[399614,850,3930,5450,7545],slice:[467130,2230,3135,4680,5490,6300],
  ram:[212941,1145,2390,4940,7440],vent:[416080,40,330,690],
  frost:[342546,570,1360,4090,4845],sheet:[554856,1250,5040,8300,14445],
  glass:[607910,50,2830,6195,9120],shank:[815764,130,1260,2775,6440],
  links:[108265,3850,14465,17085,19650],rock:[512243,400,2675,4220,6690],
  stone:[350750,455,910],rubble:[711657,30,670],lash:[438637,3400,6445,7900,9575,12330],
  crack:[456897,1925,3235,4270,7705,11170],fluid:[495117,35],
  gate:[406197,340,595],vault:[218889,1985],plate:[870774,1215,2020,3135,3920],
  reverse:[592023,1510,2885,3635],edge:[434338,3540,9590,13335,26775],
  tool:[612081,10,555],dry:[378360,355,825,1990,2630],spark:[271170,40,2520,5270,8825]
};
// Layers are intentionally different even for two moves with the same weapon.
// Offset within the cue, duration, speed, gain, sample pick. Negative speed reverses the clip.
const L=(name,at,len,speed=1,gain=1,pick=0)=>({name,at,len,speed,gain,pick});
const move=[],hit=[],fire=[],shot=[];
function pair(wind,contact){move.push(wind);hit.push(contact)}
// Passing air before contact, a cut at the contact frame and a much
// quieter power arc. A missed swing must not sound like an electrical hit.
const pass=(rate=1,at=0,vol=1)=>L('pass',at,141,rate,vol);
const blade=(rate=1,at=0,vol=1,pick=0)=>L('blade',at,240,rate,vol,pick);
const cut=(rate=1,at=0,vol=1)=>L('cut',at,142,rate,vol);
pair([pass(1.12),L('slice',34,104,1.22,.26)],[cut(1.22),blade(1.17,5,.77),L('arc',31,103,1.1,.13)]);
pair([L('air',0,112,.96),L('edge',29,97,.98,.22)],[blade(.97),cut(.93,4,.91),L('weld',41,109,.87,.17)]);
pair([pass(1.16),pass(1.38,48,.84)],[cut(1.08),blade(1.2,2,.65),cut(.89,59,.89),blade(.91,68,.67,2)]);
pair([L('broad',0,238,1.01),pass(1.16,68,.53)],[blade(.83),cut(.78,1,1.32),L('shank',55,234,1,.5),L('arc',102,149,.78,.19)]);
// Knife: point first, with almost no ring and a short extraction.
pair([pass(1.7)],[L('point',0,102,1.08),cut(1.27,3,.54)]);
pair([L('air',0,132,.87)],[L('slice',0,139,.86),cut(1,2,.91),blade(1.37,13,.24)]);
pair([pass(1.38)],[L('point',0,164,.71),cut(.87,0,.81),L('slice',82,118,-1.17,.37)]);
// Piston and metal stake. Air vents only after the head stops moving.
const hammer=(rate,at=0,vol=1)=>L('maul',at,349,rate,vol);
const mass=(rate,at=0,vol=1)=>L('mass',at,312,rate,vol);
const floor=(vol,at=0)=>L('floor',at,540,.74,vol);
pair([L('vent',0,94,-1),L('ram',0,99,1.03,.4)],[mass(.8),hammer(.81,2,.49),L('vent',94,163,.87,.29)]);
pair([L('ram',0,91,.92),L('links',65,103,.93,.39)],[hammer(.68),mass(.72,9),L('ram',69,151,.8,.55)]);
pair([L('vent',0,195,-.81),L('ram',19,80,.73)],[mass(.57),hammer(.55,4,.52),floor(.59,22),L('vent',135,300,.68,.34)]);
// A wider, slower edge tears into the surface before the ice separates.
pair([L('broad',0,202,1.19)],[blade(.83),cut(.76,3,.81),L('frost',36,174,.91,.54)]);
pair([L('broad',0,197,1.08),L('shank',69,131,.84,.23)],[blade(.74),cut(.79,8),L('sheet',54,267,.91,.51)]);
pair([L('broad',0,251,.87)],[cut(.65),blade(.69,5,.98),L('glass',61,383,.86,.54),L('frost',151,207,.83,.36)]);
// First the head, then the floor, then loose links and grit.
pair([L('broad',0,214,.91),L('links',3,197,.91,.36)],[mass(.67),hammer(.49,8,.35),L('rock',15,281,.73,.67),L('links',182,228,.72,.25)]);
pair([L('broad',0,289,.72),L('links',45,225,.78,.44)],[mass(.53),floor(.55,23),hammer(.42,4,.42),L('links',157,309,.63,.28)]);
pair([L('broad',0,198,.94),L('links',0,159,-.71,.36)],[mass(.49),floor(.85,23),L('concrete',40,514,.58,.74),L('links',236,291,.66,.25)]);
// Wet whip and splitting pods.
pair([L('lash',0,122,-.82)],[L('crack',0,145,.93),L('fluid',16,156,.93,.43)]);
pair([L('lash',0,177,-.67,1,2)],[L('fluid',0,178,-.85),L('lash',103,111,.78,.74)]);
pair([L('fluid',0,122,-.78)],[L('fluid',0,219,.73),L('crack',31,127,.77,.78),L('fluid',115,191,1,.75)]);
// Hollow plate has a broad resonance, not the hard point of the maul.
pair([L('air',0,138,.71)],[L('gate',0,292,.78),mass(.71,3,.77),L('plate',18,269,.61,.63)]);
pair([L('broad',0,189,1.15)],[mass(.64),floor(.61,14),L('plate',34,277,.65,.51,1)]);
pair([L('broad',0,201,1.06),L('ram',69,104,.91,.33)],[mass(.52),floor(.95,16),hammer(.51,2,.33),L('gate',57,340,.59,.49)]);
// Split blade: mirrored draw, returning edge. Delay is owned by combat.
pair([L('air',0,138,.87),L('reverse',19,111,-.99,.35)],[blade(1.1),cut(1.15,2,.71),L('edge',43,161,-.87,.5)]);
pair([pass(.82),L('edge',0,166,-.94,.29)],[blade(1.19),cut(1.01,4,.83),L('reverse',59,182,.98,.39)]);
pair([L('broad',0,175,1.26),L('slice',42,105,-.84,.44)],[blade(.91),cut(.78,2,.85),L('edge',82,189,-.88,.42)]);
// Ranged weapons: separate launch and downrange impacts.
function ranged(launch,impact){fire.push(launch);shot.push(impact)}
// The pistol slide, rail armature and rotary feed have different release
// transients. Keep the slide and the cycling gear behind the pressure peak.
ranged([L('pistol',0,183,.91,1.05),L('m9',1,215,1.04,.43),L('tool',54,47,1.13,.14)],
  [L('point',0,94,1.13),L('stone',5,132,.94,.55)]);
ranged([L('cannon',0,530,.86,1.1),L('arc',16,214,.92,.36),L('sheet',97,360,.54,.21)],
  [L('spark',0,161,.62),L('shank',18,268,.78,.65),L('glass',62,313,.7,.45)]);
ranged([L('ram',0,121,.85),L('vent',29,141,1.34,.64),L('tool',110,69,1.33,.53)],
  [L('point',0,112,1.22),L('arc',33,102,1.36,.69),L('ram',84,88,.97,.38)]);
ranged([L('vent',0,308,.79),L('frost',45,203,1.27,.3)],
  [L('frost',0,238,.81),L('glass',21,309,1.23,.54),L('glass',95,204,.87,.39,2)]);
ranged([L('rubble',0,291,-.71),L('vault',9,366,.41,1.27),L('arc',100,303,-.43,.43)],
  [L('stone',0,168,.57),L('rock',21,397,.47),L('rubble',125,402,.72,.52)]);
ranged([L('vent',0,174,.43,.65),L('fluid',15,161,-.82),L('lash',34,123,.55,.64)],
  [L('fluid',0,273,.66),L('fluid',43,134,1.19,.58),L('frost',91,188,.84,.19)]);
ranged([L('rifle',0,279,.81,1.25),L('ram',44,55,1.14,.17)],
  [L('concrete',0,147,.97),L('tool',6,79,.73,.48)]);
ranged([L('slice',0,225,1.17),L('edge',18,258,-.94,.71),L('reverse',111,212,1.1,.42)],
  [L('reverse',0,138,.82),L('edge',42,179,.91,.78),L('slice',151,149,-1.12,.38)]);
const extras=[
  [mass(.67),hammer(.61,3,.48),L('vent',69,263,.8,.37)], // empty arm slam
  [mass(.54),floor(.73,25),L('concrete',49,434,.61,.62),L('links',165,281,.7,.24)], // empty flail slam
  [L('lash',0,103,.83),L('fluid',46,93,.89,.71)], // tether
  [L('reverse',0,84,-.93),L('edge',29,84,1.06,.61)] // delayed cut
];
const recipes=[...move,...hit,...fire,...shot,...extras];
if(recipes.length!==70||move.length!==25)throw Error('Unexpected move index');
const frames=.625*sr,bank=new Float32Array(recipes.length*2*frames+sr*3);
for(const [index,layers] of recipes.entries())for(let take=0;take<2;take++){
  const mix=new Float32Array(frames);
  for(const {name,at,len,speed,gain,pick} of layers){
    const [id,...times]=sources[name];
    if(!raw.has(id)){
      const file=path.join(dir,id+'.mp3');
      const b=ff(['-i',file,'-ac','1','-ar','48000','-af','highpass=f=48,lowpass=f=12700','-f','f32le','-']);
      raw.set(id,new Float32Array(b.buffer,b.byteOffset,b.length/4));
    }
    const a=raw.get(id),n=48*len;
    const rate=Math.abs(speed)*(take?.974:1.018),src=48*times[(pick+index+take)%times.length];
    let peak=0,start=Math.max(0,src-48*16);
    for(let j=start;j<src+48*12;j++)peak=Math.max(peak,Math.abs(a[j]));
    while(start<src&&Math.abs(a[start])<peak*.155)start++;
    start=Math.max(0,start-40);
    const layer=new Float32Array(n);
    let e=0;
    for(let j=0;j<n;j++){
      const p=start+(speed<0?n-1-j:j)*rate,k=Math.floor(p);
      const v=((a[k]||0)*(1-p+k)+(a[k+1]||0)*(p-k));
      const env=Math.min(1,j/(speed<0?.57*n:32),(n-j)/(speed<0?.12*n:.56*n));
      layer[j]=v*env;e+=layer[j]**2;
    }
    if(!Number.isFinite(e)||e<.00001)throw Error('Missing take '+name+' '+src);
    const scale=gain/Math.sqrt(e/n);
    for(let j=0;j<n;j++)mix[j+48*at]+=scale*layer[j];
  }
  // Shape a short broadband overpressure and the room response separately.
  // Cutoff, body decay (ms), relative gain and late reflection (ms).
  const profile=[
    null,null,[650,27,.83,67],null,
    [124,155,1.85,141],[265,67,1.14,78],null,null,
    null,[295,71,1.12,79],[530,32,.72,56],null,
    [140,144,2.18,125],[310,67,.94,76],null,null
  ][index-50];
  if(profile){
    const [hz,decay,gain,delay]=profile;
    let seed=4751+index+take*212,a=0,b=0,low=0;
    const pole=1-Math.exp(-Math.PI*2*hz/sr);
    for(let j=0;j<frames;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=seed/2147483648-1,t=j/48;
      a+=pole*(noise-a);b+=pole*(a-b);low+=.005*(b-low);
      const burst=(b-low)*Math.sqrt(12/pole)+noise*.78*Math.exp(-t/6);
      mix[j]+=gain*burst*(1-Math.exp(-t/1.3))*Math.exp(-t/decay)*Math.min(1,(600-t)/55)*(t<600);
      mix[j]+=.19*(mix[j-delay*48]||0)-.11*(mix[j-delay*73]||0);
    }
  }
  // Limit by peak energy in a sliding 40 ms window. Keep the first edge
  // intact and leave a short dark reflection behind the dominant impact.
  let peak=0,energy=0;
  for(let i=0;i<frames;i++){
    energy+=mix[i]**2-(mix[i-1920]||0)**2;peak=Math.max(peak,energy);
  }
  const firearm=index===50||index===51||index===56;
  const level=(index<25?.22:firearm?.27:.34)/Math.sqrt(peak/1920);
  const base=(2*index+take)*frames;
  let tail=0;
  for(let j=0;j<frames;j++){
    tail+=.165*((mix[j-1079]||0)-.62*(mix[j-1957]||0)-tail);
    bank[base+j]=.96*Math.tanh(level*(mix[j]+(firearm?0:.102)*tail))*Math.min(1,Math.max(0,(.597*sr-j)/960));
  }
}
// Three seamless one-second beds. The game regulates speed and load.
for(const [i,id] of [210878,416080,212941].entries()){
  const src=raw.get(id),start=[48*1245,48*40,48*1145][i];
  const segment=new Float32Array(sr);
  let energy=0;
  for(let j=0;j<sr;j++){
    const at=(j+sr/4)%sr;
    const read=k=>src[(start+k)%src.length];
    const u=Math.min(1,at/(sr*.19));
    let v=read(at)*u+read(at+sr)*(1-u);
    if(i===2){
      const t=(j*14/sr)%1;
      v=.39*v+raw.get(870774)[48*1215+Math.floor(t*sr/14)]*Math.sin(Math.PI*t)**.51;
    }
    segment[j]=v;energy+=v*v;
  }
  if(!(energy>.001))throw Error('Silent bed '+id);
  const level=.24/Math.sqrt(energy/sr);
  for(let j=0;j<sr;j++)bank[frames*140+i*sr+j]=.83*Math.tanh(segment[j]*level);
}
fs.writeFileSync(path.join(__dirname,'../assets/audio/weapon-takes.ogg'),
  ff(['-f','f32le','-ar','48000','-ac','1','-i','-','-c:a','libopus','-b:a','144k','-f','ogg','-'],Buffer.from(bank.buffer)));
console.log('Built',recipes.length*2,'takes from',raw.size,'recordings');
