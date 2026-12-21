"""Bind the local TripoSR surface. All coordinates below use the reference
image's pixel scale, with X towards the customer and Z upwards."""
import json,sys,struct
from pathlib import Path
import numpy as np
from scipy import ndimage as ndi
from scipy.sparse import coo_matrix
from skimage.measure import marching_cubes
base=Path(sys.argv[1])
raw=np.load(base/'ruan.npz')
def ease(a,b,x):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)
def pos(x,y,v):return np.array([x,y,1506-v],float)
def surface(p,f,iterations):
    ids,f=np.unique(f.ravel(),return_inverse=True)
    p=p[ids].copy()
    f=f.reshape(-1,3)
    a,b,c=f.T
    m=coo_matrix((np.ones(len(a)*3),(np.r_[a,b,c],np.r_[b,c,a])),shape=(len(p),len(p))).tocsr()
    m=m+m.T
    count=np.asarray(m.sum(1))
    for i in range(iterations):p+=(.49 if i%2==0 else -.42)*(m@p/count-p)
    return p,f,ids
p=raw['p']*[1450,-1450,1450]+[0,-14.5,736]
f=raw['f'].copy()
def arm_frame(s,o):
    elbow=pos(2+o*.55,s*205,603)
    wrist=pos(47+o,s*297,771)
    axis=wrist-elbow
    axis/=np.linalg.norm(axis)
    radial=np.array([.84,-s*.54,0])
    radial-=axis*np.dot(radial,axis)
    radial/=np.linalg.norm(radial)
    return wrist,np.stack([radial,s*np.cross(axis,radial),axis])

# Trim both reconstructed sleeves along the forearm instead of cutting
# horizontally through a bent wrist. Tuck the last 18 units into the lining.
arms=[(1,0),(-1,-17)]
delete=np.zeros(len(p),bool)
for s,o in arms:
    origin,M=arm_frame(s,o)
    local=(p-origin)@M.T
    u,h,d=local.T
    arm=(s*p[:,1]>187)&(p[:,2]>510)
    delete|=arm&(d>-88)
    seam=arm&(d>-116)&(d<=-88)
    r=np.hypot(u,h)
    blend=ease(-116,-93,d)
    local[seam,:2]*=(1+blend[seam]*(39/r[seam]-1))[:,None]
    p[seam]=local[seam]@M+origin
p,f,ids=surface(p,f[~delete[f].any(1)],8)
colors=raw['c'][ids].copy()
x,y,z=p.T
v=1506-z
u=512-y
# Correct the flipped image coordinate convention and register the original
# fabric and face detail to the reconstructed surface, preserving its depth.
face=ease(7,53,x)*ease(115,169,v)*ease(355,317,v)*ease(120,93,abs(u-517))
faceU=506+(u-519)*.963
faceV=260+(v-255)*.91
faceV=np.clip(faceV,156,341)
faceU=np.clip(faceU,506-np.interp(faceV,[156,192,240,292,340],[42,86,102,84,38]),
                 506+np.interp(faceV,[156,192,240,292,340],[42,86,102,84,38]))
panel=ease(350,398,v)*ease(1048,978,v)*ease(0,48,x)
panel*=ease(np.interp(v,[382,463,570,677,769,967],[61,137,109,104,132,165]),0,abs(y))**.16
left=np.interp(v,[370,443,530,610,680,795,966],[437,330,372,400,404,377,324])
right=np.interp(v,[370,443,530,610,680,795,966],[539,600,602,593,593,620,657])
coatU=np.clip(518+(u-496)*.927,left,right)
coatV=np.interp(v,[347,412,447,482,647,684,733,823,1021],[372,412,449,484,647,682,725,797,985])
tex=np.column_stack([np.where(v<355,faceU,coatU)/1024,np.where(v<355,faceV,coatV)/1536,np.maximum(face,panel)])
colors=np.clip(colors*1.06,0,1)
# Keep the jacket from bleeding into the arm as the elbow flexes.
upper=(abs(y)>np.interp(v,[503,597,712],[170,140,182]))&(v>510)&(v<780)
tex[upper,2]=0
colors[upper]*=.94
# Register the split hem on each of the two front panels separately.
edge=np.interp(y,[-190,-150,-130,-90,-50,-30,30,52,100,130,155,180],
               [541,512,487,456,441,437,437,436,449,465,499,519])
outer=np.interp(abs(y),[0,60,100,150,183],[145,143,136,119,86])
lower=(x>outer)&(z<620)&(z>edge-13)&(abs(y)>24)
distance=z-edge
hem_u=np.where(y<0,551+(-y-30)*.82,442-(y-30)*.82)
hem_v=np.interp(hem_u,[312,442,551,673],[971,1071,1070,962])
hem_tex=np.column_stack([hem_u/1024,(hem_v-8-np.maximum(distance-7,0))/1536])
fade=(lower*ease(610,501,z)*ease(outer,outer+16,x))[:,None]
tex[:,:2]+=fade*(hem_tex-tex[:,:2])
tex[:,2]+=fade[:,0]*(1-tex[:,2])
gilt=lower&(distance<12)
colors[gilt]=[.78,.535,.25]
tex[gilt,2]=0
# Restore the satin edging on the ankle bands and soles.
boot=z<184
colors[boot]=[.135,.144,.23]
colors[boot&(z<22)]=[.055,.053,.093]
colors[boot&(((z>22)&(z<30))|((z>126)&(z<134))|(z>173))]=[.77,.53,.245]
# Local coordinates for the shoulders, elbow and wrist; hands use three
# independently hinged rays per side (two long digits and an opposed thumb).
bones=[]
def joint(name,parent,point):
    bones.append((name,parent,np.array(point)))
    return len(bones)-1
joint('root',-1,[0,0,0])
joint('chest',0,pos(20,0,679))
joint('head',1,pos(1,-6,357))
def bind(n,idx):
    j=np.zeros((n,4),np.uint8);w=np.zeros((n,4));j[:,0]=idx;w[:,0]=1
    return j,w
def assign(j,w,mask,parent,child,ratio):
    j[mask,:2]=[parent,child]
    w[mask,1]=np.clip(ratio[mask],0,1)
    w[mask,0]=1-w[mask,1]
j,w=bind(len(p),0)
assign(j,w,v<711,0,1,ease(711,564,v))
assign(j,w,v<390,1,2,ease(388,317,v))
pieces=[(p,f,colors,tex,j,w)]

def cuff(origin,M,twist):
    # Tailored cross section in forearm space. The front return and
    # inset lining keep the sleeve closed from grazing angles.
    dark=[.052,.048,.108]
    navy=[.113,.111,.218]
    sea=[.084,.288,.333]
    gold=[.83,.596,.277]
    light=[.99,.802,.455]
    profile=[
      (-105,37,dark),(-107,41,sea),(-106,45,sea),(-104,46,sea),
      (-101,46,sea),(-100,45,sea),(-90,45,sea),(-89,44,dark),
      (-88.8,46,gold),(-88,47,light),(-82,47,gold),(-81.2,46,gold),
      (-81,44,dark),(-80,45,sea),(-68,45,sea),(-67,44,dark),
      (-66,46,navy),(-64,47,navy),(-48,47,navy),(-46,46,navy),
      (-45,44,dark),(-44,42,dark),(-44,36,dark),(-45,34,dark),
      (-45,32,gold),(-42,32,light),(-38,32,gold),(-37,31,light),
      (-37,28,gold),(-38,26,gold),(-40,25,dark),(-44,23,dark),
      (-47,16,dark),(-56,15,dark),(-62,31,dark)]
    n=72
    a=np.arange(n)*2*np.pi/n
    verts=[];colors=[];tex=[];faces=[]
    for k,(d,r,col) in enumerate(profile):
        for i,theta in enumerate(a):
            verts.append([r*np.cos(theta),r*np.sin(theta)*.967,d])
            colors.append(col)
            tex.append([theta*r,d,-2 if col in [gold,light] else -3])
            b=k*n+i;c=k*n+(i+1)%n
            faces.extend([[b,c,(b+n)%(len(profile)*n)],[c,(c+n)%(len(profile)*n),(b+n)%(len(profile)*n)]])
    return (np.array(verts)@M+origin,np.array(faces),np.array(colors),np.array(tex),*bind(len(verts),twist))

def hand(side,origin,M,wrist):
    # A single watertight field, sculpted in local palm coordinates:
    # u points at the thumb, h is the palm normal, d runs along the arm.
    step=1.38
    start=[-52,-36,-69]
    u,h,d=np.ogrid[-52:79:step,-36:62:step,-69:179:step]
    def capsule(a,b):
        delta=np.subtract(b[:3],a[:3])
        t=np.clip(((u-a[0])*delta[0]+(h-a[1])*delta[1]+(d-a[2])*delta[2])/(delta@delta),0,1)
        return a[3]+t*(b[3]-a[3])-np.sqrt((u-a[0]-t*delta[0])**2+
            (h-a[1]-t*delta[1])**2+(d-a[2]-t*delta[2])**2)
    def union(a,b,k):
        return np.maximum(a,b)+np.maximum(k-abs(a-b),0)**2/(4*k)
    def chain(ray):
        field=capsule(*ray[:2])
        for a,b in zip(ray[1:],ray[2:]):field=union(field,capsule(a,b),2.3)
        return field
    rays=[
      [(17,3,25,12.6),(31,7,48,10.3),(42,13,73,8.7),(46,17,92,6.8)],
      [(11,0,48,12.2),(13,-2,78,9.8),(15,1,111,8.7),(14,8,135,7.6),(12,17,148,5.9)],
      [(-12,0,46,11.5),(-16,-1,76,9.6),(-19,4,108,8.4),(-17,13,129,7.4),(-15,21,140,5.7)]]
    fields=[chain(ray) for ray in rays]
    # Flatten the metacarpals across the palm and blend in the thumb pad.
    r=np.interp(d,[-68,-43,-12,1,26,40,55,66],[20,18.7,15.7,16,24.5,25,18,0])
    depth=np.interp(d,[-68,-38,0,25,44,64],[18,16.5,14.5,14,11.7,9])
    palm=np.minimum(r-np.hypot(u-1,h*r/depth),60-d)
    palm=union(palm,capsule((6,3,11,11),(15,5,33,11)),5)
    sdf=union(palm,fields[0],6)
    sdf=union(sdf,union(fields[1],fields[2],3),6.5)
    sdf=np.minimum(sdf,d+63)
    verts,faces,_,_=marching_cubes(ndi.gaussian_filter(sdf,.65),level=0,allow_degenerate=False)
    idx=np.argmax([ndi.map_coordinates(field,verts.T,order=1) for field in fields],axis=0)
    verts,faces,ids=surface(verts*step+start,faces,3)
    idx=idx[ids]
    u,h,d=verts.T
    j,w=bind(len(u),wrist)
    assign(j,w,d<13,wrist-1,wrist,ease(-20,13,d))
    fold=np.zeros_like(d)
    nail=np.zeros_like(d)
    for r,ray in enumerate(rays):
        parent=wrist
        for k,(a,b,c,rad) in enumerate(ray[:-1]):
            child=joint(['thumb','index','outer'][r]+str(k)+('.R' if side>0 else '.L'),parent,
                        np.array([a,b,c])@M+origin)
            span=12 if k==0 else 8
            mask=(idx==r)&(d>=c-span)
            assign(j,w,mask,parent,child,ease(c-span,c+span,d))
            if k:
                fold+=(idx==r)*np.exp(-((d-c+.1*(u-a))/1.8)**2)*ease(b-4,b+6,h)
            parent=child
        a,b,c,rad=ray[-1]
        # Curved translucent nail plates on the back of each fingertip.
        v=(d-c+4.4)/8.5
        edge=np.hypot((u-a-.09*(c-d)*(1 if r==2 else -1))/4.9,v)
        dorsal=ease(b-2,b-6,h)*(idx==r)
        nail+=dorsal*ease(1.14,.78,edge)
        fold+=dorsal*np.exp(-((edge-1)/.2)**2)*1.7
    stretch=ease(-4,12,h)
    hue=ease(-35,55,d)
    shade=(.58+.42*ease(-44,-22,d))*(1-.17*fold)
    col=(np.array([.184,.458,.482])+stretch[:,None]*[.125,.126,.1]+hue[:,None]*[.026,.043,.04]
         +nail[:,None]*[.21,.20,.19])*shade[:,None]
    tex=np.column_stack([u+.36*h,d+.22*h,-1+ .18*nail])
    return verts@M+origin,faces,col,tex,j,w

for side,offset in arms:
    suffix='.R' if side>0 else '.L'
    upper=joint('shoulder'+suffix,1,pos(-10,side*146,468))
    elbow=joint('elbow'+suffix,upper,pos(2+offset*.55,side*205,603))
    twist=joint('twist'+suffix,elbow,pos(18+offset*.75,side*247,696))
    wrist=joint('wrist'+suffix,twist,pos(47+offset,side*297,771))
    outside=y*side
    arm=(outside>np.interp(v,[380,468,535,597,780],[190,91,103,131,182]))&(v<780)
    fraction=ease(92,156,outside)*ease(402,479,v)
    assign(j,w,arm,1,upper,fraction)
    assign(j,w,arm&(v>553),upper,elbow,ease(553,652,v))
    origin,M=arm_frame(side,offset)
    dist=(p-origin)@M[2]
    assign(j,w,arm&(dist>-166),elbow,twist,ease(-166,-114,dist))
    pieces.append(cuff(origin,M,twist))
    pieces.append(hand(side,origin,M,wrist))

verts,faces,colors,tex,joints,weights=zip(*pieces)
faces=np.vstack([a+b for a,b in zip(faces,np.cumsum([0]+list(map(len,verts))))])
p=np.vstack(verts)
norm=np.zeros_like(p)
a,b,c=p[faces].transpose(1,0,2)
fn=np.cross(b-a,c-a)
for ids in faces.T:np.add.at(norm,ids,fn)
norm/=np.maximum(np.linalg.norm(norm,axis=1)[:,None],1e-9)
start=0
for mesh,tri,*rest in pieces:
    end=start+len(mesh)
    if np.mean(np.sum((p[start:end]-mesh.mean(0))*norm[start:end],axis=1))<0:
        norm[start:end]*=-1
        m=(faces[:,0]>=start)&(faces[:,0]<end)
        faces[m]=faces[m,::-1]
    start=end
colors=np.vstack(colors);tex=np.vstack(tex)
print(len(p),len(faces),len(bones),'joints')
np.savez(base/'bind.npz',p=p/1450-[.02,0,.52],c=colors,n=norm,f=faces)

# glTF uses Y-up, -Z towards the camera after the X-axis change of basis.
def axis(a):return np.asarray(a)[...,[0,2,1]]*[1,1,-1]
scale=.0015
doc={'asset':{'version':'2.0','generator':'Local TripoSR + Slo three-digit bind'},
    'scene':0,'scenes':[{'nodes':[0,1]}],'nodes':[{'mesh':0,'skin':0,'name':'Ruan'}],
    'accessors':[],'bufferViews':[]}
data=bytearray()
def add(a,typ,fmt,ctype):
    while len(data)%4:data.append(0)
    a=np.ascontiguousarray(a,dtype=fmt)
    i=len(doc['accessors'])
    doc['bufferViews'].append({'buffer':0,'byteOffset':len(data),'byteLength':a.nbytes})
    acc={'bufferView':i,'componentType':ctype,'count':len(a),'type':typ}
    if i==0:acc.update(min=a.min(0).tolist(),max=a.max(0).tolist())
    doc['accessors'].append(acc)
    data.extend(a.tobytes())
    return i
attr={k:add(a,t,'<f4',5126) for k,a,t in [('POSITION',axis(p)*scale,'VEC3'),('NORMAL',axis(norm),'VEC3'),
    ('COLOR_0',colors,'VEC3'),('_PORTRAIT',tex,'VEC3'),('WEIGHTS_0',np.vstack(weights),'VEC4')]}
attr['JOINTS_0']=add(np.vstack(joints),'VEC4','u1',5121)
doc['meshes']=[{'primitives':[{'attributes':attr,'indices':add(faces.flatten(),'SCALAR','<u4',5125)}]}]
inverse=[]
for i,(name,parent,origin) in enumerate(bones):
    node={'name':name,'translation':(axis(origin-(bones[parent][2] if parent>=0 else 0))*scale).tolist()}
    if parent>=0:doc['nodes'][parent+1].setdefault('children',[]).append(i+1)
    doc['nodes'].append(node)
    ibm=np.eye(4);ibm[3,:3]=-axis(origin)*scale;inverse.append(ibm)
doc['skins']=[{'skeleton':1,'joints':list(range(1,len(bones)+1)),'inverseBindMatrices':add(inverse,'MAT4','<f4',5126)}]
doc['buffers']=[{'byteLength':len(data)}]
js=json.dumps(doc,separators=(',',':')).encode()
js+=b' '*(-len(js)%4)
with open('assets/ruan/ruan-local.glb','wb') as out:
    out.write(struct.pack('<4sIIII',b'glTF',2,28+len(js)+len(data),len(js),0x4e4f534a)+js+
        struct.pack('<II',len(data),0x004e4942)+data)
