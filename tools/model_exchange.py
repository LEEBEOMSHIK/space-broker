"""Blender -b --factory-startup -P tools/model_exchange.py
Trade receiver. Origin at the centre of the market deck, facing local +X.
"""
import bpy, runpy
from pathlib import Path
from math import pi, tau, sin, cos
from mathutils import Vector

root = Path(__file__).resolve().parents[1] / 'assets' / 'frontier'
root.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene['asset_family']='frontier'
scene['part_count']=1
anchor=bpy.data.objects.new('Market receiver',None)
scene.collection.objects.link(anchor)
anchor['slot']='exchange'
def material(name,rgb,metal,rough,glow=False):
    mat=bpy.data.materials.new(name)
    color=tuple(bytes.fromhex(rgb))
    mat['rgb']=color
    mat['surface']=6.0 if glow else 15.2
    mat.diffuse_color=(*[(v/255)**2.2 for v in color],1)
    if not mat.node_tree:mat.use_nodes=True
    inputs=mat.node_tree.nodes.get('Principled BSDF').inputs
    inputs['Base Color'].default_value=mat.diffuse_color
    inputs['Metallic'].default_value=metal
    inputs['Roughness'].default_value=rough
    if glow:
        inputs['Emission Color'].default_value=mat.diffuse_color
        inputs['Emission Strength'].default_value=1.5
    return mat

brass=material('Satin brass','E7AA5C',.79,.32)
dark=material('Navy enamel','142B3A',.36,.37)
edge=material('Nickel silver','BAAEA0',.74,.33)
teal=material('Signal glass','57FFE7',0,.22,True)
amber=material('Amber pilot','FFD682',0,.25,True)
def strut(name,p,q,r,m,n=12):
    p,q=Vector(p),Vector(q)
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=(p-q).length,location=(p+q)*.5)
    ob=bpy.context.object
    ob.name=name
    ob.rotation_euler=(q-p).to_track_quat('Z','Y').to_euler()
    ob.parent=anchor
    ob.data.materials.append(m)
def disc(x,d,r,m):
    strut('Receiver bezel',(x,0,3.22),(x+d,0,3.22),r,m,32)
strut('Spine',(.29,0,2.5),(.29,0,3.13),.062,dark)
for s in (-1,1):
    strut('Bracket',(.29,s*.47,2.60),(.29,0,3.15),.025,edge)
    strut('Foot',(.29,s*.47,2.54),(.29,s*.47,2.77),.067,brass)
disc(.19,.2,.497,dark)
for s in (-1,1):
    for i,(r,m) in enumerate([(.48,brass),(.452,dark),(.398,teal),(.383,dark)]):
        disc(.29+s*(.104+i*.014),.014*s,r,m)
    x=.29+s*.17
    for j in range(12):
        a=tau*j/12
        strut('Index',(x,.417*cos(a),3.22+.417*sin(a)),(x,.443*cos(a),3.22+.443*sin(a)),.011,amber if j%3==0 else edge,6)
    for j in range(-3,4):
        h=[.32,.155,.22,.11][abs(j)]
        strut('Waveguide',(x,j*.08,3.22-h),(x,j*.08,3.22+h),.025,amber if j==0 else teal,8)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'exchange.blend'),compress=True)
runpy.run_path(str(Path(__file__).with_name('export_slo_carrier.py')))
