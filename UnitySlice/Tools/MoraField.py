"""Blender 4.3. Cloth pattern and creature accessories, in the existing local sockets."""
import sys,pathlib
sys.dont_write_bytecode=True
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from BlenderParts import *
# indexed quads: keep the simulation topology and seam pins in the exported mesh
def apron(s):
    width,rows=12,16
    v=[];faces=[]
    for j in range(rows+1):
        t=j/rows
        for i in range(width+1):
            u=i/width
            angle=.09+u*1.79
            fold=.023*sin(u*5*pi+.75*t)*(.36+t)
            r=.283+.075*t+fold
            x=-r*cos(angle)-t*t*.068
            y=s*(r+.018)*sin(angle)
            z=.98-t*(.599-.111*u+(.065 if s<0 else -.032)-.034*sin(pi*u))
            v.append((x,y,z))
            if i*j:
                k=len(v)-1
                faces.append((k-width-2,k-width-1,k,k-1)[::s])
    name='ToolskirtL' if s<0 else 'ToolskirtR'
    m=bpy.data.meshes.new(name);m.from_pydata(v,[],faces);m.update()
    o=bpy.data.objects.new(name,m);scene.collection.objects.link(o)
    o.vertex_groups.new(name='Belt').add(list(range(width+1)),1,'REPLACE')
    for c in ['244579','f7b558','132337','7deaf0']:
        mat=bpy.data.materials.new('Weave_'+c)
        mat.diffuse_color=[(i/255)**2.2 for i in bytes.fromhex(c)]+[1]
        m.materials.append(mat)
    for i,p in enumerate(m.polygons):
        a,b=divmod(i,width)
        p.material_index=2 if a==15 or b in (0,11) else 1 if a in (12,13) else 3 if a==10 else 0
        p.use_smooth=True
    solid=o.modifiers.new('Edge tape thickness','SOLIDIFY');solid.thickness=.004
    file=root/'Assets'/'Resources'/(name+'.bytes')
    file.write_bytes(struct.pack('<ii',width+1,rows+1)+b''.join(struct.pack('<fff',x,z,y) for x,y,z in v))
for s in [-1,1]:
    apron(s)
    box(dark,(-.15,s*.232,.988),(.205,.089,.104)).rotation_euler.z=s*.61
    box(copper,(-.166,s*.254,.991),(.086,.077,.083)).rotation_euler.z=s*.61
    box(lamp,(-.191,s*.291,.986),(.034,.022,.022))
export('fieldBelt',0,0)

# Cut hexagonal geodes: split tips of translucent blades, basalt shell ridges
for i in range(7):
    t=(i-3)*.28
    start=(t*.73,-.25+.1*cos(i),.24)
    p=(t*1.06,-.55-.18*cos(i),.78+.31*(1-abs(t))+.16*sin(8*i))
    tip=(p[0]+t*.16,p[1]-.06,p[2]+.255)
    tube('533297',start,p,.215,.139,6)
    tube('d4caff',p,tip,.145,.006,6)
    tube('fedfee',(start[0],start[1]+.18,start[2]),(p[0],p[1]+.125,p[2]),.027,.008,5)
for s in [-1,1]:
    for i in range(3):
        tube('392764',(s*.09,.71-i*.17,.21+i*.099),(s*(.54+i*.1),.55-i*.24,.23+i*.078),.082,.14,5)
        tube('c879eb',(s*.04,.72-i*.17,.28+i*.1),(s*(.54+i*.1),.56-i*.24,.36+i*.078),.03,.042,4)
export('prismCrest',3,0)

# Paired sensory whiskers and a row of gill slits for the brine swimmers
for s in [-1,1]:
    last=(s*.26,.88,.025)
    for i in range(1,8):
        t=i/7;p=(s*(.26+.54*t),.88+.46*sin(t*pi*.74),.025+.22*t*t)
        tube('bcfcff' if i>5 else '257991',last,p,.047-.033*t,.044-.033*t,7);last=p
    for i in range(6):
        v=.34-i*.215
        tube('103e59',(s*.34,v,.32-.034*i),(s*.57,v-.11,.13-.031*i),.045,.015,6)
        tube('75efff',(s*.34,v+.04,.32-.034*i),(s*.57,v-.07,.13-.031*i),.019,.008,6)
for i in range(6):
    t=i/5
    tube('4fe2df',(0,-.96*t,.28),(0,-.96*t-.36,.67-.28*t),.137-.071*t,.006,6)
export('brineGills',6,0)

# Boss shell is fitted on the moving local Y+ crown. Recessed gold struts, ceramic scales.
for s in [-1,1]:
    for j in range(4):
        t=j/4;z=.23+t*1.67
        a=(s*(.48-t*.31),.41+t*.29,z)
        b=(s*(.37-t*.23),.54+t*.28,z+.39)
        tube(steel,a,b,.107,.061,7)
        tube('ffb848',(a[0],a[1]+.099,z),(b[0],b[1]+.057,z+.39),.019,.025,6)
        tube('714633',a,(s*(.73-.34*t),.52+t*.37,z+.42),.154,.007,5)
    tube('dfa14f',(s*.48,-.22,.2),(s*.06,.21,1.69),.052,.025)
    tube('ffb848',(s*.33,-.37,.28),(s*.02,.08,1.32),.026,.012,6)
export('carapace',-3,0)
for i in range(16):
    a=i*pi/8
    def point(r,h,t=0):return (r*cos(a+t),r*sin(a+t),h)
    tube('805130',point(.714,.77),point(.65,1.28),.127,.058,6)
    tube('ffb848',point(.66,1.24),point(.66,1.24,.25),.042,.028,6)
    tube('263041',point(.66,1.34),point(.41,1.495,.21),.108,.025,5)
export('iris',-6,0)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Tools'/'MoraField.blend'))
