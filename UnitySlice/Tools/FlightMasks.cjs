// Derive simulation coverage from exactly the texels and scale used in FleetDisplay.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const dir=path.resolve(__dirname,'../Assets/Resources')
const ff=process.env.FFMPEG||'C:/Program Files/Krita (x64)/bin/ffmpeg.exe'
const view=fs.readFileSync(path.resolve(dir,'../FleetDisplay.cs'),'utf8')
const spans=JSON.parse(view.match(/spans=(.*);/)[1].replaceAll('{','[').replaceAll('}',']'))
const codes='ABCDFGHIJKL', bytes=[]
for(let j=0;j<22;j++){
    const i=j%11, base=j<11, [x,y,r,b]=spans[i]
    const w=base?70:Math.round(96*(r-x)/(b-y)),h=base?93:96
    const filter=(base?'':'crop='+(r-x)+':'+(b-y)+':'+x+':'+y+',')+'scale='+w+':'+h+':flags=area,format=rgba,alphaextract'
    const raw=execFileSync(ff,['-loglevel','error','-i',((base?codes[i]:'broker-refits')+'.png'),'-vf',filter,'-pix_fmt','gray','-frames:v','1','-f','rawvideo','-'],{cwd:dir})
    if(raw.length!==w*h)throw Error('Invalid alpha plane')
    const mask=Buffer.alloc(128*128)
    for(let v=0;v<h;v++)for(let u=0;u<w;u++)if(raw[v*w+u]>=128)mask[(v+((128-h)>>1))*128+u+((128-w)>>1)]=1
    const area=mask.reduce((a,b)=>a+b)
    if(area<600||area>w*h*.97)throw Error('Invalid silhouette '+j)
    bytes.push(mask)
}
fs.writeFileSync(path.join(dir,'hullMasks.bytes'),Buffer.concat(bytes))
console.log('Hull masks',bytes.length)
