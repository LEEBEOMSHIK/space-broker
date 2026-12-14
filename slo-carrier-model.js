// Read the rigid joint meshes emitted by tools/export_slo_carrier.py. The glTF nodes also
// carry a preview pose for art tools; the village supplies their current transforms in game.
const SloCarrierModel=(()=>{
  function decode(buffer,indexed=false){
    const header=new DataView(buffer);
    if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2||
       header.getUint32(8,true)!==buffer.byteLength)throw Error('Invalid carrier GLB');
    const metaLength=header.getUint32(12,true);
    const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,metaLength)));
    const binaryStart=28+metaLength;
    const widths={VEC3:3,VEC2:2,SCALAR:1};
    const readers={5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
    function accessor(index){
      const a=doc.accessors[index],view=doc.bufferViews[a.bufferView],Read=readers[a.componentType];
      return new Read(buffer,binaryStart+(view.byteOffset||0)+(a.byteOffset||0),a.count*widths[a.type]);
    }
    function vectors(index,spatial){
      const raw=accessor(index),size=spatial?3:2;
      return Array.from({length:raw.length/size},(_,j)=>{
        const i=j*size;
        return spatial?[raw[i],-raw[i+2],raw[i+1]]:[raw[i],raw[i+1]];
      });
    }
    const parts={};
    for(const mesh of doc.meshes){
      const faces=[];
      const channels=new Map();
      function channel(index,spatial){
        if(!channels.has(index))channels.set(index,vectors(index,spatial));
        return channels.get(index);
      }
      for(const prim of mesh.primitives){
        const {POSITION,NORMAL,TEXCOORD_0}=prim.attributes;
        const points=channel(POSITION,true),normals=channel(NORMAL,true);
        const {rgb:color,surface:mat}=doc.materials[prim.material].extras;
        const uv=mat<0?channel(TEXCOORD_0,false):null,indices=accessor(prim.indices);
        if(indexed){
          const key=prim.attributes.COLOR_0;
          if(!faces.length)parts[mesh.name]={points,normals,ao:accessor(key),uv:channel(TEXCOORD_0,false),
            wear:accessor(prim.attributes._WEAR),batches:faces};
          if(parts[mesh.name].points!==points||parts[mesh.name].normals!==normals)throw Error('Expected shared vertex channels');
          faces.push({indices,color,mat});
          continue;
        }
        for(let i=0;i<indices.length;i+=3){
          const a=indices[i],b=indices[i+1],c=indices[i+2];
          const face={p:[points[a],points[b],points[c]],normals:[normals[a],normals[b],normals[c]],color,mat};
          if(uv)face.uv=[uv[a],uv[b],uv[c]];
          faces.push(face);
        }
      }
      if(!indexed)parts[mesh.name]=faces;
    }
    return parts;
  }
  const variant=new URLSearchParams(location.search).get('carrier');
  let loading;
  function prepare(){
    if(variant==='trial'||variant==='base')return;
    if(!loading)loading=fetch('assets/slo-carrier/slo-carrier.glb').then(response=>{
      if(!response.ok)throw Error('HTTP '+response.status);
      return response.arrayBuffer();
    }).then(buffer=>WorldAssets.setResidentDefaults(decode(buffer))).catch(error=>console.warn('Slo carrier model:',error));
    return loading;
  }
  return {prepare,decode};
})();
