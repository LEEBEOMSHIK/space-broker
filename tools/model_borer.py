"""Blender 5.2, metres. X runs from the trigger to the diamond point."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import field_mesh
from field_mesh import *

# Sealed reduction gearbox, vented rear motor, raised sacrificial runners.
shaft(-.109,.143,.080,gun,.008,32)
shaft(-.12,-.092,.074,steel,.006)
shaft(-.126,-.115,.065,black)
shaft(-.129,-.122,.053,gun)
shaft(-.134,-.128,.051,black)
shaft(-.15,-.144,.015,steel,.002)
shaft(-.153,-.149,.009,gun,.001,6)
for i in range(3):
    radial(-.146,.035,i*tau/3+.5,(.005,.046,.004),gun,.0008)
for i in range(8):
    a=tau*i/8+.18
    y,z=.069*cos(a),.069*sin(a)
    shaft(-.125,-.116,.006,gun,.001,8,y,z)
    rod((-.126,y,z),(-.125,y,z),.003,black,6)
for x,r,m in [(-.094,.083,black),(-.078,.084,paint),(-.054,.084,gun),(.081,.083,steel),(.1,.086,black),(.124,.079,cu)]:
    shaft(x,x+.013,r,m)
for j in range(10):
    a=j*tau/10
    radial(.01,.079,a,(.116,.011,.039),gun,.0035)
    radial(.012,.085,a,(.089,.003,.023),black)
    for k in range(6):
        radial(-.021+k*.013,.087,a,(.005,.003,.022),cu if k in (1,2) else steel,0)
for a in [.46,pi-.46,1.57]:
    radial(.013,.091,a,(.21,.016,.036),paint if a!=1.57 else steel,.006)
    radial(.011,.1,a,(.129,.004,.022),gun)
    for j in range(3):radial(-.039+j*.015,.103,a,(.008,.003,.014),led if a==1.57 else ivory,0)
    for j in [-.072,.094]:
        rod((j,.096*cos(a),.096*sin(a)),(j,.101*cos(a),.101*sin(a)),.006,gun,6)
shaft(.124,.243,.063,gun,.009)
for j in range(8):shaft(.133+j*.009,.138+j*.009,.073-.001*j,steel,.001,22)
shaft(.2,.25,.071,paint,.005)
shaft(.244,.272,.066,steel,.004)
shaft(.265,.288,.057,black)
for side in [-1,1]:
    sweep([(-.083,side*.063,.035),(-.064,side*.088,.029),(.075,side*.087,.03),(.13,side*.069,.02),(.20,side*.065,.012)],
          [.005]*5,cu,10,(0,0,1))
grips()
finish('drive')
# A spring-loaded paddle below the gearbox, with a rubber contact face.
box((0,0,0),(.011,.029,.034),gun,.004)
box((.005,0,0),(.006,.023,.028),paint,.002)
for z in [-.008,0,.008]:box((.008,0,z),(.002,.021,.002),black,.0005)
finish('trigger')
# View of the rear shaft through the fixed spider guard.
shaft(-.139,-.134,.047,gun)
for i in range(9):
    a=i*tau/9
    radial(-.14,.03,a,(.005,.029,.007),steel if i else ivory,.001)
    radial(-.14,.042,a+.079,(.005,.009,.009),cu if i else paint,.001)
finish('fan')

# The slides change overlap without stretching the chuck or cutting edge.
for i in range(3):
    radius=.05-.008*i
    rod((0,0,0),(1,0,0),radius,steel if i!=1 else gun,24)
    for j in range(6):
        radial(.5,radius,j*tau/6,(.989,.002,.006),black,0)
    for j in range(6):
        a=j*tau/6+.21
        radial(.76,radius,a,(.104,.002,.004),edge,0)
        for n in range(4):
            radial(.15+n*.102,radius,a,(.017,.002,.009 if n else .015),paint if n==0 else gun,0)
    finish('feed'+str(i))
    shaft(-.018,.006,radius+.006,gun)
    shaft(-.009,-.003,radius+.007,cu if i==1 else edge)
    finish('seal'+str(i))

# Axial coordinates of the rotating assembly are measured back from the point.
shaft(-.345,-.276,.066,gun,.006)
shaft(-.339,-.322,.069,edge)
shaft(-.31,-.279,.072,steel,.003)
for i in range(16):
    radial(-.294,.072,i*tau/16,(.025,.006,.009),black,.001)
for i in range(3):
    a=.45+i*tau/3
    radial(-.255,.048,a,(.066,.032,.049),gun,.006)
    radial(-.255,.064,a,(.054,.006,.031),paint if i else ivory)
radial(-.32,.069,.45,(.037,.006,.027),ivory)
for j in range(18):
    radial(-.332,.069,.55+j*.093,(.013,.004,.009),paint,0)
shaft(-.266,-.227,.043,cu)
sweep([(x,0,0) for x in (-.241,-.116,-.04,0)],[.041,.032,.019,.002],gun,28)
# Unequal brazed edges allow rotation to be read at oblique angles.
for wing in [0,1]:
    prev=None
    for j in range(41):
        t=j/40;a=wing*pi+t*7.34
        x=-.229+.213*t
        radius=.088-.056*t**1.8
        row=[field_mesh.bm.verts.new((x+dx,r*cos(a),r*sin(a))) for dx,r in
             [(-.014,radius*.38),(-.011,radius-.007),(-.008,radius),(.008,radius),(.012,radius-.008),(.015,radius*.38)]]
        if prev:
            for k,m in enumerate([gun,steel,edge,cu if wing else steel,gun]):
                poly([prev[k],row[k],row[k+1],prev[k+1]],m)
        prev=row
        if j%5==1:radial(x,radius,a,(.017,.008,.021),edge,.001)
sweep([(-.043,0,0),(-.022,0,0),(0,0,0)],[.022,.024,.0008],edge,8)
finish('cutter')

# The bind pose is the compressed grip. Each ring blends between adjacent
# phalanges. Lining, pads and stitched edges share the flesh weights.
def bind_hand(ob,chains,weights):
    rig=bpy.data.armatures.new(ob.name+' digits')
    arm=bpy.data.objects.new(rig.name,rig)
    bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active=arm
    bpy.ops.object.mode_set(mode='EDIT')
    for digit,path in enumerate(chains):
        parent=None
        for i in range(3):
            bone=rig.edit_bones.new(str(digit*3+i))
            bone.head=path[i]
            bone.tail=path[i+1]
            bone.parent=parent
            bone.use_connect=parent is not None
            parent=bone
    bpy.ops.object.mode_set(mode='OBJECT')
    ob.parent=arm
    for i in range(15):
        group=ob.vertex_groups.new(name=str(i))
        for index,bone,w in weights:
            if i==bone:group.add([index],w,'REPLACE')
    ob.modifiers.new('Finger articulation','ARMATURE').object=arm
    rig.display_type='STICK'
    arm.show_in_front=False

for side in (-1,1):
    chains=[];weights=[]
    def skin(rings,digit,blend):
        assert len(rings)==len(blend)
        for row,u in zip(rings,blend):
            for j in range(3):
                w=1-abs(u-j)
                if w>0:weights.extend((v,digit*3+j,w) for v in row)
    def point(x,y,z):return (x,y*side,z)
    # Flexible neck overlaps both the moving sleeve and the heel of the palm.
    sweep([point(-.122,.05,-.008),point(-.097,.045,-.005),point(-.072,.039,0),point(-.047,.036,0)],
          [.041,.046,.048,.046],black,20,(0,0,1),.78)
    for j in range(4):
        x=-.098+j*.008;y=.045-.002*j
        sweep([point(x-.003,y,-.004),point(x,y,-.004),point(x+.003,y,-.004)],
              [.046,.051,.046],hide,24,(0,0,1),.82)
    sweep([point(x,y,0) for x,y in [(-.094,.039),(-.078,.038),(-.047,.037),(-.015,.04),(.011,.042),(.024,.039)]],
          [.039,.049,.061,.064,.055,.039],hide,20,(0,0,1),.51)
    for i in range(4):
        z=.044-i*.028
        r=[.0136,.014,.0133,.0125][i]
        way=[(-.022,.052),(-.012,.05),(.01,.046),(.026,.038),(.037,.026),(.041,.014),(.042,-.004),(.038,-.017),(.032,-.026),(.017,-.038),(.006,-.039)]
        path=[point(x-(.002*i if j<4 else 0)+(.004 if i==0 and side>0 and j in range(4,8) else 0),
                    y+.003*i*max(0,j-7)/3,z-.003*j/10) for j,(x,y) in enumerate(way)]
        chains.append([path[j] for j in [1,4,7,10]])
        skin(sweep(path,[r*k for k in [1.16,1.18,1.09,1.02,1,.95,1,.96,1,.9,.48]],hide,18,(0,0,1)),i,
             [-1,-.52,0,.08,.5,.94,1.08,1.5,1.94,2,2])
        skin(sweep(path[5:9],[r*k for k in [.96,1.06,1.02,1.01]],black,18,(0,0,1)),i,[.94,1.08,1.5,1.94])
        # Double stitching continues onto the flexible upper phalanx.
        for h in [-.005,.005]:
            seam=[point(x-.002*i,y,z+h) for x,y in [(.017,.06),(.024,.056),(.031,.052),(.038,.045)]]
            skin(sweep(seam,[.0011]*4,ivory,6,(0,0,1)),i,[0,.03,.11,.25])
        for j in [4,7]:
            a,b=path[j-1],path[j+1]
            crease=[Vector(path[j]).lerp(Vector(p),.13) for p in (a,b)]
            skin(sweep(crease,[r*1.055]*2,black,18,(0,0,1)),i,[.42,.58] if j==4 else [1.42,1.58])
        def pad(h):
            return [point(x-.002*i,y,z+h) for x,y in [(-.045,.061),(-.019,.068),(-.008,.067),(.009,.061),(.022,.056),(.032,.047),(.037,.04)]]
        blend=[-1,-.92,-.64,-.16,0,.09,.2]
        skin(sweep(pad(0),[.005,.012,.012,.011,.011,.01,.005],liner,12,(0,0,1),.59),i,blend)
        for h in [-.009,.009]:
            skin(sweep(pad(h),[.0012]*7,black,6,(0,0,1)),i,blend)
        # Raised, individually hinged abrasion guards above the knuckles.
        shield=[point(x-.002*i,y,z) for x,y in [(-.015,.074),(-.009,.075),(.005,.071),(.014,.066)]]
        skin(sweep(shield,[.006,.010,.010,.006],gun,10,(0,0,1),.36),i,[-.8,-.54,-.18,0])
        skin(sweep([point(.014-.002*i,.067,z+h) for h in (-.007,.007)],[.0016]*2,cu,8,(1,0,0)),i,[0,0])
    thumb=[point(x,y,z) for x,y,z in [(-.075,.03,.01),(-.052,.013,.026),(-.036,-.014,.044),(-.019,-.038,.05),(.006,-.052,.041),(.021,-.05,.031)]]
    chains.append([thumb[j] for j in [0,2,4,5]])
    skin(sweep(thumb,[.029,.031,.026,.021,.017,.01],liner,16,(0,0,1)),4,[-.97,0,.5,1,1.5,2])
    skin(sweep(thumb[3:],[.0215,.0175,.011],black,14,(0,0,1)),4,[1,1.5,2])
    for i in range(3):
        x=-.084+i*.012
        sweep([point(x,.054,-.036),point(x,.07,0),point(x,.054,.036)],[.004,.006,.004],black,8,(1,0,0))
    for z in [-.028,.028]:
        sweep([point(-.072,.055,z),point(-.055,.059,z),point(-.03,.061,z)],[.0018]*3,cu,6,(0,0,1))
    skin(sweep([point(-.074,.011,.042),point(-.054,.004,.057),point(-.034,-.012,.058)],
          [.008,.011,.007],black,10,(0,0,1),.68),4,[-.93,0,.45])
    field_mesh.bm.verts.index_update()
    indices=[(v.index,bone,w) for v,bone,w in weights]
    bind_hand(finish('right' if side>0 else 'left'),chains,indices)
# Forearm axes run from elbow to wrist. Raised seams in the flex zone,
# tension strap, ceramic plates and a narrow bayonet locking collar.
profile=[(-.085,.082),(.004,.083),(.043,.073),(.057,.086),(.071,.075),(.089,.084),
         (.115,.077),(.164,.071),(.19,.071),(.212,.063),(.225,.067),(.242,.058),(.286,.055),(.325,.045)]
prev=None
for i,(x,r) in enumerate(profile):
    row=[]
    for j in range(24):
        a=j*tau/24
        q=r*(1+.03*cos(a*4+x*52)+.018*sin(7*a+i))
        row.append(field_mesh.bm.verts.new((x+.004*sin(3*a+18*x),q*cos(a),q*sin(a))))
    if prev:
        for j in range(24):
            poly([prev[j-1],prev[j],row[j],row[j-1]],hide if i<6 or i>9 else liner)
    prev=row
for x,w,r,m in [(.087,.018,.084,black),(.102,.006,.084,cu),(.17,.025,.074,black),(.236,.036,.063,black),
                (.24,.008,.065,steel),(.26,.005,.064,cu),(.276,.007,.058,gun)]:
    shaft(x,x+w,r,m)
for j in range(10):
    a=j*tau/10
    radial(.139,.075,a,(.059,.011,.041),steel if j%4 else gun,.004)
    radial(.147,.081,a,(.029,.002,.004),black,.0006)
    radial(.253,.065,a,(.015,.005,.025),gun,.001)
    radial(.181,.075,a,(.011,.003,.02),paint if j%3==0 else hide,.001)
for j in range(4):
    a=j*pi/2
    sweep([(x,(r+.001)*cos(a),(r+.001)*sin(a)) for x,r in profile[1:-2]],[.0023]*11,black,6,(0,1,0))
finish('cuff')
# Display the assembled tool when the source is opened. The exporter uses
# mesh-local coordinates so these staging transforms never affect gameplay.
parts=bpy.data.objects
parts['right'].parent.location=(0,0,-.146)
parts['left'].parent.location=(.214,-.217,-.057)
parts['trigger'].location=(.024,0,-.102)
parts['cuff'].location=(-.408,.052,-.16)
parts['cutter'].location=(1.12,0,0)
stroke=(1.12-.34-.264)/3
for i in range(3):
    parts['feed'+str(i)].location.x=.264+stroke*i
    parts['feed'+str(i)].scale.x=stroke+.012
    parts['seal'+str(i)].location.x=.264+stroke*(i+1)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        view=area.spaces.active
        view.shading.color_type='MATERIAL'
        view.overlay.show_floor=False
        view.region_3d.view_location=(.32,0,0)
        view.region_3d.view_distance=1.65
        view.region_3d.view_rotation=Vector((.44,1,-.52)).to_track_quat('-Z','Y')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'slo-borer.blend'),compress=True)
runpy.run_path(str(Path(__file__).with_name('export_borer.py')))
