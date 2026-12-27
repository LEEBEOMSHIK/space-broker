using System;
using System.IO;
using UnityEngine;
using OriginOrbit;

static class ClothAcceptance
{
    static float Distance(Vector3 p,Vector3 a,Vector3 b){
        Vector3 axis=b-a;
        float t=Mathf.Clamp01(Vector3.Dot(axis,p-a)/axis.sqrMagnitude);
        return (p-a-axis*t).magnitude;
    }
    static byte[] Data(string name)=>File.ReadAllBytes("Assets/Resources/"+name+".bytes");
    static void CheckTake(string name,int n,int stride,int channel,int contact,float min){
        byte[] bytes=Data(name);
        if(bytes.Length!=4*n*stride)throw new Exception(name);
        for(int i=0;i<n*stride;i++){
            float v=BitConverter.ToSingle(bytes,i*4);
            if(float.IsNaN(v)||float.IsInfinity(v))throw new Exception("invalid capture");
        }
        if(BitConverter.ToSingle(bytes,(stride*contact+channel)*4)<min)throw new Exception("mistimed "+name);
    }
    public static void Run(){
        CheckTake("moraThrust",81,23,7,27,.39f);
        CheckTake("moraDischarge",23,17,10,7,.135f);
        foreach(var name in new[]{"ToolskirtL","ToolskirtR"}){
            var sim=new PanelPhysics(Data(name));
            var p=Vector3.up*.905f;
            sim.Reset(p,Quaternion.identity);
            float min=1,lag=0,after=0;
            for(int frame=1;frame<=300;frame++){
                if(frame<=120)p.x+=Mathf.Min(1,frame/30f)*4/120;
                double a=Math.PI*.25*Mathf.Clamp01((frame-155)/36f);
                var q=new Quaternion(0,(float)Math.Sin(a),0,(float)Math.Cos(a));
                var l=p-q*Vector3.forward*.15f;
                var r=p+q*Vector3.forward*.15f;
                var lEnd=l+q*new Vector3(-.08f,-.39f,0);
                var rEnd=r+q*new Vector3(.08f,-.39f,0);
                sim.Step(p,q,lEnd,rEnd,Vector3.zero);
                for(int i=0;i<sim.points.Length;i++){
                    var v=sim.points[i];
                    float d=(v-p-q*sim.pattern[i]).magnitude;
                    if(!(d<.65f)||v.y<.05f||(i<sim.width&&d>.0001f))throw new Exception(name+" belt or hem");
                    if(i>=sim.width)min=Mathf.Min(min,Mathf.Min(Distance(v,l,lEnd),Distance(v,r,rEnd)));
                }
                int end=sim.points.Length-1;
                float x=(sim.points[end]-p-q*sim.pattern[end]).x;
                if(frame==120)lag=x;
                if(frame>120&&frame<=154)after=Mathf.Max(after,Mathf.Abs(x-lag));
            }
            Console.WriteLine("{0} lag {1:F3}m, stop delta {2:F3}m, leg clearance {3:F3}m",name,lag,after,min);
            if(min<.18f||after<.025f)throw new Exception(name+" contact or inertia");
        }
    }
}
