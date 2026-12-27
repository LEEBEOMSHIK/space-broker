using UnityEngine;
using System.Collections.Generic;

namespace OriginOrbit
{
    public sealed partial class Voyage
    {
        public sealed class Debris
        {
            public Vector2 p,v;
            public float size,rotation,spin,flash;
            public int cell,durability;
        }
        public readonly List<Debris> field=new List<Debris>();
        public float lance;
        public int recovered;
        void Scatter(){
            var rng=new System.Random(seed+leg*71+mission*222);
            for(int i=0;i<(route.Final?5:route.current.id=="belt"||route.current.id=="storm"||route.current.id=="wreck"?17:9);i++){
                float r=i%3==0?.79f:.47f;
                var p=new Vector2((float)rng.NextDouble()*24-9,(float)(rng.NextDouble()*11-5.5));
                if(field.Exists(d=>(d.p-p).magnitude<r+d.size+.48f))continue;
                field.Add(new Debris{p=p,v=new Vector2((float)(rng.NextDouble()-.6)*.87f,(float)(rng.NextDouble()-.5)*.68f),
                    size=r,rotation=rng.Next(360),spin=rng.Next(11,45)*(i%2==0?1:-1),cell=rng.Next(9),durability=r>.6f?3:1});
            }
        }
        void Break(int index,bool tractor){
            var d=field[index];
            Fx(d.p,d.p,1);field.RemoveAt(index);Sound?.Invoke(4);
            if(tractor){recovered++;fragments++;Fx(d.p,pos,2);}
        }
        void Drift(Orders k,float dt){
            lance-=dt;
            bool fire=k.Bash&&lance<=0;
            if(fire){
                lance=hull.cycle*(FinalForm?.7f:1);
                Sound?.Invoke(12);Fx(pos,pos+facing*29,7);
                foreach(var t in foes){
                    var gap=t.p-pos;
                    float along=Vector2.Dot(gap,facing);
                    if(along>0&&along<29&&(gap-facing*along).magnitude<t.scale+.35f)
                        Strike(t,FinalForm?9:5.2f,false,facing);
                }
            }
            for(int i=field.Count-1;i>=0;i--){
                var d=field[i];d.flash-=dt;d.rotation+=dt*d.spin;d.p+=dt*d.v;
                if(!Travelling&&Mathf.Abs(d.p.x)>13&&d.p.x*d.v.x>0)d.v.x*=-1;
                if(Mathf.Abs(d.p.y)>6&&d.p.y*d.v.y>0)d.v.y*=-1;
                var gap=d.p-pos;
                float along=Vector2.Dot(gap,facing);
                if(fire&&along>0&&(gap-facing*along).magnitude<d.size+.35f){Break(i,true);continue;}
                if(SweptContact(d.p,d.v*dt,d.size)){
                    if(craft==1&&resonance>0){resonance=0;Break(i,true);continue;}
                    if(dash>0){Break(i,true);continue;}
                    Hurt(d.size>.6f?11:6);speed*=.6f;Break(i,false);
                }
            }
        }
        bool Intercept(Round shot){
            for(int i=field.Count-1;i>=0;i--){
                var d=field[i];
                if((d.p-shot.p).sqrMagnitude>(d.size+.08f)*(d.size+.08f))continue;
                if(--d.durability==0)Break(i,!shot.hostile);
                else {d.flash=.12f;Fx(d.p,d.p,0);Sound?.Invoke(2);}
                return true;
            }
            return false;
        }
    }
}
