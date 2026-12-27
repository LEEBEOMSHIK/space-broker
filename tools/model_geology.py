"""Blender 5.2 -b --factory-startup -P tools/model_geology.py
Build editable Slo sediment, rock and mineral source meshes in metres.
For hand edits, re-export the open blend using tools/export_geology.py.
"""
import bpy, bmesh, runpy
from pathlib import Path
from math import sin,cos,pi,tau,exp
from random import Random
from mathutils import Vector
from mathutils.bvhtree import BVHTree
root=Path(__file__).resolve().parents[1]/'assets'/'geology'
root.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
mats=[]
def mat(name,hexcode,tag,rough,metal=0):
    m=bpy.data.materials.new(name)
    m['rgb']=rgb=list(bytes.fromhex(hexcode))
    m['surface']=tag
    m.diffuse_color=(*[(v/255)**2.2 for v in rgb],1.)
    if not m.node_tree:m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=m.diffuse_color
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    mats.append(m)
    return len(mats)-1
red=mat('Ochre sandstone','a65339',2.31,.85)
umber=mat('Weathered shale','643d36',2.31,.9)
sand=mat('Pale silt cap','cf8960',2.31,.76)
oxide=mat('Iron rich bed','893e29',2.31,.84)
basalt=mat('Conductive matrix','3f3941',2.36,.64,.22)
brass=mat('Native copper seam','cd8452',11.42,.26,.78)
gems=[mat('Beryl '+str(i),c,11.36,.16,.21) for i,c in enumerate(['13555b','087579','1d9388','37b6a0','68d5b9','aeffdb'])]
glint=mat('Polished cleavage','c2f9e4',11.39,.13,.13)
dust=mat('Channel silt','a15e3d',1,.93)
rng=Random(148823)
def put(bm,name,loc):
    mesh=bpy.data.meshes.new(name)
    for m in mats:mesh.materials.append(m)
    bm.normal_update()
    bm.to_mesh(mesh);bm.free();mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    obj.location=loc
    obj['geology']=name
def face(bm,verts,m):
    f=bm.faces.new(verts);f.material_index=m
    return f
def ring(bm,p):
    return [bm.verts.new(v) for v in p]
def link(bm,a,b,shade):
    for j in range(len(a)):
        face(bm,(a[j-1],a[j],b[j],b[j-1]),shade(j) if callable(shade) else shade)
# Coarse periodic relief across the original 4 m survey lattice, fine-grain
# banks are separately fitted to the existing shoreline and collision surface.
bm=bmesh.new()
def relief(i,j):
    u=tau*i/12;v=tau*j/12
    ridge=cos(2*v+1.28*sin(u)+.4*sin(3*u+v))
    runoff=abs(sin(u+1.2*cos(v)+.28*sin(4*v+u)))
    return .137*ridge+.057*cos(3*u-2*v)-.102*exp(-runoff*runoff*11)+.032*cos(5*v+3*u)
grid=[[bm.verts.new((i*4,j*4,relief(i,j))) for j in range(13)] for i in range(13)]
for i in range(12):
    for j in range(12):
        a,b,c,d=grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]
        face(bm,[a,b,c],dust);face(bm,[a,c,d],dust)
put(bm,'terrace',(-24,6,0))
# Carve irregular fracture planes through each layer. The offset of the seam
# between beds survives export so low sun catches both lips of the fissure.
def ledge(bm,x,y,base,sx,sy,h,ang,k,kind,detail=True):
    n=14 if detail else 8
    outline=[]
    for j in range(n):
        a=(j+.19*rng.uniform(-1,1))*tau/n
        r=rng.uniform(.76,1)
        outline.append((r*cos(a),r*sin(a)))
    dx,dy=rng.uniform(-.18,.18),rng.uniform(-.19,.19)
    slope=rng.uniform(-.18,.19)
    low=kind if kind==basalt else umber
    strata=[(-.4,.78,low),(.05,1,low),(.35,.94,kind),(.45,.952,kind),(.475,.84,low),(.523,.83,low),(.55,.93,kind),(.82,.82,kind),(1,.56,kind)] if detail else [(-.33,.84,low),(.17,1,low),(.81,.84,kind),(1,.54,kind)]
    prev=None
    for i,(q,r,col) in enumerate(strata):
        pts=[]
        for j,(u,v) in enumerate(outline):
            sc=r*(1+rng.uniform(-.043,.036))*(.74 if j==k%n and q>.51 else 1)
            px=sx*(u*sc+q*dx);py=sy*(v*sc+q*dy)
            wrinkle=slope*u+.055*sin(j*2.3+k)+.049*cos(u*5-v*3+q*4+k)
            if q>.8:wrinkle-=.15*max(0,sin(j*1.3+k*2))**4*(q-.8)*5
            pts.append((x+px*cos(ang)-py*sin(ang),y+py*cos(ang)+px*sin(ang),base+h*(q+wrinkle)))
        row=ring(bm,pts)
        if prev:link(bm,prev,row,col)
        else:face(bm,row[::-1],low)
        prev=row
    peak=bm.verts.new(sum((v.co for v in prev),Vector())/len(prev)+Vector((0,0,.065*h)))
    for j in range(n):
        face(bm,[prev[j-1],prev[j],peak],kind if kind==basalt else (sand if k%2==0 else red))
def normalize(bm):
    # Loose debris at a boulder's skirt does not change the navigation radius.
    r=max(v.co.xy.length for v in bm.verts)
    high=max(v.co.z for v in bm.verts)
    for v in bm.verts:v.co=Vector((v.co.x/r,v.co.y/r,v.co.z/high))
for k in range(6):
    bm=bmesh.new()
    ledge(bm,-.14,0,0,.87,.68+.13*sin(k*3),1,k*.46,k,[red,oxide,umber][k%3])
    ledge(bm,.443,-.155,0,.48,.512,.36+.084*k,-.24*k,k+1,[oxide,red,umber][k%3],False)
    if k%2==1:ledge(bm,.16,.55,0,.39,.317,.35,.5,4,red,False)
    for j in range(5):
        a=k+j*2.4
        ledge(bm,.78*cos(a),.64*sin(a),-.034,.22,.15,.10+.13*sin(a)**2,a,j,umber,False)
    # Split-wide exposed edges and tiny flat bevels instead of a circular cap.
    bm.normal_update()
    edges=[e for e in bm.edges if e.calc_face_angle(0)>.83 and e.calc_length()>.19]
    if edges:bmesh.ops.bevel(bm,geom=edges,offset=.021,segments=1,affect='EDGES',clamp_overlap=True)
    normalize(bm)
    put(bm,'stack'+str(k),((k-2.5)*3,2,0))
for k in range(3):
    bm=bmesh.new()
    ledge(bm,0,0,0,.93,.57+.09*k,1,.64*k,k,[oxide,umber,red][k],False)
    normalize(bm)
    put(bm,'chip'+str(k),(4+k*1.8,-5,0))
# Low shale beds slope across the channel. Vertices follow the terrain when placed.
for k in range(3):
    bm=bmesh.new()
    for j in range(13):
        x=rng.uniform(-1.9,1.9);y=rng.uniform(-.46,.46)
        r=rng.uniform(.073,.42)
        ledge(bm,x,y,-.062,r,.54*r,.06+.32*r,rng.uniform(-.42,.38),j,umber if j%3 else red,False)
    put(bm,'scree'+str(k),((k-1)*5,-2,0))
# Dark host stone with bright native-copper stringers.
bm=bmesh.new()
ledge(bm,0,0,-.09,1.15,1.08,.59,0,2,basalt)
for i in range(23):
    a=i*2.4
    r=rng.uniform(.13,.39)
    d=.99-.58*r+.08*sin(i)
    ledge(bm,cos(a)*d,sin(a)*d*.93,-.105,r*1.15,.74*r,.14+r*.86,a,i,basalt,False)
for i in range(35):
    a=i*2.4;d=rng.uniform(.96,1.32)
    r=rng.uniform(.038,.13)
    ledge(bm,cos(a)*d,sin(a)*d,-.032,r,.73*r,r*.87,a,i,basalt,False)
bm.normal_update()
host=BVHTree.FromBMesh(bm)
for i in range(6):
    a=i*tau/6;prev=None
    for j in range(19):
        t=j/18;x=(.36+.56*t)*cos(a+.052*sin(j*1.3));y=(.36+.56*t)*sin(a+.052*sin(j*1.3))
        hit=host.ray_cast((x,y,2),(0,0,-1))[0]
        if hit is None:break
        z=hit.z+.006
        w=.009+.009*abs(sin(j*1.7))
        row=ring(bm,[(x-w*sin(a),y+w*cos(a),z),(x+w*sin(a),y-w*cos(a),z)])
        if prev:face(bm,[prev[1],row[1],row[0],prev[0]],brass)
        prev=row
put(bm,'veinBed',(0,-5,0))
def crystal(bm,origin,h,r,angle,lean,n):
    axis=Vector((lean*cos(angle),lean*sin(angle),1)).normalized()
    xaxis=Vector((-sin(angle),cos(angle),0))
    yaxis=axis.cross(xaxis)
    origin=Vector(origin)
    radii=[rng.uniform(.8,1.06)*r for _ in range(n)]
    def row(t,scale,tilt=0):
        return ring(bm,[origin+axis*h*(t+tilt*cos(j*tau/n))+
             scale*radii[j]*(xaxis*cos(j*tau/n)+yaxis*sin(j*tau/n)) for j in range(n)])
    a=row(0,.92);face(bm,a[::-1],gems[0])
    tints=[rng.choice([0,1,1,2,2,3]) for j in range(n)]
    for t,sz,shade in [(.28,1,0),(.33,1.015,1),(.354,1,0),(.748,.925,1),(.774,.949,2),(.815,.918,1),(.965,.37,3)]:
        b=row(t,sz,.049 if t>.6 else 0)
        link(bm,a,b,lambda j:gems[min(5,tints[j]+shade)]);a=b
    tip=bm.verts.new(origin+axis*h+xaxis*r*.14)
    for j in range(n):face(bm,[a[j-1],a[j],tip],glint if j%2 else gems[4])
for k in range(9):
    bm=bmesh.new()
    a=k*2.4;d=[.49,.52,.43,.465,.45,.41,.38,.232,0][k]
    h=[.824,.64,.826,.756,.738,.95,.962,1.108,1.285][k]
    x=d*cos(a);y=d*sin(a)
    crystal(bm,(x,y,.105),h,.192+.023*(k%3),a,.71-.066*k,6)
    for j in (-1,1):
        angle=a+.41*j
        crystal(bm,(x+.17*cos(angle),y+.17*sin(angle),.167),h*.64,.095,angle,.94-.043*k,5)
    bm.normal_update()
    edges=[e for e in bm.edges if e.calc_face_angle(0)>.46 and e.calc_length()>.09]
    bmesh.ops.bevel(bm,geom=edges,offset=.0055,segments=1,affect='EDGES',material=glint,clamp_overlap=True)
    put(bm,'spire'+str(k),(0,-5,0))
bpy.context.scene['geology_units']='m'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'slo-geology.blend'),compress=True)
runpy.run_path(str(Path(__file__).with_name('export_geology.py')))
