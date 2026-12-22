"""Editable field tailoring. Blender 5.2 -b --factory-startup -P tools/model_field_crew.py
Coordinates are in mm in the pattern functions, metres in the bind meshes.
Re-export after editing with -b assets/eva/field-crew.blend -P tools/export_slo_eva.py
"""
import bpy, bmesh, runpy
from math import pi, sin, cos, exp, copysign, sqrt, atan2
from mathutils import Vector
from pathlib import Path

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
tau = 2*pi
def dye(label, rgb, kind=8):
    m=bpy.data.materials.new(label)
    m['surface']=kind
    m['rgb']=rgb
    m.diffuse_color=(*[(v/255)**2.2 for v in rgb],1)
    m.metallic=.7 if kind==8.7 else .16 if kind==8.6 else 0
    m.roughness=.32 if kind in (8.6,8.7) else .79
    return m

ink=dye('Aramid', [41,39,43])
seal=dye('Bellows', [33,31,36],8.8)
leather=dye('Saddle', [93,59,41],8.8)
brass=dye('Aged brass',[207,145,72],8.7)
nickel=dye('Aluminium',[165,160,151],8.7)
steel=dye('Oxide',[76,70,68],8.7)
ivory=dye('Ivory enamel',[235,213,175],8.6)
ochre=dye('Ochre enamel',[219,137,38],8.6)
wine=dye('Garnet',[139,53,41],8.6)
celadon=dye('Jade',[158,193,169],8.6)
linen=dye('Oatmeal quilting',[236,210,171],8.35)
green=dye('Moss',[125,142,72],8.35)
rose=dye('Silk binding',[244,170,185],8.6)
indigo=dye('Denim facing',[53,81,114])
jade=dye('Woven celadon',[122,164,147],8.2)
dyeRose=dye('Rose satin',[176,79,118],8.2)
# Shoulder, natural waist, hip half-widths, depth at sternum, leg socket,
# thigh, calf, boot half width, palette
cuts={
 'rush':(198,107,165,116,119,113,78,64,[155,57,40]),
 'gun':(207,137,159,122,111,87,63,62,[51,46,52]),
 'bot':(250,208,253,213,161,174,145,118,[61,105,149]),
 'matter':(238,146,187,143,127,140,88,78,[43,76,74]),
 'well':(180,103,167,125,101,103,60,56,[79,44,92]),
 'life':(251,232,272,222,168,147,111,89,[230,208,167]),
 'wall':(350,260,309,279,191,193,166,152,[83,76,67]),
 'time':(177,102,169,121,105,102,61,55,[121,51,90])}

def slot(part,y=0,z=0,pair=False):
    global anchor
    anchor=bpy.data.objects.new(id+'.'+part,None)
    group.objects.link(anchor)
    anchor['slot']=anchor.name
    anchor['paired']=pair
    anchor['fieldPattern']=True
    anchor.empty_display_size=.045
    anchor.location=(offset,y*.001,z*.001)

def mesh(name,verts,faces,m,smooth=True,sub=0,bevel=0,thick=0):
    data=bpy.data.meshes.new(name)
    data.from_pydata([tuple(v*.001 for v in p) for p in verts],[],faces)
    data.materials.append(m)
    data.update()
    o=bpy.data.objects.new(name,data)
    group.objects.link(o)
    o.parent=anchor
    o['woven']=m['surface']<8.5
    for f in data.polygons:f.use_smooth=smooth
    if sub:
        md=o.modifiers.new('Tailor subdivision','SUBSURF')
        md.levels=md.render_levels=sub
    if thick:
        md=o.modifiers.new('Lined hem','SOLIDIFY')
        md.thickness=thick*.001
    if bevel:
        md=o.modifiers.new('Milled edge','BEVEL')
        md.width=bevel*.001
        md.segments=2
        md.harden_normals=True
        o.modifiers.new('Face weighted highlights','WEIGHTED_NORMAL')
    return o

def patch(name,rows,m,loop=False,**kw):
    n=len(rows[0]); faces=[]
    for j in range(len(rows)-1):
        for i in range(n if loop else n-1):
            a=j*n+i; b=j*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
    return mesh(name,[v for r in rows for v in r],faces,m,**kw)

def sp(v,q):
    return copysign(abs(v)**q,v)
def bell(x):
    return exp(-x*x)
def mix(a,b,t):
    return a*(1-t)+b*t
def curve(profile,z):
    # Interpolate asymmetric front/back allowances without a ridge at each row.
    i=next((i for i in range(len(profile)-1) if z<=profile[i+1][0]),len(profile)-2)
    a,b=profile[i:i+2]
    p,n=profile[max(0,i-1)],profile[min(i+2,len(profile)-1)]
    h=b[0]-a[0]
    t=min(1,max(0,(z-a[0])/h))
    return [mix(a[k],b[k],t*t*(3-2*t))+t*(1-t)*h*((1-t)*(b[k]-p[k])/(b[0]-p[0])-t*(n[k]-a[k])/(n[0]-a[0])) for k in range(1,len(a))]

def lathe(name,profile,m,q=.92,n=20,**kw):
    rings=[]
    for row in profile:
        z,x,y,*off=row
        a,b=(off+[0,0])[:2]
        rings.append([(a+x*sp(cos(t*tau/n),q),b+y*sp(sin(t*tau/n),q),z) for t in range(n)])
    return patch(name,rings,m,True,**kw)

def cord(name,points,r,m,n=5):
    pts=list(map(Vector,points))
    rows=[];last=None
    for i,p in enumerate(pts):
        tangent=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        normal=tangent.orthogonal().normalized() if last is None else (last-tangent*last.dot(tangent)).normalized()
        last=normal
        y=tangent.cross(normal)
        rows.append([p+r*(normal*cos(j*tau/n)+y*sin(j*tau/n)) for j in range(n)])
    patch(name,rows,m,True)

def plate(name,at,outline,m,depth=13,b=3):
    # A separate hard-surface insert, bevels evaluated and baked at export.
    n=len(outline)
    # Subdivide the face in its tangent plane before wrapping onto the body.
    curved=name in ('Scapula','Chest guard','Iliac wing','Heel shield','Patella')
    if curved:
        outline=[(mix(u,x,t),mix(v,y,t)) for (u,v),(x,y) in zip(outline,outline[1:]+outline[:1]) for t in [0,.25,.5,.75]]
        n=len(outline)
    verts=[at(u,v,h) for h in (-4,depth) for u,v in outline]
    faces=[tuple(reversed(range(n)))]
    faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    if curved:
        for k in [1,2]:
            verts.extend(at(u*(1-k/3),v*(1-k/3),depth) for u,v in outline)
            for i in range(n):
                a=k*n+i; b=k*n+(i+1)%n
                faces.append((a,b,b+n,a+n))
        verts.append(at(0,0,depth))
        faces.extend((3*n+i,3*n+(i+1)%n,4*n) for i in range(n))
    else:
        faces.append(tuple(range(n,n*2)))
    obj=mesh(name,verts,faces,m,curved,bevel=b)
    bm=bmesh.new();bm.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(obj.data);bm.free()

def pad(w,h):
    return [(-w,-h*.7),(-w*.7,-h),(w*.7,-h),(w,-h*.7),(w,h*.7),(w*.7,h),(-w*.7,h),(-w,h*.7)]

def disc(at,x,y,r,d,m):
    plate('Captured stud',lambda u,v,h:at(u+x,v+y,h),[(r*cos(i*pi/4),r*sin(i*pi/4)) for i in range(8)],m,d,min(1.3,r*.19))

def sprint_waist(point):
    # Cut the oblique panels on the bias. The sides of the waist flex
    # independently of the breastplate, leaving room for hip rotation.
    for s in [-1,1]:
        for a in [.72,1.42,2.18]:
            def panel(u,t,h=0):
                z=1039+t*209+23*u+25*sin(pi*t)
                return point(s*(a+u*.32+.15*sin(t*pi)),z,7+h+4*sin(t*pi))
            patch('Under-rib gusset',[[panel(j/4,i/12) for j in range(-4,5)] for i in range(13)],seal,thick=3)
            cord('Piped edge',[panel(.95,i/15,2) for i in range(16)],2.6,leather)
            for i in range(8):
                cord('Blind stitch',[panel(.82,(i+u)/8,2.6) for u in [.08,.51]],.9,brass)
        for i in range(3):
            def rib(u,t):
                return point(s*(.1+u*1.24),1100+43*i+18*u+18*t+8*sin(pi*u),10+3*sin(pi*t))
            patch('Flank tension line',[[rib(j/10,t) for j in range(11)] for t in [0,.45,1]],ink,thick=2)
        for a in [.63,1.5,2.53]:
            keep=lambda u,v,h:point(s*(a+u/163),1022+v,22+h)
            plate('Belt guide',keep,pad(13,34),steel,6,1.5)
            disc(keep,0,17,5,9,brass)
        for a in [2.1,2.52]:
            clamp=lambda u,v,h:point(s*(a+u/202),980+v,20+h)
            plate('Hip ratchet',clamp,[(-31,37),(-29,-27),(12,-59),(30,-45),(28,28)],wine,18,4)
            disc(clamp,0,8,8,21,steel)
        at=lambda u,v,d:point(s*(2.58+u/C),1330+v,10+d)
        plate('Scapula',at,[(-85,-35),(-28,-107),(72,-37),(91,63),(38,129),(-68,98)],wine,12,3)
    for i in range(5):
        at=lambda u,v,d:point(pi+u/118,1103+47*i+v,9+d)
        plate('Spine link',at,pad(25,19),steel,10,2)

def sprint_leg(trouser):
    # Thigh plates wind from the front quadriceps to a split behind the hip.
    # Keep the knee flexure clear to avoid folding a rigid red tube in two.
    def panel(a,t,h=0):
        front=max(0,cos(a))
        z=mix(-295-60*front+45*sin(a),-34+50*sin(a)-24*front,t)
        return trouser(a+.12*t,z,7+h+8*sin(t*pi)+6*front)
    for lo,hi,mat in [(-1.27,1.72,suit),(1.78,3.79,wine)]:
        patch('Sprint shell',[[panel(mix(lo,hi,k/22),j/18) for k in range(23)] for j in range(19)],mat,thick=6,bevel=1.8)
        for a in [lo,hi]:
            cord('Inset return',[panel(a,i/18,1) for i in range(19)],3,steel)
        for t in [0,1]:
            cord('Hem',[panel(mix(lo,hi,k/24),t,1) for k in range(25)],2.5,leather)
    # Swept ivory stripe, tapering into the lateralis seam.
    def flash(u,t):
        return panel(-.79+2.46*u,.115+.746*u+t*(.107+.108*sin(pi*u)-.062*u)+.041*sin(2*pi*u),3)
    patch('Ivory slash',[[flash(j/26,t) for j in range(27)] for t in [-1,0,1]],ivory)
    def fin(u,v,h):
        return (u,115+h-.0016*u*u-.0007*v*v,v-127)
    plate('Swept hip skid',fin,[(-148,67),(-14,116),(74,34),(93,-117),(1,-58)],wine,13,3)
    for u,v in [(33,17),(-69,57)]:disc(fin,u,v,6,16,steel)
    plate('Ankle vane',lambda u,v,h:(u,77+h-.0018*u*u,v-595),
          [(-193,-67),(-44,104),(25,81),(34,-102),(-63,-10)],wine,11,3)
    for a in [1.25,2.21]:
        for t in [.094,.86]:
            at=lambda u,v,d:panel(a+u/133,t+v/280,1+d)
            disc(at,0,0,6,3,steel)
            disc(at,0,0,3,4,nickel)
    for z in [-437,-414,-391,-368]:
        cord('Knee expansion fold',[trouser(1.02+i*.122,z+8*sin(i*.26),2) for i in range(33)],4,seal)
    # The kneecap rides above a dark hinge. A raised tibial ridge tapers
    # down to two leather ankle straps, with calf muscle exposed behind.
    for a,b,m in [(45,5,steel),(37,9,seal),(17,13,leather),(10,16,steel)]:
        disc(lambda u,v,d:(u,84+d,v-403),0,0,a,b,m)
    def tibia(a,t,h=0):
        z=-755+35*abs(sin(a))+t*(305-115*abs(a/2.42)**2+60*max(0,cos(a))**3)
        return trouser(a,z,6+h+7*sin(t*pi)+14*max(0,cos(a))**8)
    for lo,hi,m in [(-1.05,.91,suit),(.96,2.23,wine)]:
        patch('Carved shin guard',[[tibia(mix(lo,hi,k/15),j/16) for k in range(16)] for j in range(17)],m,thick=6,bevel=1.7)
        for a in [lo,hi]:
            cord('Greave welt',[tibia(a,t/16,2) for t in range(17)],2.6,steel)
    def inset(u,t):
        return tibia(.13+.72*u,.69-.49*u+(.092-.069*u)*t,3)
    patch('Shin flare',[[inset(j/15,t) for j in range(16)] for t in [-1,0,1]],ivory)
    for i in range(3):
        cord('Calf channel',[tibia(1.16+.18*i,.33+.058*i+.3*j/10,3) for j in range(11)],2.4,steel)
    def patella(u,v,h):
        return (91+h-.007*u*u-.002*v*v,u,v-395)
    plate('Patella',patella,[(0,-92),(67,-19),(67,32),(42,62),(-42,62),(-67,32),(-67,-19)],suit,24,5)
    for s in [-1,1]:
        cord('Knee rim',[patella(u*s,v,25) for u,v in [(0,-78),(58,-14),(55,26),(39,51)]],2,steel)
        disc(patella,s*39,15,6,27,steel)
    for a in [.64,1.3]:
        for t in [.19,.76]:
            disc(lambda u,v,h:tibia(a+u/97,t+v/273,h),0,0,5,4,steel)

def sprint_boot():
    # Lace-up pressure boot. Recessed heel, high arch and separate toe tread.
    last=[(-113,136,63,45),(-88,141,68,47),(-60,137,67,46),(-41,129,65,39),(-21,105,60,18),(12,81,56,-3),(65,62,52,-6),(129,49,49,0)]
    def at(a,z,h=0):
        x,y,p=curve(last,z)
        return (p+(x+h)*sp(cos(a),.79),(y+h)*sp(sin(a),.78),z+max(0,cos(a))**4*12*bell((z+104)/34))
    for lo,hi,m,h in [(-113,-93,seal,3),(-93,-86,leather,5),(-86,-77,steel,2),(-77,126,ink,0)]:
        patch('Boot quarter',[[at(i*tau/28,mix(lo,hi,j/14),h) for i in range(28)] for j in range(15)],m,True)
    lathe('Outsole',[(-114,1,2,39),(-113,136,63,45)],seal,.78,28)
    for i in range(8):
        x=-64+i*30
        plate('Traction lug',lambda u,v,d:(x+u,v,-110-d),pad(11,54),seal,5,1.6)
    for a,b,m in [(-.93,.93,steel),(2.08,4.20,wine)]:
        patch('Heel and toe reinforcement',[[at(mix(a,b,j/16),-80+t*(49-16*abs(j/8-1)),5) for j in range(17)] for t in [0,.33,.66,1]],m,thick=4,bevel=1)
    for i in range(4):
        x=64+i*14
        cord('Instep binding',[(x,j*9,20-i*12-j*j*.92) for j in range(-5,6)],4,leather)
    for z in [4,38,73]:
        patch('Gaiter',[[at(i*tau/26,z+t,5) for i in range(26)] for t in [-10,10]],leather if z==4 else seal,True,thick=4)
    disc(lambda u,v,d:(u-8,56+d,v+26),0,0,26,8,steel)
    disc(lambda u,v,d:(u-8,56+d,v+26),0,0,16,10,wine)

def torso():
    slot('body')
    # Crotch, iliac crest, waist indentation, floating ribs, scapula and trapezius.
    profile=[(790,45,58,88),(823,H*.77,D*.64,D*.8),(875,H*.99,D*.82,D*1.01),
        (936,H*1.045,D*.92,D*1.05),(978,H,D*.92,D*.97),(1050,W,D*.84,D*.8),
        (1110,W*1.015,D*.91,D*.79),(1200,W*.57+C*.44,D*.95,D*.91),
        (1294,C*.94,D*1.06,D*1.02),(1362,C*1.014,D*1.084,D*1.04),
        (1426,C*1.05,D*.99,D*.94),(1465,C,D*.81,D*.82),
        (1510,C*.65,D*.65,D*.7),(1542,103,103,107),(1562,92,93,97)]
    if rush:
        profile=[(790,40,48,73),(830,109,73,100),(900,171,106,144),(944,169,111,134),
          (995,147,104,110),(1051,117,94,92),(1105,107,91,84),(1166,119,102,91),
          (1255,161,131,109),(1347,193,145,126),(1430,198,123,123),
          (1487,157,103,103),(1540,97,87,86),(1562,89,85,83)]
    def point(a,z,lift=0):
        y,f,b=curve(profile,z)
        c,s=cos(a),sin(a)
        # Tension fans at the waist, armpits and where the belt compresses fabric.
        h=z+10*sin(a*2)*bell((z-1160)/172)
        rib=bell((h-1118)/78)
        amount=(.5 if armor else 1.5 if heavy else 1)
        pinch=0
        for k in range(4):
            e=(h-(1059+k*39+24*cos(2*a+.83*k)+10*sin(a*4+k)))/(7+2*k)
            pinch+=6*bell(e+.96)-9*bell(e)
        tuck=bell((h-1065)/117)*(sin(11*a+z*.013)+.6*cos(17*a-.02*z))
        d=lift+amount*(pinch+4*tuck+2.7*sin(6*a+.024*z)*rib)
        d-=12*bell((h-1310)/139)*max(0,-c)**28
        d+=7*bell((h-1320)/108)*max(0,-c)*abs(sin(3*a))
        return ((f if c>=0 else b)*c+d*c,(y+d)*s,h)
    def row(z):
        return [point(tau*j/32,z) for j in range(32)]
    zs=list(range(790,1020,18))+list(range(1024,1220,8))+list(range(1224,1550,17))+[1562]
    patch('Fitted pressure lining',[row(z) for z in zs],base,True)
    for s in [-1,1]:
        for angle in (.86,2.32):
            cord('Princess seam',[point(s*(angle+.095*sin(z/89)),z,2) for z in range(1045,1476,16)],3.4,edge)
    lathe('Waist seal',[(985,D*.86,H,0),(998,D*.95,max(H*.94,W)+9),(1052,D*.957,W+18),(1065,D*.84,W)],leather if bot or matter else seal,.87,26)
    lathe('Belt welt',[(1041,D*.96,W+18),(1045,D*.97,W+20),(1050,D*.95,W+18)],edge,n=26)
    for s in [-1,1]:
        buckle=lambda x,y,h:(s*(D*.96+h),x,1024+y)
        plate('Belt buckle',buckle,pad(49 if not wall else 78,29),steel,11)
        for i in (-1,0,1):cord('Lock',[buckle(19*i,j,13) for j in (-17,17)],3,edge)
    if rush:
        for s in (-1,1):
            # The shoulder harness comes over the armoured chest down to
            # the floating ribs. Keep the latches clear of the shoulder joint.
            def belt(t,u):
                a=s*(.9-.31*t+.099*u)
                return point(a,1148+330*t,44+12*sin(pi*t))
            patch('Flight harness',[[belt(i/18,u) for u in [-1,0,1]] for i in range(19)],leather,thick=7)
            for u in [-1,1]:cord('Harness welt',[belt(i/18,u) for i in range(19)],3,nickel)
            at=lambda u,v,h:point(s*(.68+u/191),1384+v,53+h)
            plate('Buckle housing',at,pad(24,27),steel,8)
            plate('Buckle catch',at,pad(16,13),brass,11)
        return sprint_waist(point)
    if not armor:
        for s in [-1,1]:
            at=lambda u,v,d:point(s*(2.63+u/H),1026+v,26+d)
            plate('Belt keeper',at,pad(15,36),leather if bot else edge,8)
            disc(at,0,14,6,10,brass)
    if wall:
        for h,w,m in [(1150,182,steel),(1271,225,steel),(1388,288,suit)]:
            at=lambda u,v,d:(D*1.04+d-.00145*u*u+.16*v,u,h+v)
            plate('Overlapping breastplate',at,[(-w,-16),(-.46*w,-76),(.46*w,-76),(w,-16),(.86*w,55),(0,85),(-.86*w,55)],m,28,7)
            for s in [-1,1]:
                disc(at,s*w*.42,-36,8,33,brass)
    if armor:
        for s in [-1,1]:
            for back in [False,True]:
                a=2.54 if back else .61
                def flank(x,h,d):
                    return point(s*(a+x/C),1327+h,21+d)
                plate('Scapula' if back else 'Chest guard',flank,
                    [(-C*.48,-45),(-C*.15,-127),(C*.43,-34),(C*.55,80),(C*.17,141),(-C*.34,105)],ochre if wall and back else suit,22,6)
                cord('Split edge',[flank(u*C,v,25) for u,v in [(-.34,-23),(-.14,-84),(.37,-13)]],7,steel if wall else ivory)
                for x in (-.23,.27):disc(flank,x*C,67,8,25,brass)
        for i in range(3):
            z=1082+i*55
            lathe('Flexible abdominal lames',[(z-14,D*.91,W),(z,D*1.02,W*1.13),(z+38,D*1.04,W*1.15),(z+45,D*.96,W)],steel if wall else seal,.7,20)
        for j in range(7):
            z=1094+j*50
            at=lambda u,v,d:point(pi+u/D,z+v,34+d)
            plate('Floating spine link',at,pad(47 if wall else 27,22),steel if wall else wine,17)
            cord('Link inlay',[at(-17,3,18),at(17,3,18)],3.4,brass)
    if bot:
        for s in [-1,1]:
            for a in [.64,2.53]:
                strap=lambda z,b:point(s*(a+b+.16*(z-1100)/350),z,9)
                patch('Harness webbing',[[strap(z,u) for u in [-.125,0,.125]] for z in range(1040,1491,18)],leather,thick=5)
                for k in [-.11,.11]:cord('Strap binding',[strap(z,k) for z in range(1040,1491,20)],3.2,brass)
                plate('Slide buckle',lambda u,v,d:point(s*(a+.124+u/220),1345+v,9+d),pad(34,26),brass,8)
                plate('Webbing return',lambda u,v,d:point(s*(a+.124+u/220),1345+v,16+d),pad(25,16),leather,6)
        for i in range(3):
            lathe('Sash',[(980+i*21,199,238),(992+i*21,213,251),(1014+i*21,211,247)],indigo,n=32)
        lathe('Overall knot',[(950,21,28,225),(980,48,62,228),(1030,57,64,224),(1066,17,38,216)],suit,.68,18,sub=1)
        for s in [-1,1]:
            def loose(t,u):
                return (247+17*sin(7*t)-11*u*u,s*(25+53*t+39*u),992-188*t+22*u+31*s*t)
            patch('Denim tie',[[loose(i/13,k/5) for k in range(-5,6)] for i in range(14)],suit,thick=5)
            cord('Folded return',[loose(.94,i/5) for i in range(-5,6)],4,indigo)

    if matter or well or time:
        for s in [-1,1]:
            sash=lambda t,u:point(s*(-.42+1.39*t+.24*u),1056+t*410,12+5*s+5*cos(u*pi/2))
            patch('Folded lapel',[[sash(i/22,j/3) for j in range(-3,4)] for i in range(23)],accent,thick=5)
            cord('Lapel piping',[sash(i/22,1) for i in range(23)],3.5,brass)
    if wall:
        for s in [-1,1]:
            def flank(x,h,d):
                return point(s*(2.54+x/C),1327+h,46+d)
            for j in range(3):
                cord('Rear vents',[flank(u,44-j*17,1) for u in (-66,66)],6,seal)
    if rush or wall:
        for s in (-1,1):
            at=lambda u,v,d:point(s*(2.32+u/H),959+v,33+d)
            plate('Iliac wing',at,[(-72,-28),(20,-74),(101,-30),(97,51),(-61,33)],ochre if wall else wine,14,5)

def leg():
    slot('leg',socket,925,True)
    # A continuous leg from ankle to hip. Negative Z relative to hip.
    # Offset the quadriceps forward and calf rearward. Ease is asymmetric.
    shape=[(-821,B*.63,B*.66,0),(-755,B*.7,B*.78,0),(-682,K*.82,K*.88,-7),
           (-608,K,K,-19),(-552,K*1.045,K*.98,-17),(-494,K*.945,K*.91,-11),
           (-437,A*.73,A*.665,1),(-397,A*.77,A*.732,9),(-355,A*.79,A*.786,6),
           (-290,A*.9,A*.86,10),(-185,A*1.02,A*.94,7),(-102,A*1.085,A*.98,-7),
           (-29,A*.94,A*.905,-8),(32,A*.81,A*.77,-15),(69,A*.46,A*.4,-9),(91,6,8,0)]
    if rush:
        # Narrow Achilles and knee, swept calf and forward-biased upper thigh.
        shape=[(-821,42,43,0),(-748,43,41,-1),(-680,55,49,-10),
               (-607,76,65,-24),(-556,81,71,-24),(-482,66,61,-9),
               (-423,66,63,1),(-394,71,67,7),(-348,80,71,10),
               (-291,98,83,15),(-198,116,100,14),(-123,121,104,4),
               (-58,111,98,-11),(11,94,80,-19),(63,55,43,-12),(91,6,8,0)]
    if bot:
        shape=[(-820,83,83,0),(-722,97,104,0),(-685,105,114,-12),(-650,170,165,-23),
            (-577,186,171,-13),(-522,151,145,-11),(-465,131,140,3),(-418,170,166,5),
            (-337,191,178,12),(-201,175,171,10),(-109,166,166,-8),(-8,143,133,-6),(65,49,51,0)]
    creases=[(-697,21,2),(-634,26,3),(-551,32,2),(-508,-38,1),(-461,31,3),(-420,-19,2),(-391,24,2),(-325,55,1),(-227,72,1),(-99,25,3)]
    def trouser(a,z,offset=0):
        x,y,shift=curve(shape,z)
        c,s=cos(a),sin(a)
        f=0
        for i,(h,b,n) in enumerate(creases):
            distance=z-h-b*sin(a*n+i*1.62)-13*cos(3*a-i)
            stretch=1 if bot else (.34+.66*max(0,-c)) if -530<h<-360 else .55
            weight=(1+.56*sin(2*a+i*1.8))*stretch
            f+=weight*(9*bell((distance+17)/17)-12*bell(distance/10))
        f+=4.5*sin(8*a+z*.015)*bell((z+650)/85)+3.7*cos(7*a+z*.01)*bell((z+152)/115)
        d=offset+f*(1.34 if bot else .87 if life or matter else .38)
        return (shift+(x+d)*c,(y+d)*s,z)
    zs=list(range(-820,-700,24))+list(range(-700,-312,9 if bot or matter else 14))+list(range(-309,42,19))+[57,70]
    patch('Ankle to hip • bias-cut trouser',[[trouser(tau*i/32,z) for i in range(32)] for z in zs],pants,True)
    for a in [1.33,2.07]:
        cord('Felled seam',[trouser(a,z,3.5) for z in range(-700,-62,10)],3.3,edge if not bot else indigo)
    if rush:return sprint_leg(trouser)
    if bot:
        z=-121
        lathe('Leg webbing',[(z-28,A*.98,A*.96),(z-18,A*1.09,A*1.06),(z+16,A*1.1,A*1.07),(z+23,A,A)],seal,n=26)
        def pocket(u,v,h):return (u,A*.96+h-abs(u)*.105,z+v-67)
        for name,w,h,y,d,m in [('Sample satchel',93,111,0,44,leather),('Lid',96,46,66,58,indigo if bot else steel),('Tab',21,75,26,65,leather)]:
            plate(name,lambda a,b,t:pocket(a,y+b,t),pad(w,h),m,d,6)
        disc(pocket,0,8,12,69,brass)
        for a in (2.47,.64):
            at=lambda u,v,d:trouser(a+u/A,-174+v,8+d)
            plate('Tool roll',at,pad(60,101),indigo,39,9)
            for u in [-34,34]:cord('Ties',[at(u,j,40) for j in [-78,71]],6,leather)
            cord('Loop',[at(24*cos(i*tau/16),-76+31*sin(i*tau/16),47) for i in range(17)],5,brass)
    if armor:
        for a in [0,pi]:
            def shell(t,u,lift=0):
                z=-360+305*t+40*abs(u)+24*u*t
                return trouser(a+u*1.49+.12*t,z,lift+12+11*sin(pi*t))
            patch('Shaped thigh plate',[[shell(i/14,j/9) for j in range(-9,10)] for i in range(15)],suit,thick=9,bevel=2.6)
            for k in [-1,1]:cord('Flush edge',[shell(i/14,k) for i in range(15)],5,steel)
            patch('Swept thigh marking',[[shell(.48+j*.25+u,j,4) for j in [k/10 for k in range(-10,11)]] for u in [-.1,.11]],ochre if wall else ivory)
        if wall:
            for z,r in [(-698,171),(-625,183)]:
                lathe('Locking band',[(z-21,r-8,r-9),(z-16,r,r),(z+13,r,r),(z+20,r-7,r-8)],steel,.69,20)
            def shin(u,v,h):
                return (176+h-.0024*u*u-.0018*v*v,u,v-569)
            plate('Siege cuirass',shin,[(-148,51),(-87,121),(96,96),(146,32),(102,-103),(-94,-124)],ochre,21,6)
            plate('Inspection cover',shin,pad(69,64),steel,26,4)
            for j in [-1,1]:
                for k in [-1,1]:disc(shin,j*92,k*56,8,25,seal)
                cord('Shin grille',[shin(x,15*j,28) for x in [-44,0,44]],6,seal)
            for i in range(6):
                z=-397+i*12
                lathe('Knee bellows',[(z,A*.81,A*.78),(z+6,A*.88,A*.83),(z+11,A*.81,A*.79)],seal,n=16)
            for m,r,h in [(seal,85,151),(steel,66,166),(brass,32,171)]:
                disc(lambda u,v,d:(u,d,-417+v),0,0,r,h,m)
    if not bot and not life:
        # Tapered greave, overlapping the patella cup. Rear is cut low for flex.
        def greave(a,t):
            c,s=cos(a),sin(a)
            h=-741+t*(246+101*max(0,c)**4+59*s)
            radius=mix(B*.85,K*1.08,t)+15*sin(pi*t)+6*cos(4*a)*t
            return (radius*c-13*t+24*max(0,c)**7,(radius+5)*s,h)
        patch('Greave',[[greave(i*tau/28,t/9) for i in range(28)] for t in range(10)],suit if not life else steel,True,thick=7,bevel=2)
        cord('Rolled rim',[greave(i*tau/28,1) for i in range(29)],5,edge)
        for a in (1.19,2.32):
            cord('Greave stay',[greave(a,i/9) for i in range(10)],5.6,edge)
        def knee(u,v,d):return (A*.76+15+d-abs(u)*.33,u,v-421)
        plate('Patella',knee,[(0,-95),(A*.71,-21),(A*.55,64),(0,92),(-A*.55,64),(-A*.71,-21)],ochre if wall else accent,16,5)
        if wall or rush:
            def back(u,v,d):return (-K*1.12-22-d+.16*v,u,v-593)
            plate('Heel shield',back,[(-K*.75,-77),(0,-113),(K*.75,-77),(K*.75,71),(0,99),(-K*.75,71)],ochre if wall else wine,17,4)
            for i in range(3):cord('Heel slot',[back(x,39-i*15,20) for x in [-K*.42,K*.42]],4,seal)
        if matter:
            plate('Calf fin',lambda u,v,d:(u,K*.69+d,v-536),[(-151,174),(-12,55),(7,-132),(-84,-49)],celadon,18,3)

def sleeve():
    # One continuous sleeve. Local Z is measured from the shoulder, with the
    # bend line at -326. The raglan cap wraps back onto the collarbone.
    slot('sleeve',C*1.083,1395,True)
    anchor.location.x+=.035
    w=dict(rush=81,gun=68,bot=124,matter=90,well=92,life=136,wall=168,time=63)[id]
    mat=linen if life else base
    fullness=1.4 if well else 1.04 if heavy else .9
    shape=[(-659,52,51,0),(-597,63,62,0),(-558,68,68,0),
           (-493,w*.92,w*.88,4),(-419,w*1.01,w*.95,5),(-377,w*.92*fullness,w*fullness,0),
           (-325,w*.89*fullness,w*.92*fullness,-6),(-293,w*fullness,w*.96*fullness,0),
           (-244,w*1.04,w*.96,8),(-190,w*1.02,w*.99,6),(-117,w,w*.94,1),
           (-65,w*1.08,w*1.08,0),(-14,w*1.2,w*1.13,-2),
           (36,w*1.12,w*1.08,-4),(76,w*.87,w*.94,-6),
           (99,w*.64,w*.72,-5),(116,w*.33,w*.42,-4),(121,4,6,-4)]
    def cut(a,z,gap=0):
        x,y,offset=curve(shape,z)
        c,s=cos(a),sin(a)
        # Compression fans are cut into the mesh on the inside of the elbow.
        fold=0
        for k,h in enumerate([-456,-393,-357,-314,-283,-237,-133,-86]):
            q=(z-h-16*sin(2*a+k*1.4)-12*cos(a-k*.7))/10
            fold+=(7*bell(q-.95)-9*bell(q))*(.77+.36*c+.24*sin(a*3+k))
        d=gap+fold*(1.12 if heavy or well else .68)+2.2*sin(6*a+z*.014)
        shoulder=bell((z-55)/109)
        y0=-shoulder*(w*.35+22)-max(0,z)*.33
        return (offset+(x+d)*c,y0+(y+d)*s,z+shoulder*(-13*s+6*cos(2*a)))
    rows=list(range(-659,-450,19))+list(range(-445,-210,8))+list(range(-206,96,12))+[103,112,119,121]
    patch('Raglan sleeve • continuous elbow',[[cut(tau*j/28,z) for j in range(28)] for z in rows],mat,True)
    for a in [1.02,2.45]:
        cord('Flat-felled seam',[cut(a+.13*sin(z*.016),z,2) for z in range(-599,99,11)],2.8,edge if not armor else steel)
    for z in [-117,-105]:
        cord('Sleeve head seam',[cut(tau*i/32,z+18*sin(tau*i/32),4) for i in range(33)],3.1,edge)
    # Centred on the deltoid, each layer tapers into the underarm rather
    # than wrapping a cylinder all the way around the arm.
    if wall or bot or matter:
        for tier in range(2 if armor else 1):
            def shell(t,u,lift=0):
                a=pi*.5+u*(1.77-.33*t)
                z=mix(-166+66*abs(u)**1.6+58*tier,102+6*tier,t)
                x,y,h=cut(a,z,15+14*tier+lift+6*sin(pi*t))
                return (x,y,h+(14+11*tier)*t)
            paint=steel if wall else ivory if bot else celadon if matter else wine if not tier else suit
            patch('Lapped shoulder guard',[[shell(i/10,j/11) for j in range(-11,12)] for i in range(11)],paint,thick=10,bevel=2)
            for t in [0,.12]:
                cord('Guard rolled edge',[shell(t,j/12,3) for j in range(-12,13)],4.3,steel if wall else edge)
            for u in [-.67,.67]:
                cord('Guard stay',[shell(i/10,u,3) for i in range(1,11)],3.6,steel)
            if wall or rush:
                patch('Livery inset',[[shell(i/10,j/20,4) for j in range(-4,5)] for i in range(2,10)],ochre if wall else ivory)
            if wall:
                for sign in (-1,1):
                    at=lambda x,v,d:shell(.43+v/252,sign*.55+x/225,d)
                    plate('Bolted breakwater',at,pad(52,66),ochre if tier else steel,23,6)
                    for y in [-42,42]:disc(at,0,y,10,26,ink)
    if well:
        def bell_cuff(a,t):
            q=sin(5*a+t)*11+9*cos(8*a-3*t)
            radius=87+63*t*t+q*t
            return (radius*cos(a)-47*t*t,radius*sin(a),-168-282*t+24*cos(3*a)*t)
        patch('Flared gathered cuff',[[bell_cuff(i*tau/36,j/13) for i in range(36)] for j in range(13,-1,-1)],suit,True,thick=6)
        for t in [.93,1]:cord('Gilt sleeve hem',[bell_cuff(i*tau/36,t) for i in range(37)],4,brass)
    if armor or bot or life:
        radius=181 if wall else 131 if bot or life else 89
        lathe('Tapered vambrace',[(-596,72,72),(-583,83,83),(-526,radius*.9,radius*.91),
            (-440,radius,radius),(-398,radius*.96,radius*.98),(-384,radius*.86,radius*.88)],
            ochre if wall else ivory if heavy else suit,.68 if wall else .93,24)
        lathe('Vambrace gasket',[(-544,radius*.85,radius*.87),(-536,radius*.93,radius*.94),
            (-512,radius*.96,radius*.96),(-507,radius*.89,radius*.91)],steel,.74,20)
        at=lambda u,v,h:(u,radius+h-abs(u)*.22,-452+v)
        plate('Instrument seat',at,pad(radius*.57,51),steel,12)
        if bot or life:
            disc(at,0,0,39,22,edge)
            disc(at,0,0,32,27,seal)
        else:
            for i in [-1,0,1]:
                cord('Inset vent',[at(x,i*17,14) for x in [-32,0,32]],4,seal)
    for z in ([-598,-559,-520,-481] if well else [-602,-577]):
        d=79+(z+602)*.18
        lathe('Wrist compression band',[(z-12,d-8,d-8),(z-8,d,d),(z+8,d,d),(z+12,d-8,d-8)],edge,n=18)

def boot():
    slot('boot',socket,116,True)
    if rush:return sprint_boot()
    # Offset the broad toe forward while keeping the heel snug under the ankle.
    size=181 if wall else 157 if bot else 127 if well or time else 142
    foot=ivory if life or bot else suit
    lathe('Rubber rocker sole',[(-115,1,2,43),(-115,size*.92,B*.93,43),(-105,size,B,46),(-78,size,B,46),(-64,size*.96,B*.97,46)],seal,.64,24)
    lathe('Sole welt',[(-84,size,B,46),(-79,size*1.01,B*1.015,46),(-70,size,B,46)],steel if wall else leather,.64,24)
    lathe('Boot last',[(-74,size,B,46),(-46,size,B,46),(-20,size*.956,B*.96,44),(1,size*.88,B*.93,36),
        (16,size*.69,B*.89,14),(64,B*.94,B*.86,-6),(103,B*.89,B*.87,-4),(139,B*.74,B*.79,0)],foot,.73,24,sub=1)
    for z,m in [(49,seal),(76,edge),(103,seal)]:
        lathe('Ankle closure',[(z-11,B*.88,B*.85,-6),(z-5,B*1.04,B*.97,-6),(z+9,B*1.04,B*.97,-6),(z+13,B*.91,B*.9,-6)],m,n=20)
    for side in [1,-1]:
        at=lambda u,v,d:((size*.943+d-abs(u)*.23)*side+43,u,-39+v)
        plate('Toe cap' if side==1 else 'Heel counter',at,pad(B*.78,38),ochre if wall else foot,13)
        cord('Inlay',[at(u,-19,14) for u in (-B*.55,0,B*.55)],4,edge)
    for i in range(4):
        x=64+i*12
        cord('Instep binding',[(x,58*j/4,58-i*11-j*j*1.7) for j in range(-4,5)],4.5,seal)

def coat():
    slot('coat')
    if life:
        # Seven offset puffed leaves, tucked diagonally around the wearer.
        for i in range(7):
            def leaf(t,u):
                a=(i+u*1.12)*tau/7+t*1.17
                q=sin(pi*u)**.7
                z=446+t*705-26*(1-t)*q+17*sin(3*a)*(1-t)
                w=250+128*(1-t**1.46)+59*sin(pi*t)
                puff=q*(27+10*cos(t*22+u*4))+7*cos(a*5+2*t)+6*sin(11*a)
                return ((w*.91+puff)*cos(a),(w+puff)*sin(a),z)
            patch('Padded leaf',[[leaf(j/25,k/10) for k in range(11)] for j in range(26)],green if i in [1,4,6] else linen,thick=9)
            for u in [0,.52,1]:cord('Leaf binding',[leaf(j/25,u) for j in range(26)],3 if u==.52 else 6,leather if not u else ivory)
            cord('Leaf hem',[leaf(0,j/12) for j in range(13)],6,brass)
        return
    for s in [-1,1]:
        for layer in range(3 if well else 2 if matter or time else 1):
            def panel(t,u):
                hem=1-t
                # Open riding slit, wrapped tunic, scalloped peplum or short
                # swept tails. Stack on the same cone at a given height.
                start=.07+.48*hem if gun else (.14-.34*s)*hem-.17*s if well else -.29*hem if matter else .53*hem
                end=pi-((.34 if gun else .38 if well else .18)*hem**1.65)
                angle=s*mix(start,end,u)
                if gun:h=286+14*sin(angle*4)
                elif matter:h=562+98*layer+125*sin(angle+.55)+57*cos(2*angle)
                elif well:h=574+92*layer+143*cos(angle-.59)+51*cos(2*angle+.65)
                else:h=639+84*layer+145*cos(angle-.3)
                z=mix(h,1023,t)
                a=angle+.08*layer+.035*sin(t*3)*s
                if well:a+=.35*hem-.18*layer*t
                drop=max(0,1023-z)
                ease=min(1,drop/226)
                fold=(16*sin(8*a+.8*t)+7*cos(13*a+t*2)+8*sin(4*a-1.7*t))*ease
                w=W+12+fold+drop*(.189 if gun else .28 if matter else .26)+(80 if matter else 54)*(1-exp(-drop/66))+layer*(11+21*ease)
                depth=(D*.94+12+fold+drop*(.24 if gun else .31)+48*(1-exp(-drop/100))+layer*(14+15*ease))
                return (depth*cos(a)-drop*.085,w*sin(a),z)
            facing=jade if matter else dyeRose if time else accent
            patch('Split panel',[[panel(j/20,k/30) for k in range(31)] for j in range(21)],suit if layer==0 else facing,thick=5)
            for u in ([0,.176,.68,.921,1] if gun else [0,.8,1]):
                cord('Piping',[panel(j/20,u) for j in range(21)],3 if u in [.176,.68] else 5,edge)
            cord('Panel hem',[panel(0,k/30) for k in range(31)],5,edge)
            if well:
                cord('Bias binding',[panel(.038,k/30) for k in range(31)],2.3,brass)
    if well:
        # Narrow pointed stole falling across the overlapping front petals.
        def stole(t,u):
            a=-.26+.45*t+.145*u
            r=176+131*(1-exp(-4*t))+29*t
            return (r*cos(a),r*sin(a),1041-476*t+48*t*u+6*sin(7*t+u))
        patch('Observatory stole',[[stole(j/24,k/5) for k in range(-5,6)] for j in range(25)],suit,thick=4)
        for u in [-1,-.85,.85,1]:
            cord('Stole embroidery',[stole(j/24,u) for j in range(25)],3 if abs(u)==1 else 1.6,brass)

make_helmet=runpy.run_path(str(root/'tools/field_helmets.py'),init_globals=globals())['helmet']
for idx,(id,cut) in enumerate(cuts.items()):
    C,W,H,D,socket,A,K,B,color=cut
    rush,gun,bot,matter,well,life,wall,time=[id==key for key in cuts]
    armor=rush or wall
    heavy=bot or life
    suit=dye(id+' exterior',color,8.6 if armor else 8.2 if not heavy else 8)
    accent=[ivory,steel,indigo,celadon,dye(id+' plum',[111,63,116],8.2) if well else brass,green,ochre,rose][idx]
    edge=brass if gun or well or bot else rose if time else nickel if armor else ivory
    base=ink if armor else suit
    pants=ink if armor or gun else green if life else suit
    offset=(idx-3.5)*1.65
    group=bpy.data.collections.new(id+' • field pattern')
    scene.collection.children.link(group)
    torso()
    make_helmet(id,suit)
    sleeve()
    leg()
    boot()
    if not (armor or bot):coat()
# Mirrored bind preview only. The game fits both legs to independent ankle targets.
for a in list(scene.objects):
    if a.get('paired'):
        empty=bpy.data.objects.new(a.name+' mirror',None)
        a.users_collection[0].objects.link(empty)
        empty.location=(a.location.x,-a.location.y,a.location.z)
        empty.scale.y=-1
        for original in a.children:
            copy=original.copy()
            original.users_collection[0].objects.link(copy)
            copy.parent=empty
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/eva/field-crew.blend'),compress=True)
runpy.run_path(str(root/'tools/export_slo_eva.py'))
