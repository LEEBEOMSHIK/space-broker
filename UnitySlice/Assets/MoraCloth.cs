using UnityEngine;
using static UnityEngine.Mathf;

namespace OriginOrbit
{
    public sealed partial class Shore
    {
        readonly Vector3[] legs=new Vector3[2];
        readonly PanelPhysics[] panels=new PanelPhysics[2];
        readonly Mesh[] fabric=new Mesh[2];
        Material textile;
        Vector3 lastHip,lastLeft,lastRight;
        Quaternion lastBelt;
        float lastStep=-1;
        void FitPanels(){
            textile=new Material(Resources.Load<Shader>("Textile"));
            for(int s=0;s<2;s++){
                var model=new PanelPhysics(Resources.Load<TextAsset>(s==0?"ToolskirtL":"ToolskirtR").bytes);
                panels[s]=model;
                var uv=new Vector2[model.points.Length];
                int w=model.width,h=model.rows,k=0;
                var index=new int[(w-1)*(h-1)*6];
                for(int i=0;i<uv.Length;i++){
                    uv[i]=new Vector2((i%w)/(float)(w-1),(i/w)/(float)(h-1));
                    if(i<w||i%w==0)continue;
                    index[k++]=i-w-1;index[k++]=i-w;index[k++]=i;
                    index[k++]=i;index[k++]=i-1;index[k++]=i-w-1;
                }
                fabric[s]=new Mesh{name="Mora canvas "+s,vertices=model.pattern,uv=uv,triangles=index};
                fabric[s].MarkDynamic();
            }
        }
        void Drape(Voyage g,Vector3 hip,Quaternion belt){
            const float dt=1f/120;
            float since=g.time-lastStep;
            if(lastStep<0||since<0||since>.16f||(hip-lastHip).sqrMagnitude>2.25f){
                foreach(var panel in panels)panel.Reset(hip,belt);
                lastStep=g.time;
            }else if(since>=dt){
                int count=FloorToInt(since/dt);
                float remainder=since-count*dt;
                for(int j=0;j<count;j++){
                    float t=(j+1)*dt/since;
                    var root=Vector3.Lerp(lastHip,hip,t);
                    var mount=Quaternion.Slerp(lastBelt,belt,t);
                    var wind=new Vector3(3+2*Sin(g.time*3.45f),0,1.8f*Sin(g.time*4.7f))-At(g.speed)*3.4f;
                    foreach(var panel in panels)
                        panel.Step(root,mount,Vector3.Lerp(lastLeft,legs[0],t),Vector3.Lerp(lastRight,legs[1],t),wind);
                }
                lastStep=g.time-remainder;
            }
            lastHip=hip;lastLeft=legs[0];lastRight=legs[1];lastBelt=belt;
            for(int i=0;i<2;i++){
                Mesh m=fabric[i];
                m.vertices=panels[i].points;m.RecalculateNormals();m.RecalculateBounds();
                Graphics.DrawMesh(m,Matrix4x4.identity,textile,0,eye);
                Graphics.DrawMesh(m,Matrix4x4.identity,projection,0,eye);
                Graphics.DrawMesh(m,Matrix4x4.identity,trace,0,eye);
            }
        }
    }
}
