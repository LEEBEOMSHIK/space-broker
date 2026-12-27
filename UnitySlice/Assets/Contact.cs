using UnityEngine;
using static UnityEngine.Mathf;
namespace OriginOrbit
{
    public sealed partial class BrokerGame
    {
        void FootDust(){
            if(g.walk<.09f)return;
            var r=new Vector2(-g.travel.y,g.travel.x);
            for(int j=0;j<9;j++){
                float age=Repeat(g.gait*2+j*.106f,1);
                var spot=Map(g.pos-g.travel*(age*1.54f+.09f)+r*(Sin(j*24)*.19f+age*.13f),.048f+.17f*age);
                Bloom(spot,(8+age*31)*u,Fade(new Color(.99f,.7f,.48f),.24f*g.walk*(1-age)));
            }
        }
        void Contact(Voyage.Effect f){
            bool finish=f.type==5,water=f.material==0,boss=f.material==3;
            float t=1-f.life/(finish?.56f:.34f);
            var p=Map(f.pos,boss?1.1f:.61f);
            var axis=(Map(f.end)-Map(f.pos)).normalized;
            float angle=Atan2(axis.y,axis.x);
            float size=Clamp(7/eye.orthographicSize,.8f,1.6f)*u*(boss&&finish?2.17f:1);
            Color color=water?new Color(.2f,.95f,1):boss?gold:new Color(.83f,.57f,1);
            float shock=Clamp01(1-t*3.85f);
            Bloom(p,(finish?108:65)*size,Fade(color,.87f*shock));
            Bloom(p,46*size,Fade(ice,shock));
            for(int i=0;i<(finish?21:9);i++){
                float a=angle+(finish?2.4f*i:Sin(i*13.4f)*1.47f);
                float variation=Abs(Cos(i*78.16f+f.pos.y));
                float radius=(finish?83:57)*(.38f+.68f*variation);
                var dir=new Vector2(Cos(a),Sin(a)*.78f);
                var tip=p+size*(dir*radius*(1-Pow(1-t,3))+Vector2.up*(t*t*37-t*16));
                var tail=tip-dir*size*(1-t)*(water?10:23)*(.46f+variation);
                Line(tip,tail,Fade(color,.46f*(1-t)),(water?7:5)*(1-t));
                Line(tip,tail,Fade(ice,1-t),1.85f*(1-t));
                if(water||i%3==1)Bloom(tip,(water?10:7)*size,Fade(color,(1-t)*.8f));
            }
            if(finish){
                Line(p-Vector2.right*74*shock*size,p+Vector2.right*74*shock*size,Fade(ice,shock),2.2f);
                for(int i=0;i<7;i++){
                    var dust=p+size*new Vector2(Sin(i*25.7f)*t*45,10+t*26-Cos(i*17)*15);
                    Bloom(dust,(19+33*t)*size,Fade(water?cyan:gold,.22f*(1-t)));
                }
            }
        }
        void Sweep(Voyage.Effect f){
            var d=f.end-f.pos;
            float age=1-f.life/.3f;
            float a=Atan2(d.y,d.x);
            Vector2 Point(float rad,float reach)=>Map(f.pos+new Vector2(Cos(rad),Sin(rad))*reach,.88f);
            for(int i=0;i<24;i++){
                float t=i/24f;
                float theta=a+.37f-1.9f*age+1.52f*t;
                float r=2.52f-.48f*t;
                var tip=Point(theta,r);
                var last=Point(theta+.064f,r-.018f);
                Line(tip,last,Fade(cyan,(1-age)*(1-t)),12*(1-t));
                Line(tip,last,Fade(ice,1-age),3*(1-t));
                Line(tip,Point(theta,r-.74f),Fade(cyan,(1-t)*(1-age)*.38f),10);
            }
            Bloom(shore.toolPixel,42*u,Fade(cyan,1-age));
        }
    }
}
