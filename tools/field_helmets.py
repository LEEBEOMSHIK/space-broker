"""Blender patterns for the eight field helmets, in head socket millimetres.
Loaded by model_field_crew.py with the same patch, plate and dye library.
"""
glass=dye('Obsidian optical coating',[35,31,42],8.9)
amber=dye('Gold infrared shield',[251,162,54],8.94)
garnet=dye('Smoked rose shield',[224,76,122],8.97)
pearl=dye('Moon silver',[245,188,197],8.7)
carbon=dye('Graphite ceramic',[48,45,53],8.6)
fire=dye('Vermilion lacquer',[192,57,32],8.6)
light=dye('Warm slit',[255,184,68],6)
cool=dye('Sensor blue',[87,238,255],6)
pink=dye('Rose slit',[255,155,198],6)
gilt=dye('Gilt alloy',[240,178,85],8.7)

def housing(name,rows,m,q=.9):
    lathe(name,rows,m,q,28,sub=1)

def dome(name,centre,r,m,q=1):
    x,y,z=centre
    a,b,c=r
    lathe(name,[(z+c*sp(sin(i*pi/20),q),a*sp(cos(i*pi/20),q),b*sp(cos(i*pi/20),q),x,y)
                for i in range(-10,11)],m,q,36)

def pivot(x,w,z,r):
    for s in [-1,1]:
        at=lambda u,v,h:(x+u,s*(w+h),z+v)
        for k,h,m in [(1,9,seal),(.86,14,brass),(.67,17,steel),(.46,18,seal),(.31,21,gilt)]:
            plate('Ceramic hinge',at,[(r*k*cos(i*tau/24),r*k*sin(i*tau/24)) for i in range(24)],m,h,1.3)
        for i in range(6):
            a=i*pi/3
            disc(at,r*.748*cos(a),r*.748*sin(a),r*.075,16,ink)

def lens(at,w,h,q,m):
    def row(t,d):
        return [at(w*t*sp(cos(i*tau/40),q),h*t*sp(sin(i*tau/40),q),d) for i in range(40)]
    for part,profile,mat in [('Machined visor surround',[(1.3,-56),(1.24,-5),(1.18,1),(1.09,4)],ivory if bot else steel),
                             ('Neoprene',[(1.09,4),(1.02,1),(.99,-2)],seal),
                             ('Convex viewport',[(1,-1),(.84,4),(.55,9),(.27,11),(.001,12)],m)]:
        patch(part,[row(t,d) for t,d in profile],mat,True)
    for s in [-1,1]:
        for u in [-.73,0,.73]:
            disc(lambda a,b,d:at(w*u+a,s*h*1.16+b,d),0,0,4.2,5,steel)

def blade(side,profile,y,material):
    plate('Swept cheek vane',lambda u,v,h:(u,side*(y+h-.00094*(u+8)**2),v),profile,material,9,2)

def helmet(code,suit):
    global bot
    slot('helmet',0,1720)
    bot=code=='bot'
    if code=='rush':
        # Build the whole shell and glazing from shared cross sections so
        # the strip is flush from the nose all the way round to the ear.
        profile=[(-156,3,2,78),(-131,76,57,48),(-90,117,86,24),(-62,137,101,12),
                 (-12,157,112,-4),(26,157,110,-14),(79,146,99,-40),
                 (124,102,64,-103),(174,3,3,-235)]
        def arc(z,a,d=0):
            x,y,f=curve(profile,z)
            return (f+(x+d)*cos(a),(y+d)*sin(a),z-(20+24*cos(a))*cos(a)*bell((z+34)/125))
        for low,high,m in [(-156,-62,fire),(-62,-12,glass),(-12,174,fire)]:
            patch('Chevron shell',[[arc(mix(low,high,j/14),tau*i/40) for i in range(40)] for j in range(15)],m,True)
        for s in [-1,1]:
            blade(s,[(90,-44),(-28,69),(-224,152),(-154,48),(-63,-2)],117,ivory)
            blade(s,[(8,-26),(-193,58),(-127,-28),(-24,-75)],110,wine)
            cord('Crown seam',[arc(z,s*.49,1) for z in range(-10,166,5)],2.1,wine)
            cord('Sight',[arc(-38,s*(.39+i*.044),2) for i in range(12)],3.4,cool)
        for z in [-62,-12]:
            cord('Knife edge',[arc(z,i*.057,2) for i in range(-28,29)],3,steel)
        pivot(-62,106,-21,25)
    elif code=='gun':
        profile=[(-149,3,4,72),(-112,68,51,47),(-48,110,86,20),
                 (13,137,102,4),(94,119,90,-20),(131,64,48,-32),(146,2,2,-34)]
        def arc(z,a,d=0):
            x,y,f=curve(profile,z)
            return (f+(x+d)*sp(cos(a),.81),(y+d)*sp(sin(a),.81),z-26*max(0,cos(a))**3*bell(z/92))
        for start,end,m in [(-1.46,1.46,glass),(1.46,tau-1.46,carbon)]:
            patch('Tapered mask',[[arc(mix(-149,146,j/30),mix(start,end,i/26)) for i in range(27)] for j in range(31)],m)
        for s in [-1,1]:
            cord('Mandible',[arc(z,s*1.46,2) for z in range(-149,146,5)],3,brass)
            blade(s,[(40,-14),(-31,54),(-94,74),(-83,8),(-27,-58)],91,carbon)
            cord('Crown accent',[arc(z,s*.62,1) for z in range(61,144,4)],1.8,gilt)
        for d,r,m in [(1,6,gilt),(6,2.6,light)]:
            cord('Sight bar',[arc(0,i*.053,d) for i in range(-26,27)],r,m)
        pivot(-14,99,7,40)
    elif bot:
        housing('Rescue shell',[(-133,4,4,0),(-126,120,124,0),(-103,146,144,0),
            (88,147,146,-3),(130,115,111,-5),(133,4,4,0)],ivory,.46)
        lens(lambda u,v,d:(155+d-.00135*u*u,u,v),124,85,.41,glass)
        for s in [-1,1]:
            dome('Twin optical pickup',(159,s*60,5),(8,9,13),cool)
            blade(s,[(49,-94),(-42,-91),(-85,39),(-32,110),(29,93)],137,steel)
        pivot(-14,145,-8,59)
        plate('Intake',lambda u,v,d:(144+d,u,-102+v),pad(38,11),steel,12)
    elif code=='matter':
        # A cut geode, with a recessed black kite and a tilted crown.
        rings=[(-153,2,2,83),(-78,98,80,35),(17,152,128,4),(102,125,95,-27),(162,4,5,-92)]
        faces=[];verts=[]
        for i,(z,x,y,c) in enumerate(rings):
            for j in range(8):
                a=j*pi/4
                verts.append((c+x*cos(a),y*sin(a),z+18*sin(2*a+i)*sin(i*pi/4)))
        for i in range(4):
            for j in range(8):
                a=8*i+j;b=i*8+(j+1)%8
                faces.extend([(a,b,b+8),(a,b+8,a+8)])
        obj=mesh('Bismuth crown',verts,faces,celadon,False)
        for m in [ivory,nickel,jade,pearl]:obj.data.materials.append(m)
        for i,f in enumerate(obj.data.polygons):f.material_index=[0,1,0,2,3,0,4][(i*5+i//8)%7]
        outline=[(86,0,-158),(126,-93,2),(24,0,153),(126,93,2)]
        mesh('Kite',outline+[(177,0,7)],[(i,(i+1)%4,4) for i in range(4)],glass,False)
        cord('Kite rim',outline+outline[:1],3.5,brass)
        for s in [-1,1]:
            cord('Crown bevel',[(24,0,153),(-28,s*94,94),(-99,s*91,16)],3,ivory)
            cord('Kite fillet',[(86,0,-158),(126,s*93,2),(24,0,153)],2.5,ivory)
    elif code=='well':
        housing('Drop glass',[(-140,4,5,54),(-110,54,48,38),(-43,108,91,16),
             (38,131,105,-3),(100,112,88,-25),(138,68,59,-31),(151,4,4,-32)],glass,1)
        for s in [-1,1]:
            blade(s,[(90,-62),(-38,19),(-116,68),(-115,-22),(27,-110),(76,-134)],87,suit)
            cord('Orbit cradle',[(65,0,-131),(87,s*62,-82),(56,s*102,-41),(-25,s*106,16),(-102,s*77,81),(-94,s*26,128),(-64,0,146)],5,gilt,8)
        pivot(-1,102,-5,40)
    elif code=='life':
        dome('Golden bubble',(18,0,-17),(129,126,125),amber)
        pivot(-26,121,-12,44)
        for j in range(3):
            def hood(a,v):
                # A padded opening nesting behind the reflective face.
                r=148+j*16+14*cos(v)+4*cos(13*a+.4*j)+10*max(0,-sin(a))
                return (53-43*j+34*sin(v)+18*sin(a),r*cos(a),r*sin(a)-20)
            patch('Hood roll',[[hood(i*tau/44,k*tau/12) for i in range(44)] for k in range(13)],green if j<2 else linen,True)
            cord('Purl seam',[hood(i*tau/56,1.2) for i in range(57)],4,leather if j==1 else ivory)
        dome('Quilted hood',(-87,0,-24),(99,174,176),green)
    elif code=='wall':
        housing('Vault',[(-120,4,4),(-98,136,115),(-45,156,131),(60,149,132),(114,90,93),(117,3,3)],steel,.63)
        lens(lambda u,v,d:(159-.0019*u*u+d,u,3+v),110,32,.46,seal)
        cord('Blast slit',[(172-.0025*i*i,i,3) for i in range(-94,95,4)],8,light,10)
        for s in [-1,1]:
            blade(s,[(114,29),(65,66),(-32,99),(-99,33),(-79,-33),(76,-59)],119,steel)
            cord('Helmet rib',[(114,s*65,59),(59,s*58,101),(-11,s*53,116),(-116,s*47,75)],6,nickel)
        pivot(-9,131,3,41)
    else:
        dome('Eclipse',(0,0,-18),(115,102,124),garnet)
        # Sweep a single continuous moon-shaped cap from temple to temple.
        def cap(t,u):
            a=t*pi/2
            y=116*cos(a)*u
            x=64-287*t*t+74*sin(t*pi)-94*u*u*(1-t)
            return (x,y,77+197*t+49*sin(pi*t)-97*u*u*(1-t))
        patch('Lunar crown',[[cap(j/24,k/18) for k in range(-18,19)] for j in range(25)],pearl,thick=6)
        for u in [-1,1]:cord('Swept rim',[cap(i/24,u) for i in range(25)],4,dyeRose)
        for s in [-1,1]:
            def crescent(t,u):
                a=t*pi*.63
                y=s*(14+98*sin(a)**.82)
                x=54-135*t+u*(36+92*sin(a))
                return (x,y+s*12*sin(u*pi),-139+173*t+45*u*t)
            patch('Crescent shell',[[crescent(i/30,k/9) for k in range(10)] for i in range(31)],pearl,thick=5)
            for u,m in [(0,dyeRose),(1,ivory)]:cord('Filigree',[crescent(i/30,u) for i in range(31)],3,m)
        cord('Meridian',[(117*cos(i*.061),0,-18+126*sin(i*.061)) for i in range(-24,25)],4,pink,8)
        pivot(-29,96,-24,29)
