// Re-bake the web prototype's CMU 127/16 gait and the licensed local cue banks.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const root=path.resolve(__dirname,'../..'),out=path.resolve(__dirname,'../Assets/Resources')
const sources=['slo-sprint-takes','slo-sprint'].map(name=>fs.readFileSync(path.join(root,'assets/motion/'+name+'.js'),'utf8'))
const sprint=vm.runInNewContext(sources.join('\n')+'\n;SloSprint')
const values=[]
for(let frame=0;frame<38;frame++){
  const p=sprint.cycle(frame/38)
  values.push(p.bob,p.lean,p.hipYaw,p.chestYaw,p.chestRoll,p.sideLean)
  for(const foot of p.feet)values.push(foot.x,foot.y,foot.lift,foot.roll,foot.upper,foot.lower)
}
if(values.length!==38*18||!values.every(Number.isFinite))throw Error('invalid gait')
fs.writeFileSync(path.join(out,'moraRun.bytes'),new Uint8Array(Float32Array.from(values).buffer))
const ffmpeg=process.env.FFMPEG||'C:/Program Files/Krita (x64)/bin/ffmpeg.exe'
const w=require('node:child_process').execFileSync(ffmpeg,['-nostdin','-loglevel','error','-i','assets/audio/weapon-takes.ogg','-ar','24000','-ac','1','-f','s16le','pipe:1'],{cwd:root,maxBuffer:8<<20})
const cues=[]
for(const index of [52,7,32,60]){
  for(let i=0;i<2;i++){
    const clip=Buffer.alloc(36000)
    const at=(2*index+i)*30000
    if(w.copy(clip,0,at,at+29000)!==29000)throw Error('short weapon bank')
    cues.push(clip)
  }
}
fs.writeFileSync(path.join(out,'moraCombat.bytes'),Buffer.concat(cues))


// Preserve each take's native samples. Retarget and time to the contact in MoraMotion.
for(const [file,expr,name,frames,width] of [
  ['prop-takes','PropTakes.bot','moraThrust',81,23],
  ['slo-ranged-takes','SloRangedTakes["80_03"].action','moraDischarge',23,17]
]){
  const source=fs.readFileSync(path.join(root,'assets/motion/'+file+'.js'),'utf8')
  const take=vm.runInNewContext(source+'\n;'+expr)
  if(take.length!==frames||take.some(v=>v.length!==width||!v.every(Number.isFinite)))throw Error('Invalid '+name)
  fs.writeFileSync(path.join(out,name+'.bytes'),new Uint8Array(Float32Array.from(take.flat(),x=>x*.001).buffer))
}
