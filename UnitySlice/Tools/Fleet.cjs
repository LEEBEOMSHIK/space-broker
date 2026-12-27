// Export the web fleet's actual articulated meshes, then bake Blender decks with the web shader.
const fs=require('node:fs'), path=require('node:path'),vm=require('node:vm'),{execFileSync}=require('node:child_process')
const root=path.join(__dirname,'..','..'), out=path.join(root,'UnitySlice/Assets/Resources')
const stage=path.join(root,'UnitySlice/Library')
const file=n=>path.join(stage,n+'.json')
const ff=process.env.FFMPEG||'C:/Program Files/Krita (x64)/bin/ffmpeg.exe'
const run=(args,input)=>execFileSync(ff,['-nostdin','-loglevel','error',...args],{cwd:root,input,maxBuffer:80<<20})
const canvas=()=>({getContext(){return {createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:image=>this.data=image.data}}})
const script=fs.readFileSync(path.join(root,'flagships.js'),'utf8').replace('return {model,each,','return {bake,model,each,')
const deck=vm.runInNewContext(script+';FlagshipModels',{document:{createElement:canvas}})
const fleet={}
for(const id of 'ABC')fleet[id]=deck.model(id).map(p=>({name:p.name,mesh:p.mesh,rest:p.joint(0),open:p.joint(1)}))
if(process.argv.includes('--prepare')){
  fs.mkdirSync(stage,{recursive:true});fs.writeFileSync(file('deck-source'),JSON.stringify(fleet));process.exit()
}
const exported=JSON.parse(fs.readFileSync(file('deck-unity')))
const pieces=[]
for(const name of ['A-crescent','B-citadel','C-occultation']){
  const id=name[0]
  const atlas={data:run(['-i',path.join('assets/flagships',name+'.png'),'-pix_fmt','rgba','-f','rawvideo','-'])}
  for(const [index,part] of fleet[id].entries()){
    const key=id+'-'+index
    const mesh=exported[key].map(([i,points,uv])=>[points,part.mesh[i][1],uv])
    const b=deck.bake(mesh,atlas)
    const w=Math.round(b.w*330),h=Math.round(b.h*330)
    const png=run(['-pix_fmt','rgba','-s',w+'x'+h,'-f','rawvideo','-i','-','-frames:v','1','-f','image2pipe','-vcodec','png','-'],b.canvas.data)
    pieces.push({key,name:part.name,x:b.x0+b.w*.5,y:b.y0+b.h*.5,w:b.w,h:b.h,rest:part.rest,open:part.open})
    fs.writeFileSync(path.join(out,'deck-'+key+'.bytes'),png)
  }
}
fs.writeFileSync(path.join(out,'Fleet.json'),JSON.stringify({pieces},null,2))
for(const name of [...'ABCDFGHIJKL'].map(c=>'portraits/'+c).concat('broker-refits','broker-hulls'))
  fs.copyFileSync(path.join(root,'assets/orbit',name+'.png'),path.join(out,path.basename(name)+'.png'))
const pcm=run(['-i',path.join('assets/audio/orbit-impacts.ogg'),'-ac','1','-ar','24000','-f','s16le','-'])
const bank=[]
for(const i of [8,11,13,18,1,3,7,6,2,14,12,0,4,9,16,10,5,15]){
  const offset=i*4*48000
  if(pcm.length<offset+36000)throw Error('Missing sample '+i)
  bank.push(pcm.subarray(offset,offset+36000))
}
fs.writeFileSync(path.join(out,'fleetAudio.bytes'),Buffer.concat(bank))
console.log('Verified',pieces.length,'articulated deck parts,',bank.length,'audio events')
