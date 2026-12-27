using UnityEngine;
using System.Collections.Generic;
using static UnityEngine.Mathf;
namespace OriginOrbit
{
    // A pinned quad pattern. Constraints are structural, diagonal and bend links in metres.
    public sealed class PanelPhysics
    {
        struct Link {public int i,j;public float length,weight;}
        readonly Link[] links;
        public readonly int width,rows;
        public readonly Vector3[] points,pattern;
        readonly Vector3[] previous;
        public PanelPhysics(byte[] cloth){
            width=System.BitConverter.ToInt32(cloth,0);
            rows=System.BitConverter.ToInt32(cloth,4);
            int count=width*rows;
            if(width<3||rows<3||cloth.Length!=8+count*12)throw new System.IO.InvalidDataException("Invalid fabric pattern");
            points=new Vector3[count];pattern=new Vector3[count];previous=new Vector3[count];
            System.Func<int,float> Read=i=>System.BitConverter.ToSingle(cloth,8+4*i);
            var set=new List<Link>();
            for(int i=0;i<count;i++){
                pattern[i]=new Vector3(Read(3*i),Read(3*i+1)-.905f,Read(3*i+2));
                System.Action<int,float> Connect=(j,stiffness)=>{
                    set.Add(new Link{i=i,j=j,length=(pattern[i]-pattern[j]).magnitude,weight=stiffness});
                };
                int col=i%width;
                if(i>=width)Connect(i-width,.98f);
                if(col>0)Connect(i-1,.91f);
                if(i>=width&&col>0)Connect(i-width-1,.47f);
                if(i>=width&&col<width-1)Connect(i-width+1,.47f);
                if(i>=2*width)Connect(i-2*width,.46f);
                if(col>=2)Connect(i-2,.42f);
            }
            links=set.ToArray();
        }
        public void Reset(Vector3 hip,Quaternion q){
            for(int i=0;i<points.Length;i++)previous[i]=points[i]=hip+q*pattern[i];
        }
        static Vector3 Separate(Vector3 p,Vector3 a,Vector3 b,float radius){
            Vector3 ab=b-a;
            var center=a+ab*Clamp01(Vector3.Dot(p-a,ab)/Max(.00001f,ab.sqrMagnitude));
            Vector3 delta=p-center;
            if(delta.sqrMagnitude>=radius*radius)return p;
            return center+(delta.sqrMagnitude<1e-9f?Vector3.back:delta.normalized)*radius;
        }
        // Fixed 120 Hz. Never advance in paused frames. The mount follows the belt,
        // while the free mass retains world momentum during stops and pivots.
        public void Step(Vector3 hip,Quaternion q,Vector3 left,Vector3 right,Vector3 airflow){
            var lateral=q*Vector3.forward*.15f;
            for(int i=0;i<points.Length;i++){
                Vector3 p=points[i],rest=hip+q*pattern[i];
                float drop=(float)(i/width)/(rows-1);
                var velocity=(p-previous[i])*.949f;
                previous[i]=p;
                if(i<width){points[i]=rest;continue;}
                Vector3 accel=Vector3.down*13.2f+airflow*drop;
                p+=Vector3.ClampMagnitude(velocity,.074f)+accel/14400;
                // The reinforced waist returns more strongly than the loose hem.
                p+=(rest-p)*Lerp(.054f,.0038f,drop);
                points[i]=rest+Vector3.ClampMagnitude(p-rest,.026f+.44f*drop);
            }
            for(int pass=0;pass<4;pass++){
                foreach(var link in links){
                    Vector3 d=points[link.i]-points[link.j];
                    float n=d.magnitude;
                    if(n<1e-6f)continue;
                    Vector3 pull=d*((1-link.length/n)*link.weight);
                    if(link.j>=width){
                        pull*=.5f;
                        points[link.j]+=pull;
                    }
                    if(link.i>=width)points[link.i]-=pull;
                }
                for(int i=width;i<points.Length;i++){
                    var p=Separate(points[i],hip-lateral,left,.183f);
                    p=Separate(p,hip+lateral,right,.183f);
                    p=Separate(p,hip,hip+Vector3.up*.18f,.24f);
                    p.y=Max(.052f,p.y);
                    points[i]=p;
                }
            }
        }
    }
}
