"""Blender 4.3. Run in background. Editable groups use +Y forward, Z up."""
import sys, pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from BlenderParts import *

def drum(x,z,profile):
    for (y,r,_),(v,t,c) in zip(profile,profile[1:]):tube(c,(x,y,z),(x,v,z),r,t,32)
drum(0,0,[(-2.68,.43,''),(-2.58,.47,steel),(-2.14,.36,dark),(-1.95,.62,steel),(-1.7,.75,black),(-1.6,.77,copper),(-1.48,.79,dark),(-.83,.83,iv),(-.75,.84,steel),(-.65,.84,dark),(.51,.81,iv),(.59,.82,copper),(.68,.8,dark),(1.47,.695,iv),(2.19,.49,iv),(2.42,.35,steel),(2.57,.15,black),(2.6,.01,dark)])
for x in [-1.07,1.07]:
    sign=x/abs(x)
    box(steel,(x*.78,-.82,0),(.77,1.9,.35),.12)
    drum(x,-.08,[(-2.61,.34,''),(-2.54,.36,steel),(-2.26,.29,dark),(-2.19,.34,copper),(-2.1,.39,steel),(-1.95,.4,black),(-1.89,.42,iv),(-1.79,.42,steel),(-.38,.45,orange),(-.22,.44,iv),(-.16,.45,dark),(.08,.41,steel),(.34,.27,iv),(.48,.05,dark)])
    for j in range(12):
        a=2*pi*j/12
        tube(steel,(x+.37*cos(a),-2.12,-.08+.37*sin(a)),(x+.32*cos(a),-2.42,-.08+.32*sin(a)),.022,n=6)
    box(iv,(x*1.5,-1,.02),(.72,1.27,.1)).rotation_euler.z=sign*.55
    box(dark,(x*1.71,-1.25,.14),(.09,.89,.42)).rotation_euler.y=.35*sign
    box(lamp,(x*1.73,-1.68,.22),(.065,.07,.11))
    box(dark,(x,-.97,.35),(.2,.92,.06))
    for j in range(7):box(steel,(x,-.67-j*.105,.39),(.18,.052,.03))
    for j in range(4):
        ell(dark,(sign*.73,-.41+j*.25,.349),(.061,.095,.12))
        ell(glass,(sign*.755,-.41+j*.25,.36),(.055,.081,.1))
    tube(steel,(sign*.52,-1.62,.55),(sign*.52,.5,.61),.054)
    tube(copper,(sign*.43,-1.56,.643),(sign*.43,-.77,.679),.032)
    box(steel,(sign*.31,.01,.759),(.2,.83,.076))
    for j in range(4):box(black,(sign*.31,.23-j*.15,.806),(.15,.09,.027))
for x,z,r,y in [(0,0,.43,-2.68),(-1.07,-.08,.34,-2.61),(1.07,-.08,.34,-2.61)]:
    tube(black,(x,y,z),(x,y-.012,z),r*.9,n=32)
    tube(lamp,(x,y-.013,z),(x,y-.015,z),r*.65,n=32)
box(dark,(0,-1.15,.803),(.59,.72,.09))
box(iv,(0,-1.15,.856),(.48,.62,.025))
box(orange,(0,-.05,.833),(.22,1.01,.03))
ell(steel,(0,1.49,.45),(.515,.869,.426),28)
ell(glass,(0,1.51,.473),(.489,.842,.443),28)
for y in [.998,1.789]:
    r=(1-((y-1.51)/.842)**2)**.5
    for j in range(14):
        def arc(a):return (.49*r*cos(a),y,.473+.45*r*sin(a))
        tube(dark,arc(j*pi/14),arc((j+1)*pi/14),.024)
export('cHull',0,0)
tube(steel,(0,0,0),(.25,0,-.64),.09,.061)
tube(dark,(0,.26,0),(.25,0,-.64),.05)
box(black,(.25,0,-.67),(.45,.52,.092))
export('cStrut',3,0)
# Crystal reef hunter and articulated walking limbs
violet='7245bb'; lilac='bda2fa'; plum='382556'
ell(plum,(0,0,0),(.95,.79,.47))
ell(violet,(0,0,.13),(.9,.77,.41))
for s in [-1,1]:
    for j in range(4):
        a=j*.92
        tube(lilac if j%2 else violet,(s*(.34+.24*sin(a)),.48-j*.28,.19),(s*(.78+.43*sin(a)),.49-j*.4,.61+.24*j),.34,.026,5)
    tube(fire,(s*.04,.81,.06),(s*.49,.69,.17),.09,.051)
    tube(violet,(s*.56,.34,0),(s*.79,.91,-.1),.24,.15,6)
    tube(lilac,(s*.79,.91,-.1),(s*.52,1.21,.08),.18,0,5)
tube('fedfee',(0,0,.25),(0,-.36,1.21),.39,.016,5)
export('geode',5,0)
tube(plum,(0,0,0),(.46,0,.19),.14,.21,6)
tube(violet,(.46,0,.19),(.65,.14,-.47),.2,.022,5)
export('tarsus',7,0)
# Brine ray
sea='076e89';aqua='23bcc3'
ell(sea,(0,0,0),(.6,1.13,.38),16)
ell(aqua,(0,.26,.1),(.57,.83,.38))
for s in [-1,1]:
    ell(dark,(s*.32,.73,.15),(.19,.27,.18))
    ell(lamp,(s*.36,.82,.18),(.149,.21,.12))
    for j in range(4):tube('bcfcff',(s*.08,.47-j*.24,.45-.05*j),(s*(.48-.03*j),.21-j*.24,.29-j*.033),.029)
tube(sea,(0,-.6,0),(0,-1.86,.32),.33,.035)
tube(lamp,(0,-1.58,.26),(0,-2.04,.44),.072,.012)
export('tideRay',5,4)
for j in range(4):
    tube(aqua if j%2==0 else sea,(0,.54-j*.28,0),(1.14-.12*j,-.58-j*.28,.14),.247,.012,7)
tube(lamp,(0,.71,.09),(1.14,-.58,.155),.054,.009)
export('fin',7,4)
# Tide core: opening mineral crown and crushing articulated forelimbs
for r,z,c in [(1.22,0,plum),(1.02,.33,steel),(.92,.58,copper),(.83,.78,fire),(.69,1,'fedfee')]:
    ell(c,(0,0,z),(r,r,.58),16)
for j in range(12):
    a=j*pi/6
    tube(dark,(.64*cos(a),.64*sin(a),-.08),(1.46*cos(a),1.46*sin(a),-.67),.32,.1,5)
    tube(fire,(.95*cos(a),.95*sin(a),.26),(1.32*cos(a),1.32*sin(a),-.29),.107,.04,6)
export('heart',-5,0)
tube('394056',(0,0,0),(0,.45,1.75),.64,.25,6)
tube('e89a46',(0,.28,.16),(0,.65,1.89),.51,.055,5)
tube('fff0b4',(0,.58,.49),(0,.85,2.34),.232,0,5)
for s in [-1,1]:
    tube(copper,(s*.32,.19,.13),(s*.52,.39,1.47),.22,.026,5)
    tube(fire,(s*.25,.62,.22),(s*.18,.86,1.2),.06,.019,6)
export('crown',-7,0)
tube(dark,(0,0,0),(.95,.51,.26),.21,.47,7)
tube(copper,(.95,.51,.26),(1.32,1.21,-.32),.55,.34,6)
tube(fire,(1.32,1.21,-.32),(1.36,1.29,-.36),.38,.34,6)
for s in [-1,1]:
    tube(iv,(1.33+.22*s,1.24,-.32),(1.34+.36*s,1.59,-.51),.29,.16,5)
    tube('ef9b47',(1.34+.36*s,1.59,-.51),(1.32+.12*s,1.92,-.81),.18,.01,5)
export('pincer',-5,4)
for j in range(12):
    a=j*2.4
    tube(['376158','638f71','aeb267'][j%3],(.17*cos(a),.17*sin(a),-.1),(.59*cos(a),.59*sin(a),.37+.49*sin(a*2)**2),.065,.002,4)
export('sedge',-8,4)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Tools'/'SloFlight.blend'))
