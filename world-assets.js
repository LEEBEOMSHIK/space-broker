// Replacement geometry lives in each renderer's existing local coordinate system.
const WorldAssets=(()=>{
  const owners=['ruan','heru','carrier','vendor','buyer','fisher'];
  const limbs=['head','thigh','shank','sleeve','forearm','arm','boot','shoe','cuff'];
  const keys={
    props:['intake','westOn','westOff','filterHead','tapBarrel','pail','shelter','heat','weather',
      'stock','filterTray','meter','ledger','roofNeve','roofTal','relay','vault','dataLive','dataRead',
      'surveyMast','cistern','drone','droneDown','satellite','anemometer','bail','lineCoil',
      'parcel','rotor','rawStone','rawMineral'],
    ship:['hull'], drone:['body','wreck'],
    residents:[...owners,...owners.flatMap(id=>limbs.map(part=>part+'.'+id)),'boot','shoe','cuff','merchant.neve','merchant.tal','gripLeft.carrier','gripRight.carrier'],
    buildings:['house',...Array.from({length:5},(_,i)=>'house'+i),'cistern','counter','counterAwning','arcadeAwning']
  };
  let groups=new Map(),residentDefaults=new Map(),revision=0;
  const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
  function validateMesh(faces){
    if(!Array.isArray(faces)||!faces.length||!faces.every(f=>f&&Array.isArray(f.p)&&f.p.length>=3&&
      f.p.every(vector)&&vector(f.color)&&(!f.normals||(Array.isArray(f.normals)&&f.normals.length===f.p.length&&f.normals.every(vector)))&&
      (!f.uv||(Array.isArray(f.uv)&&f.uv.length===f.p.length&&f.uv.every(v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite))))&&
      (f.mat===undefined||Number.isFinite(f.mat))))throw new TypeError('Expected polygon faces with finite vertices and RGB colors');
  }
  function entries(object){
    if(!object||typeof object!=='object'||Array.isArray(object))throw new TypeError('Expected a keyed asset pack');
    return Object.entries(object);
  }
  function registerAssets(pack={}){
    const next=new Map();
    for(const [group,parts] of entries(pack)){
      if(!Object.hasOwn(keys,group))throw new TypeError('Unknown asset group: '+group);
      const meshes=new Map();
      for(const [name,faces] of entries(parts)){
        if(!keys[group].includes(name))throw new TypeError('Unknown '+group+' model: '+name);
        validateMesh(faces);
        meshes.set(name,faces);
      }
      next.set(group,meshes);
    }
    groups=next;revision++;
  }
  function place(faces,model,x,y,z,yaw=0,scale=1){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const rotate=([a,b,h])=>[a*c-b*s,a*s+b*c,h];
    for(const face of model){
      const p=face.p.map(vertex=>{const [dx,dy,dz]=rotate(vertex);return [x+dx*scale,y+dy*scale,z+dz*scale]});
      faces.push({...face,p,normals:face.normals?.map(rotate)});
    }
  }
  function setResidentDefaults(parts){
    const next=new Map();
    for(const [name,faces] of entries(parts)){
      if(!keys.residents.includes(name))throw new TypeError('Unknown resident model: '+name);
      validateMesh(faces);next.set(name,faces);
    }
    residentDefaults=next;revision++;
  }
  let frontier,loadingFrontier;
  function prepareFrontier(){
    if(typeof SloCarrierModel==='undefined'||typeof fetch!=='function')return;
    if(!loadingFrontier)loadingFrontier=fetch('assets/frontier/frontier.glb').then(response=>{
      if(!response.ok)throw Error('HTTP '+response.status);
      return response.arrayBuffer();
    }).then(buffer=>{
      const parts=SloCarrierModel.decode(buffer);
      for(const key of keys.props)validateMesh(parts[key]);
      frontier=new Map(Object.entries(parts));revision++;
    }).catch(error=>console.warn('Frontier scenery:',error));
    return loadingFrontier;
  }
  function get(group,name){
    return groups.get(group)?.get(name)||(group==='residents'?residentDefaults.get(name):group==='props'?frontier?.get(name):undefined);
  }
  function placeProp(faces,name,x,y,z,yaw=0,scale=1){
    const model=get('props',name);
    if(!model)return false;
    place(faces,model,x,y,z,yaw,scale);return true;
  }
  // Re-upload into the same GPU buffer only when the source geometry changes.
  function meshBuffer(){
    let source,mesh;
    return faces=>{
      if(faces!==source){mesh=SceneGraphics?.build(faces,mesh);source=faces}
      return mesh;
    };
  }
  return {registerAssets,setResidentDefaults,get,place,prepareFrontier,placeProp,meshBuffer,validateMesh,get revision(){return revision}};
})();
