// CMU subject 02. Joint positions in metres, +X forward, +Z up.
const fs=require('node:fs');
const read=file=>fs.readFileSync(file,'utf8').replace(/\r/g,'');
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]);
const scale=(a,s)=>a.map(x=>x*s);
const dot=(a,b)=>a.reduce((d,v,i)=>d+v*b[i],0);
const transpose=a=>a.map((_,i)=>a.map(r=>r[i]));
const apply=(m,p)=>m.map(row=>dot(row,p));
const mul=(a,b)=>a.map(r=>apply(transpose(b),r));
function xyz(degrees){
  const [x,y,z]=degrees.map(v=>v*Math.PI/180);
  const [a,b,c]=[x,y,z].map(Math.cos),[d,e,f]=[x,y,z].map(Math.sin);
  return mul(mul([[c,-f,0],[f,c,0],[0,0,1]],[[b,0,e],[0,1,0],[-e,0,b]]),[[1,0,0],[0,a,-d],[0,d,a]]);
}
function decode(asf,amc){
  const [spec,tree]=read(asf).split(':hierarchy');
  const bones={};
  for(const block of spec.split(':bonedata')[1].split(/\bbegin\b/).slice(1)){
    const get=key=>block.match(new RegExp('\\b'+key+' +(.+)'))?.[1].trim().split(/ +/)||[];
    const axis=xyz(get('axis').slice(0,3).map(Number));
    bones[get('name')[0]]={axis,inv:transpose(axis),dir:scale(get('direction').map(Number),Number(get('length')[0])),dof:get('dof').map(k=>'xyz'.indexOf(k[1]))};
  }
  for(const line of tree.trim().split('\n').slice(1,-1)){
    const [parent,...kids]=line.trim().split(/ +/);
    for(const kid of kids)bones[kid].parent=parent;
  }
  return read(amc).split(/^\d+$/m).slice(1).map(block=>{
    const angles={};
    for(const line of block.trim().split('\n')){
      const [name,...row]=line.trim().split(/ +/);
      angles[name]=row.map(Number);
    }
    const rot={root:xyz(angles.root.slice(3))},pos={root:angles.root.slice(0,3)};
    for(const [name,{parent,axis,inv,dir,dof}] of Object.entries(bones)){
      const local=[0,0,0];
      dof.forEach((d,i)=>local[d]=angles[name][i]);
      rot[name]=mul(rot[parent],mul(mul(axis,xyz(local)),inv));
      pos[name]=add(pos[parent],apply(rot[name],dir));
    }
    // CMU Y-up to suit forward/right/up, scaled to suit leg length.
    for(const [name,[x,y,z]] of Object.entries(pos))pos[name]=scale([z,-x,y],.846/(7.59371+7.28717));
    return pos;
  });
}
module.exports={decode,sub,add,scale};
