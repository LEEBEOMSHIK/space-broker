using UnityEngine;
using System.Collections.Generic;
using static UnityEngine.Mathf;

namespace OriginOrbit
{
    public sealed partial class Shore
    {
        Material projection;
        float _aboveGround;
        readonly List<Mesh> vegetation=new List<Mesh>();
        void MakeBanks(){
            var random=new System.Random(267);
            float Rand(float low,float high)=>Lerp(low,high,(float)random.NextDouble());
            // One combined draw per section. Keep the central fighting lanes open.
            var elements=new List<CombineInstance>();
            void Place(string name,float x,float z,float size,float height=0){
                elements.Add(new CombineInstance{mesh=slots[name],transform=Matrix4x4.TRS(
                    new Vector3(x,height,z),Quaternion.Euler(0,Rand(0,360),0),
                    new Vector3(size,size*Rand(.75f,1.23f),size))});
            }
            void Bake(){
                var batch=new Mesh{indexFormat=UnityEngine.Rendering.IndexFormat.UInt32};
                batch.CombineMeshes(elements.ToArray(),true,true);
                vegetation.Add(batch);elements.Clear();
            }
            for(int k=-3;k<3;k++){
                for(int i=0;i<32;i++){
                    float x=Rand(0,9)+9*k;
                    float side=i%2==0?-1:1;
                    float bank=7.54f-Sin(x*.55f)*.44f+side*1.87f;
                    if(Abs(x+8)>1.65f){
                        Place("talus"+i%2,x,bank,Rand(.25f,.71f));
                        if(Sin(2*x)>.21f)Place("rushes",x,bank+side*.17f,Rand(.27f,.78f));
                        if(i%4==0||i%7==0)Place("fan"+(i%3),x,bank+side*Rand(.18f,.53f),Rand(.44f,.89f));
                    }
                    if(i%5==0&&Sin(x*1.18f)>-.22f){
                        float z=Rand(9.96f,11.2f);
                        Place("shelf"+i%3,x,z,Rand(.38f,1.34f));
                        Place("fan2",x+.76f,z-.32f,Rand(.6f,1));
                    }
                }
                Bake();
                for(int i=0;i<35;i++){
                    float x=Rand(0,9)+9*k,z=Rand(-11,5);
                    if(i%4==0){
                        float hollow=-10+2.05f*Sin(.34f*x)+Rand(-2.28f,2);
                        if(Cos(x*.69f)>.03f){
                            Place("talus1",x,hollow,Rand(.38f,.97f));
                            Place("fan1",x+.18f,hollow+.15f,Rand(.26f,.74f));
                        }
                    }
                    Place("talus"+i%2,x,z,Rand(.06f,.30f));
                    if(i%6==0)Place("fan1",x,z,Rand(.13f,.31f));
                }
                Bake();
            }
            foreach(var p in new[]{new Vector2(-5,-4),new Vector2(0,4),new Vector2(9,-4),new Vector2(6,4),new Vector2(-12,1),new Vector2(15,5)}){
                for(int i=0;i<8;i++){
                    float x=p.x+Cos(i*2.4f)*Rand(.87f,1.32f);
                    float z=p.y+Sin(i*2.4f)*Rand(.78f,1.13f);
                    Place("talus0",x,z,Rand(.27f,.56f));
                    if(i%2==1)Place("fan"+i%3,x,z,Rand(.42f,.77f));
                }
            }
            Bake();
        }
        static Vector3 impactOffset(Voyage g){
            float kick=Max(0,1-g.shotAge*12)*.023f;
            kick+=Max(0,1-Abs(g.bashAge-.143f)*16)*.072f;
            return At(-g.facing)*kick+At(g.knock)*(.098f*Max(0,1-g.blockTime*6));
        }
        void Fragments(Voyage g){
            foreach(var f in g.effects){
                if(f.type!=5)continue;
                float age=.56f-f.life;
                bool boss=f.material==3;
                int count=boss?25:9;
                for(int i=0;i<count;i++){
                    float a=i*2.4f+f.pos.x;
                    var dir=new Vector2(Sin(a),Cos(a));
                    float vel=(1.4f+i%6*.45f)*(boss?1.55f:1);
                    var x=f.pos+(dir*vel+(f.end-f.pos)*1.93f)*age;
                    float y=.55f+(i%5*.85f)*age-10*age*age;
                    Color c=boss?new Color(1.4f,.81f,.27f):f.material==0?new Color(.14f,1.4f,1.15f):Color.white;
                    Part(f.material==0?"rawMineral":"shard",At(x,Max(.06f,y)),
                        Quaternion.Euler(age*580+71*i,19*i,432*age),Ease(0,.23f,f.life)*(f.material==0?.13f:boss?1.9f:.98f),c);
                }
            }
        }
    }
}
