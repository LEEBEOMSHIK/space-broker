"""Blender source for the sixteen field weapons and the topology-matched glove poses.
Run with blender --background --factory-startup --python tools/model_personal_arms.py
Local dimensions below are millimetres. Slots in the game use metres.
"""
import bpy, runpy
from pathlib import Path
from math import pi, sin, cos, sqrt, tau
from mathutils import Vector as V
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=24
scene.unit_settings.system='METRIC'
def dye(name,hexrgb,surface=8.7):
    c=tuple(bytes.fromhex(hexrgb))
    m=bpy.data.materials.new(name)
    m['rgb']=c
    m['surface']=surface
    m.diffuse_color=(*(pow(v/255,2.2) for v in c),1.)
    m.metallic=.85 if 8.65<surface<8.75 else .19
    m.roughness=.26 if m.metallic>.5 else .59
    return m
black=dye('Carbon liner','191921',8.8)
grip=dye('Stippled grip','383239',8.8)
leather=dye('Graphite leather','51444a',8.04)
kevlar=dye('Kevlar','363039',8.15)
hide=dye('Palm suede','665456',8.8)
gun=dye('Gunblue','373643')
steel=dye('Smoked steel','686370')
nickel=dye('Satin titanium','a69d94')
edge=dye('Honed edge','d2bd9e')
gold=dye('Brushed brass','bc8242')
copper=dye('Heat stain','844328')
ivory=dye('Ceramic','cec1ac',8.6)
red=dye('Mars enamel','a93723',8.6)
amber=dye('Construction enamel','cf7524',8.6)
blue=dye('Cobalt enamel','30578a',8.6)
jade=dye('Beryl','589c9e')
green=dye('Oxidised leaf','7f8239',8.6)
violet=dye('Amethyst','4c275e')
rose=dye('Garnet','71213e')
onyx=dye('Obsidian','1c102d')
ice=dye('Opal','bad3de')
glass=dye('Coated lens','17334e',8.91)
fire=dye('Hot plasma','ff852c',6)
white=dye('Plasma edge','fff6d4',6)
aqua=dye('Coolant','69ecfa',6)
pink=dye('Rift','ff5193',6)
uv=dye('Gravity','ce82ff',6)
acid=dye('Pollen','dadc39',6)
chalk=dye('Glove seam','bd9777',8.1)
accent=dye('Suit dye','764135',8.6)
ids=['rush','gun','bot','matter','well','life','wall','time']
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
def slot(name,offset=(0,0,0),alt=False):
    global parent,group
    key=name.split('.')[0]
    group=bpy.data.collections.get(key)
    if not group:
        group=bpy.data.collections.new(key)
        scene.collection.children.link(group)
    o=bpy.data.objects.new(name,None)
    group.objects.link(o)
    o['slot']=name;o['paired']=False
    o['alternate']=alt
    o.empty_display_size=.035
    d=V((0,0,0)) if key=='glove' else V((0 if '.M' in name else 3.2,0,-ids.index(key)*2.15))
    o.location=d+V(offset)*.001
    parent=o
def mesh(name,p,f,m,bev=0,smooth=False):
    data=bpy.data.meshes.new(name)
    if parent['slot'].startswith('glove.') or parent['slot'] in ('rush.index','rush.press'):
        # Identical triangulation for all four poses.
        f=[(face[0],face[j],face[j+1]) for face in f for j in range(1,len(face)-1)]
        name='Digit %03d '%len(parent.children)+name
        smooth=True
    data.from_pydata([V(a)*.001 for a in p],[],f)
    data.update()
    data.materials.append(m)
    if smooth:
        for face in data.polygons:face.use_smooth=True
    obj=bpy.data.objects.new(name,data)
    group.objects.link(obj)
    obj.parent=parent
    if bev:
        a=obj.modifiers.new('Edge radii','BEVEL')
        a.width=bev*.001;a.segments=2 if bev>=4 else 1;a.limit_method='ANGLE';a.angle_limit=.61
        a.harden_normals=True
        a=obj.modifiers.new('Face normals','WEIGHTED_NORMAL')
        a.keep_sharp=True
    return obj
def loft(rows,m,name='Shell',bev=0,s=False,close=True):
    n=len(rows[0]);f=[]
    p=sum([list(r) for r in rows],[])
    for j in range(len(rows)-1):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n
            f.append((a,b,b+n,a+n))
    if close:f+=[tuple(reversed(range(n))),tuple(range(len(p)-n,len(p)))]
    return mesh(name,p,f,m,bev,s)
def plate(poly,y,d,m,bev=1.5,name='Machined plate'):
    # Side profile in the XZ plane
    return loft([[(x,r,z) for x,z in poly] for r in (y-d/2,y+d/2)],m,name,bev)
def block(x,z,a,b,m,y=0,d=36,bev=2):
    return plate([(x,a),(x,b),(z,b),(z,a)],y,d,m,bev)
def bar(p,q,r,m,t=None,n=10,b=0):
    a=V(p);v=(V(q)-a).normalized();u=v.orthogonal().normalized();w=v.cross(u)
    if t==None:t=r
    return loft([[V(c)+R*(cos(i*tau/n)*u+sin(i*tau/n)*w) for i in range(n)] for c,R in [(a,r),(q,t)]],m,'Turned barrel',b,n>=10)
def tube(x,e,r,m,y=0,z=0,t=None,n=14,b=0):
    return bar((x,y,z),(e,y,z),r,m,t,n,b)
def pin(x,y,z,r=6):
    d=1 if y>=0 else -1
    bar((x,y-d*2,z),(x,y+d*2,z),r,steel,n=8)
    bar((x,y+d*2,z),(x,y+d*2.6,z),r*.55,black,n=6)
def pipe(path,r,m,n=8,ratio=1,ref=None,name='Conduit'):
    rows=[];path=list(map(V,path))
    for i,p in enumerate(path):
        v=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        if ref is None:ref=v.orthogonal()
        u=(ref-ref.dot(v)*v).normalized();ref=u;w=v.cross(u)
        R=r[i] if isinstance(r,list) else r
        rows.append([p+R*(cos(j*tau/n)*u+ratio*sin(j*tau/n)*w) for j in range(n)])
    return loft(rows,m,name,0,True)
def hoop(p,u,v,a,b,r,m,n=32,t=8,begin=0,end=tau):
    return pipe([V(p)+u*a*cos(begin+(end-begin)*i/n)+v*b*sin(begin+(end-begin)*i/n) for i in range(n+1)],r,m,t,ref=u.cross(v))
def bead(c,scale,m,n=10,k=6):
    return loft([[V(c)+V((scale[0]*cos(tau*i/n)*sin(pi*(j+.05)/(k+.1)),scale[1]*sin(tau*i/n)*sin(pi*(j+.05)/(k+.1)),-scale[2]*cos(pi*(j+.05)/(k+.1)))) for i in range(n)] for j in range(k+1)],m,'Pressed shell',0,True)
def rail(x,e,r=30):
    tube(x,e,r-2,grip)
    for j in range(8):
        a=x+(e-x)*j/8
        tube(a,a+(e-x)/8-2,r,black if j%3 else kevlar,n=10)
    for a in [x-6,e]:tube(a,a+6,r+3,steel)
def handle(x,y,h,r=30):
    bar((x,y,h-85),(x,y,h+85),r-2,black,n=12)
    for j in range(-3,4):
        z=h+j*21
        bar((x,y,z-8),(x,y,z+9),r,grip,n=12)
    for i in [-1,1]:bar((x,y,h+79*i),(x,y,h+92*i),r+5,steel,n=12)
def vents(a,e,y,z,n,m=steel,led=None):
    s=1 if y>0 else -1
    block(a,e,z-14,z+14,black,y,5,1)
    for i in range(n):
        x=a+6+(i+.5)*(e-a-12)/n
        plate([(x-9,z-12),(x,z+12),(x+7,z+12),(x-2,z-12)],y+s*3,4,led if led and i%3==1 else m,.7)
def trigger():
    handle(0,0,-159)
    plate([(-47,-261),(-37,-228),(31,-228),(52,-244),(39,-260)],0,73,gun,3)
    block(-42,55,-93,-31,gun,0,58,3)
    pipe([(26,0,-137),(75,0,-145),(111,0,-131),(124,0,-66)],7,steel)
    pipe([(63,0,-69),(47,0,-100),(54,0,-127)],8,gold)
def support(x,y,z):
    rail(x-88,x+88) if y==0 and z==0 else tube(x-99,x+99,31,grip,y,z)
    for i in [-1,1]:
        xx=x+i*100
        bar((xx,y,z),(xx,y,0),18,steel,n=8)
        tube(xx-7,xx+7,35,gun,y,z)
def body(a,b,h,d,tone):
    plate([(a,-.4*h),(a+24,h*.67),(a+94,h),(b-43,h),(b,.44*h),(b,-.74*h),(b-92,-h),(a+60,-h)],0,d,gun,6)
    for s in [-1,1]:
        y=s*(d/2+4)
        plate([(a+22,0),(a+66,h*.81),(b-75,h*.83),(b-42,h*.5),(b-62,-h*.29),(a+100,-h*.58)],y,15,tone,3)
        vents(a+85,a+194,y+s*9,8,5)
        for x in [a+64,b-84]:pin(x,y+8*s,0)
        block(a+120,b-88,-h*.76,-h*.62,steel,y,9,1)
def barrel(x,e,r,tone,lit,y=0,z=0):
    tube(x,e,r,gun,y,z,n=16)
    for u in [x+6,e-27]:tube(u,u+24,r+4,tone,y,z,b=2)
    tube(e,e+3,r-5,black,y,z)
    tube(e+3,e+4,r*.53,lit,y,z)

# A continuous covered hand in four fitted poses. Shared topology allows interpolation
# at the finger joints without a second palm appearing around the grip.
def hand(mode,x):
    slot('glove.'+mode,(x,0,2350))
    opening=mode=='open'
    firing=mode in ('index','press')
    # Anatomical taper across the heel, metacarpals and finger roots
    rows=[]
    for z,w,d,y,tilt in [(-106,42,33,33,0),(-89,55,38,38,1),(-67,58,33,43,4),(-41,63,28,50,6),(-21,64,26,52,6),(6,62,23,54,5),(26,57,18,51,2),(37,51,11,48,1)]:
        rows.append([(w*cos(tau*j/16),y+d*sin(tau*j/16),z+tilt*cos(tau*j/16)) for j in range(16)])
    loft(rows,leather,'Metacarpals',0,True)
    for z,r in [(-91,8),(-81,5),(-74,3)]:
        hoop((0,39,z),X,Y,52,36,r,gun if r==8 else steel if r==5 else copper,16,6)
    bead((34,29,-32),(31,28,43),hide,12)
    # The gusset between the thumb and the first finger
    thumb=[(29,47,-64),(52,39,-56),(67,21,-47),(75,1,-34),(78,-20,-21),(71,-39,-4),(55,-48,6),(43,-48,10)]
    if opening:thumb=[(31,47,-64),(57,43,-52),(75,30,-44),(90,13,-32),(97,-4,-11),(101,-10,8),(99,-13,27),(95,-13,36)]
    pipe(thumb,[21,25,25,22,21,20,17,7],hide,12,.87,X,'Opposable thumb')
    for i in [2,4,5]:
        p=V(thumb[i]);q=V(thumb[i+1])
        pipe([p+(q-p)*v+X*k for v,k in [(0,14),(.22,18),(.76,18),(1,13)]],[8,13,13,8],kevlar if i==2 else grip,8,.45,Y)
    bead(thumb[-1],(10,10,13),hide)
    for j in range(4):
        # Each finger has a different first phalanx, knuckle width and distal curl.
        x=46-j*30
        L=[.975,1.045,1,.87][j]
        r=[15.3,15.9,14.9,13][j]
        path=[(x,54,-4),(x,54,14),(x,44,30),(x,28,43),(x,10,48),(x,-6,48),(x,-24,42),(x,-37,29),(x,-45,14),(x,-47,2),(x,-45,-7)]
        if j==0 and firing:
            path=[(x,54,-4),(x+2,54,17),(x+3,48,34),(x+3,40,52),(x+4,30,68),(x+4,17,76),(x+5,4,79),(x+5,-7,76),(x+5,-17,69),(x+6,-23,60),(x+6,-24,54)]
            if mode=='press':path=[(xx,y,z-max(0,i-3)*1.6) for i,(xx,y,z) in enumerate(path)]
        elif opening:
            path=[(x+(1.5-j)*.58*i,53-(.48+.12*j)*i*i,12*i-3-.21*i*i) for i in range(11)]
        pts=[V((a+.35*(1-j)*i,y*L if not opening else y,z*L)) for i,(a,y,z) in enumerate(path)]
        pipe(pts,[r*t for t in [1,1.09,1.04,.97,.93,.99,.91,.88,.92,.8,.42]],grip,12,1.03,X,'Digit '+str(j+1)+' • flexion')
        for start,end in [(0,3),(3,5),(5,7),(7,9)]:
            P,Q=pts[start],pts[end];v=Q-P;out=v.cross(X).normalized()
            a=P+v*.12+out*r*.77
            d=Q-v*.14+out*r*.79
            pipe([a,a.lerp(d,.22)+out*3,a.lerp(d,.77)+out*3,d],[r*.58,r*.92,r*.9,r*.56],
                 gun if start==0 else leather,9,.38,X,'Falange guard')
            pipe([a+X*r*.8,a.lerp(d,.52)+X*r*.92,d+X*r*.78],1.25,hide,5)
            if start==0:
                pipe([a.lerp(d,.31)+out*7,a.lerp(d,.62)+out*7],[r*.85,r*.77],accent,7,.22,X)
        # raised tendons and articulated armour over each knuckle
        bead((x,70-j,6-j*2),(14,10,17),steel,10)
        bead((x,76-j,6-j*2),(11,6,12),accent,10)
        pipe([(x*.78,76,-55),(x*.88,78,-38),(x,77,-20),(x,75,0)],[6,10,12,9],leather,8,.58,X)
    for s in [-1,1]:
        pipe([(s*40,58,-79),(s*51,67,-46),(s*53,64,-24),(s*57,61,5)],2.4,black,6)
    pipe([(-46,67,-50),(-26,78,-55),(4,80,-54),(39,70,-44)],4.1,grip)
    for i in range(9):
        x=i*8-32
        pipe([(x,84-.009*x*x,-54+.08*x),(x+4,84-.009*x*x,-54+.08*x)],1.2,chalk,5)
for i,mode in enumerate(['grasp','index','press','open']):hand(mode,i*265)

# Blades have a tapered load-bearing spine and separate emitter channel.
# Each melee assembly has its own grip, silhouette and attack axis.
def inlay(points,z,depth,material,r=1.5):
    loft([[(x,y,k) for x,y in points] for k in [z-depth/2,z+depth/2]],material,'Inlay',r)
def rivet(x,y,z,s,r):
    bar((x,y,z*s),(x,y,(z+4)*s),r,nickel,n=10)
    bar((x,y,(z+4)*s),(x,y,(z+6)*s),r*.53,black,n=6)
def throat(a,b,paint):
    tube(a-9,b+9,25,black,n=18)
    for i in range(9):
        t=a+(b-a)*i/9
        tube(t,t+(b-a)/9-1.5,27,grip if i%3 else leather,t=28,b=.8)
    for t in [a-14,b]:
        tube(t,t+14,31,paint,n=12,b=2)
        tube(t+3,t+6,32,edge,n=12)
def lancet(stations,mat):
    rows=[]
    for x,y,r,h in stations:
        rows.append([(x,y+r*u,h*v) for u,v in [(-1,0),(-.48,-.81),(.19,-1),(.85,-.58),(1,0),(.85,.58),(.19,1),(-.48,.81)]])
    loft(rows,mat,'Hollow grind')
slot('gun.M')
# Sion's slim black, gold-inlaid resonator. Needle point, swept rear spur.
throat(-84,78,gold)
tube(-133,-98,16,gun,t=35,n=8,b=1)
tube(74,118,34,steel,t=40,n=10,b=2)
lancet([(103,0,27,17),(150,1,42,18),(296,8,36,13),(346,3,24,9),(443,-10,.5,.3)],gun)
for s in [-1,1]:
    inlay([(78,0),(95,62),(120,81),(112,32),(167,12),(179,-16),(112,-21),(57,-72),(52,-44)],s*17,16,gold)
    inlay([(83,7),(98,36),(156,25),(207,8),(144,-9),(92,-21)],s*25,7,black)
    inlay([(130,9),(229,27),(327,18),(233,13)],s*16,4,gold)
    rivet(111,4,29,s,12)
    for j in range(4):
        bar((159+17*j,-8,s*16),(177+17*j,7,s*18),3.4,fire,n=6)
pipe([(109,-25,0),(156,-41,0),(292,-28,0),(350,-20,0),(443,-10,0)],[5,7,6,4,.5],edge)
pipe([(128,-28,0),(154,-42,0),(303,-31,0),(446,-10,0)],[2,4,3,.5],white)
slot('time.M')
# Lumi's long single-edged splitter, one continuous dark arc with a split back.
throat(-124,89,rose)
tube(-174,-125,18,nickel,t=31,n=10)
hoop((-172,0,0),X,Y,30,27,7,rose)
def arc_station(u):
    return 108+1092*u,128*u*u,7+44*(1-u**3)+9*sin(u*pi),18-17*u
lancet([arc_station(i/28) for i in range(29)],gun)
for s in [-1,1]:
    inlay([(49,-58),(107,-34),(118,-84),(146,-49),(135,16),(216,66),(156,63),(79,21)],s*19,16,rose,3)
    inlay([(91,7),(154,36),(387,53),(563,46),(428,26),(153,-12)],s*21,9,nickel)
    inlay([(138,36),(452,72),(570,91),(334,44),(195,23)],s*19,6,rose)
    rivet(125,9,28,s,14)
    for j in range(5):rivet(182+j*29,21+j*3,26,s,4)
    path=[(x,y+r*.68,s*h*.88) for x,y,r,h in (arc_station(i/28) for i in range(29))]
    pipe(path,[6*(1-j/29)+1 for j in range(29)],nickel)
    pipe([(125,2,s*34),(226,24,s*29),(435,37,s*25)],[3,5,1],pink)
land=[(x,y-r,0) for x,y,r,h in (arc_station(i/28) for i in range(29))]
pipe(land,[10-9*i/28 for i in range(29)],pink)
pipe([V(p)-Y*5 for p in land],[4-3*i/28 for i in range(29)],white)
def plasma_pair():
    # The grip is the origin. The lower cutting edge follows the curve in
    # PersonalRig.edgePoint. The spine is an open truss over an induction stack.
    slot('rush.M')
    redcoat=dye('Oxide ceramic','bd4528',8.61)
    umber=dye('Tempered garnet','692620',8.62)
    tungsten=dye('Vacuum quenched steel','393336')
    core=dye('Arc core','fffbdc',6)
    plasma=dye('Arc mantle','ff6613',6)
    def cheek(xys,z,h,m,b=1.3):
        loft([[(x,y,k) for x,y in xys] for k in [z-h/2,z+h/2]],m,'Milled side',b)
    def stud(x,y,z,s,r):
        p=V((x,y,z*s))
        bar(p,p+Z*s*4,r,nickel,n=12)
        bar(p+Z*s*4,p+Z*s*5,r*.56,black,n=6)
    tube(-89,91,18,grip,t=19,n=20)
    for j in range(12):
        tube(-83+13*j,-73+13*j,20,black if j%2 else kevlar,t=20.8,n=14,b=.7)
    for x,w,r,m in [(-116,29,26,gun),(-109,9,27,copper),(-89,5,23,gold),(67,6,24,copper),(73,25,34,tungsten),(89,23,38,redcoat)]:
        tube(x,x+w,r,m,n=12,b=1.5)
    # Split guard with a hooked quillon and a blade catcher at the thumb.
    for s in [-1,1]:
        cheek([(69,-24),(98,-55),(68,-77),(40,-81),(12,-70),(51,-103),(172,-79),(208,-44),(149,24),(103,39)],s*21,24,tungsten,3)
        cheek([(45,-88),(104,-66),(114,-28),(150,-34),(191,-53),(152,-73),(78,-97)],s*33,7,nickel)
        cheek([(72,24),(91,75),(125,59),(193,29),(158,10),(107,-32),(80,-21)],s*27,19,redcoat,3)
        cheek([(86,55),(107,44),(147,31),(107,65)],s*38,5,edge)
        cheek([(90,-11),(133,-34),(194,-26),(173,11),(143,34),(102,27)],s*35,8,umber)
        stud(112,1,39,s,16);stud(141,-56,37,s,9)
    # One continuous luminous wedge, a white-hot cutting land and a deep fuller.
    def edge_y(u):return -66-98*u+48*u*u
    def station(u):
        x=147+808*u; y=edge_y(u); w=1-u
        return [(x,y+a*w**.83,b*w) for a,b in [(0,0),(13,-8),(45,-14),(58,-6),(58,6),(45,14),(13,8)]]
    loft([station(i/28) for i in range(29)],plasma,'Plasma mantle')
    path=[V((147+808*i/28,edge_y(i/28),0)) for i in range(29)]
    pipe(path,[10*(1-i/28)**.53+.4 for i in range(29)],core,10)
    # Ribbed central conductor visible through the gap in the shroud.
    tube(109,461,21,gun,0,-1,12)
    for i in range(13):
        x=138+i*23
        tube(x,x+14,24-i*.64,copper,b=1.7)
        tube(x+14,x+20,22-i*.64,fire)
    for s in [-1,1]:
        cheek([(109,30),(174,63),(329,48),(522,1),(734,-84),(489,-19),(325,11),(159,25)],s*9,19,tungsten,3)
        cheek([(116,53),(189,74),(331,54),(556,-4),(765,-90),(551,-22),(324,36),(165,49)],s*19,13,redcoat,2)
        cheek([(135,60),(186,76),(321,57),(270,53),(169,59)],s*27,6,ivory)
        cheek([(336,52),(502,10),(431,14),(351,32)],s*25,6,nickel)
        cheek([(131,-27),(350,-38),(482,-45),(704,-87),(331,-57),(124,-48)],s*19,14,steel)
        cheek([(139,-36),(352,-47),(544,-61),(295,-58),(140,-51)],s*26,6,redcoat)
        for x,y in [(162,42),(209,49),(310,41),(388,24),(157,-41),(303,-49)]:
            stud(x,y,27,s,5.4)
        for j in range(6):
            x=202+j*31
            bar((x,39-j*4,21*s),(x+12,44-j*4,21*s),3,gun)
        pipe([(158,-16,s*25),(296,-23,s*21),(473,-32,s*16),(610,-61,s*9)],[5.2,4.8,3,1],fire)
        pipe([(178,-62,s*10),(345,-81,s*9),(613,-102,s*6),(937,-116,s*.4)],[7,6,4,1],core)
        for x in [198,254,365]:
            bar((x,-32,s*24),(x+12,-57,s*24),6,gold,5,8)
plasma_pair()


# Raon. The local grip origin stays at -159 so recorded attacks still line up.
# Use separate frame and slide roots. Datum is the middle of the four ports.
slot('rush.R')
burgundy=dye('Red oxide','792b20',8.6)
alum=dye('Worn pearl','e4d4b7',8.6)
scarlet=dye('Vermilion','be422a',8.6)
brown=dye('Cordovan','4a2c25',8.8)
bronze=dye('Red brass','c78041')
hot=dye('Discharge slit','ffdb7a',6)
def cheek(poly,d,w,col,b=1.3):
    for s in [-1,1]:plate(poly,s*d,w,col,b)
# Rear palm swell, inset checkering, flared magazine and swept guard.
plate([(-42,-95),(-47,-124),(-37,-139),(-44,-210),(6,-218),(27,-116),(51,-94)],0,36,gun,3)
for s in [-1,1]:
    plate([(-33,-137),(-38,-206),(2,-212),(16,-126)],s*18,6,brown,2)
    for j in range(7):
        block(-32,6,-201+j*9,-198+j*9,grip,21*s,4,.6)
    pin(-22,s*23,-198,4)
plate([(-48,-202),(-51,-217),(8,-225),(15,-210)],0,43,steel,2)
plate([(-52,-215),(-52,-220),(9,-228),(12,-222)],0,46,bronze,1)
pipe([(9,0,-152),(63,0,-155),(80,0,-151),(89,0,-104)],5.2,steel,10)
pipe([(54,0,-99),(39,0,-118),(46,0,-132)],6,bronze,9)
plate([(-73,-83),(-65,-107),(-43,-113),(6,-114),(21,-104),(106,-107),(119,-117),(190,-115),(204,-83)],0,53,gun,2)
for s in [-1,1]:
    plate([(-66,-82),(-65,-101),(5,-108),(49,-93),(85,-96),(99,-78)],s*28,8,burgundy)
    plate([(21,-79),(17,-104),(65,-105),(89,-87)],s*33,6,steel)
    for i in range(4):pin(27+i*13,36*s,-95,4.3)
    block(96,180,-108,-99,copper,27*s,5,1)
    for j in range(5):block(109+j*13,115+j*13,-116,-109,steel,19*s,9,1)
# Chamfered square shrouds with recessed throats, raised brass trim and dark bore
def collar(x0,x1,y,z,r,w,m):
    rows=[]
    for x,d in [(x0,r-2),(x0+2,r),(x1-1,r),(x1,r-1),(x1,w+1),(x1-2,w),(x0,w)]:
        rows.append([(x,y+u*d,z+v*d) for u,v in [(-.66,-1),(.66,-1),(1,-.66),(1,.66),(.66,1),(-.66,1),(-1,.66),(-1,-.66)]])
    loft(rows+[rows[0]],m,'Port bezel',0,False,False)
for s in [-1,1]:
    for z in [-39,-82]:
        y=20*s
        tube(143,202,16,black,y,z)
        collar(169,207,y,z,20,13,gun)
        collar(200,211,y,z,19,13,gold)
        collar(208,213,y,z,18,14,edge)
        tube(200,203,12,black,y,z)
        tube(202,204,7,copper,y,z)
        tube(203,205,5,black,y,z)
slot('rush.R.slide')
plate([(-84,-77),(-80,-37),(-65,-22),(14,-22),(49,-15),(180,-13),(187,-24),(184,-95),(104,-101),(72,-78)],0,56,burgundy,3)
cheek([(-84,-71),(-78,-36),(-64,-25),(44,-24),(18,-43),(-9,-45),(-23,-71)],28,7,alum,2)
cheek([(-22,-74),(9,-34),(52,-19),(184,-14),(182,-47),(67,-48),(47,-66)],31,9,scarlet,2)
cheek([(61,-52),(79,-39),(157,-39),(176,-56),(172,-83),(90,-82)],35,7,gun)
cheek([(91,-82),(168,-80),(180,-65),(181,-94),(124,-97)],34,9,red)
cheek([(76,-57),(85,-50),(151,-50),(160,-63),(89,-65)],39,4,fire)
cheek([(82,-58),(91,-54),(148,-54),(151,-60),(87,-61)],41,2,hot,.5)
for s in [-1,1]:
    for i in range(5):
        x=89+i*13
        plate([(x,-48),(x+4,-48),(x+13,-65),(x+10,-65)],42*s,3,bronze,.5)
    for j in range(4):
        x=-69+10*j
        plate([(x,-63),(x+5,-42),(x+9,-42),(x+4,-63)],s*32,3,steel,.6)
    for x,h,y in [(-65,-33,32),(-31,-37,32),(24,-57,36),(67,-31,36),(154,-30,36),(167,-88,39)]:pin(x,y*s,h,4.6)
    block(64,144,-24,-20,nickel,36*s,3,.6)
    for j in range(7):block(-54+j*10,-48+j*10,-24,-16,gun,9*s,13,1)
block(-51,-33,-23,-9,steel,0,39,2)
block(158,171,-18,-3,steel,0,12,1)
block(159,166,-9,-3,hot,0,13,.6)
# Fluted pressure cuff. The knuckle end sits over the glove, the other end inside the sleeve.
slot('rush.cuff')
for x,e,r,q,m in [(-22,62,52,37,grip),(-15,4,53,51,gun),(3,8,51,50,bronze),(8,41,50,44,red),(40,45,45,44,copper),(45,53,44,40,black)]:
    tube(x,e,r,m,0,0,q,22,1)
for j in range(10):
    a=j*tau/10
    d=Y*cos(a)+Z*sin(a)
    bar(X*11+d*50,X*35+d*45,4,burgundy,2,6)
for s in [-1,1]:
    plate([(8,-19),(37,-18),(42,13),(5,16)],s*47,7,red,2)
    pin(21,52*s,-3,7)
# A vambrace with a segmented outer ridge, leather opening at the elbow.
slot('rush.bracer')
for x,e,r,q,m in [(42,65,75,79,black),(66,90,81,80,red),(86,204,79,67,burgundy),(190,253,68,49,red),(245,270,53,51,copper)]:
    tube(x,e,r,m,0,0,q,20,2)
for s in [-1,1]:
    plate([(24,-10),(39,33),(85,59),(146,43),(118,6),(78,-7)],s*64,21,red,4)
    plate([(62,-21),(111,18),(164,39),(238,18),(264,-8),(161,-41),(89,-44)],s*59,18,scarlet,4)
    plate([(105,28),(144,53),(229,25),(206,11)],s*61,9,ivory,1)
    for x,h,r in [(65,23,76),(110,-21,71),(192,7,69)]:pin(x,r*s,h,6)
    pipe([(84,s*51,59),(112,s*48,64),(211,s*37,54),(254,s*23,47)],3.5,copper)
    for j in range(3):
        x=116+j*12
        plate([(x,-19),(x+29,7),(x+35,6),(x+6,-20)],s*69,3,burgundy,.8)
    pipe([(70,s*74,-13),(110,s*71,-38),(153,s*69,-34),(218,s*68,-16)],2.5,gun,6)
    pipe([(92,s*74,8),(134,s*69,31),(206,s*68,18),(241,s*66,4)],2,bronze,6)
# Layered aerodynamic helmet, separate brow, uninterrupted visor and jaw.
slot('rush.helm')
bead((-19,0,-4),(118,112,129),burgundy,32,18)
bead((31,0,-16),(119,119,96),glass,36,19)
def shellstrip(name,rows,mat):
    rings=[]
    for x,z,w,h in rows:
        rings.append([(x,y*w,z+h*p) for y,p in [(-1,0),(-.91,.34),(-.74,.69),(-.49,.89),(-.23,.985),(0,1),(.23,.985),(.49,.89),(.74,.69),(.91,.34),(1,0),(.7,-.08),(0,-.11),(-.7,-.08)]])
    loft(rings,mat,name,1,True)
shellstrip('Crown',[(-181,155,5,5),(-112,63,84,82),(-67,35,110,110),(0,18,124,111),(73,8,110,90),(121,2,79,61),(154,-3,19,18),(156,-4,3,1)],red)
shellstrip('Central ridge',[(-183,156,1,2),(-113,136,35,22),(-68,134,48,22),(4,114,61,20),(75,84,51,19),(129,44,27,15),(153,11,1,2)],scarlet)
for s in [-1,1]:
    plate([(-132,55),(-56,12),(83,-59),(99,-110),(72,-130),(-10,-99),(-89,-41)],s*75,32,burgundy,4)
    for j in range(2):
        x=-175+j*10
        plate([(x,128-62*j),(-78,74-49*j),(43,-9-39*j),(-21,2-43*j),(-122,66-45*j)],s*(99+10*j),15,alum if not j else red,2)
    pipe([(-148,49*s,130),(-98,78*s,103),(-37,96*s,93),(32,91*s,83),(103,64*s,50),(143,25*s,20)],2,gun)
    pipe([(57,114*s,-9),(85,108*s,-20),(106,94*s,-27)],[1,4,1],aqua,8)
    pipe([(-71,s*96,-29),(-13,s*115,-62),(47,s*101,-104),(92,s*52,-132)],6,steel)
    for x,y,z in [(-98,108,73),(-58,108,38),(-88,119,8),(-22,118,-24)]:pin(x,s*y,z,4)
loft([[(x+r*cos(a*tau/20),w*sin(a*tau/20),z) for a in range(20)] for x,z,w,r in [(64,-142,36,29),(59,-131,67,49),(39,-104,94,76),(29,-72,103,104)]],burgundy,'Chin',2,True)
# Segmented shoulder and tilted neck seal are independent of the raised sleeve.
slot('rush.yoke')
for z,r,h,m in [(-24,111,9,gun),(-9,106,12,grip),(8,104,9,steel),(23,102,10,grip),(38,101,11,gun),(50,96,7,bronze)]:
    hoop((0,0,z),X,Y,r,r*.93,h,m,24,7)
for s in [-1,1]:
    plate([(-130,-39),(-128,68),(-92,60),(-24,22),(62,-40),(0,-68)],93*s,18,red,4)
    pipe([(-125,103*s,63),(-83,106*s,48),(-19,111*s,16),(46,109*s,-34)],4,bronze,7)
    for j in range(3):pin(-91+29*j,104*s,26-17*j,6)
slot('rush.pauldron')
for j in range(2):
    rows=[]
    for i in range(11):
        t=i/10
        a=(-.29+.36*j)+1.58*t
        ring=[]
        for k in range(19):
            f=pi*(-.18+1.36*k/18)
            x=109*cos(f)*cos(a)-6+12*t
            y=138*sin(f)*cos(a)+19-8*t
            z=118*sin(a)+16+9*j+33*cos(f)*(1-t)-12*sin(3*f)*sin(pi*t)
            ring.append((x,y,z))
        rows.append(ring)
    loft([r+[(x*.89,y*.89,z-9) for x,y,z in reversed(r)] for r in rows],red if not j else scarlet,'Scapular plate',0,True)
    pipe(rows[0],3.8,copper,7)
    pipe(rows[1],1.8,steel,6)
    for i in [3,6,8]:
        p=V(rows[2][i])
        bar(p,p+Y*7,6,steel,n=8)
        bar(p+Y*5,p+Y*9,3,black,n=6)
# This grip is sculpted directly around the sloped magazine well. Local X
# points up, Y to the outside of the glove and Z along the barrel.
slot('rush.knuckles')
nubuck=dye('Oiled leather','392923',8.04)
welt=dye('Raw edge','88503b',8.8)
rows=[]
for z,r,w,y,x in [(-105,29,26,25,0),(-78,37,35,25,0),(-57,43,35,24,3),(-40,49,26,31,6),(-21,51,17,38,6),(-4,47,13,38,5),(6,39,7,37,6)]:
    rows.append([(x+r*cos(j*tau/20),y+w*sin(j*tau/20),z+6*cos(j*tau/20)) for j in range(20)])
loft(rows,nubuck,'Heel and dorsal web',0,True)
# Thenar pad, webbing behind the beavertail, thumb locked against inner panel.
pipe([(11,33,-67),(24,22,-56),(33,3,-52),(34,-18,-46),(31,-29,-32),(26,-32,-16),(19,-31,-2),(14,-30,6)],
     [19,24,20,18,16,15,13,6],nubuck,14,.91,X)
pipe([(46,9,-47),(49,-13,-42),(44,-24,-30),(40,-29,-18)],[5,9,9,4],brown,9,.38,Y)
def phalanx(path,r):
    pts=list(map(V,path))
    pipe(path,[r*t for t in [1,1.08,1,.92,1,.96,.9,.92,.83,.68,.36]],nubuck,14,.98,X,'Precurved finger')
    for j,k in [(0,3),(3,5),(5,7),(7,9)]:
        p,q=pts[j],pts[k]
        n=(q-p).cross(X).normalized()
        a=p.lerp(q,.08)+n*r*.82
        b=p.lerp(q,.92)+n*r*.82
        pipe([a,a.lerp(b,.27)+n*2.4,a.lerp(b,.76)+n*2,b],
             [r*.58,r*.9,r*.85,r*.49],brown if j==0 else grip,10,.43,X,'Joint pad')
        pipe([a+X*r*.71,a.lerp(b,.54)+X*r*.86,b+X*r*.65],1.1,welt,6)
        if j in [0,3]:
            for t in [.26,.46]:
                c=a.lerp(b,t)+n*r*.52
                pipe([c-X*r*.54,c+n,c+X*r*.54],1,black,5)
for i,(x,r,z) in enumerate([(14,12.1,16),(-8,11.7,10),(-29,10.6,3)]):
    path=[(x+9,43,-24),(x+2,43,-7),(x-4,40,z-5),(x-8,35,z+4),(x-10,28,z+10),
          (x-11,18,z+13),(x-11,4,z+14),(x-9,-8,z+12),(x-6,-21,z+7),(x-3,-29,z-3),(x-1,-30,z-9)]
    phalanx(path,r)
    bead((x+5,51,-15),(10,7,11),steel,12)
    pipe([(x+6,56,-16),(x+4,58,-24),(x+3,57,-33)],[3,7,4],brown,8,.57,X)
plate([(-38,-34),(-20,-22),(22,-21),(36,-34),(29,-64),(-21,-65),(-34,-54)],55,10,burgundy,3)
plate([(-34,-36),(-17,-27),(19,-26),(30,-37),(22,-56),(-20,-56)],61,4,red,2)
for c in [-24,21]:pin(c,65,-38,4)
pipe([(-31,55,-28),(-11,62,-23),(22,60,-23),(33,52,-34)],2,bronze,8)
for pressed in [False,True]:
    slot('rush.press' if pressed else 'rush.index',alt=pressed)
    path=[(36,40,-23),(40,41,-6),(40,37,11),(37,33,28),(32,28,43),(28,22,51),(25,13,56),(24,3,56),(24,-6,53),(25,-13,48),(27,-17,43)]
    phalanx([(x,y,z-(min(1,max(0,(i-2)/5))*11 if pressed else 0)) for i,(x,y,z) in enumerate(path)],11.3)
slot('rush.curl',alt=True)
phalanx([(43,43,-24),(41,43,-6),(37,39,9),(34,33,19),(31,25,29),(29,15,32),(29,0,33),(29,-12,29),(30,-23,21),(31,-29,10),(32,-29,1)],11.5)
bead((39,49,-12),(10,7,12),steel,12)
slot('rush.torso')
# Interlocking ribs following the sternum. Surfaces are centred 1.31 m above the soles.
for s in [-1,1]:
    def shell(a,t,h=0):
        w=sin(pi*t)
        v=.035+(1.064+.33*w)*a
        x=152*cos(v)+w*42+5*cos(5*a)
        y=(189+26*w)*sin(v)
        z=196*t-83+49*a-49*a*t+13*sin(pi*a)
        return (x+h*cos(v),s*(y+h*sin(v)),z)
    for a,b,m in [(0,.255,red),(.255,.461,alum),(.461,1,red)]:
        ribs=[]
        for k in range(13):
            t=k/12
            ribs.append([shell(a+(b-a)*i/7,t,1) for i in range(8)]+[shell(a+(b-a)*i/7,t,-22) for i in reversed(range(8))])
        loft(ribs,m,'Floating chest guard',0,True)
    for k in [0,.04,.94]:
        pipe([shell(i/18,k,3) for i in range(19)],3,copper,6)
    for j in [0,.458,.92]:
        pipe([shell(j,i/15,2) for i in range(16)],1.7,gun,6)
    for k in [.21,.78]:
        p=V(shell(.82,k,2))
        bar(p,p+Y*s*5,7,gun,n=8)
        bar(p+Y*s*3,p+Y*s*6,4,edge,n=6)
slot('gun.R')
trigger();support(344,-34,-157)
body(-235,578,80,126,gun)
plate([(-448,-80),(-420,19),(-203,62),(-102,39),(-180,-46),(-280,-69)],0,99,steel,5)
block(-450,-423,-104,19,black,0,111,6)
for s in [-1,1]:
    block(-181,500,49,62,gold,s*72,9)
    for i in range(10):
        x=572+i*89
        block(x,x+44,101,115,gun,0,75)
        block(x,x+40,-112,-102,steel,0,71)
    plate([(255,36),(292,-49),(439,-53),(506,-24),(511,27)],s*76,14,steel,3)
    vents(301,445,s*84,-11,6,gun)
    for x in [-117,215,280,446,493]:pin(x,s*83,27,9)
    plate([(32,-85),(92,-111),(205,-100),(287,-34),(217,37),(150,6),(40,-7)],s*68,15,steel)
    vents(56,177,s*77,-38,4)
    for i in range(7):pin(238+i*39,s*71,14,6)
    for z in [-82,82]:
        block(466,1525,z-29,z+29,steel,0,69,5)
        block(622,1455,z-13,z+14,gun,s*35,7)
        block(718,1423,z-3,z+3,gold,s*40,5,1)
        block(1380,1531,z-36,z+36,gun,0,93,4)
        for j in range(3):pin(1403+42*j,s*47,z,6)
tube(460,1036,39,copper)
for j in range(16):
    x=484+34*j
    tube(x,x+17,48,gold,b=2);tube(x+17,x+26,43,fire)
tube(479,1510,5,white)
for x in [12,201]:
    block(x,x+50,66,171,gun,0,68,4)
    pin(x+27,35,117,13)
tube(-173,343,46,gun,0,173)
for x,r,d in [(-196,61,87),(-87,55,22),(23,61,75),(181,58,32),(234,72,137)]:
    tube(x,x+d,r,steel,0,173,n=20,b=4)
    tube(x+6,x+16,r+2,gold,0,173,n=20)
tube(368,376,62,glass,0,173,n=20)
bar((69,-91,173),(69,76,173),29,gun)
bar((69,0,210),(69,0,254),28,gun)

slot('bot.M')
# Offset side yoke and upper handle. Both elbows stay behind the guide rails.
for s in [-1,1]:
    handle(-12 if s==1 else 23,134*s,0)
    for z in [-104,104]:
        bar((0,s*134,z),(151,s*134,z),22,steel)
        tube(53,89,25,gold,134*s,z)
    pipe([(68,136*s,80),(111,196*s,148),(290,208*s,181),(375,107*s,82)],17,black)
    plate([(83,-67),(109,-128),(322,-110),(435,-44),(398,95),(189,119),(98,81)],145*s,45,ivory,8)
    plate([(107,-25),(138,-99),(310,-80),(362,-21),(289,69),(141,69)],170*s,14,blue,4)
    vents(142,270,178*s,13,5,steel,aqua)
    for x,z in [(114,57),(137,-97),(339,-67),(374,65)]:pin(x,171*s,z,11)
body(111,388,118,244,gun)
tube(154,422,42,blue,0,132,b=3)
tube(363,464,39,steel,0,132)
tube(369,527,115,steel,b=6)
for x in [388,416,496]:tube(x,x+17,122,ivory if x!=416 else amber,b=2)
for j in range(3):
    slot('bot.M.stage'+str(j))
    r=94-14*j
    tube(455,630,r,[gun,steel,amber][j],n=8)
    tube(599,630,r+7,[ivory,blue,steel][j],n=8,b=3)
    for s in [-1,1]:
        tube(455,623,15,nickel,s*92,42)
        if j==2:
            for i in range(4):
                x=457+34*i
                plate([(x,-35),(x+16,-35),(x+38,28),(x+22,28)],s*62,9,gun,1)
slot('bot.M.claw',(630,0,0))
tube(-48,56,117,ivory,n=10,b=6)
tube(-25,-9,124,steel);tube(37,119,86,gun,t=47)
for j in range(3):
    a=j*tau/3+.36;v=Y*cos(a)+Z*sin(a);w=X.cross(v)
    p=v*91;q=X*194+v*250
    bar(p,q,56,gun,47,8,3)
    bar(p+X*68+v*10,q+X*43-v*47,22,steel,15)
    for s in [-1,1]:
        bar(p+w*s*46,q+w*s*46,23,steel,21,8)
        bar(p+w*s*46,q*.65+w*s*46,26,amber,22)
    rows=[]
    for x,r,h,k in [(151,233,31,39),(204,258,55,57),(341,209,47,44),(401,149,32,29),(455,49,2,4)]:
        rows.append([X*x+v*(r+h*b)+w*k*c for b,c in [(-1,-.7),(-1,.7),(.6,1),(1,.58),(1,-.58),(.6,-1)]])
    loft(rows,ivory,'Articulated talon',3)
    bar(q-w*74,q+w*74,42,steel)
    bar(q-w*77,q+w*77,28,black)
    bar(q-w*79,q+w*79,15,aqua)
    for i in range(4):
        p=X*(257+34*i)+v*(185-17*i)
        bar(p,p-v*42-X*13,19,gun,1,5)
    pipe([row[3] for row in rows],[5,8,6,4,.3],steel)
slot('bot.R')
trigger();support(230,-110,-206)
body(-220,306,97,193,blue)
tube(178,331,109,gun)
for x in [187,211,251]:tube(x,x+11,114,nickel)
for s in [-1,1]:
    plate([(-152,-45),(-77,-27),(118,-41),(175,39),(229,31),(200,-73),(113,-91),(-80,-78)],s*110,14,ivory,3)
    for j in range(5):pin(j*43-48,s*118,-56)
    pipe([(-131,84*s,55),(-83,121*s,83),(12,122*s,85),(146,109*s,77),(269,116*s,21)],10,copper)
    tube(-119,108,16,steel,s*102,34)
    tube(-97,73,17,aqua,s*102,34)
for s in [-1,1]:
    y=s*84
    plate([(247,-39),(297,-84),(473,-84),(521,-50),(521,41),(481,83),(290,83),(247,31)],y,151,ivory,10)
    plate([(289,-14),(311,48),(411,49),(461,-20),(409,-46),(305,-46)],s*161,12,steel,3)
    block(453,514,-73,76,gun,y,164,6)
    block(471,499,-82,84,gold,y,166,3)
    for z in [-53,54]:
        tube(286,591,16,gun,s*143,z)
        tube(344,435,17,blue,s*143,z)
        tube(439,457,17,nickel,s*143,z)
        for x in [324,385,411,482]:pin(x,167*s,z,8)
    for x in [526,568,603]:
        block(x,x+19,-58,57,steel,s*165,11)
        pin(x+8,s*171,24,7);pin(x+8,s*171,-24,7)
    block(365,561,-56,51,gun,y,129,4)
    for z in [-74,75]:
        block(483,638,z-12,z+12,steel,y,155,4)
        block(582,645,z-14,z+14,ivory,y,164,3)
    for v in [-1,1]:
        block(501,645,-67,67,ivory,y+v*67,25,3)
    block(558,565,-44,41,black,y,104)
    tube(565,571,24,glass,y);tube(571,575,10,aqua,y)
    vents(311,423,s*169,0,5,gun,aqua)
block(12,127,86,118,gun,0,144,5)
for s in [-1,1]:
    bar((61,s*56,107),(76,s*84,213),10,nickel)
    bar((61,s*51,111),(76,s*77,208),6,aqua)
block(66,84,207,220,steel,0,184)
tube(27,112,21,gun,0,153)
tube(22,116,15,aqua,0,153)

slot('matter.M')
# Iridescent crystal, ground into a thin continuous sickle. The leading hand
# is on the head side of the fulcrum, with the other on the counterweight.
tube(-912,995,26,gun,t=32,n=12)
throat(-395,-185,steel);throat(230,490,nickel)
for x in [-886,-647,-132,149,524,809,921]:
    tube(x,x+33,37,nickel,b=3)
    tube(x+6,x+11,38,gold)
for s in [-1,1]:
    tube(-625,-408,5,jade,s*24,0)
    tube(532,871,8,ice,s*28,0)
    inlay([(768,-23),(992,-92),(1125,-35),(1043,78),(827,34)],s*26,26,steel,4)
    inlay([(810,22),(951,14),(1133,-58),(1031,44),(931,80)],s*39,9,nickel)
    rivet(986,0,48,s,29)
    rivet(910,15,48,s,13)
tube(-1001,-895,2,ice,t=70,n=6);tube(-908,-837,71,steel,t=30,n=6)
prism=[dye('Prism lilac','bba7dc',8.04),ice,dye('Prism dawn','e3ccba',8.04),jade,dye('Prism arctic','7c91b9',8.04),ivory]
def sickle(u):
    a=.4-2.53*u
    w=(127+33*sin(u*pi))*(1-u**2.3)+.3
    r=V((cos(a),sin(a),0))
    c=V((476+611*cos(a),-210+824*sin(a),0))
    return [c+r*w*v+Z*h*(1-u)*42 for v,h in [(-1,0),(-.36,.85),(.29,1),(.93,.39),(1,0),(.52,-.79),(-.22,-1)]]
sections=[sickle(j/23) for j in range(24)]
for i,(row,nextrow) in enumerate(zip(sections,sections[1:])):
    for j in range(7):
        p,q,r,s=row[j-1],row[j],nextrow[j],nextrow[j-1]
        mesh('Prismatic bevel',[p,q,r],[(0,1,2)],prism[(i+j*2)%6])
        mesh('Long facet',[p,r,s],[(0,1,2)],prism[(i+2*j+1)%6])
for j,r,m in [(0,9,white),(1,4,aqua),(4,18,nickel),(6,5,aqua)]:
    pipe([a[j] for a in sections],[r*(1-i/24)+.6 for i in range(24)],m,6)
for j in range(4):
    p=sections[1+j][4]
    bar(p,p+V((134-22*j,112-17*j,0)),59,prism[j],1,5)
slot('matter.R')
trigger();support(303,-52,-195)
body(-246,523,112,205,ivory)
tube(367,683,97,steel)
for x in [401,457,566,616,637]:tube(x,x+15,102,gun)
tube(-93,368,69,jade,0,126)
for x in [-94,12,195,326]:tube(x,x+23,75,nickel,0,126,b=2)
for s in [-1,1]:
    pipe([(-172,s*93,-29),(-172,s*171,-104),(-130,s*174,-190),(0,s*149,-196),(146,s*78,-96)],23,black)
    pipe([(-217,s*61,30),(-272,s*124,-26),(-318,s*126,-151),(-344,s*93,-212),(-402,s*52,-194),(-433,s*42,15),(-444,s*12,187)],31,steel,10)
    plate([(-103,24),(-73,66),(391,70),(493,-26),(472,-55),(263,-50),(210,23)],s*109,12,jade,4)
    for j in range(3):
        tube(-62+105*j,14+105*j,12,aqua,s*69,135)
    for j in range(7):pin(10+57*j,s*117,46)
    vents(238,401,s*113,0,6,steel)
    for j in range(6):bar((j*57-40,s*40,160),(j*57-12,s*40,160),6,aqua)
loft([[(x,r*y,h*z) for y,z in [(-1,-1),(1,-1),(1,1),(-1,1)]] for x,r,h in [(647,66,75),(812,192,117),(841,192,117)]],nickel,'Fan nozzle',4)
block(840,847,-97,97,gun,0,352);block(847,853,-73,73,aqua,0,318)
for j in range(-4,5):block(841,858,-96,96,steel,j*35,8,1)
slot('well.M')
tube(-449,660,24,gun,t=29)
throat(-305,-115,gold);throat(122,311,gold)
for x in [-428,-87,71,334,531,604]:
    tube(x,x+29,36,gold,t=40,n=14,b=2)
    tube(x+11,x+17,41,copper)
tube(-507,-429,28,steel,t=54,n=10)
for j in range(6):
    v=Y*cos(j*pi/3)+Z*sin(j*pi/3)
    bar(X*365+v*28,X*538+v*25,6,gold,3)
tube(603,659,42,steel,t=30)
slot('well.M.link',(686,0,0))
hoop((0,0,0),X,Y,71,34,13,gold,24,8)
slot('well.M.orb',(1530,0,0))
# The original instrument is a suspended polished mass with brass meridians.
bead((0,0,0),(314,314,314),onyx,32,20)
for a in [.24,pi/2+.24]:
    v=Z*sin(a)+Y*cos(a);w=X.cross(v)
    hoop((0,0,0),X,v,314,314,32,gold,56,10,0,tau)
    for n in [-1,1]:
        hoop(w*29*n,X,v,313,313,6,edge,52)
        bar(v*289*n,v*348*n,70,copper,65,16,4)
        bar(v*344*n,v*371*n,61,gold,45,16,3)
        bar(v*369*n,v*374*n,35,uv,29,12)
        hoop(X*n*134,Y,Z,288,288,4,uv,44)
hoop((0,0,0),Y,Z,315,315,17,gold,48)
for s in [-1,1]:
    tube(298*s,361*s,84,gold,t=51,n=16,b=4)
    tube(356*s,373*s,48,steel,t=28)
slot('well.R')
trigger();support(240,-63,-201)
body(-310,391,92,152,violet)
tube(245,969,103,violet)
for x in [264,309,491,734,842,885,961]:
    tube(x,x+32,124,gold,b=4);tube(x+6,x+19,127,copper)
for a in range(8):tube(343,863,10,uv,99*cos(pi*a/4),99*sin(pi*a/4))
barrel(852,1017,121,gold,uv)
slot('well.R.gimbal',(616,0,0))
for a in [0,pi/2]:
    d=Z*cos(a)+Y*sin(a)
    hoop((0,0,0),X,d,278,278,19,gold)
    hoop((0,0,0),X,d,251,251,6,copper)
    for s in [-1,1]:bead(d*(278*s),(33,28,28),gold)
hoop((0,0,0),Y,Z,278,278,14,nickel)
for j in range(6):
    n=Y*cos(j*pi/3)+Z*sin(j*pi/3)
    bar(n*241,n*308,42,gold,28,10,3)
    bar(n*106,n*240,8,copper,16)
    bar(n*291,n*315,19,uv)

slot('life.M')
throat(-86,83,copper)
tube(-124,-94,35,gold)
tube(83,337,29,green,t=17)
bead((209,0,0),(136,54,54),acid,16,10)
for j in range(5):
    a=j*tau/5;v=Y*cos(a)+Z*sin(a);w=X.cross(v)
    rows=[]
    for x,r,h in [(72,21,8),(117,46,34),(187,52,28),(269,47,12),(317,23,.3)]:
        rows.append([x*X+v*(r+z)+w*(h*t) for z,t in [(0,-1),(14,0),(0,1),(-8,0)]])
    loft(rows,green,'Calyx')
    pipe([p[1] for p in rows],[7,9,6,4,1],gold)
tube(309,348,27,green,t=21)
slot('life.M.vine',(337,0,0))
for j in range(4):
    stem=[(i*17,13*cos(i*.34+j*pi/2),13*sin(i*.34+j*pi/2)) for i in range(73)]
    pipe(stem,[(16-.135*i) for i in range(73)],[green,gold,green,acid][j],8)
for i in range(16):
    a=i*2.39;p=X*(58+i*75)
    v=Y*cos(a)+Z*sin(a);w=X.cross(v)
    bar(p+v*18,p+v*61-X*36,12,copper,1,6)
    if i%2:continue
    rows=[]
    for u,h,t in [(0,15,1),(-20,39,19),(-52,62,18),(-96,83,.4)]:
        rows.append([p+X*u+v*(h+k)+w*m*t for k,m in [(0,-1),(8,0),(0,1),(-3,0)]])
    loft(rows,green,'Serrated leaf')
    pipe([z[1] for z in rows],[3.6,3,2,.6],acid)
slot('life.R')
trigger();support(250,-60,-190)
body(-262,499,103,180,ivory)
for s in [-1,1]:
    for j in range(4):
        x=-183+121*j
        plate([(x,-15),(x+42,52),(x+168,71),(x+129,0),(x+77,-61)],s*(107+j*2),13,green,3)
        bar((x+21,s*(115+j*2),-15),(x+139,s*(115+j*2),57),5,gold,3)
    pipe([(-205,s*80,-18),(-143,s*105,-78),(37,s*108,-76),(250,s*104,-84),(412,s*77,-57)],12,copper)
tube(339,595,105,gold,b=4)
tube(523,716,98,green)
tube(540,579,131,copper,b=4)
for j in range(8):
    a=tau*j/8;v=Y*cos(a)+Z*sin(a);u=v.cross(X)
    rows=[]
    for x,w,r,h in [(545,41,112,12),(652,55,165,26),(739,50,187,18),(855,2,201,2)]:
        rows.append([x*X+v*(r+z*h)+u*y*w for y,z in [(-1,0),(0,-1),(1,0),(0,1)]])
    loft(rows,gold if j%2 else green,'Seed bract')
    pipe([V(row[-1]) for row in rows],[4,6,3,1],edge,5)
bead((732,0,0),(90,97,97),acid)
for v in [-1,1]:
    for j in range(6):
        for k in range(2):
            bead((j*58-12+k*24,v*32,127+48*k),(30,34,30),[green,acid,gold,green][(j+2*k)%4])
    tube(-53,394,9,steel,v*69,162)
    tube(-62,385,12,gold,v*22,205)
for x in [-85,357]:tube(x,x+34,86,copper,0,139,b=4)
slot('wall.M')
# A nearly shoulder-high riot shield on a recessed bridle.
for s in [-1,1]:
    handle(-12 if s==1 else 23,209*s,0)
    for z in [-109,109]:bar((0,209*s,z),(152,209*s,z),26,steel)
    pipe([(105,188*s,-429),(90,269*s,-357),(100,283*s,324),(135,258*s,442)],22,black)
def slab(d,e,w,h,z,c,t,m):
    poly=[(-w+c,-h),(w-c,-h),(w,-h+c),(w,h-c),(w-c,h),(-w+c,h),(-w,h-c),(-w,-h+c)]
    loft([[(x,y,z+v) for y,v in poly] for x in [d,e]],m,'Ballistic plate',t)
slab(117,203,463,684,0,98,10,gun)
slab(184,226,454,663,0,90,6,steel)
slab(215,235,411,618,0,79,6,black)
slab(232,264,385,595,0,79,7,amber)
for s in [-1,1]:
    y=428*s
    plate([(129,-482),(122,461),(189,562),(266,466),(282,226),(247,144),(247,-159),(286,-251),(260,-497),(201,-567)],y,88,steel,8)
    block(178,222,-404,390,black,476*s,13,4)
    for j in range(9):pin(202,s*485,j*89-366,11)
    for z in [-508,513]:
        tube(103,274,42,gun,s*317,z,n=8)
        tube(269,286,27,nickel,s*317,z,n=8)
        block(264,277,z-21,z+21,gun,s*180,161)
        for j in range(5):
            bar((276,s*(119+j*27),z-13),(276,s*(134+j*27),z+13),8,gold,n=5)
    pipe([(116,135*s,140),(89,147*s,207),(94,151*s,372),(112,129*s,390)],17,gold)
    block(109,134,-318,321,gun,364*s,45,5)
    for z in [-290,-162,0,162,290]:pin(161,s*472,z,8)
for z in [-348,0,348]:
    block(260,288,z-91,z+86,copper,0,654,7)
    block(285,297,z-71,z+68,black,0,603,4)
    for s in [-1,1]:
        tube(280,337,88,steel,s*222,z,n=8,b=3)
        tube(319,341,70,gun,s*222,z,n=12)
slot('wall.M.rams')
for z in [-348,0,348]:
    for s in [-1,1]:
        tube(293,439,54,nickel,s*222,z)
        tube(385,441,76,copper,s*222,z,n=10,b=3)
        tube(407,419,79,fire,s*222,z)
    bar((421,-285,z),(421,285,z),74,steel,n=14,b=4)
    for s in [-1,1]:
        bar((421,215*s,z),(421,286*s,z),91,gold,n=10,b=3)
        bar((421,271*s,z),(421,296*s,z),57,gun,n=10)
    for j in range(9):bar((422,-201+46*j,z),(422,-163+46*j,z),78,gun if j%3==0 else steel,n=14,b=2)
slot('wall.R')
trigger();support(240,-148,270)
body(-248,383,153,286,amber)
tube(317,489,162,gun,b=6)
tube(428,478,176,steel,b=6)
for s in [-1,1]:
    block(57,267,-91,76,amber,s*150,24,6)
    vents(81,247,s*163,-38,6,gun,fire)
    block(-103,31,-104,25,black,s*147,22)
    for j in range(4):pin(75+j*52,s*164,49,10)
# Feed follows a continuous U from the receiver to the operator's hip.
for i in range(21):
    u=i/20;x=-79-429*u*u;y=159+192*sin(pi*u)-47*u;z=-51-408*sin(pi*.89*u)
    tube(x-52,x+52,32,gun,y,z,n=8)
    tube(x-79,x+106,22,gold,y,z)
    tube(x+40,x+64,26,steel,y,z)
    tube(x+106,x+142,18,copper,y,z,3,n=8)
slot('wall.R.rotor')
for j in range(6):
    a=j*tau/6
    y=102*cos(a);z=102*sin(a)
    tube(458,1328,36,steel,y,z,b=3)
    for x in [502,530,766,1034,1065,1171]:
        tube(x,x+18,42,gun,y,z)
    barrel(1228,1363,40,gold,black,y,z)
    tube(1363,1367,26,copper,y,z)
    tube(1367,1373,22,black,y,z)
for x in [596,966,1212]:
    tube(x,x+54,148,gun,b=4)
    tube(x+32,x+44,151,nickel)
slot('time.R')
handle(0,0,-65)
for s in [-1,1]:
    bar((0,0,-65+s*91),(100,0,267*s),29,nickel,18)
hoop((341,0,0),X,Z,355,355,23,gun,44)
hoop((341,0,0),X,Z,338,338,7,pink,44)
for i in range(3):
    rows=[]
    for j in range(16):
        u=j/15;a=tau*i/3+2.087*u
        v=X*cos(a)+Z*sin(a)
        r=352+141*u*u;w=8+57*sin(pi*u)
        rows.append([341*X+v*(r+w*y)+Y*z*(22-15*u) for y,z in [(-1,0),(0,-1),(1,0),(0,1)]])
    loft(rows,rose,'Swept cutting vane')
    pipe([p[2] for p in rows],[14-.82*j for j in range(16)],nickel,7)
    pipe([p[0] for p in rows],6,pink,6)
    bar(rows[0][0]-Y*32,rows[0][0]+Y*32,21,gold)

scene.render.engine='BLENDER_EEVEE'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/eva/field-arms.blend'),compress=True)
runpy.run_path(str(root/'tools/export_slo_eva.py'))
