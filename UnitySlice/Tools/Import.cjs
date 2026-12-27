// Convert only the Blender slots used for the first voyage. Keep the GLBs authoritative.
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'../..'),out=path.resolve(__dirname,'../Assets/Resources')
fs.mkdirSync(out,{recursive:true})
for(const file of ['handoff/OrbitCatalog.json','handoff/OrbitCatalog.cs',
  ...['berth','ruan-call','slo-scrap','slo-fleet','slo-nebula','waterline','portraits/C'].map(x=>'assets/orbit/'+x+'.png'),
  'assets/slo-limb.png','planet-horizon.jpg','regolith.jpg']){
  fs.copyFileSync(path.join(root,file),path.join(out,file.endsWith('.cs')?'..':'',path.basename(file)))
}
function convert(file,names){
 const f=fs.readFileSync(path.join(root,'assets',file+'.glb')), end=20+f.readUInt32LE(12)
 const doc=JSON.parse(f.subarray(20,end)),data=f.subarray(end+8)
 function read(id){
   const a=doc.accessors[id],view=doc.bufferViews[a.bufferView], T=({5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType]
   if(!T||view.byteStride)throw Error('Unsupported accessor '+id)
   return new T(data.buffer,data.byteOffset+(view.byteOffset||0)+(a.byteOffset||0),a.count*({SCALAR:1,VEC3:3})[a.type])
 }
 for(const name of names){
   const mesh=doc.meshes[doc.nodes.find(x=>x.name===name).mesh],p=mesh.primitives[0]
   const xyz=read(p.attributes.POSITION),norm=read(p.attributes.NORMAL),count=xyz.length/3
   const indices=[],colors=Buffer.alloc(count*4)
   for(const part of mesh.primitives){
     if(part.attributes.POSITION!==p.attributes.POSITION)throw Error('nonshared vertices')
     const m=doc.materials[part.material],rgb=m.extras.rgb
     const ids=read(part.indices)
     for(let i=0;i<ids.length;i+=3)indices.push(ids[i],ids[i+2],ids[i+1])
     for(const id of ids)colors.set([...rgb,Math.round(m.pbrMetallicRoughness.metallicFactor*255)],4*id)
   }
   const bytes=Buffer.alloc(8+count*28+indices.length*4)
   bytes.writeInt32LE(count);bytes.writeInt32LE(indices.length,4)
   for(let i=0;i<count;i++)for(let j=0;j<3;j++){
     const axis=j===2?-1:1
     bytes.writeFloatLE(axis*xyz[3*i+j],8+28*i+4*j)
     bytes.writeFloatLE(axis*norm[3*i+j],20+28*i+4*j)
   }
   for(let i=0;i<count;i++)colors.copy(bytes,32+28*i,i*4,i*4+4)
   indices.forEach((v,i)=>bytes.writeInt32LE(v,8+28*count+4*i))
   fs.writeFileSync(path.join(out,name+'.bytes'),bytes)
 }
}
convert('eva/field-crew',['bot.body','bot.helmet','bot.sleeve','bot.leg','bot.boot'])
convert('eva/field-arms',['bot.R','bot.M','bot.M.claw'])
convert('eva/slo-eva',['glove'])
convert('frontier/frontier',['intake','shelter','stock','cistern','drone','rawStone','rawMineral','relay','surveyMast','satellite','parcel'])
const geo=JSON.parse(fs.readFileSync(path.join(root,'assets/geology/slo-geology.js'),'utf8').split('SloGeology=')[1].split(';')[0])
for(const name of ['stack1','stack3','veinBed',...Array.from({length:9},(_,i)=>'spire'+i)]){
 const [vertices,tris]=geo[name],b=Buffer.alloc(8+96*tris.length)
 b.writeInt32LE(tris.length*3);b.writeInt32LE(tris.length*3,4)
 let n=0
 for(const [m,a,c,d] of tris){
   const points=[a,d,c].map(i=>{let [x,y,z]=vertices[i];return [x,z,y]})
   let [u,v]=points.slice(1).map(p=>p.map((x,i)=>x-points[0][i]))
   const norm=[0,1,2].map(i=>u[(i+1)%3]*v[(i+2)%3]-u[(i+2)%3]*v[(i+1)%3])
   for(let p of points){
     p.concat(norm.map(x=>x/Math.hypot(...norm))).forEach((v,i)=>b.writeFloatLE(v,8+n*28+4*i))
     b.set([...geo.materials[m][0],38],32+28*n);b.writeInt32LE(n,8+84*tris.length+4*n);n++
   }
 }
 fs.writeFileSync(path.join(out,name+'.bytes'),b)
}
fs.writeFileSync(path.join(out,'terrace.bytes'),new Uint8Array(new Float32Array(geo.terrace).buffer))
const ffmpeg=process.env.FFMPEG||'C:/Program Files/Krita (x64)/bin/ffmpeg.exe'
for(const key of ['departure','undertow','redline','slo-impacts']){
 require('node:child_process').execFileSync(ffmpeg,['-loglevel','error','-y','-i','assets/audio/'+key+'.ogg','-ar','24000','-ac','1','-f','s16le','UnitySlice/Assets/Resources/'+key+'.bytes'],{cwd:root})
}

require('./FieldMotion.cjs')
