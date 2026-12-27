"""Blender 4.3. Province-specific formations, field sites and articulated boss shells."""
import sys, pathlib
sys.dont_write_bytecode=True
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from BlenderParts import *

def circle(i,count,r,h,offset=0):
    a=2*pi*i/count+offset
    return (r*cos(a),r*sin(a),h)

# Glacier cleavage and sharp white edges.
for i in range(11):
    x,y,z=circle(i,11,.27+.36*(i%3)/2,0)
    h=1.8 if i==0 else .31+.87*(i%4)/3
    a=(x,y,-.13);b=(x*1.21,y*1.24,.68*h);c=(x*1.32-.15,y*1.37,h)
    tube('4486ad',a,b,.31,.185,5);tube('b6e2ef',b,c,.186,.008,5)
    tube('e0fcff',(x+.19,y,.05),(b[0]+.15,b[1],b[2]),.036,.01,5)
export('rime',-7,1)

# Tiered sinter chimneys with incandescent throats.
for i in range(5):
    x,y,z=circle(i,5,.46,0)
    h=1.28 if i==0 else .5+.19*(i%3)
    for j in range(6):
        t=j/6
        tube(['381f32','733b46','b05b49'][j%3],(x,y,h*t-.06),(x,y,h*(t+.17)),.39-.19*t,.31-.13*t,8)
    tube('431527',(x,y,h),(x,y,h+.04),.16,.17,9)
    tube(fire,(x,y,h+.04),(x,y,h+.045),.128,n=10)
export('stackVent',-4,1)

# A cryogenic observatory. Brace the bowl between two trunnions.
tube(dark,(0,0,0),(0,0,1.45),.41,.29,10)
for z in [.12,.61,1.37]:tube(iv,(0,0,z),(0,0,z+.11),.44,.44,12)
for i in range(6):tube(steel,circle(i,6,.93,0),circle(i,6,.28,1.08),.081,.073)
for s in (-1,1):tube(orange,(s*.29,0,1.17),(s*.79,0,2.14),.135,.11)
for i in range(20):
    p=circle(i,20,1.34,2.53)
    tube(glass,(0,0,1.74),p,.12,.195,6)
    tube(iv,p,circle(i+1,20,1.34,2.53),.066,n=6)
    if i%5==0:tube(iv,p,(0,0,3.14),.027)
ell(lamp,(0,0,3.14),(.13,.13,.2))
export('observatory',0,2)

# Pressure regulator and radial copper cooling ducts.
for z,r,c in [(0,1,dark),(.27,.88,iv),(.55,.74,copper),(.84,.66,dark),(1.13,.91,steel),(1.39,.71,black),(1.62,.64,copper),(1.91,.46,steel)]:
    tube(c,(0,0,z),(0,0,z+.3),r,n=16)
for i in range(12):
    for z in [.3,1.36,1.82]:
        tube(fire if z==1.36 else copper,circle(i,12,1.02,z),circle(i+1,12,1.02,z),.035)
    tube(steel,circle(i,12,.95,0),circle(i,12,1.02,1.4),.077)
    tube(copper,circle(i,12,1.02,1.4),circle(i,12,.37,2.23),.082)
export('compressor',4,2)

# Two swept blades, each with a separate pivot at its root.
ell(glass,(0,.07,.24),(.52,.88,.47))
for j in range(8):
    t=j/7
    a=(.31*t,.57-.98*t,.19+.14*t)
    b=(.93+.94*sin(t*pi),1.75-3.37*t,.32+.5*t)
    tube(steel,a,b,.24,.035,5)
    tube('a2efff',(a[0],a[1],a[2]+.12),(b[0]+.24,b[1]-.2,b[2]+.07),.151,.005,5)
    tube(lamp,(a[0],a[1],a[2]+.21),(b[0],b[1],b[2]+.08),.041,.013,5)
for i in range(5):
    tube(glass,(.24,-i*.13,.2),(.39,-i*.29,.85+i*.12),.17,.057,6)
    tube(lamp,(.39,-i*.29,.85+i*.12),(.39,-i*.29,1.02+i*.12),.06,.005,5)
export('iceFoil',-4,-3)

# Independent ribs of an expanding pressure bell.
tube(dark,(0,.26,1.36),(0,.78,.67),.165,.32,6)
tube(copper,(0,.78,.69),(0,1.14,-.13),.32,.43,7)
tube(steel,(0,1.14,-.12),(0,1.38,-.43),.39,.47,7)
for s in [-1,1]:
    tube(fire,(s*.12,.41,1.27),(s*.32,1.34,-.31),.033,.049)
    tube('ac5231',(s*.15,1,.48),(s*.22,1.49,.68),.117,.07)
for j in range(4):
    t=j/4
    tube(black,(-.21,.99+.29*t,.62-t*.59),(.21,.99+.29*t,.62-t*.59),.052)
tube('c78037',(0,1.12,-.19),(0,1.43,-.93),.127,.051)
ell(fire,(0,1.43,-.93),(.08,.08,.12))
export('bellRib',0,-3)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Tools'/'Outlands.blend'))
