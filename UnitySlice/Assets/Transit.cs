using UnityEngine;
using static UnityEngine.Mathf;

namespace OriginOrbit
{
    public sealed partial class Shore
    {
        Material horizon,flare;
        Quaternion attitude;
        Vector3 center;
        public float heat {get;private set;}
        static float Grid(int i){
            float a=Abs(i-80);
            return Sign(i-80)*(a*.82f+.019f*Pow(Max(0,a-38),3));
        }
        void InitFlight(){
            foreach(string id in new[]{"cHull","cStrut","geode","tarsus","tideRay","fin","heart","crown","pincer","sedge","rawStone"})Load(id);
            horizon=new Material(Resources.Load<Shader>("Sky"));
            flare=new Material(Resources.Load<Shader>("Jet"));
            var soil=Resources.Load<Texture2D>("regolith");
            soil.anisoLevel=8;
            earth.SetTexture("_Soil",soil);horizon.SetTexture("_Soil",soil);
            horizon.SetTexture("_Hills",Resources.Load<Texture2D>("planet-horizon"));
            var weather=new Texture2D(256,256,TextureFormat.RGBA32,true);
            var rng=new System.Random(81);
            var texels=new Color32[65536];
            for(int i=0;i<texels.Length;i++)texels[i]=new Color32((byte)rng.Next(256),(byte)rng.Next(256),(byte)rng.Next(256),255);
            weather.SetPixels32(texels);weather.Apply(true,true);
            horizon.SetTexture("_Weather",weather);flare.SetTexture("_Weather",weather);
            eye.nearClipPlane=.14f;eye.farClipPlane=2400;
        }
        static float Ease(float start,float end,float v)=>SmoothStep(0,1,InverseLerp(start,end,v));
        void FlightCamera(Voyage g){
            bool up=g.stage==Stage.Ascent;
            float h=g.height, low=Ease(0,55,h), glide=Ease(75,850,h), orbit=Ease(5000,140000,h);
            float t=g.touchdown>0?Ease(1.65f,0,g.touchdown):up?1-Ease(0,1.5f,g.clock):0;
            // The planet is ray traced from the true altitude. Keep the local craft close to the origin.
            float near=Min(h,780);
            center=At(g.ship+new Vector2(g.Transit?g.pos.x*Ease(0,3,h):0,(up?1:-1)*near*(.23f+.53f*low)),near+1.11f);
            float pitch=up?-low*21-glide*8:low*6+orbit*13;
            attitude=Quaternion.Euler(pitch,g.bank*7,-g.bank*18);
            float yaw=up?-55+glide*29+orbit*60:52*(1-low)+Sin(g.clock*.62f)*9*low;
            var rot=Quaternion.Euler(Lerp(13+5*(1-glide)+orbit*18+(up?5:0),52,t),yaw*(1-t),-g.bank*3);
            float half=Lerp(up?4.34f:4.03f,Max(6.05f,6.4f/eye.aspect),t);
            eye.orthographic=false;
            eye.fieldOfView=Lerp(51,4,t);
            var focus=Vector3.Lerp(center+Vector3.up*(.19f+.32f*low),At(g.Transit?g.ship:g.pos,.46f),t);
            eye.transform.SetPositionAndRotation(focus-rot*Vector3.forward*(half/Tan(eye.fieldOfView*.5f*Deg2Rad)),rot);
        }
        void Jet(Vector3 p,Vector3 axis,float radius,float length,float mode,float seed){
            Vector3 side=Vector3.Cross(axis,eye.transform.position-p);
            var q=Quaternion.LookRotation(axis,Vector3.Cross(axis,side));
            props.Clear();props.SetVector("_Jet",new Vector4(mode,seed,heat,0));
            Graphics.DrawMesh(decal,Matrix4x4.TRS(p+axis*length*.5f,q,new Vector3(radius,1,length*.5f)),flare,0,eye,0,props);
        }
        void Flight(Voyage g){
            float h=g.Transit?g.height:0;
            bool up=g.stage==Stage.Ascent;
            heat=up?0:Ease(900,15000,h)*(1-Ease(35000,130000,h));
            Shader.SetGlobalFloat("_SloClock",g.time);
            Shader.SetGlobalFloat("_SloAltitude",h);
            if(!eye.orthographic){
                var cam=eye.transform;
                float size=64*Tan(.5f*eye.fieldOfView*Deg2Rad);
                Graphics.DrawMesh(decal,Matrix4x4.TRS(cam.position+cam.forward*60,cam.rotation*Quaternion.Euler(-90,0,0),new Vector3(size*eye.aspect,1,size)),horizon,0,eye);
            } else {center=At(g.ship,1.11f);attitude=Quaternion.identity;}
            float gear=1-Ease(3,19,h);
            Part("cHull",center,attitude,1,new Color(1+heat*.53f,1-heat*.15f,1-heat*.29f));
            if(h<10)Shadow(new Vector2(center.x,center.z),2.65f);
            var aft=attitude*Vector3.back;
            for(int s=-1;s<=1;s+=2){
                if(gear>.01f)for(int end=-1;end<=1;end+=2){
                    var hinge=center+attitude*new Vector3(.57f*s,-.41f,1.29f*end);
                    Part("cStrut",hinge,attitude*Quaternion.Euler(-end*89*(1-gear),s<0?180:0,0));
                }
                if(!g.Transit)continue;
                float motor=up?g.thrust:Max(.15f,.84f-g.thrust);
                var port=center+attitude*new Vector3(1.07f*s,-.08f,-2.625f);
                if(motor>.01f)Jet(port,aft,.48f,3.7f*motor,0,s);
                if(heat>.01f){
                    Jet(center+attitude*new Vector3(.54f*s,.18f,2.25f),aft,1.32f,8,1,s);
                    Jet(center+attitude*new Vector3(1.39f*s,.04f,.32f),aft,.93f,7,1,s+3);
                }
                if(h<110){
                    float power=(up?g.thrust:.3f+g.thrust)*(1-Ease(30,110,h));
                    if(power>.01f)Jet(center+attitude*new Vector3(s*1.07f,-.49f,-.63f),Vector3.down,.53f,Min(.6f+h,2.4f*power),0,s);
                }
            }
            if(g.Transit&&h>4)Jet(center+aft*2.71f,aft,.62f,up?6*g.thrust+.5f:1.1f,0,3);
        }
        void Landscape(Voyage g){
            props.Clear();
            foreach(var batch in vegetation){
                Graphics.DrawMesh(batch,Matrix4x4.identity,metal,0,eye);
                if(_aboveGround<55)Graphics.DrawMesh(batch,Matrix4x4.identity,projection,0,eye);
            }
            if(!g.Transit)return;
            for(int i=0;i<96;i++){
                float x=Sin(i*16.173f)*130,z=Cos(i*18.41f)*139;
                if(Abs(x)<22||Abs(z)<18)continue;
                Static(i%3==1?"stack1":"stack3",new Vector2(x,z),2+i%12*1.5f,-1,i*112);
            }
        }
        void Creature(Voyage g,Voyage.Target t){
            var target=t.tell>0?t.aim:g.pos;
            var q=Quaternion.Euler(0,Atan2(target.x-t.p.x,target.y-t.p.y)*Rad2Deg,0);
            float struck=t.stagger>0?Sin(PI*Pow(1-t.stagger/t.staggerLength,.63f)):0;
            Vector3 leanAxis=Vector3.Cross(Vector3.up,At(t.force));
            if(struck>0)q=Quaternion.AngleAxis(struck*(t.Boss?9:t.staggerLength>.2f?49:26),leanAxis)*q;
            float wind=t.tell>0?Ease(t.Boss?1.15f:.85f,0,t.tell):0;
            float stride=g.time*11+t.p.x*2;
            float a=t.Boss?Ease(0,.5f,t.max*.5f-t.hp):0;
            Color tint=Color.Lerp(new Color(1+a*.44f,1-a*.29f,1-a*.41f),new Color(1.86f,1.58f,1.49f),Clamp01((t.flash-.032f)*14));
            float spread=Ease(0,.35f,t.open)*Ease(2.22f,1.94f,t.open);
            props.SetVector("_Fauna",new Vector4(t.Boss?2:t.kind==1?1:0,t.Boss?spread:wind,a,Clamp01(t.flash*10)));
            if(t.Boss){
                float impact=Ease(1.9f,2.2f,t.open);
                Vector3 p=At(t.p,1.11f+wind*.56f+.08f*Sin(g.time*4)-.42f*impact);
                Part("heart",p,q,1,tint);
                Part("iris",p,Quaternion.Euler(0,-g.time*(28+a*28),0),1,tint);
                if(g.Region==1){
                    float fold=wind*39+(t.rushing>0?54:0)-spread*24;
                    for(int side=-1;side<=1;side+=2){
                        var blade=q*Quaternion.Euler(-11+wind*28,fold*side,(23+wind*17-24*spread)*side);
                        Part("iceFoil",p+q*Vector3.right*(side*.46f),blade,side,.95f,tint);
                    }
                    return;
                }
                if(g.Region==2){
                    for(int j=0;j<12;j++){
                        var axis=Quaternion.Euler(0,j*30-g.time*(9+15*a),0);
                        Part("bellRib",p+axis*Vector3.forward*(.14f+spread*.26f),axis*Quaternion.Euler(26*spread-15*wind,0,0),1,tint);
                    }
                    return;
                }
                for(int j=0;j<9;j++){
                    var z=Quaternion.Euler(0,j*40+g.time*(13+a*13),0);
                    Part("crown",p+z*Vector3.forward*(.78f+spread*.34f),z*Quaternion.Euler(9-12*wind+53*spread,0,0),.9f+j%2*.16f,tint);
                    Part("carapace",p+z*Vector3.forward*(.78f+spread*.34f),z*Quaternion.Euler(9-12*wind+53*spread,0,0),.9f+j%2*.16f,tint);
                }
                for(int s=-1;s<=1;s+=2){
                    var z=q;
                    Part("pincer",p+q*new Vector3(.74f*s,0,.22f),z*Quaternion.Euler(-wind*49+impact*14,0,0),s,1,tint);
                }
            } else if(t.kind==1){
                var p=At(t.p,.34f+Sin(stride)*.03f+wind*.18f+struck*.14f);
                Part("geode",p,q*Quaternion.Euler(-wind*24,0,t.flash*115),.73f,tint);
                Part("prismCrest",p,q*Quaternion.Euler(-wind*24,0,t.flash*115),.73f,tint);
                for(int s=-1;s<=1;s+=2)for(int i=-1;i<=1;i++){
                    float step=Sin(stride+i*2)*s;
                    Part("tarsus",p+q*new Vector3(s*.37f,0,i*.29f),q*Quaternion.Euler(0,(s<0?180:0)-s*(i*32+step*14),Max(step,0)*21-wind*16),.72f,tint);
                }
            } else {
                var p=At(t.p,.54f+.08f*Sin(stride*.57f)+wind*.5f+struck*.21f);
                q*=Quaternion.Euler(-wind*23,0,Sin(stride*.5f)*9-t.flash*130);
                Part("tideRay",p,q,.68f,tint);
                Part("brineGills",p,q,.68f,tint);
                for(int s=-1;s<=1;s+=2)
                    Part("fin",p+q*new Vector3(.26f*s,0,0),q*Quaternion.Euler(0,0,s*(Sin(stride*.76f)*22+wind*51)),s,.68f,tint);
            }
        }
        void Part(string id,Vector3 p,Quaternion q,int side,float size,Color tint){
            props.SetColor("_Tint",tint);
            Graphics.DrawMesh(slots[id],Matrix4x4.TRS(p,q,new Vector3(side*size,size,size)),drawingCreature?fauna:metal,0,eye,0,props);
        }
    }
}
