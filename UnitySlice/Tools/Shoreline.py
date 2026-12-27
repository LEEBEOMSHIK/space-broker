"""Authored shoreline kits, local articulation hardware and impact fragments."""
import sys,pathlib,random
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from BlenderParts import *
rng=random.Random(773)
rand=rng.uniform
def shape(c,v,f):
    m=bpy.data.meshes.new('Cut')
    m.from_pydata(v,[],f);m.update()
    o=bpy.data.objects.new('Outcrop',m);scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o
    add(c)

def ledge(x,y,w,d,z,h):
    # Wind-cut bedding planes. Preserve the same fault line through the stack.
    n=13
    loop=[(w*cos(i*2*pi/n)*rand(.68,1.17),d*sin(i*2*pi/n)*rand(.75,1.14)) for i in range(n)]
    k=rand(-.12,.12)
    top=rand(-.18,.18)
    slopes=[rand(-.2,.11)*h for _ in range(n)]
    for i,(a,b,c) in enumerate([(0,.34,'67362c'),(.34,.41,'be7249'),(.41,.78,'934833'),(.78,.85,'592d27'),(.85,1,rng.choice(['934c35','8d4834','9e5d42','754736']))]):
        vs=[];fs=[]
        for l,sz in [(a,1),(b-.038,1),(b,.93)]:
            scale=(1-l*.33)*sz
            for idx,(dx,dy) in enumerate(loop):
                vs.append((x+dx*scale+l*k,y+dy*scale,z+l*(h+slopes[idx])+dx*top))
        for j in range(n):
            for row in [0,n]:
                u,v=j+row,(j+1)%n+row
                fs.append((u,v,v+n,u+n))
        if i==4:
            vs.append((x+k*.8,y,z+1.08*h))
            for j in range(n):
                fs.append((2*n+j,2*n+(j+1)%n,3*n))
        else:fs.append(tuple(range(n*2,n*3)))
        shape(c,vs,fs)
for i in range(3):
    ledge(-.28,.06,.82,.68,-.1,1.23-i*.15)
    ledge(.435,-.125,.54,.76,-.1,.72+i*.15)
    ledge(.09,.46,.56,.47,-.1,.9-i*.16)
    for j in range(8):
        a=j*2.39
        ledge(.84*cos(a),.7*sin(a),rand(.23,.47),rand(.16,.44),-.12,rand(.21,.74))
    export('shelf'+str(i),i*3,0)
for i in range(2):
    for j in range(17):
        a=rand(0,pi*2);w=rand(.056,.29)
        v=(rand(-1,1),rand(-.52,.52),-.02)
        tube(rng.choice(['b07557','754637','98533d','c49270']),v,(v[0]+.025,v[1],w*rand(.15,.59)),w,w*.66,6)
    export('talus'+str(i),i*3,3)
def frond(x,y,a,w,h,r,c,mid):
    # Folded blade with raised central vein.
    v=[];fs=[]
    for j in range(6):
        t=j/5
        for side in [-1,0,1]:
            l=r*(.1*t+.9*t*t);b=side*w*(.2+sin(pi*t)**.68)*(1-.86*t**5)
            v.append((x+cos(a)*l-sin(a)*b,y+sin(a)*l+cos(a)*b,h*t*(1.48-.48*t)-abs(b)*.68))
        if j:
            for i in [0,1]:
                q=j*3+i
                fs.append((q-3,q-2,q+1,q))
    shape(c,v,fs)
    tube(mid,v[10],v[-2],.014,.003,4)
for k in range(3):
    for j in range(19):
        a=j*2.4
        r=.2+j*.036
        frond(.05*cos(a),.05*sin(a),a,rand(.062,.138),rand(.67,1.3)*(1-r*.76),r,
              rng.choice([['427274','216062','549a8c'],['675439','a37a3d','dca550'],['354953','487872','366263']][k]),['9ee6c9','ffcc64','acd891'][k])
    for j in range(5):
        a=j*1.26
        p=(cos(a)*.18,sin(a)*.18,rand(.73,1.1))
        tube('556e55',(0,0,0),p,.022,.012,5)
        ell(['ffa663','ffd77e','d57256'][k],p,(.045,.045,.102),6)
    export('fan'+str(k),3*k,5)
for i in range(11):
    a=2.4*i
    x,y=rand(.1,.7)*cos(a),rand(.1,.56)*sin(a)
    tube('467b71',(x,y,-.1),(x+.09,y,rand(.48,1.24)),.041,.007,5)
    frond(x,y,a,.045,rand(.38,.81),.32,'619178','aed68d')
export('rushes',0,7)
for i in range(2):
    r=.129 if i else .095
    ell('26313c',(0,0,0),(r*.95,r,r),14)
    for s in [-1,1]:
        tube(steel,(s*.7*r,0,0),(s*r,0,0),r*.68,r*.63,14)
        tube(copper,(s*r,0,0),(s*r*1.04,0,0),r*.42,n=12)
        tube(dark,(s*r*1.04,0,0),(s*r*1.1,0,0),r*.28,n=8)
    export('kneeHub' if i else 'elbowHub',i*2,9)
tube('b2a1ff',(0,0,-.08),(.04,0,.11),.08,.04,5)
tube('f8dfff',(.04,0,.11),(.06,.01,.22),.043,.001,5)
export('shard',4,9)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Tools'/'Shoreline.blend'))
