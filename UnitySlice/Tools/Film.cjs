// Run after SliceBuild.Verify. Transport only rendered frames and the game's sound events.
'use strict'
const fs = require('node:fs'), path = require('node:path'), net = require('node:net')
const {spawn} = require('node:child_process')
const {createRecording} = require('../../tools/playtest-video.cjs')
const root = path.resolve(__dirname,'../..')
const base = path.join(root,'playtest/unity-check')
const exe = path.join(root,'UnitySlice/Build/QA/Check.exe')
const fps = 30, names = ['Berth','Orbit','Approach','Shore','Offer','Receipt','Ascent','Inbound','Settled','Lost','Fork','Survey','Crossing']
const fleet=process.argv.includes('--fleet'),earth=fleet||process.argv.includes('--earth')
const pages=['Live','Title','Prologue','Difficulty','Station','Contract','Archive','Epilogue','Restart','Options','Hangar']
const clips = Object.fromEntries(['fleetAudio','moraCombat','redline','departure','undertow','slo-impacts'].map(key=>
    [key,fs.readFileSync(path.join(root,'UnitySlice/Assets/Resources/'+key+'.bytes'))]))
fs.mkdirSync(base,{recursive:true})
if (!fs.existsSync(exe)) throw Error('Build SliceBuild.Verify first')
const events=[], sounds=[]
// Keep a continuous excerpt on request. The entire trip must still settle normally.
const groundOnly=!earth&&process.argv.includes('--shore')
let first=-1,kept=0,complete=false
let track='', count=0, final=false, recording, child, last, client
function receive(data) {
    const get=i=>data.readInt32LE(i*4)
    const bytes=get(0), n=get(1), time=data.readFloatLE(8), meta=get(3), view=meta&255, stage=view>=32?pages[view-32]:names[view]
    const story=fleet?{hull:meta>>8&15,bossPhase:meta>>12&3,design:meta>>14&3,earned:!!(meta&65536),refit:!!(meta&131072),travelling:!!(meta&262144),leg:meta>>26&15}:earth?{mission:meta>>8&3,leaf:meta>>10&3,charts:meta>>12&3,research:meta>>14&3,endings:meta>>16&3,visit:!!(meta&1<<18),measure:meta>>19&3,leg:(meta>>26&15)||(meta>>21&1),rail:meta>>22&3,plating:meta>>24&3}:{}
    const ore=get(4), phase=get(5), kills=get(6), sale=get(7), flags=get(8), drones=get(9)
    const jpg=data.subarray(44+get(10))
    if(!stage||count!==n||Math.abs(time-(n+1)/fps)>.015||jpg.length!==bytes||
       jpg.readUInt16BE(0)!==0xffd8||jpg.readUInt16BE(bytes-2)!==0xffd9)throw Error('Bad frame '+n)
    if(groundOnly&&stage==='Offer')complete=true
    if((!fleet||first>=0||stage==="Hangar")&&!complete&&(!groundOnly||stage==='Shore'||(stage==='Approach'&&time>=23))){
        if(first<0)first=n
        if(!recording)recording=createRecording(path.join(base,fleet?'orbit-A-'+process.pid:earth?'mora-earth-voyage':groundOnly?'mora-slo-motion':'mora-estuary'),{fps})
        recording.frame(jpg)
        kept++
    }
    const music=stage==='Orbit'?'redline':['Shore','Offer','Receipt'].includes(stage)?'undertow':'departure'
    if(music!==track){sounds.push({at:n*1600,music});track=music}
    for(const id of data.subarray(44,44+get(10)))sounds.push({at:n*1600+(id>>7)*800,id:id&127})
    const key=[meta,stage,ore,phase,flags,drones,sale].join('/')
    if(key!==last){
        const entry={n,time:+time.toFixed(3),stage,ore,phase,kills,sale,flags,drones,...story}
        if(!earth||events.at(-1)?.stage!==stage||events.at(-1)?.phase!==phase||stage==="Epilogue"||stage==="Survey")console.log(JSON.stringify(entry));events.push(entry);last=key
    }
    count++
    if(flags&32){
        if(fleet){
            const saw=pred=>events.some(pred)
            if(!saw(e=>e.stage==="Hangar")||!saw(e=>e.stage==="Contract")||!saw(e=>e.stage==="Fork")||!saw(e=>e.bossPhase===3)||!story.earned||story.leg<7||story.hull!==0||kills<1)throw Error("Incomplete orbital sortie")
        }else if(earth){
            const has=(m,s,flag=0)=>events.some(e=>e.mission===m&&e.stage===s&&(e.flags&flag)===flag)
            const traded=[0,1,2].every(m=>has(m,'Approach')&&has(m,'Shore',16)&&has(m,'Receipt',7)&&has(m,'Ascent')&&has(m,'Settled',15))
            if(events[0].stage!=='Title'||!traded||!has(3,'Survey')||!has(3,'Crossing')||stage!=='Epilogue'||story.leaf!==2||story.endings!==2||!story.visit||story.research!==3)throw Error('Incomplete Earth voyage')
        }else if(stage!=='Settled'||(flags&15)!==15||sale!==119||ore!==3||kills!==33)throw Error('Incomplete voyage')
        final=true
    }
}
// Replay the existing Unity clips at the exact game tick of each PlayOneShot.
// All source clips are mono 24 kHz signed PCM. No sound device is opened.
function mix(){
    const pcm=Buffer.alloc(count*1600*4),sum=new Float32Array(count*1600)
    let end=sum.length
    for(let i=sounds.length-1;i>=0;i--){
        const {at,music,id}=sounds[i], clip=clips[music||(id>=92?'fleetAudio':id>=84?'moraCombat':'slo-impacts')]
        const len=music?clip.length/2:18000, start=music?0:(id>=92?id-92:id>=84?id-84:id)*len
        const gain=music?.26:.52*(id>=90?.51:id>=88?1.05:id>=84?.82:Math.floor(id/6)===7?.32:.85)
        const stop=music?end:Math.min(at+len*2,sum.length)
        for(let j=at;j<stop;j++){
            const k=((j-at)>>1)%len
            const a=clip.readInt16LE((start+k)*2)
            const b=(j-at)%2?clip.readInt16LE((start+(k+1)%len)*2):a
            sum[j]+=gain*(a+b)/65536
        }
        if(music)end=at
    }
    for(let i=first*1600;i<(first+kept)*1600;i++){
        const s=Math.round(26600*Math.tanh(sum[i]*1.6)*Math.min(1,(i-first*1600)/1000,((first+kept)*1600-i)/7200))
        pcm.writeInt16LE(s,i*4);pcm.writeInt16LE(s,i*4+2)
    }
    recording.audio(pcm.subarray(first*6400,(first+kept)*6400))
}
let buffer=Buffer.alloc(0)
const server=net.createServer(socket=>{
    if(client){socket.destroy();return}
    client=socket;server.close()
    socket.on('data',chunk=>{
        buffer=buffer.length?Buffer.concat([buffer,chunk]):chunk
        while(buffer.length>=44){
            const bytes=buffer.readInt32LE(0)+44+buffer.readInt32LE(40)
            if(bytes>16*1024*1024||bytes<=44)throw Error('Invalid packet')
            if(buffer.length<bytes)return
            receive(buffer.subarray(0,bytes));buffer=buffer.subarray(bytes)
        }
    })
})
server.listen(0,'127.0.0.1',()=>{
    child=spawn(exe,['-batchmode','-noaudio','-force-d3d11','-screen-fullscreen','0','-screen-width','1280','-screen-height','720','-logFile',fleet?'playtest/unity-check/orbit-player.log':earth?'playtest/unity-check/earth-player.log':'playtest/unity-check/film-player.log'],
        {cwd:root,stdio:'ignore',windowsHide:true,env:{...process.env,ORIGIN_ORBIT_FILM:fleet?'1':'0',ORIGIN_CAMPAIGN:earth?'1':'0',SLO_FILM_PORT:String(server.address().port)}})
    const timeout=setTimeout(()=>{if(!client)child.kill()},60000)
    child.on('close',code=>{
        clearTimeout(timeout)
        if(!client)server.close()
        if(code!==0||!final||buffer.length||(!fleet&&!events.some(e=>e.flags&16))){
            recording?.close();throw Error('Player exit '+code+' at '+count)
        }
        mix()
        const result=recording.finish(kept)
        fs.writeFileSync(result.output.replace(/-1x.mp4$/,'.json'),JSON.stringify({events,count,fps,first,kept,cues:sounds.length,weaponTriggers:sounds.filter(s=>s.id>=84&&s.id<86).length,armHits:sounds.filter(s=>s.id>=88&&s.id<90).length},null,2),{flag:'wx'})
        console.log(result)
    })
})
