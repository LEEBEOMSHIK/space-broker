"""Export the evaluated EVA slots with baked contact shading. Run inside Blender."""
import bpy
import math
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from collections import defaultdict
from pathlib import Path
import json
import struct

out=Path(bpy.data.filepath).with_suffix('.glb')
doc={'asset':{'version':'2.0','generator':'Slo / Blender EVA'},'scene':0,
     'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'materials':[],'accessors':[],'bufferViews':[]}
blob=bytearray()
def section(rows,code,kind,ctype):
    while len(blob)%4:blob.append(0)
    start=len(blob)
    pack=struct.Struct('<'+code)
    for row in rows:blob.extend(pack.pack(*row))
    item={'bufferView':len(doc['bufferViews']),'type':kind,'componentType':ctype,'count':len(rows)}
    if kind=='VEC3':
        item['min']=list(map(min,zip(*rows)))
        item['max']=list(map(max,zip(*rows)))
    doc['bufferViews'].append({'buffer':0,'byteOffset':start,'byteLength':len(blob)-start,'target':34963 if kind=='SCALAR' else 34962})
    doc['accessors'].append(item)
    return len(doc['accessors'])-1
def material(m):
    for i,row in enumerate(doc['materials']):
        if row['name']==m.name:return i
    doc['materials'].append({'name':m.name,'doubleSided':True,
        'pbrMetallicRoughness':{'baseColorFactor':list(m.diffuse_color),'metallicFactor':m.metallic,'roughnessFactor':m.roughness},
        'extras':{'rgb':list(m['rgb']),'surface':m['surface']}})
    return len(doc['materials'])-1

graph=bpy.context.evaluated_depsgraph_get()
basis=Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1)))
anchors=[obj for obj in bpy.context.scene.objects if 'slot' in obj]
samples=[]
for j in range(20):
    angle=j*2.399963
    r=math.sqrt((j+.5)/20)
    samples.append((math.cos(angle)*r,math.sin(angle)*r,math.sqrt(1-r*r)))
def bake(anchor):
    coords=[];normals=[];uvs=[];edges=[];keys={};batches=defaultdict(list);tris=[]
    for child in sorted(anchor.children_recursive,key=lambda o:o.name):
        if child.hide_render or child.type not in {'MESH','CURVE'}:continue
        obj=child.evaluated_get(graph)
        mesh=obj.to_mesh()
        transform=basis@anchor.matrix_world.inverted()@obj.matrix_world
        normal=transform.to_3x3().inverted().transposed()
        mesh.calc_loop_triangles()
        pos=[tuple(transform@v.co) for v in mesh.vertices]
        shading=[tuple((normal@n.vector).normalized()) for n in mesh.corner_normals]
        mats=[material(m) for m in mesh.materials]
        # Use local bind coordinates, never the posed position. Detect exposed
        # convex edges by comparing the normals of adjacent polygons.
        adjacent=[[] for _ in pos]
        for face in mesh.polygons:
            for vi in face.vertices:adjacent[vi].append(face.normal.copy())
        # Exclude gentle curvature and negative roundoff. The shader uses
        # the same 0.29 onset for weathering across the interpolated mask.
        def wear(group):
            amount=max((1-a.dot(b) for a in group for b in group),default=0)*1.8
            return min(1,amount) if amount>.29 else 0.
        edge=[wear(group) for group in adjacent]
        for tri in mesh.loop_triangles:
            axis=max(range(3),key=lambda k:abs(tri.normal[k]))
            mapping=[]
            for li in tri.loops:
                x,z,ny=pos[mesh.loops[li].vertex_index]
                if child.get('woven'):
                    mapping.append([math.atan2(-ny,x)/(2*math.pi),-z*1.6])
                else:
                    a,b=((ny,z),(x,z),(x,ny))[axis]
                    mapping.append([a*2.7,b*2.7])
            if child.get('woven') and max(u for u,v in mapping)-min(u for u,v in mapping)>.5:
                for uv in mapping:
                    if uv[0]<0:uv[0]+=1
            indices=[]
            for i in tri.loops:
                p=pos[mesh.loops[i].vertex_index];n=shading[i]
                uv=mapping[len(indices)]
                key=(*p,*n,*uv)
                if key not in keys:
                    keys[key]=len(coords);coords.append(p);normals.append(n)
                    uvs.append(uv)
                    # The field shader uses the 2..3 range for tailored surfaces.
                    edges.append((edge[mesh.loops[i].vertex_index]+(2 if anchor.get('fieldPattern') else 0),))
                indices.append(keys[key])
            tris.append(indices)
            batches[mats[tri.material_index]].extend((i,) for i in indices)
        obj.to_mesh_clear()
    # Bake only same-slot occlusion, so moving pieces don't leave shadows behind.
    tree=BVHTree.FromPolygons(coords,tris,all_triangles=True)
    ambient=[]
    for p,n in zip(coords,normals):
        axis=Vector(n)
        first=axis.orthogonal().normalized()
        second=axis.cross(first)
        origin=Vector(p)+axis*.0012
        blocked=0
        for u,v,w in samples:
            hit=tree.ray_cast(origin,u*first+v*second+w*axis,.063)[3]
            if hit is not None:blocked+=1-hit/.063
        ao=max(.43,1-.83*blocked/len(samples))
        ambient.append((ao,ao,ao))
    at={'POSITION':section(coords,'fff','VEC3',5126),'NORMAL':section(normals,'fff','VEC3',5126),
        'TEXCOORD_0':section(uvs,'ff','VEC2',5126),'_WEAR':section(edges,'f','SCALAR',5126),
        'COLOR_0':section(ambient,'fff','VEC3',5126)}
    primitives=[{'attributes':at,'material':mat,'indices':section(indices,'I','SCALAR',5125)} for mat,indices in batches.items()]
    doc['meshes'].append({'name':anchor['slot'],'primitives':primitives})
    # Alternate poses are loaded by mesh name, not drawn in the bind preview.
    if anchor.get('alternate'):return
    for mirror in range(2 if anchor['paired'] else 1):
        mat=basis@(Matrix.Diagonal((1,-1,1,1)) if mirror else Matrix.Identity(4))@anchor.matrix_world@basis.inverted()
        doc['scenes'][0]['nodes'].append(len(doc['nodes']))
        doc['nodes'].append({'name':anchor.name+('.L' if mirror else ''),'mesh':len(doc['meshes'])-1,
                            'matrix':[mat[i][j] for j in range(4) for i in range(4)]})
    print(anchor.name,len(tris),'triangles')
for anchor in anchors:bake(anchor)
doc['buffers']=[{'byteLength':len(blob)}]
meta=json.dumps(doc,separators=(',',':')).encode()
meta+=b' '*(-len(meta)%4)
out.write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(meta)+len(blob),len(meta),0x4e4f534a)+meta+struct.pack('<II',len(blob),0x004e4942)+blob)
print(out,out.stat().st_size,'bytes')
