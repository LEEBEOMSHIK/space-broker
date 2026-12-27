"""Slo sampling manifold. Units in metres. Pump and compressor use one grip rig."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import field_mesh
from field_mesh import *

lagoon=material('Petrol enamel','167985',11.73,.52,.27)
brass=material('Anodized amber','e59b3e',11.73,.55,.34)
amber=material('Amber indicator','ff9b34',11.95,.05,.2)
blue=material('Level prism','1ac1db',11.95,.1,.2)
glass=material('Tinted sight glass','153a48',11.61,.74,.15)

# Cast pump housing with a top-mounted metering cartridge and twin return lines.
grips()
shaft(-.093,.285,.063,gun,.009,36)
for x,l,r,m in [(-.086,.046,.071,ivory),(-.043,.011,.072,steel),(-.03,.135,.067,gun),
                (.099,.036,.071,ivory),(.138,.014,.071,cu),(.154,.084,.066,black),(.233,.061,.073,steel)]:
    shaft(x,x+l,r,m,.003)
for i in range(14):
    a=i*tau/14
    radial(.037,.068,a,(.106,.007,.015),steel if i%3==0 else black)
    radial(.269,.073,a,(.037,.007,.013),gun)
for j in range(6):shaft(.158+j*.012,.164+j*.012,.07,steel,.001)
for s in [-1,1]:
    sweep([(-.064,.059*s,.019),(-.044,.08*s,.019),(.109,.08*s,.019),(.151,.066*s,.026),(.249,.063*s,.029)],
          [.005]*5,cu,12,(0,0,1))
    box((.033,.070*s,-.012),(.139,.014,.038),ivory,.005)
    box((.036,.078*s,-.011),(.09,.003,.021),gun,.001)
    for i in range(6):box((.011+.009*i,.080*s,-.011),(.004,.002,.012),steel if i>1 else led,0)
    for x in [-.024,.09]:
        rod((x,s*.074,-.012),(x,s*.081,-.012),.006,steel,6)
for x in [-.027,.205]:
    box((x,0,.071),(.038,.071,.058),gun,.007)
    shaft(x-.019,x+.019,.057,steel,.004,32,0,.114)
    shaft(x-.007,x+.007,.058,black,.002,32,0,.114)
shaft(-.045,.246,.046,glass,.005,36,0,.114)
for x in [-.049,.183,.224]:
    shaft(x,x+.009,.051,cu,.001,32,0,.114)
for a in [pi/4,3*pi/4,5*pi/4,7*pi/4]:
    y=.052*cos(a);z=.114+.052*sin(a)
    shaft(-.05,.231,.004,edge,.0007,10,y,z)
    shaft(-.055,-.049,.007,gun,.001,6,y,z)
for s in [-1,1]:
    for i in range(17):
        h=.015 if i%4==0 else .007
        box((.009+i*.01045,.045*s,.135-h/2),(.002,.003,h),ivory,0)
# Rear analogue dial calibrated in a 240 degree arc, visible from inside helmet.
for x,w,r,m in [(-.112,.026,.065,steel),(-.118,.01,.059,black),(-.12,.005,.052,glass),(-.136,.018,.009,edge)]:
    shaft(x,x+w,r,m,.001,40)
for i in range(25):
    radial(-.122,.044,pi*7/6-i*pi/18,(.002,.012 if i%4==0 else .006,.0027),paint if i>20 else ivory,0)
finish('manifold')
box((0,.014,0),(.004,.051,.004),amber,.001)
finish('dial').location.x=-.126

def ring(x1,x2,inner,outer,mat):
    n=40
    prev=None
    for i in range(n+1):
        t=i*tau/n
        row=[field_mesh.bm.verts.new((x,r*cos(t),r*sin(t))) for x,r in
             [(x1,inner),(x1,outer-.003),(x1+.004,outer),(x2-.004,outer),(x2,outer-.003),(x2,inner)]]
        if prev:
            for j in range(6):poly([prev[j-1],row[j-1],row[j],prev[j]],mat)
        prev=row

# Each module is a separate Blender collection for inspection in isolation.
for gas in (False,True):
    name='compressor' if gas else 'siphon'
    group=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(group)
    def part(label):
        ob=finish(label)
        bpy.context.collection.objects.unlink(ob)
        group.objects.link(ob)
        return ob
    color,lamp=(brass,amber) if gas else (lagoon,blue)
    shaft(.285,.354,.068,color,.006,32)
    shaft(.291,.304,.074,gun)
    shaft(.308,.313,.069,lamp)
    for i in range(8):
        a=tau*i/8
        radial(.331,.069,a,(.024,.006,.018),black,.002)
        radial(.331,.073,a,(.014,.002,.005),ivory,0)
    for x in [-.021,.199]:
        shaft(x,x+.017,.059,color,.002,32,0,.114)
    shaft(.225,.252,.048,color,.004,32,0,.114)
    if gas:
        # Flared bell, open inlet guard, helical impeller behind the lip.
        sweep([(.342,0,0),(.376,0,0),(.406,0,0),(.454,0,0)],[.062,.086,.097,.099],gun,40)
        for i in range(12):
            a=tau*i/12
            radial(.429,.097,a,(.062,.014,.033),brass if i%3 else ivory,.004)
            radial(.426,.105,a,(.039,.004,.015),black)
            radial(.424,.108,a,(.022,.002,.004),cu,0)
            rod((.454,.099*cos(a),.099*sin(a)),(.52,.099*cos(a),.099*sin(a)),.005,steel,8)
        for x in [.375,.389,.402]:shaft(x,x+.007,.098,cu if x==.389 else steel)
        ring(.506,.525,.088,.108,steel)
        ring(.499,.508,.093,.104,brass)
        ring(.524,.529,.089,.096,amber)
        for j in range(3):radial(.521,.049,tau*j/3,(.008,.094,.006),gun)
        shaft(.517,.54,.018,steel,.005)
        shaft(.536,.545,.011,black,.002,6)
        part(name)
        for j in range(9):
            a=tau*j/9
            sweep([(.466+.023*u,.084*u*cos(a+.55*u),.084*u*sin(a+.55*u)) for u in [.18,.44,.74,1]],
                  [.009,.016,.018,.011],edge if j==0 else cu,8,(1,0,0),.34)
        shaft(.46,.51,.02,gun)
        part('impeller')
    else:
        # Strainer cartridge, locking bayonet and hose ferrule.
        shaft(.34,.478,.045,glass,.008)
        for i in range(13):shaft(.36+i*.007,.363+i*.007,.046,steel,.0006,24)
        for j in range(6):
            a=tau*j/6
            radial(.406,.047,a,(.112,.009,.014),lagoon,.002)
            radial(.406,.052,a,(.087,.002,.004),led,0)
        for x,l,r,m in [(.347,.02,.058,steel),(.451,.023,.056,ivory),(.472,.024,.044,lagoon),
                        (.493,.016,.041,steel),(.504,.038,.031,black),(.531,.012,.035,cu),(.541,.018,.025,gun)]:
            shaft(x,x+l,r,m,.003)
        for j in range(10):radial(.484,.045,j*tau/10,(.013,.008,.008),gun)
        part(name)
        for i in range(3):shaft(.006*i,.006*i+.004,.059,edge if i!=1 else blue,.0006,32)
        part('piston').location.x=.355
    # Axial sight tube and piston edge. Scale the tube, keep the edge width constant.
    shaft(0,1,.047,lamp,.001,36,0,.114)
    level=part(name+'Level');level.location.x=.001;level.scale.x=.101
    shaft(0,.007,.048,edge,.001,36,0,.114)
    part(name+'Float').location.x=.102
    group.hide_viewport=gas
    group.hide_render=gas
# Flexible supply line. Short overlapping sections follow a curve in the game.
water=bpy.data.collections['siphon']
shaft(-.003,.063,.019,black,.001,12)
shaft(.003,.054,.0196,lagoon,.001,12)
shaft(.045,.054,.0205,steel,.001,12)
for i in range(3):
    radial(.024,.019,tau*i/3,(.037,.002,.005),glass,0)
section=finish('hose')
shaft(-.048,.037,.029,gun,.003,16)
for j in range(4):shaft(-.034+j*.012,-.03+j*.012,.034,steel,.001,16)
shaft(-.047,-.039,.032,cu)
shaft(.028,.042,.033,lagoon)
tip=finish('inlet')
for index,ob in enumerate([section,tip]):
    bpy.context.collection.objects.unlink(ob)
    water.objects.link(ob)
    ob.location.x=.555+.105*index
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        view=area.spaces.active
        view.shading.color_type='MATERIAL'
        view.overlay.show_floor=False
        view.region_3d.view_location=(.18,0,.02)
        view.region_3d.view_distance=1.28
        view.region_3d.view_rotation=Vector((.44,1,-.52)).to_track_quat('-Z','Y')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'slo-collector.blend'),compress=True)
for group in bpy.data.collections:group.hide_viewport=False
bpy.context.view_layer.update()
runpy.run_path(str(Path(__file__).with_name('export_borer.py')))
