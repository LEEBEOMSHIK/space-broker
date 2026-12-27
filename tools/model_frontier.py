"""Blender 5.2 -b --factory-startup -P tools/model_frontier.py
Build the Naru field manufacturing kit. Each mesh is in metres around its in-game
pivot. Object transforms only arrange the editable catalogue for inspection.
"""
import bpy, runpy
from math import sin,cos,pi,tau
from mathutils import Vector
from pathlib import Path
from contextlib import contextmanager
root=Path(__file__).resolve().parents[1]/'assets'/'frontier'
root.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
palette=[]
def finish(name,hexcode,mat=15.1,metal=.28,rough=.4):
    rgb=list(bytes.fromhex(hexcode))
    linear=[(x/255)**2.2 for x in rgb]
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*linear,1)
    if not m.node_tree:m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*linear,1)
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    if mat==6:
        bs.inputs['Emission Color'].default_value=(*linear,1)
        bs.inputs['Emission Strength'].default_value=1.8
    m['rgb']=rgb;m['surface']=float(mat)
    palette.append(m)
    return len(palette)-1
rubber=finish('Graphite gasket','19222b',15.03,.08,.71)
iron=finish('Blue black steel','344555',15.2,.72)
steel=finish('Satin nickel','95a6aa',15.2,.8,.27)
white=finish('Ceramic frost','dddac5')
gold=finish('Burnished brass','c48a4f',15.2,.75,.29)
rust=finish('Rescue orange','cf5628')
teal=finish('Ocean enamel','21626b')
sea=finish('Verdigris edges','529494')
glass=finish('Smoked glass','113344',13.2,.56,.16)
light=finish('Ion light','67f3ef',6,0)
warm=finish('Work light','ffe2a2',6,0)
red=finish('Standby','ff6229',6,0)
clay=finish('Fired clay','b4704e',12,.1,.75)
cloth=finish('Canvas lining','cab38c',13.8,0,.84)
V=[];F=[];M=[];angle=0;count=0
def face(ids,m):
    F.append(ids);M.append(m)
def vertex(x,y,z):
    V.append((x*cos(angle)-y*sin(angle),x*sin(angle)+y*cos(angle),z))
    return len(V)-1
@contextmanager
def yaw(t):
    global angle
    old=angle;angle+=t
    try:yield
    finally:angle=old
def skin(a,b,m):
    for i in range(len(a)):
        face((a[i-1],a[i],b[i],b[i-1]),m)
def box(x,y,z,w,d,h,m,c=0):
    # Local Z is the bottom of the panel. Clip all four corners along its length.
    a=w/2;b=d/2;c=min(c,a*.89,b*.89)
    rim=[(-a,-b),(a,-b),(a,b),(-a,b)] if not c else [(-a+c,-b),(a-c,-b),(a,-b+c),(a,b-c),(a-c,b),(-a+c,b),(-a,b-c),(-a,-b+c)]
    lo,hi=([vertex(x+i,y+j,k) for i,j in rim] for k in [z,z+h])
    skin(lo,hi,m);face(lo[::-1],m);face(hi,m)
def spin(x,y,path,m,n=24,closed=False):
    rings=[[vertex(x+r*cos(tau*i/n),y+r*sin(tau*i/n),z) for i in range(n)] for z,r in path]
    for a,b in zip(rings,rings[1:]):skin(a,b,m)
    if closed:skin(rings[-1],rings[0],m)
    else:face(rings[0][::-1],m);face(rings[-1],m)
def disk(z,r,h,m,n=24,x=0,y=0):
    spin(x,y,[(z,r),(z+h,r)],m,n)
def hoop(z,r,h,m,n=24,wall=.035):
    spin(0,0,[(z,r),(z+h,r),(z+h,r-wall),(z,r-wall)],m,n,True)
def tube(a,b,r,m,n=8):
    axis=(Vector(b)-Vector(a)).normalized()
    u=axis.orthogonal().normalized()*r;v=axis.cross(u)
    lo,hi=([vertex(*(Vector(p)+u*cos(tau*i/n)+v*sin(tau*i/n))) for i in range(n)] for p in (a,b))
    skin(lo,hi,m);face(lo[::-1],m);face(hi,m)
def pipe(path,r,m,n=8):
    for a,b in zip(path,path[1:]):tube(a,b,r,m,n)
def bolt(x,y,z,r=.024):
    tube((x-.006,y,z),(x+.012,y,z),r,steel,6)
def sweep(r,depth,z,h,arc,m,n=5,cut=0):
    # Rolled wrap panels with clipped ends, matching the pressure vessel.
    rows=[]
    for k,span in ([(z,arc-cut/r),(z+cut,arc),(z+h-cut,arc),(z+h,arc-cut/r)] if cut else [(z,arc),(z+h,arc)]):
        rows.append([vertex(r0*cos(s),r0*sin(s),k) for r0,seq in [(r,range(n+1)),(r-depth,range(n,-1,-1))] for i in seq for s in [(i/n-.5)*span]])
    for a,b in zip(rows,rows[1:]):skin(a,b,m)
    for q in (rows[0],rows[-1]):
        for i in range(n):
            poly=[q[i],q[i+1],q[-2-i],q[-1-i]]
            face(poly if q is rows[-1] else poly[::-1],m)
def end(name,bevel=0,envelope=None):
    global count
    # Trim only protruding hardware, keeping the pivot and pipe heights fixed.
    if envelope:
        for i,(x,y,z) in enumerate(V):
            r=(x*x+y*y)**.5
            if r>envelope:V[i]=(x*envelope/r,y*envelope/r,z)
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(V,[],F);mesh.update()
    for m in palette:mesh.materials.append(m)
    mesh.polygons.foreach_set('material_index',M)
    ob=bpy.data.objects.new(name,mesh)
    ob['slot']=name
    bpy.context.collection.objects.link(ob)
    ob.location=((count%5)*6,-(count//5)*6,0)
    if bevel:
        mod=ob.modifiers.new('Machined edges','BEVEL');mod.width=bevel;mod.segments=1;mod.angle_limit=.7
        mod.use_clamp_overlap=True;mod.harden_normals=True
        ob.modifiers.new('Weighted faces','WEIGHTED_NORMAL')
    print(name,len(F))
    V.clear();F.clear();M.clear();count+=1
def gauge(x,y,z,r):
    for i,(k,m) in enumerate([(1,iron),(.91,steel),(.78,glass)]):
        tube((x+i*.017,y,z),(x+(i+1)*.017,y,z),r*k,m,20)
    for j in range(9):
        a=j*pi/6-pi/6
        tube((x+.054,y+r*.53*cos(a),z+r*.53*sin(a)),(x+.054,y+r*.7*cos(a),z+r*.7*sin(a)),r*.037,red if j==0 else warm,5)
    tube((x+.06,y,z),(x+.06,y+r*.27,z+r*.44),r*.062,light,6)
def screen(x,y,z,w,h,on=True):
    box(x,y,z,.044,w,h,iron,.01)
    box(x+.024,y,z+.02,.012,w-.036,h-.04,glass)
    for i in range(4):
        span=w*[.61,.28,.39,.48][i]
        box(x+.032,y-w*.34+span*.5,z+h*(.18+.19*i),.008,span,.045*h,(warm if i==0 else light) if on else steel)
# Twin intakes. Equipment mounts leave the 1.16 m rotating water line clear.
def pump(r,active,high):
    spin(0,0,[(-.56,r*.85),(.035,r),(.14,r),(.23,r*.78),(.94,r*.77),(1.025,r*.82),(1.24,r*.76),(1.3,r*.65)],iron,32)
    disk(.08,r*1.01,.038,steel,32)
    disk(.21,r*.89,.042,rubber)
    for i in range(8):
        with yaw(i*tau/8):
            sweep(r*.94,.096,.265,.62,.736,white if i%4 else teal,4,.046)
            sweep(r*.946,.009,.745,.052,.68,rust if i%4 else sea)
            for j in (-1,1):bolt(r*.929,.128*r*j,.329,.016)
            if i%2:
                for j in range(4):box(r*.942,0,.427+j*.054,.018,.32*r,.024,iron)
            else:
                gauge(r*.94-.016,0,.56,min(.163,r*.205))
            box(.84*r,0,.045,.29*r,.145,.18,rubber,.029)
            disk(.227,.043,.022,gold,6,.86*r,0)
    for z,w,m in [(.89,.883,rubber),(.926,.875,gold),(.998,.84,iron),(1.088,.80,steel),(1.203,.804,iron),(1.246,.81,gold)]:
        disk(z,r*w,.052,m,32)
    for i in range(4):
        with yaw(i*pi/2):
            sweep(.85*r,.045,1.048,.036,1.25,light if active else red,7)
    if not high:return
    spin(0,0,[(1.29,.41),(1.97,.41),(2.12,.31),(2.26,.27)],rubber,32)
    for i in range(6):
        with yaw(i*pi/3):
            disk(1.31,.115,.67,teal,12,.464)
            for z in [1.33,1.86]:disk(z,.124,.071,steel,12,.464)
            for z in [1.45,1.68]:disk(z,.118,.035,light,12,.464)
            pipe([(.34,0,2.16),(.538,0,2.16),(.642,0,2.02),(.642,0,1.4),(.55,0,1.3)],.041,gold)
            with yaw(.5236):
                sweep(.634,.052,1.37,.608,.422,white,4,.049)
                sweep(.64,.014,1.49,.14,.422,rust,4)
    spin(0,0,[(1.979,.56),(2.05,.61),(2.13,.58),(2.29,.301),(2.31,.25)],teal,32)
    disk(2.061,.612,.033,steel,32);disk(2.31,.25,.06,iron)
    disk(2.37,.18,.043,light)
pump(.738,True,True);end('intake')
for active in (False,True):
    pump(.504,active,False)
    end('westOn' if active else 'westOff')
# Rising cylinder assembly, independently animated at its original socket.
disk(-.83,.257,.88,iron)
for i in range(3):
    with yaw(i*tau/3):
        disk(-.76,.14,.8,glass,16,.204)
        for h in (-.744,-.147):disk(h,.152,.116,steel,16,.204)
        for j in range(6):disk(-.585+j*.068,.143,.037,light,16,.204)
        pipe([(.31,0,-.73),(.374,0,-.68),(.374,0,-.072),(.30,0,0)],.019,gold)
spin(0,0,[(-.054,.378),(.015,.411),(.105,.4),(.163,.24),(.18,.23)],teal,32)
disk(.042,.415,.021,light,32);disk(.18,.197,.04,gold)
end('filterHead')
for i,(a,b,r,m) in enumerate([(-1,.97,.8,iron),(-.7,.32,1,steel),(.36,.92,.77,gold),(.81,.99,1.02,rubber)]):
    tube((a,0,0),(b,0,0),r,m,12)
end('tapBarrel')
# Double wall carry can. Radius 0.286 m at the grips, hollow down to the fill floor.
spin(0,0,[(0,.18),(.026,.221),(.09,.247),(.409,.269),(.45,.282),(.464,.273),(.464,.244),(.091,.205)],iron,28)
for z,r,h,m in [(.03,.233,.041,rubber),(.077,.253,.017,gold),(.37,.274,.047,teal),(.422,.278,.017,steel),(.45,.286,.024,gold)]:
    hoop(z,r,h,m,28,.046)
for i in range(10):
    with yaw(i*tau/10):
        sweep(.266,.028,.107,.25,.585,white if i%5 else rust,3,.017)
        box(.269,0,.302,.011,.084,.027,teal)
for s in [-1,1]:
    box(0,s*.268,.213,.14,.029,.133,rubber,.012)
    tube((0,s*.259,.28),(0,s*.284,.28),.05,gold,10)
end('pail')
# Insulated modular home with overlapping roof tiles, shutters and an airlock.
spin(0,0,[(-1.25,1.53),(.07,1.67),(.24,1.69),(.38,1.57),(1.98,1.56),(2.12,1.42),(2.5,.68)],iron,36)
for z,r,h,m in [(.14,1.707,.06,steel),(.30,1.664,.09,teal),(.923,1.61,.041,gold),(1.73,1.652,.105,rust),(1.86,1.698,.15,teal),(2.025,1.708,.041,steel)]:
    disk(z,r,h,m,36)
for i in range(12):
    with yaw(i*pi/6):
        if i:
            sweep(1.634,.109,.383,.513,.502,white if i%3 else sea,5,.042)
            sweep(1.633,.113,.986,.714,.501,white,5,.083)
            if i%3:
                for w,h,z,r,m in [(.663,.458,1.107,1.637,iron),(.594,.377,1.15,1.66,steel),(.544,.331,1.171,1.679,glass)]:
                    box(r-.034,0,z,.096,w,h,m,.025)
                box(1.70,0,1.212,.035,.52,.021,warm)
                box(1.714,0,1.17,.035,.029,.331,teal)
                box(1.70,0,1.544,.164,.728,.071,teal,.03)
            else:
                for k in range(5):box(1.65,0,1.12+k*.084,.118,.45,.033,teal)
        with yaw(pi/12):
            pipe([(1.66,0,-.1),(1.668,0,1.81),(1.594,0,2.118),(.632,0,2.566)],.044,steel)
            box(1.66,0,.557,.08,.098,.174,gold,.013)
        for k in range(3):
            a=i*pi/6
            def roofpt(j,row):
                th=(j/5-.5)*.511
                r=[1.734,1.442,1.047,.587][row]
                z=[2.04,2.264,2.474,2.572][row]
                return vertex(r*cos(th),r*sin(th),z)
            for j in range(5):
                face([roofpt(j,k),roofpt(j+1,k),roofpt(j+1,k+1),roofpt(j,k+1)],teal if (i%4==2 or k==2) else white)
disk(2.5,.61,.122,iron);disk(2.619,.443,.041,steel);disk(2.658,.373,.083,teal)
for j in range(3):disk(2.74+j*.065,.245-j*.016,.043,iron)
for w,h,x,m in [(1.17,1.978,1.499,iron),(1.062,1.87,1.56,gold),(.99,1.818,1.592,teal),(.811,1.771,1.615,rubber)]:
    box(x,0,-.033,.198,w,h,m,.064)
for s in [-1,1]:
    box(1.692,s*.196,.1,.077,.38,1.604,white,.03)
    box(1.732,s*.196,1.07,.033,.278,.42,glass)
    box(1.73,s*.195,.58,.023,.354,.091,rust)
    box(1.684,s*.505,1.43,.04,.083,.274,warm)
box(1.635,0,1.976,.442,1.483,.083,teal,.076)
screen(1.69,.47,.817,.196,.324)
end('shelter',envelope=1.767)
# Heater, pressure instrument, and exchangeable membrane drawer.
for z,r,h,m in [(-.34,.331,.46,iron),(.12,.396,.093,teal),(.21,.339,.103,steel),(.308,.318,.614,red),(.94,.371,.084,iron)]:
    disk(z,r,h,m)
for i in range(12):
    with yaw(i*pi/6):
        box(.345,0,.295,.084,.06,.679,iron,.014)
        if i%3==0:box(.357,0,.096,.112,.154,.17,gold,.022)
for j in range(6):hoop(.35+j*.099,.364,.023,gold)
spin(0,0,[(1,.421),(1.06,.416),(1.148,.248),(1.237,.186),(1.398,.162)],teal)
for j in range(3):disk(1.221+j*.072,.204,.03,steel)
disk(1.424,.22,.071,rubber)
end('heat')
spin(0,0,[(-.39,.34),(.18,.416),(.263,.387),(.43,.272),(1.16,.217),(1.21,.116)],teal,16)
for h,r,m in [(.153,.431,steel),(.36,.343,rust),(1.11,.25,gold),(1.26,.132,steel)]:
    disk(h,r,.051,m,16)
for i in range(4):
    with yaw(i*pi/2):
        screen(.269,0,.68,.323,.373)
        pipe([(.34,0,.13),(.404,0,.312),(.33,0,.571),(.228,0,.571)],.033,steel)
disk(1.2,.063,1.16,iron,12)
for j in range(7):disk(1.37+j*.048,.141,.026,white,12)
disk(2.331,.076,.095,warm,12)
end('weather')
disk(-.066,.092,.157,gold,12)
for i in range(3):
    with yaw(i*tau/3):
        tube((0,0,0),(.38,0,.08),.019,gold)
        tube((.338,-.068,.08),(.338,.068,.08),.105,rust,12)
        tube((.338,.068,.08),(.338,.074,.08),.091,iron)
end('anemometer')
box(0,0,-.42,.61,.804,1.572,iron,.044)
for h in [.085,.402,.99,1.132]:
    box(0,0,h,.689,.866,.042,steel,.05)
for s in [-1,1]:
    box(0,s*.408,.132,.53,.048,.843,white,.019)
    box(.307,s*.36,.06,.115,.069,1.064,gold,.014)
    for i in range(7):box(-.073,s*.44,.468+i*.049,.262,.021,.021,iron)
box(.319,0,.154,.06,.66,.202,teal)
box(.363,0,.227,.044,.312,.04,steel)
box(.31,0,.474,.058,.668,.467,rubber)
box(0,0,1.175,.627,.81,.094,teal,.04)
for j in range(5):box(0,-.24+j*.115,1.268,.438,.048,.018,iron)
screen(.352,0,1.023,.439,.119)
end('stock',.006)
box(-.338,0,-.099,.538,.608,.075,iron,.034)
box(-.057,0,-.106,.064,.643,.29,white,.021)
box(-.021,0,-.041,.037,.419,.11,teal)
tube((0,-.185,0),(0,.185,0),.027,gold)
for j in [-1,0,1]:
    x=-.198;y=j*.184
    disk(-.02,.083,.149,steel,12,x,y)
    disk(.115,.067,.045,teal if j else rust,12,x,y)
    disk(.16,.032,.03,light,8,x,y)
end('filterTray')
box(0,0,-.04,.272,.332,.073,iron,.034)
box(0,0,.031,.246,.294,.014,glass,.031)
for j in range(5):box((j-2)*.036,0,.046,.013,.051+j*.034,.006,light)
for s in (-1,1):tube((.11,s*.12,0),(.195,s*.12,0),.017,gold)
end('meter')
def stall():
    box(0,0,-.33,.655,1.738,1.2,iron,.08)
    box(0,0,.87,.817,1.944,.094,gold,.07)
    box(0,0,.943,.799,1.926,.045,teal,.053)
    for i in range(4):
        y=(i-1.5)*.412
        box(.333,y,.122,.041,.388,.645,white if i!=1 else rust)
        for j in range(4):box(.358,y,.213+j*.051,.023,.284,.024,teal)
        box(.358,y,.641,.024,.235,.033,iron)
    for s in [-1,1]:
        box(0,s*.86,.069,.52,.095,.658,teal,.03)
        box(.391,s*.705,.85,.021,.225,.023,warm)
    box(-.02,0,.993,.428,.68,.042,iron,.032)
    box(-.02,0,1.036,.38,.62,.014,glass,.025)
    for j in range(6):box(-.12+j*.04,-.052,1.051,.016,.204+.138*sin(1.67*j),.004,light)
    for y in [-.714,-.531]:
        disk(.99,.081,.167,steel,12,.046,y)
        disk(1.157,.083,.028,gold,12,.046,y)
stall();end('ledger',.007)
for port,tint in [('neve',teal),('tal',rust)]:
    box(0,0,-.18,3.56,3.479,.256,iron,.23)
    for j in range(9):box((j-4)*.358,0,.078,.338,3.21,.024,steel,.01)
    for s in [-1,1]:
        box(-1.25,s*1.45,.1,.244,.247,2.44,iron,.057)
        box(-1.25,s*1.45,.2,.29,.29,.56,tint,.061)
        tube((-1.25,s*1.45,1.63),(-.44,s*1.45,2.57),.06,steel)
        box(-1.1,s*1.455,1.008,.044,.096,.412,warm)
        for j in range(2):
            y=s*(.94+j*.33)
            box(-1.301,y,.09,.363,.313,.52,teal if j else gold,.04)
            box(-1.301,y,.587,.375,.321,.074,iron,.028)
    for i in range(5):
        box(-.295,(i-2)*.687,2.565,3.16,.678,.163,tint if i%2==0 else white,.075)
        box(1.278,(i-2)*.687,2.389,.16,.668,.208,iron,.041)
        box(1.355,(i-2)*.687,2.427,.025,.557,.043,warm)
    for y in [-1.71,1.71]:
        box(-.33,y,2.51,3.12,.089,.27,iron,.033)
    for i in range(7):box(-.688+i*.207,0,2.738,.189,2.28,.043,glass)
    end('roof'+port.title())
# Slo evacuation evidence: a broken antenna relay and a low cryogenic case.
for relay in [True,False]:
    box(0,0,-.381,.86,1.206,1.295,iron,.08)
    for j in (-1,1):
        box(0,j*.587,-.075,.94,.163,1.093,gold,.045)
        box(.449,j*.468,.156,.081,.081,.629,steel)
        for k in range(5):box(-.045,j*.677,.277+k*.075,.484,.033,.028,rubber)
    box(0,0,.899,.976,1.316,.106,rust if relay else white,.074)
    box(.438,0,.202,.073,.845,.542,teal,.02)
    if relay:
        for j in (-1,1):
            disk(.974,.051,1.03+j*.275,steel,10,-.328,.509*j)
            for k in range(4):disk(1.119+k*.094,.074,.038,iron,10,-.328,.509*j)
        box(-.336,0,1.661,.198,1.251,.132,iron,.042)
        for k in range(3):box(-.31,k*.263-.256,1.801,.106,.189,.109,gold)
    else:
        for k in range(6):
            y=(k-2.5)*.184
            tube((-.36,y,1.029),(.36,y,1.029),.081,steel,12)
            for x in [-.289,.24]:tube((x,y,1.029),(x+.041,y,1.029),.089,teal)
    end('relay' if relay else 'vault',.008)
for active in [False,True]:
    screen(.483,0,.249,.751,.443,active)
    for j in [-1,1]:box(.495,j*.537,.29,.014,.036,.412,light if active else iron)
    end('dataLive' if active else 'dataRead')
for i in range(3):
    with yaw(i*tau/3):
        tube((.401,0,-.343),(0,0,.833),.033,steel)
        disk(-.239,.083,.335,iron,8,.36)
disk(-.37,.079,2.712,teal,12)
for j in range(8):disk(.97+j*.135,.095,.055,white if j%2 else rust,12)
for s in [-1,1]:
    tube((0,0,1.78),(0,.436*s,1.78),.043,gold)
    disk(1.44,.109,.434,iron,12,0,s*.427)
    disk(1.53,.111,.22,rust,12,0,s*.427)
disk(2.1,.116,.216,steel);disk(2.31,.192,.138,light);disk(2.448,.227,.045,iron)
end('surveyMast')
# Slo's main reservoir keeps its world-space tap, aligned with the bucket rig.
spin(0,0,[(-1.34,1.32),(.27,1.44),(.43,1.37),(2.77,1.37),(2.99,1.16),(3.23,.51)],teal,36)
for i in range(12):
    with yaw(i*pi/6):
        sweep(1.408,.057,.517,2.136,.486,teal if i%4 else sea,4,.058)
        with yaw(pi/12):pipe([(1.435,0,.24),(1.44,0,2.804),(1.177,0,3.056),(.443,0,3.294)],.041,gold)
        if i%3==1:
            box(1.409,0,.674,.087,.222,1.8,iron,.034)
            for j in range(13):box(1.457,0,.782+j*.121,.01,.124,.076,light if j<9 else rubber)
        if i in (2,5,7,10):
            pipe([(1.239,0,2.851),(1.54,0,2.851),(1.54,0,-.2)],.101,gold)
            for h in [.346,1.66,2.517]:disk(h,.129,.096,steel,10,1.54)
for h in [.25,1.646,2.673]:
    disk(h,1.448,.108,iron,36);disk(h+.064,1.46,.026,gold,36)
for x in [.24,.73]:tube((x,-1.37,-.104),(x,-1.37,3.452),.044,iron)
for j in range(10):tube((.24,-1.37,.218+j*.314),(.73,-1.37,.218+j*.314),.03,steel)
spin(0,0,[(3.204,.54),(3.38,.47),(3.44,.262),(4.463,.193),(4.69,.32)],gold)
for j in range(6):disk(3.61+j*.129,.313-j*.013,.064,iron,16)
disk(4.698,.334,.064,warm,16);disk(4.762,.376,.058,teal)
end('cistern')
# Drone model pair. Flight, damage and wreck transforms stay with the game.
for intact in (True,False):
    box(0,0,-.11,.973,.549,.309,iron,.147)
    box(-.107,0,.167,.593,.496,.073,white,.118)
    box(-.5,0,-.066,.124,.436,.169,rubber,.043)
    for k in range(4):box(-.565,(k-1.5)*.087,-.007,.021,.078,.047,red if intact else iron)
    for j in range(5):box(.049+j*.076,0,.205,.039,.316,.037,rust if intact else iron)
    for s in [-1,1]:
        y=s*.71
        tube((-.299,s*.18,.06),(-.159,s*.518,.006),.065,steel)
        tube((.287,s*.148,.054),(.241,s*.529,.003),.056,gold)
        pipe([(.055,.189*s,.206),(.183,.201*s,.383),(.453,.206*s,.383)],.032,iron)
        spin(.03,y,[(-.157,.28),(-.083,.334),(.054,.347),(.092,.311),(.092,.26),(-.14,.218)],white if intact else iron,24,True)
        spin(.03,y,[(-.11,.321),(-.049,.349),(-.039,.342),(-.11,.303)],rust if intact else rubber,24,True)
        disk(-.139,.078,.125,iron,12,.03,y)
        disk(-.01,.055,.031,light if intact else rubber,12,.03,y)
        for j in range(11 if intact else 7):
            a=j*tau/11
            face([vertex(.03+r*cos(a+b),y+r*sin(a+b),h) for r,b,h in [(.064,0,-.026),(.252,.16,.014),(.252,.49,-.019),(.064,.37,-.049)]],steel)
    end('drone' if intact else 'droneDown',.008)
# Damaged satellite service bay, inside the existing wings and dish sockets.
box(0,0,-.41,2.748,1.273,1.476,iron,.136)
for k in range(5):
    x=(k-2)*.545
    box(x,0,1.028,.528,1.335,.093,white if k!=1 else rust,.05)
    for s in [-1,1]:
        if k==3 and s==1:
            for i in range(6):tube((x-.197+.073*i,.658,.145),(x-.197+.073*i,.658,.874),.027,steel if i%2 else gold)
            continue
        box(x,.657*s,-.064,.518,.144,1.076,white if k!=1 else rust,.047)
        for h in [.13,.877]:box(x,.734*s,h,.31,.034,.031,iron)
        for j in range(4):box(x,.736*s,.374+.059*j,.24,.026,.026,teal)
for s in [-1,1]:
    box(s*1.372,0,-.167,.078,1.206,1.206,steel,.024)
    box(s*1.413,0,.042,.05,.972,.787,rubber)
    for k in range(9):box(s*1.458,0,.09+k*.079,.072,.856,.038,steel if k!=6 else rust)
    for z in [.006,1.017]:tube((-1.417,s*.746,z),(1.417,s*.746,z),.05,steel)
    for x in [-1.371,1.371]:tube((x,s*.73,-.34),(x,s*.73,1.07),.067,iron)
box(-.833,0,1.09,1.043,1.176,.239,steel,.062)
end('satellite')
# Carry props in Slo share pivots with the existing handoff, grip and net poses.
pipe([(.278*cos(pi*i/20),0,.404+.306*sin(pi*i/20)) for i in range(21)],.016,steel)
tube((-.1,0,.708),(.1,0,.708),.034,teal,12)
for s in (-1,1):
    tube((s*.244,0,.409),(s*.294,0,.409),.042,gold,12)
    tube((s*.094,0,.708),(s*.112,0,.708),.036,gold,12)
end('bail')
for i in range(4):
    pipe([(.029*cos(tau*j/20)+i*.021,.163*sin(tau*j/20),-.189+.205*cos(tau*j/20)) for j in range(21)],.013,cloth,5)
for s in [-1,1]:
    box(.04,.163*s,-.203,.126,.056,.109,teal,.018)
    box(.04,.163*s,-.17,.13,.058,.025,gold,.012)
end('lineCoil')
box(0,0,-.134,.39,.481,.264,clay,.052)
box(0,0,-.042,.403,.496,.079,teal,.05)
box(0,0,.114,.38,.473,.029,cloth,.052)
for s in [-1,1]:
    box(.112*s,0,-.142,.023,.506,.295,iron)
    box(.112*s,-.09,.152,.047,.066,.014,gold)
box(0,0,.141,.407,.029,.018,gold)
disk(.149,.058,.014,rust,10)
end('parcel',.004)
tube((-.157,0,0),(.113,0,0),.196,teal,20)
tube((-.174,0,0),(-.156,0,0),.14,gold,20)
for i in range(8):
    def tip(r,s,x):
        a=i*pi/4+s
        return (x,r*cos(a),r*sin(a))
    tube(tip(.137,0,0),tip(1.236,.11,0),.023,steel)
    for j in range(4):
        def vane(k,s):
            t=k/4
            return vertex(*tip(.336+.908*t+s*(.187-.276*t),.1*t+.41*s,.109*s))
        face([vane(j,0),vane(j+1,0),vane(j+1,1),vane(j,1)],(rust if i%2 else sea) if j<3 else white)
    tube(tip(1.241,.1,0),tip(1.153,.51,.109),.022,gold)
end('rotor')
# Loose hand-gathered surface deposits; solid cover keeps its collision geometry.
vein=finish('Chrysocolla','58bcaa',11.25)
shale=finish('Iron schist','785e54',12.24)
for variant in range(2):
    rings=[]
    for h,r in [(-.63,.714),(.093,.906),(.511,.89),(.71,.677),(.777,.69),(.939,.362)]:
        ring=[]
        for i in range(9):
            a=tau*i/9
            size=r*(.92+.115*sin(i*27.2+h+variant))
            ring.append(vertex(size*cos(a)+.137*h,size*sin(a)-.11*h,h+.089*sin(a+variant)))
        if rings:skin(rings[-1],ring,vein if variant and h==.777 else shale)
        rings.append(ring)
    face(rings[0][::-1],shale);face(rings[-1],shale)
    if variant:
        for j in range(4):
            with yaw(j*1.672):
                spin(.432,0,[(.45,.167),(.95+.073*j,.119),(1.035+.073*j,.046)],vein,5)
    end('rawStone' if not variant else 'rawMineral')
def save():
    bpy.context.scene['asset_family']='frontier'
    bpy.context.scene['part_count']=count
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'frontier.blend'),compress=True)
    runpy.run_path(str(Path(__file__).with_name('export_slo_carrier.py')))
if __name__=='__main__':save()
