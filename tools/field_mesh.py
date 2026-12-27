"""Blender geometry and materials shared by the two-handed field tools."""
import bpy, bmesh, runpy
from math import pi, tau, cos, sin
from mathutils import Matrix, Vector
from pathlib import Path

root=Path(__file__).resolve().parents[1]/'assets'/'borer'
root.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
mats=[]
def material(name,hexcode,tag,metal,rough):
    m=bpy.data.materials.new(name)
    m['rgb']=rgb=list(bytes.fromhex(hexcode))
    m['surface']=tag
    m.diffuse_color=(*[(x/255)**2.2 for x in rgb],1.)
    if not m.node_tree:m.use_nodes=True
    p=m.node_tree.nodes['Principled BSDF'].inputs
    p['Base Color'].default_value=m.diffuse_color
    p['Roughness'].default_value=rough
    p['Metallic'].default_value=metal
    mats.append(m)
    return len(mats)-1
black=material('Nitrile 80A','1b1d20',11.82,0,.81)
gun=material('Blackened steel','363f48',11.57,.85,.39)
steel=material('Brushed titanium','77828a',11.57,.9,.31)
edge=material('Milled carbide','c7c9bd',11.61,.94,.18)
cu=material('Copper winding','bd6a35',11.67,.89,.29)
paint=material('Worn ochre enamel','bc5423',11.73,.42,.48)
ivory=material('Ceramic safety index','ebe3c6',11.73,.21,.36)
led=material('Ice indicator','47ded6',11.95,.1,.24)
hide=material('Graphite suede','424043',11.86,0,.87)
liner=material('Ballistic textile','696053',11.86,0,.95)
bm=bmesh.new()
def finish(name):
    global bm
    bm.normal_update()
    mesh=bpy.data.meshes.new(name)
    for m in mats:mesh.materials.append(m)
    bm.to_mesh(mesh);bm.free();bm=bmesh.new()
    ob=bpy.data.objects.new(name,mesh)
    ob['borer']=name
    bpy.context.collection.objects.link(ob)
    return ob
def poly(row,m):
    f=bm.faces.new(row);f.material_index=m
def box(pos,size,m,bevel=.002,rot=0):
    tmp=bmesh.new()
    bmesh.ops.create_cube(tmp,size=1)
    for v in tmp.verts:v.co=Vector([s*x for s,x in zip(size,v.co)])
    if bevel:bmesh.ops.bevel(tmp,geom=list(tmp.edges),offset=min(bevel,min(size)*.42),segments=2,affect='EDGES')
    R=Matrix.Rotation(rot,3,'X')
    vv={v:bm.verts.new(R@v.co+Vector(pos)) for v in tmp.verts}
    for f in tmp.faces:poly([vv[v] for v in f.verts],m)
    tmp.free()
def sweep(path,radii,m,n=16,ref=(0,1,0),flatten=1):
    pts=list(map(Vector,path))
    rings=[]
    last=None;right=Vector(ref)
    for i,(p,r) in enumerate(zip(pts,radii)):
        d=(pts[min(len(pts)-1,i+1)]-pts[max(0,i-1)]).normalized()
        right=(right-d*right.dot(d)).normalized()
        up=d.cross(right)
        ring=[bm.verts.new(p+r*(right*cos(j*tau/n)+up*flatten*sin(j*tau/n))) for j in range(n)]
        rings.append(ring)
        if last:
            for j in range(n):poly([last[j-1],last[j],ring[j],ring[j-1]],m)
        else:poly(ring[::-1],m)
        last=ring
    poly(last,m)
    return rings
def shaft(a,b,r,m,bevel=.0015,n=28,y=0,z=0):
    w=min(bevel,(b-a)*.35,r*.25)
    sweep([(x,y,z) for x in [a,a+w,b-w,b]],[r-w,r,r,r-w],m,n)
def rod(a,b,r,m,n=12):
    sweep([a,b],[r,r],m,n,(1,0,0) if abs(b[0]-a[0])<.0001 else (0,1,0))
def radial(x,r,a,sz,m,b=.001):
    box((x,r*cos(a),r*sin(a)),sz,m,b,a)

def grips():
    # Auxiliary grip and trigger grip share their origins with the arm solver.
    box((.214,-.129,.019),(.056,.207,.035),steel,.008)
    box((.214,-.142,.038),(.038,.121,.006),black)
    for x,y,z in [(0,0,-.146),(.214,-.217,-.057)]:
        rod((x,y,z-.083),(x,y,z+.086),.025,black,20)
        for h in [-.081,.069]:
            rod((x,y,z+h),(x,y,z+h+.012),.033,steel,20)
        for h in [-.065,.062]:
            rod((x,y,z+h),(x,y,z+h+.005),.028,cu,20)
    box((0,0,-.233),(.093,.074,.029),gun,.01)
    box((.026,0,-.102),(.022,.024,.021),black,.004)
