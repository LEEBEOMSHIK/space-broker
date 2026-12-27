import bpy, math, struct, pathlib
from math import sin,cos,pi
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
iv='e8deca'; steel='566372';dark='202c3b';black='101521'; copper='ba6935';orange='de591d';glass='143e54';lamp='75efff'; fire='ffb848'
lights=[lamp,fire,'fedfee','bcfcff']
parts=[]
def add(c,smooth=False):
    o=bpy.context.object
    mat=bpy.data.materials.get(c) or bpy.data.materials.new(c)
    mat.diffuse_color=[(i/255)**2.2 for i in bytes.fromhex(c)]+[1]
    o.data.materials.append(mat)
    if smooth:
        for p in o.data.polygons:p.use_smooth=True
    parts.append(o)
    return o
def ell(c,p,s,n=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=max(5,n//2),location=p)
    o=add(c,True);o.scale=s;return o
def tube(c,p,q,r,t=None,n=10):
    a,b=Vector(p),Vector(q)
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=t if t!=None else r,depth=(b-a).length,location=(a+b)/2)
    o=add(c);o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
    if n>=16:
        for poly in o.data.polygons:poly.use_smooth=len(poly.vertices)==4
    return o
def box(c,p,s,r=.025):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p)
    o=add(c);o.dimensions=s
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    bevel=o.modifiers.new('Rolled edge','BEVEL');bevel.width=r;bevel.segments=2
    return o
def export(name,x,y):
    bpy.context.view_layer.update()
    graph=bpy.context.evaluated_depsgraph_get()
    verts=bytearray(); unique={}; ids=[]
    for o in parts:
        ev=o.evaluated_get(graph);m=ev.to_mesh();m.calc_loop_triangles()
        col=o.data.materials[0].name
        packed=bytes.fromhex(col)+bytes([255 if col in lights else 195 if col in (steel,glass,copper,dark) else 62])
        mat=ev.matrix_world;normal=mat.to_3x3().inverted().transposed()
        for tri in m.loop_triangles:
            for i in reversed(tri.loops[:]):
                loop=m.loops[i];a,b,c=mat@m.vertices[loop.vertex_index].co
                l,k,h=(normal@loop.normal).normalized()
                data=struct.pack('<6f',a,c,b,l,h,k)+packed
                if data not in unique:unique[data]=len(unique);verts+=data
                ids.append(unique[data])
        ev.to_mesh_clear()
    print(name,len(unique),len(ids)//3,flush=True)
    (root/'Assets'/'Resources'/(name+'.bytes')).write_bytes(struct.pack('<ii',len(unique),len(ids))+verts+struct.pack('<%di'%len(ids),*ids))
    parent=bpy.data.objects.new(name,None);scene.collection.objects.link(parent)
    for o in parts:o.parent=parent
    parent.location=(x,y,0);parts.clear()
