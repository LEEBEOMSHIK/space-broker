"""Build the editable Slo pressure suit with Blender 5.2 in background mode.
blender -b --factory-startup -P tools/model_slo_eva.py
Re-export edited source with blender -b assets/eva/slo-eva.blend -P tools/export_slo_eva.py
Local construction dimensions are millimetres, published meshes are metres.
"""
import bpy, bmesh, math
from math import sin, cos, pi, exp, sqrt
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[1]
folder=root/'assets/eva'
folder.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
materials={}
def pigment(name,rgb,surface):
    m=bpy.data.materials.new(name)
    m['rgb']=rgb
    m['surface']=surface
    m.diffuse_color=[(v/255)**2.2 for v in rgb]+[1.]
    m.metallic=.8 if surface==8.7 else .2 if surface>8.5 else 0
    m.roughness=.13 if surface==8.9 else .37 if surface in [8.7,8.6] else .8
    materials[name]=m
    return name
linen=pigment('Desert flax',[213,191,164],8)
hem=pigment('Waxed cotton',[153,126,100],8)
chalk=pigment('Oyster',[220,201,170],8.6)
bone=pigment('Ceramic white',[238,229,208],8.6)
seal=pigment('Silicone seal',[21,24,29],8.8)
strap=pigment('Woven slate',[55,60,68],8)
graphite=pigment('Anodised titanium',[61,70,79],8.7)
metal=pigment('Exposed edge',[158,154,141],8.7)
rust=pigment('Ember',[197,73,25],8.6)
brass=pigment('Brass',[193,116,60],8.7)
leather=pigment('Oiled hide',[89,68,52],8.8)
glass=pigment('Sun filter',[8,15,24],8.9)
cyan=pigment('Status',[67,208,212],6)
anchors=[]
def slot(name,xyz=(0,0,0),paired=False):
    global parent,collection
    collection=bpy.data.collections.new(name)
    scene.collection.children.link(collection)
    parent=bpy.data.objects.new(name,None)
    parent['slot']=name
    parent['paired']=paired
    parent.location=Vector(xyz)*.001
    parent.empty_display_size=.04
    collection.objects.link(parent)
    anchors.append(parent)

def part(name,points,faces,mat,smooth=False,bevel=0):
    data=bpy.data.meshes.new(name)
    data.from_pydata([Vector(p)*.001 for p in points],[],faces)
    bm=bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    data.materials.append(materials[mat])
    obj=bpy.data.objects.new(name,data)
    collection.objects.link(obj)
    obj.parent=parent
    if smooth or bevel:
        for poly in data.polygons:poly.use_smooth=True
    if bevel:
        b=obj.modifiers.new('Machined edge','BEVEL')
        b.width=bevel*.001
        b.segments=2 if bevel>5 else 1
        b.harden_normals=True
        obj.modifiers.new('Face weighting','WEIGHTED_NORMAL')
    return obj

def loft(name,rows,mat,wrap=True,caps=False,smooth=True):
    n=len(rows[0])
    vs=sum(rows,[])
    fs=[]
    for r in range(len(rows)-1):
        for j in range(n if wrap else n-1):
            a=r*n+j
            b=r*n+(j+1)%n
            fs.append((a,b,b+n,a+n))
    if caps:fs.extend([list(reversed(range(n))),list(range(len(vs)-n,len(vs)))])
    return part(name,vs,fs,mat,smooth)

def box(name,p,d,m,r=2,turn=0):
    x,y,z=p
    vs=[(x+a*cos(turn)-b*sin(turn),y+a*sin(turn)+b*cos(turn),z+c)
        for c in [-d[2]/2,d[2]/2] for a,b in [(-d[0]/2,-d[1]/2),(d[0]/2,-d[1]/2),(d[0]/2,d[1]/2),(-d[0]/2,d[1]/2)]]
    return part(name,vs,[(0,1,2,3),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],m,False,r)
def cord(name,path,r,m,n=6,caps=False):
    rows=[]
    path=list(map(Vector,path))
    side=None
    for i,p in enumerate(path):
        axis=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        if side is None:side=axis.orthogonal().normalized()
        v=axis.cross(side).normalized()
        side=v.cross(axis)
        radius=r if isinstance(r,(int,float)) else r[i]
        rows.append([p+radius*(cos(2*pi*j/n)*side+sin(2*pi*j/n)*v) for j in range(n)])
    loft(name,rows,m,True,caps)
def disk(p,axis,r,depth,m,n=14):
    v=Vector(axis).normalized()
    a=Vector(p)
    cord('Turned ring',[a,a+v*depth],r,m,n,True)
def rings(name,profile,m,n=24):
    loft(name,[[(x+rx*cos(j*2*pi/n),y+ry*sin(j*2*pi/n),z) for j in range(n)] for z,rx,ry,x,y in profile],m,True,True)

# Elliptical pressure shell and a separately gasketed, wraparound face shield.
slot('helmet')
rings('Pressure dome',[(1518,84,92,35,0),(1535,109,121,33,0),(1572,133,143,35,0),
    (1634,151,157,35,0),(1685,155,158,34,0),(1728,146,150,32,0),
    (1761,128,133,33,0),(1794,94,101,36,0),(1815,51,56,36,0),(1821,11,13,36,0)],bone,36)
def visor(a,t,r=0):
    # Dropped chin, a high central brow and swept temples.
    q=abs(a/1.31)
    z=1654+18*q*q+(89-38*q**4)*t+5*sin(3*a)**2
    x=51+(171+r-23*t*t)*cos(a)
    y=(165+r-19*t*t)*sin(a)
    return (x,y,z)
arc=[-1.31+2.62*i/32 for i in range(33)]
loft('Iridium canopy',[[visor(a,j/6) for a in arc] for j in range(-6,7)],glass,False)
edge=[visor(a,-1) for a in arc]+[visor(1.31,j/6) for j in range(-5,6)]+[visor(a,1) for a in arc[::-1]]+[visor(-1.31,j/6) for j in range(5,-7,-1)]
cord('Overmoulded rim',edge,13,seal,9)
for t in [-1,1]:
    cord('Machined lens flange',[visor(a,t,10) for a in arc],4,metal,6)
    cord('Copper seal',[visor(a,.925*t,3) for a in arc],2.3,brass,5)
for s in [-1,1]:
    for i,m in enumerate([graphite,rust,metal]):
        y=s*(28+8*i)
        cord('Crown inlay',[(151,y,1754),(124,y,1793),(79,y,1814),(27,y,1819),(-35,y,1806),(-86,y,1760),(-117,y,1692)],4.3,m)
    for offset,r,d,m in [(128,70,24,seal),(150,63,13,graphite),(162,58,7,metal),(168,51,8,rust),(176,42,5,seal),(181,32,6,brass),(187,23,4,graphite),(191,14,3,cyan)]:
        disk((9,s*offset,1656),(0,s,0),r,d,m,22)
    for j in range(8):
        a=j*pi/4
        disk((9+53*cos(a),170*s,1656+53*sin(a)),(0,s,0),3.8,4,seal,7)
    cord('Mandible trim',[(17,s*149,1587),(84,s*121,1561),(151,s*85,1546),(190,s*25,1545)],8,graphite)
    cord('Temple line',[(-100,s*72,1714),(-70,s*115,1740),(0,s*132,1757),(74,s*132,1742)],4,metal)
box('Occipital housing',(-109,0,1669),(42,170,77),graphite,12)
for z in range(1646,1698,12):box('Vent',(-131,0,z),(6,104,5),seal,1)
for s in [-1,1]:
    cord('Visor overhead stop',[(102,137*s,1740),(81,142*s,1745),(50,145*s,1743)],6,graphite)
    disk((90,s*134,1736),(0,s,0),6,11,brass,8)
box('Rear locator',(-134,0,1701),(7,74,7),cyan)

# Diagonal compression folds, fitted through the knee and elbow. Build
# a continuous surface so the web rig can blend both bones at the hinge.
def fabric(name,keys,folds,n,step):
    rows=[]
    for j in range(step+1):
        t=j/step
        z=keys[0][0]*(1-t)+keys[-1][0]*t
        k=next(i for i in range(1,len(keys)) if z>=keys[i][0]-.001)
        b,c=keys[k-1],keys[k]
        u=(z-b[0])/(c[0]-b[0])
        rx,ry,x=[l*(1-u)+r*u for l,r in zip(b[1:],c[1:])]
        row=[]
        for a in [2*pi*i/n for i in range(n)]:
            h=0
            for centre,width,tilt,phase,depth in folds:
                d=(z-centre+tilt*cos(a+phase)+10*sin(2*a+centre)+4*sin(4*a+phase))/width
                bias=.5+.5*cos(a-phase+centre*.027)
                h+=depth*(exp(-d*d)-.72*exp(-((d-1.28)**2)))*(.13+1.04*bias**1.25)
            # Heavy cloth rests against the harness at the waist and spills
            # onto the gathering bands, with the longest folds on the outside.
            if parent.name=='leg':
                h+=14*exp(-((z+701+17*cos(a-.41))/21)**2)-6*exp(-((z+671+21*cos(a-.41))/14)**2)
                h+=5*cos(5*a+z*.008)*exp(-((z+590)/182)**2)
            if parent.name=='sleeve':
                h+=10*exp(-((z+433+11*sin(a))/18)**2)-6*exp(-((z+413+15*sin(a))/14)**2)
            if parent.name=='body':
                h+=13*exp(-((z-1086-18*sin(2*a))/25)**2)
            h+=3.2*sin(7*a+z*.022)+1.6*cos(4*a-z*.04)
            sag=max(0,h)*.82+2.5*sin(3*a+z*.033)
            row.append((x+(rx+h)*cos(a),(ry+h*.88)*sin(a),z-sag))
        rows.append(row)
    # Ease the fold ridges continuously through the sleeve and trouser.
    # Twin-needle seams are grown from the smoothed cloth surface below.
    for _ in range(2):
        rows=[rows[0]]+[
            [tuple(.54*Vector(row[i])+.16*(Vector(rows[j-1][i])+Vector(rows[j+1][i]))
                   +.07*(Vector(row[i-1])+Vector(row[(i+1)%n]))) for i in range(n)]
            for j,row in enumerate(rows[1:-1],1)]+[rows[-1]]
    shell=loft(name,rows,linen,True,True)
    shell['woven']=True
    # Double stitching follows the profile of the rolled fabric, including folds.
    def rail(i,j,offset):
        p=Vector(rows[i][j])
        tangent=(Vector(rows[i][(j+1)%n])-Vector(rows[i][j-1])).normalized()
        return p+Vector((tangent.y,-tangent.x,0))*3+tangent*offset
    seams={'leg':[4,9,17,21],'sleeve':[4,9,17],'body':[2,6,13,19,26,30]}[parent.name]
    for j in seams:
        start=5 if parent.name!='body' else 2
        stop=len(rows)-7 if parent.name!='body' else len(rows)-2
        cord('Recessed welt',[rail(i,j,0) for i in range(start,stop)],3.2,hem,5)
        cord('Turned seam',[rail(i,j,5) for i in range(start,stop)],2.4,linen,4)
        for offset in [-4.5,7]:
            vs=[];fs=[]
            for i in range(start,stop-1):
                a=rail(i,j,offset);b=rail(i+1,j,offset)
                d=Vector((a.y,-a.x,0)).normalized()*1.35
                dd=Vector((a.x,a.y,0)).normalized()*1.6
                p=a.lerp(b,.1)+dd;q=a.lerp(b,.71)+dd
                k=len(vs);vs.extend([p-d,p+d,q+d,q-d])
                fs.append((k,k+1,k+2,k+3))
            part('Lock stitch',vs,fs,bone)
    if parent.name=='leg':
        for i in [31,32,87]:
            path=[rail(i,j,0) for j in range(n)]
            cord('Joined panel',path+[path[0]],2.2,hem,5)
slot('sleeve',(26,282,1395),True)
fabric('Bias cut sleeve',[(101,23,21,0),(80,68,65,0),(42,101,97,0),(0,111,107,0),(-59,107,98,0),(-148,94,86,6),(-230,82,77,4),(-291,74,70,-5),(-340,90,86,-5),(-396,86,83,0),(-456,74,70,0),(-534,64,60,0),(-550,61,60,0)],
    [(15,11,12,1,6),(-69,15,18,0,7),(-115,10,19,1,6),(-167,11,25,2,9),(-206,14,21,.7,11),(-251,13,22,.45,13),(-285,12,26,2,11),(-317,13,15,1,13),(-368,15,34,1,10),(-410,12,16,2,12),(-444,11,10,3,8)],24,82)
slot('leg',(0,135,925),True)
fabric('Articulated pressure trouser',[(84,84,84,-7),(27,119,111,-6),(-104,132,125,6),(-185,119,115,9),(-298,105,97,8),(-379,89,86,6),(-427,90,88,0),(-501,104,92,-5),(-594,112,101,-14),(-692,87,86,-6),(-728,91,86,-2),(-747,76,72,-1),(-775,62,59,0),(-846,60,55,0)],
    [(-47,17,31,1,6),(-112,14,25,1,8),(-193,18,37,.5,8),(-240,14,25,2,11),(-290,18,24,1,12),(-338,17,19,2,12),(-378,16,28,3,12),(-427,11,22,0,9),(-477,16,20,.4,13),(-528,15,28,1,14),(-583,20,31,2,13),(-643,16,18,2,15),(-697,17,29,1,13),(-727,10,10,3,7)],24,104)
slot('body')
fabric('Quilted torso',[(1531,119,158,16),(1495,159,228,16),(1440,189,267,20),(1364,209,275,19),(1286,198,256,18),(1175,165,206,14),(1100,148,194,12),(993,151,193,7),(934,166,214,0),(878,145,213,-7),(842,113,155,-10),(815,65,76,-7)],
    [(1466,17,16,1,6),(1389,17,28,2,8),(1305,18,16,0,6),(1206,21,15,1,9),(1143,13,21,1,10),(1094,15,26,2,9),(1047,16,25,1,9),(899,21,7,2,8),(853,10,34,1,6)],32,56)

slot('reader')
for z,r,h,m in [(1491,157,24,strap),(1511,162,11,metal),(1521,151,14,seal),(1534,142,10,brass),(1541,137,7,graphite)]:
    disk((21,0,z),(0,0,1),r,h,m,30)
box('Survey unit gasket',(204,0,1328),(76,302,185),seal,28)
box('Fluted ceramic case',(239,0,1329),(50,282,163),chalk,18)
box('Inset bezel',(268,-55,1333),(16,136,97),graphite,7)
box('Black glass',(277,-55,1333),(8,119,80),seal,3)
for j,w in enumerate([90,48,70,41]):
    box('Telemetry',(282,-107+w/2,1355-13*j),(3,w,4),cyan if j!=1 else brass,1)
for i in range(4):box('Toggle',(269,-93+22*i,1273),(9,12,7),rust if i==0 else metal,1)
for x,r,h,m in [(257,61,17,graphite),(273,55,8,brass),(280,49,9,rust),(289,43,6,metal),(295,37,7,seal),(302,31,8,glass),(310,13,2,cyan)]:
    disk((x,69,1332),(1,0,0),r,h,m,24)
for s in [-1,1]:
    for z in [1271,1388]:disk((262,119*s,z),(1,0,0),5,5,graphite,8)
    box('Keeper',(214,93*s,1412),(34,35,23),graphite,3)
    box('Retainer',(231,93*s,1412),(4,24,10),metal,1)
    for j in range(4):box('Side vent',(228,148*s,1294+j*17),(21,7,7),metal,1)

slot('harness')
for s in [-1,1]:
    path=[(-205,123,1366),(-148,163,1471),(-73,177,1526),(12,185,1541),(88,188,1521),(137,188,1495),(177,181,1460),(197,171,1401),(213,152,1343),(197,143,1260),(175,128,1192),(133,176,1147),(31,206,1129),(-107,185,1146),(-191,118,1205)]
    def rail(offset):return [(x-.45*offset,s*(y+offset),z) for x,y,z in path]
    loft('Shoulder load tape',[rail(-29),rail(29)],strap,False)
    for off in [-27,27]:cord('Welt',rail(off),4,seal)
    for off in [-20,20]:cord('Top stitching',rail(off),1.4,hem,4)
    for x,y,z in [(198,174,1422),(187,132,1208)]:
        box('Strap slider',(x,s*y,z),(27,72,41),graphite,5,-s*.41)
        box('Slider return',(x+13,s*(y-6),z),(6,51,20),seal,2,-s*.41)
        box('Buckle pin',(x+17,s*(y-7),z),(6,44,5),brass,1,-s*.41)
    hose=[(220,98*s,1259),(221,100*s,1214),(211,113*s,1179),(173,157*s,1148),
          (112,207*s,1118),(29,228*s,1117),(-74,207*s,1125),(-182,161*s,1176)]
    cord('Air return',hose,16,seal,9)
    for a,b in zip(hose,hose[1:]):
        a,b=Vector(a),Vector(b)
        n=max(1,round((a-b).length/11))
        for i in range(n):disk(a.lerp(b,i/n),b-a,18.5,4,graphite,9)
    for z in [1278,1376]:
        disk((263,s*124,z),(1,0,0),8,5,seal,9)
        disk((268,s*124,z),(1,0,0),4.5,2,metal,7)
    for j in range(6):disk((221,s*100,1206+j*7),(0,0,1),18,3,brass if j==4 else graphite,10)
    cord('Zip piping',[(181,s*10,983),(185,s*10,1084),(197,s*10,1167),(216,s*10,1252)],4,hem)
    cord('Side seam',[(112,s*159,1060),(118,s*177,1120),(109,s*204,1261)],3,hem)

slot('pack')
box('Soft frame',(-176,0,1261),(110,365,498),strap,21)
for s in [-1,1]:
    x,y=-253,s*105
    rings('Composite bottle',[(1013,35,35,x,y),(1026,70,70,x,y),(1076,87,87,x,y),(1461,87,87,x,y),(1502,82,82,x,y),(1531,62,62,x,y),(1543,39,39,x,y)],chalk,20)
    for z,r,h,m in [(1060,89,36,graphite),(1101,89,13,rust),(1189,90,28,strap),(1430,91,28,graphite),(1461,89,19,rust),(1538,37,22,graphite),(1557,28,17,brass)]:
        disk((x,y,z),(0,0,1),r,h,m,18)
    box('Bottle rail',(-337,y,1323),(16,28,317),graphite,4)
    for z in [1198,1445]:box('Rail lock',(-350,y,z),(18,52,30),metal,5)
    cord('Line to manifold',[(x,y,1566),(-243,y*.59,1587),(-239,0,1583),(-239,0,1457)],10,seal)
    cord('Return hose',[(x,y,1041),(-229,y,999),(-202,s*166,977),(-115,s*216,1011),(-93,s*206,1080)],16,seal)
box('Back spine',(-320,0,1291),(66,94,283),graphite,9)
for i in range(8):box('Filter groove',(-354,0,1198+17*i),(9,64,6),seal)
box('Life light',(-355,0,1390),(6,60,8),cyan,2)

slot('belt',(0,0,52))
rings('Utility belt',[(914,173,232,0,0),(924,183,244,0,0),(996,183,244,0,0),(1006,172,232,0,0)],strap)
for z in [921,993]:disk((0,0,z),(0,0,1),170,6,seal,20)
for s in [-1,1]:
    for a in [.50,.96,1.46,2,2.45,2.92]:
        box('Webbing loop',(181*cos(a),s*241*sin(a),965),(19,29,92),graphite,4,s*a)
    box('Utility pouch',(78,226*s,942),(120,113,143),strap,13,s*1.06)
    box('Flap',(104,268*s,963),(29,123,63),graphite,8,s*1.06)
    box('Catch',(112,282*s,948),(18,31,41),brass,4,s*1.06)
    box('Slide',(169,s*99,964),(28,34,81),metal,5,s*.38)
    box('Slide insert',(183,s*105,964),(9,18,49),strap,3,s*.38)
box('Belt clasp',(188,0,962),(34,132,88),graphite,7)
box('Clasp face',(207,0,962),(14,97,64),metal,6)
box('Clasp return',(216,5,962),(8,69,49),strap,3)
for s in [-1,1]:
    for k in [-1,1]:disk((218,37*s,962+k*22),(1,0,0),5,5,brass,8)
    box('Flap strap',(116,278*s,939),(17,21,92),leather,3,1.06*s)
    box('Release tab',(123,291*s,943),(12,30,24),rust,2,1.06*s)
    box('Keeper face',(128,296*s,945),(6,16,9),seal,1,1.06*s)
    for j in range(7):box('Belt tape',(189,106*s,931+j*10),(3,16,3),hem,1,s*.38)
box('Buckle tang',(221,0,964),(6,17,24),brass,2)
box('Latch',(219,51,961),(7,9,45),brass,2)

slot('patch',(26,282,1395),True)
def badge(u,v,r):
    a=.42+u*.65
    return (r*sin(a),r*cos(a),v+7*u)
for r,width,h,m in [(109,1.15,61,strap),(115,1.06,54,rust)]:
    loft('Expedition badge',[[badge(width*j/6,z,r) for j in range(-6,7)] for z in [-h-14,h-14]],m,False)
for i in [-1,0,1]:cord('Flight insignia',[badge(i*.33-.10,-42,118),badge(i*.33+.10,13,118)],5,bone)
disk((0,0,-197),(0,0,1),97,21,strap,18)
box('Sleeve clasp',(45,88,-188),(38,19,33),brass,4,-.46)
box('Lock',(45,97,-188),(23,8,20),seal,2,-.46)
slot('wrist',(26,282,1100),True)
for z,r,h,m in [(-233,69,35,seal),(-214,75,9,metal),(-199,78,18,rust),(-181,79,12,strap),(-167,80,7,hem)]:
    disk((0,0,z),(0,0,1),r,h,m,18)
slot('pocket',(0,135,925))
for side in [-1,1]:
    cord('Suspender selvedge',[(136,side*21+40,84),(139,side*21+44,0),(144,side*21+43,-73),(150,side*21+45,-115)],3,hem)
box('Load strap',(131,42,37),(13,49,124),strap,2,.27)
for z in [14,48,82]:box('Belt keeper',(141,45,z),(13,52,9),graphite,2,.27)
for z in [-34,-78,-115]:
    box('Retainer',(132,44,z),(16,44,51),strap,2,.3)
box('Ladder slide',(144,48,-77),(14,58,16),metal,2,.3)
box('Thigh bag',(107,66,-182),(48,174,165),hem,14,.59)
box('Sewn panel',(128,79,-183),(27,159,145),linen,9,.59)
box('Fold-over flap',(136,88,-133),(22,176,55),linen,7,.59)
box('Patch',(147,96,-134),(6,50,15),leather,2,.59)
for i in [-1,1]:
    disk((143-31*i,94+49*i,-140),(.83,.55,0),6,6,graphite,8)
    cord('Pocket welt',[(119-40*i,79+61*i,-119),(121-40*i,82+61*i,-168),(116-40*i,79+61*i,-241)],3,hem)
for z in [-244,-232]:
    cord('French seam',[(150,18,z),(123,83,z-2),(72,137,z)],2.2,hem)
cord('Zip edge',[(158,14,-114),(141,91,-111),(71,155,-116)],3.1,hem)
for i in range(13):
    y=10+i*10
    box('Flap stitch',(183-.65*y,y,-153),(2,6,2),bone,0,.59)
for i in [-1,1]:
    for j in range(9):
        y=89+i*60
        box('Side stitch',(176-.65*y,y,-174-8*j),(2,3,5),bone,0,.59)
    cord('Tuck',[(170-i*11,40+i*14,-164),(158-i*14,56+i*23,-204),(162-i*9,50+i*15,-244)],3,hem,6)
slot('fieldBand',(0,-135,925))
parent.scale.y=-1
box('Load strap',(128,42,-12),(14,46,202),strap,3,.27)
for z in [-67,-8,66]:box('Belt keeper',(139,45,z),(10,49,13),graphite,2,.27)
rings('Thigh band',[(-199,130,123,8,0),(-188,133,125,8,0),(-112,138,128,8,0),(-105,136,124,8,0)],linen,24)
for z in [-194,-113]:
    cord('Gaiter hem',[(8+136*cos(a*pi/16),126*sin(a*pi/16),z) for a in range(33)],3,hem)
box('Signal tape',(120,64,-150),(20,123,46),rust,4,.49)
for s in [-1,1]:disk((129-s*21,70+s*39,-151),(.88,.47,0),5,6,metal,8)
# Interpolate the cross-sections of a boot last and the curved glove fingers.
# Coordinates are in mm in each animated slot.
def fair(points,steps=3):
    result=[]
    for i in range(len(points)-1):
        a,b,c,d=[points[min(len(points)-1,max(0,k))] for k in [i-1,i,i+1,i+2]]
        for j in range(steps):
            t=j/steps
            result.append(tuple(q+.5*t*(r-p+t*(2*p-5*q+4*r-s+t*(3*(q-r)+s-p))) for p,q,r,s in zip(a,b,c,d)))
    return result+[points[-1]]

slot('knee',(0,135,502),True)
def cap(name,offset,scale,mat):
    profile=[(-96,42,92),(-89,67,107),(-62,86,119),(-14,91,126),
             (52,85,128),(83,68,116),(93,44,99)]
    rows=[]
    for z,w,x in profile:
        row=[]
        for j in range(13):
            t=(j-6)/6
            row.append((x+offset-w*.54*t*t,w*t*scale,(z-10*t*t)*scale))
        rows.append(row)
    loft(name,rows,mat,False)
    edge=rows[0]+[row[-1] for row in rows[1:]]+list(reversed(rows[-1][:-1]))+[row[0] for row in rows[-2:0:-1]]
    loft('Return edge',[edge,[(x-22,y,z) for x,y,z in edge]],mat)
    cord('Piping',edge+[edge[0]],3.4,seal,5)
cap('Knee padding',-12,1.06,strap)
cap('Patella shell',4,.88,graphite)
cord('Wear strip',[(111,-52,-45),(125,-22,-42),(126,22,-42),(111,52,-45)],5,rust)
for s in [-1,1]:
    for z in [-32,39]:disk((96,60*s,z),(1,.4*s,0),5,10,metal,7)
    cord('Bound edge',[(57,91*s,64),(72,94*s,38),(71,94*s,-41),(52,86*s,-77)],6,hem)
    box('Strap tab',(44,91*s,0),(42,15,62),strap,5)
    for z in [-45,36]:
        cord('Cinch',fair([(57,88*s,z),(13,102*s,z),(-36,96*s,z),(-81,69*s,z),(-105,0,z)],2),9,strap)

slot('boot',(0,135,116),True)
upperHide=pigment('Graphite nubuck',[65,59,55],8.8)
trimHide=pigment('Saddle edge',[119,85,60],8.8)
burnish=pigment('Worn toe',[78,77,76],8.7)
def signed(x,power):
    return math.copysign(abs(x)**power,x)
# x, half-width, dorsal height, rise at toe and arch
last=fair([(-94,4,-42,3),(-90,34,7,2),(-75,63,72,0),(-45,77,98,0),
    (-7,79,101,1),(28,73,83,4),(57,70,67,6),(84,73,48,4),
    (110,82,27,1),(143,89,12,0),(170,88,6,1),(194,78,-1,5),
    (213,53,-13,11),(223,27,-32,16),(226,4,-50,18)],3)
def vamp(row,t):
    x,w,h,lift=row
    a=t*pi/2
    # Raised inside arch, round crown, gently asymmetric big-toe side.
    heel=max(0,min(1,(x-90)/135))
    y=w*signed(sin(a),.87)-heel*9
    z=-69+lift+(h+69-lift)*max(0,cos(a))**.86
    z-=4*sin(2.2*t)*exp(-((x-98)/44)**2)
    return x,y,z
shell=[[vamp(row,j/10) for j in range(-10,11)] for row in last]
loft('One piece vamp',shell,upperHide,False)
outline=([row[-1] for row in shell]+[row[0] for row in shell[::-1]])
def welt(z,growth):
    return [(x+(x-50)*growth*.0065,y+growth*math.copysign(1,y),h+z) for x,y,h in outline]
sole=[welt(z,growth) for z,growth in [(-43,0),(-39,3),(-25,5),(-17,6),(-11,5),(-7,4),(-1,3),(5,1),(8,-1)]]
for a,b,m in [(0,3,seal),(3,5,upperHide),(5,6,trimHide),(6,8,seal)]:
    loft('Rounded rubber welt',sole[a:b+1],m)
part('Flexible outsole',sole[0],[list(range(len(outline)))],seal)
cord('Rand stitching',sole[6]+[sole[6][0]],1.7,hem,5)
for i in [4,7,10,21,24,27,30,33,36,38]:
    x,w,h,lift=last[i]
    for side in [-1,1]:
        cord('Curved outsole grip',[(x-4,side*8,lift-108),(x,side*w*.69,lift-108),
            (x+3,side*(w+2),lift-105),(x+2,side*(w+4),lift-93)],[6,8,7,4],seal,8,True)
# A separate padded cap curving down into the welt. The seam sweeps back
# around the widest part of the foot instead of cutting straight across it.
rows=[]
for j in range(12):
    line=[]
    for k in range(-10,11):
        t=k/10
        u=27.6-5*t*t
        p=u+(len(last)-1-u)*j/11
        i=min(len(last)-2,int(p))
        row=[a+(p-i)*(b-a) for a,b in zip(last[i],last[i+1])]
        x,y,z=vamp(row,t)
        line.append((x+2*j/11,y+3*t,z+4*(1-t*t)))
    rows.append(line)
loft('Moulded climbing toe',rows,burnish,False)
cord('Toecap piping',rows[0],3.3,seal,7)
cord('Rolled leading seam',rows[1],1.8,trimHide,5)
# Soft ankle, a tapered tongue and padded collar over the boot last.
rings('Ankle gusset',[(-47,81,74,-4,0),(-12,82,77,-3,0),(19,86,78,-1,0),
    (46,80,76,0,0),(77,83,81,0,0),(108,80,79,0,0)],upperHide,28)
for i,(z,r,t,m) in enumerate([(63,81,7,seal),(77,83,9,trimHide),(95,82,10,leather),(108,80,6,hem)]):
    path=[(r*cos(a*pi/16),r*.98*sin(a*pi/16),z-8*cos(a*pi/16)+2*sin(a*pi/8)) for a in range(33)]
    cord('Padded boot collar',path,t,m,8)
tongue=fair([(74,92),(80,71),(90,55),(100,40),(113,29),(127,22),(139,18)],2)
loft('Padded tongue',[[(x+9-11*(j/5)**2,j*8,z+5-6*(j/5)**2) for j in range(-5,6)] for x,z in tongue],leather,False)
for s in [-1,1]:
    cord('Lace facing',[(x,s*40,z+1) for x,z in tongue],6,upperHide,7)
    cord('Quarter seam',fair([(-70,s*44,60),(-45,s*69,38),(-26,s*79,0),(0,s*79,-26),
        (46,s*69,-42),(89,s*73,-46),(126,s*83,-41)]),3,trimHide,6)
    disk((-21,74*s,16),(0,s,0),27,8,seal,18)
    disk((-21,82*s,16),(0,s,0),20,4,trimHide,16)
    disk((-21,86*s,16),(0,s,0),10,3,graphite,14)
    for j in range(0,12,2):
        x,z=tongue[j];u,v=tongue[j+2]
        disk((x,s*40,z),(.75,s*.32,.66),7,9,brass,10)
        cord('Braided lace',fair([(x+6,s*42,z+7),(x+12,s*25,z+8),
            ((x+u)/2+12,0,(z+v)/2+10+s*2),(u+9,-s*25,v+9),(u+5,-s*40,v+5)],2),3.6,hem,6)

# Sculpt the hand in the existing grip coordinates. +X points to index,
# +Y to the back of the glove, -Z to fingertips. Two interchangeable
# hand poses share a wrist and knuckle line.
gloveHide=pigment('Charcoal glove',[43,40,40],8.8)
fingerPad=pigment('Grain leather',[80,68,56],8.8)
def pad(name,centre,radii,mat,n=12):
    x,y,z=centre
    rx,ry,rz=radii
    rings(name,[(z+rz*sin(t),rx*cos(t),ry*cos(t),x,y)
                for t in [-1.48,-1.08,-.61,0,.61,1.08,1.48]],mat,n)
def digit(coords,thumb=False):
    # Continuous palm-side contour, separate pads on the back of the knuckles.
    rows=[];pads=[];welt=[]
    coords=fair(coords,2)
    lateral=Vector((1,0,0))
    for j,(x,y,z,r) in enumerate(coords):
        axis=(Vector(coords[min(len(coords)-1,j+1)][:3])-Vector(coords[max(0,j-1)][:3])).normalized()
        if not j and thumb:lateral=Vector((0,1,0))
        dorsal=lateral.cross(axis).normalized()
        lateral=axis.cross(dorsal).normalized()
        loc=Vector((x,y,z))
        def point(a,amt):return loc+amt*(cos(a)*dorsal+sin(a)*lateral*.93)
        rows.append([point(i*pi/6,r) for i in range(12)])
        pads.append([point(i*.30,r+1.55) for i in range(-4,5)])
        welt.append(point(-1.32,r+.45))
    loft('Thumb' if thumb else 'Finger',rows,gloveHide,True,True)
    loft('Finger saddle',pads[2:7],linen if thumb else fingerPad,False)
    loft('Flex pad',pads[8:12],leather,False)
    cord('Finger welt',welt[2:-3],.82,hem,4)
def glove(closed):
    slot('grip' if closed else 'glove',(24,343,757),True)
    if closed:parent['alternate']=True
    # Broader metacarpals taper into a narrow wrist. Offset the thenar pad.
    rings('Glove palm',fair([(-23,30,14,5,13),(-13,47,21,4,10),(5,55,26,3,10),
        (23,54,27,2,10),(43,49,26,1,9),(62,44,28,0,8),(78,46,32,0,6)],2),gloveHide,22)
    pad('Thumb root',(33,-4,22),(26,23,32),fingerPad)
    pad('Heel cushion',(-20,-6,22),(22,17,36),gloveHide)
    for i,(x,l,r) in enumerate([(42,.98,14.4),(15,1.06,15),(-12,.98,14),(-36,.81,12.8)]):
        base=7 if i==3 else 1
        pad('Soft knuckle',(x,28,base+1),(r*1.04,8,r*.78),hem)
        if closed:
            points=[(11,14,1.08),(16,1,1),(14,-17,1),(8,-32,.97),(-2,-44,1),
                    (-19,-52,.9),(-35,-51,.9),(-51,-42,.83),(-63,-24,.68),(-65,-17,.2)]
        else:
            points=[(12,14,1.1),(16,1,1),(14,-15,1),(12,-30,.93),(9,-40,1),
                    (3,-54,.91),(-6,-67,.90),(-16,-76,.85),(-28,-81,.71),(-35,-82,.23)]
        curve=[]
        for j,(y,z,t) in enumerate(points):
            q=j/9
            bend=0 if closed else i*5*q*q
            curve.append((x+(1.6-i)*q*3,y*l-bend,z*l+base+bend*.72,r*t))
        digit(curve)
    if closed:
        digit([(27,7,29,21),(43,5,35,21),(54,-4,43,18),(64,-18,43,17),
            (68,-35,37,16),(67,-48,25,16),(60,-56,13,15),(54,-59,6,10),(50,-60,3,4)],True)
    else:
        digit([(26,8,32,21),(41,0,36,21),(52,-11,33,19),(60,-21,27,17),
            (65,-30,18,16),(69,-38,3,15),(70,-45,-8,14),(68,-49,-15,10),(66,-51,-19,4)],True)
    # Back of hand has a gently curved leather reinforcement with edge binding.
    back=[]
    for z,w,depth in [(11,38,2),(19,47,7),(36,43,6),(51,35,1)]:
        back.append([(w*j/6,37+depth-13*(j/6)**2,z+3*(j/6)**2) for j in range(-6,7)])
    loft('Backhand reinforcement',back,fingerPad,False)
    for row in [back[0],back[-1]]:cord('Glove binding',row,1.6,hem,5)
    for j in [-1,0,1]:
        cord('Tendon pad',[(j*24,40-4*abs(j),18),(j*22,43-4*abs(j),28),(j*17,40-4*abs(j),40)],2.6,gloveHide,6)
    rings('Short wrist closure',[(47,47,32,0,8),(53,49,34,0,8),(66,49,35,0,7),(71,46,32,0,6)],strap,20)
glove(False)
glove(True)

# Mirrored linked instances make the bind posture visible in Blender.
for base in anchors:
    if not base['paired']:continue
    copy=base.copy()
    del copy['slot']
    copy.name=base.name+' mirror'
    base.users_collection[0].objects.link(copy)
    copy.location.y*=-1
    copy.scale.y=-1
    for obj in list(base.children):
        other=obj.copy()
        obj.users_collection[0].objects.link(other)
        other.parent=copy
# Keep the alternate fingers editable without overlapping the default hand.
for obj in bpy.data.collections['grip'].objects:
    if obj.type=='MESH':obj.hide_set(True)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.shading.color_type='MATERIAL'
            space.shading.show_cavity=True
            space.overlay.show_overlays=False
            space.region_3d.view_location=(0,0,.95)
            space.region_3d.view_distance=2.85
            space.region_3d.view_rotation=Vector((-4,-2,-.4)).to_track_quat('-Z','Y')
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'slo-eva.blend'),compress=True)
exec((root/'tools/export_slo_eva.py').read_text('utf8'))
