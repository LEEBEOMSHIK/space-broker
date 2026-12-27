"""Export the posed Slo .blend as standard glTF 2.0; slot IDs let the village reapply its runtime poses.
Run Blender in background with the .blend open and -P tools/export_slo_carrier.py.
"""
import bpy
import json
import struct
from collections import defaultdict
from pathlib import Path
from mathutils import Matrix

source = Path(bpy.data.filepath)
props = bpy.context.scene.get('asset_family')=='frontier'
out = source.with_suffix('.glb') if props else source.with_name('slo-carrier.glb')
basis = Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1)))
graph = bpy.context.evaluated_depsgraph_get()
blob = bytearray()
doc = {'asset': {'version':'2.0','generator':'Blender / Slo rigid-slot exporter'},
       'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'materials':[],
       'bufferViews':[],'accessors':[],'textures':[{'source':0}],
       'images':[{'uri':'../../carrier-materials.jpg'}],'extensionsUsed':['KHR_texture_transform']}
materials = {}
if props:
    for key in ('textures','images','extensionsUsed'):del doc[key]

def accessor(values, fmt, component_type, shape, target):
    while len(blob)%4: blob.append(0)
    offset=len(blob)
    pack=struct.Struct('<'+fmt)
    for row in values: blob.extend(pack.pack(*row))
    view={'buffer':0,'byteOffset':offset,'byteLength':len(blob)-offset,'target':target}
    a={'bufferView':len(doc['bufferViews']),'componentType':component_type,'type':shape,'count':len(values)}
    if shape=='VEC3':
        a['min']=list(map(min,zip(*values)))
        a['max']=list(map(max,zip(*values)))
    doc['bufferViews'].append(view);doc['accessors'].append(a)
    return len(doc['accessors'])-1

def material(m):
    if m.name in materials:return materials[m.name]
    rgb=list(m.get('rgb',[round(255*min(1,max(0,v))**(1/2.2)) for v in m.diffuse_color[:3]]));surface=m.get('surface',10)
    pbr={'baseColorFactor':list(m.diffuse_color),'metallicFactor':0.,'roughnessFactor':.55}
    bs=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None) if m.node_tree else None
    if bs:
        pbr.update(metallicFactor=bs.inputs['Metallic'].default_value,roughnessFactor=bs.inputs['Roughness'].default_value)
    if surface<0:
        x,y={-1:(0,0),-2:(1,0),-3:(0,1),-4:(1,1)}[surface]
        pbr['baseColorTexture']={'index':0,'extensions':{'KHR_texture_transform':{'scale':[.496,.496],'offset':[x*.5+.002,y*.5+.002]}}}
        pbr['baseColorFactor']=[1.,1.,1.,1.]
    materials[m.name]=len(doc['materials'])
    doc['materials'].append({'name':m.name,'doubleSided':True,'pbrMetallicRoughness':pbr,'extras':{'rgb':rgb,'surface':surface}})
    if props and surface==6:doc['materials'][-1]['emissiveFactor']=list(m.diffuse_color[:3])
    return materials[m.name]

def export_slot(anchor):
    positions=[];normals=[];uvs=[];vertices={};batches=defaultdict(list)
    parts=([anchor] if anchor.type=='MESH' else [])+list(anchor.children_recursive)
    for child in sorted(parts,key=lambda o:o.name):
        if child.type not in ('MESH','CURVE') or child.hide_render:continue
        obj=child.evaluated_get(graph)
        mesh=obj.to_mesh(preserve_all_data_layers=True,depsgraph=graph)
        try:
            mesh.calc_loop_triangles()
            transform=basis@anchor.matrix_world.inverted()@obj.matrix_world
            nmat=transform.to_3x3().inverted().transposed()
            coords=[tuple(transform@v.co) for v in mesh.vertices]
            shading=[tuple((nmat@n.vector).normalized()) for n in mesh.corner_normals]
            uv=mesh.uv_layers.active
            indices=[material(m) for m in mesh.materials]
            for tri in mesh.loop_triangles:
                target=batches[indices[tri.material_index]]
                for li in tri.loops:
                    p=coords[mesh.loops[li].vertex_index];n=shading[li]
                    u,v=uv.data[li].uv if uv else (0.,0.)
                    key=(*p,*n,u,v)
                    if key not in vertices:
                        vertices[key]=len(positions);positions.append(p);normals.append(n);uvs.append((u,1-v))
                    target.append((vertices[key],))
        finally:obj.to_mesh_clear()
    at={'POSITION':accessor(positions,'fff',5126,'VEC3',34962),
        'NORMAL':accessor(normals,'fff',5126,'VEC3',34962),
        'TEXCOORD_0':accessor(uvs,'ff',5126,'VEC2',34962)}
    small=len(positions)<65536
    primitives=[{'attributes':at,'indices':accessor(rows,'H' if small else 'I',5123 if small else 5125,'SCALAR',34963),'material':m} for m,rows in batches.items()]
    doc['meshes'].append({'name':anchor['slot'],'primitives':primitives})
    return len(doc['meshes'])-1

# Bake a lower-resolution game mesh in this session. The editable source keeps its subdivision stack.
for obj in bpy.context.scene.objects:
    if props:continue
    if obj.parent is None or not obj.parent.get('slot') or obj.parent.get('paired'):continue
    if obj.type=='CURVE':
        obj.data.resolution_u=min(3,obj.data.resolution_u)
        obj.data.bevel_resolution=min(1,obj.data.bevel_resolution)
    elif obj.type=='MESH':
        for mod in obj.modifiers:
            if mod.type=='SUBSURF':mod.levels=min(1,mod.levels)
        if len(obj.data.polygons)>180:
            decimate=obj.modifiers.new('Web detail budget','DECIMATE')
            decimate.ratio=.40 if len(obj.data.polygons)>1000 else .55
bpy.context.view_layer.update()

slots={}
anchors=[o for o in bpy.context.scene.objects if 'slot' in o]
for anchor in sorted(anchors,key=lambda o:bool(o.get('paired'))):
    name=anchor['slot']
    if name not in slots:slots[name]=export_slot(anchor)
    matrix=basis@anchor.matrix_world@basis.inverted()
    doc['scenes'][0]['nodes'].append(len(doc['nodes']))
    doc['nodes'].append({'name':anchor.name,'mesh':slots[name],'matrix':[matrix[i][j] for j in range(4) for i in range(4)],'extras':{'slot':name}})
assert len(slots)==(bpy.context.scene['part_count'] if props else 10),slots
doc['buffers']=[{'byteLength':len(blob)}]
meta=json.dumps(doc,separators=(',',':'),ensure_ascii=True).encode()
meta+=b' '*(-len(meta)%4);blob+=b'\0'*(-len(blob)%4)
out.write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(meta)+len(blob),len(meta),0x4e4f534a)+meta+struct.pack('<II',len(blob),0x004e4942)+blob)
print(out, out.stat().st_size, 'bytes;',len(slots),'animated slots')
