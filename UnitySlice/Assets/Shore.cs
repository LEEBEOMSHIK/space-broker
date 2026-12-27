using UnityEngine;
using System.Collections.Generic;
using System.IO;
using static UnityEngine.Mathf;

namespace OriginOrbit
{
    // Shared Blender slots, in metres. X is forward on the suit and the weapon.
    public sealed partial class Shore
    {
        readonly Camera eye;
        readonly Mesh bed;
        readonly Mesh decal;
        readonly Material shade;
        readonly Dictionary<string,Mesh> slots=new Dictionary<string,Mesh>();
        readonly Material metal, earth, suit, trace;
        bool crew,drawingCreature;
        Material fauna;
        readonly MaterialPropertyBlock props=new MaterialPropertyBlock();
        public static Vector3 At(Vector2 p,float h=0)=>new Vector3(p.x,h,p.y);
        public Shore(Camera cam){
            eye=cam;var shader=Resources.Load<Shader>("Slo");
            suit=new Material(shader){renderQueue=2010};
            suit.SetFloat("_Crew",1);
            trace=new Material(Resources.Load<Shader>("Trace"));
            metal=new Material(shader);earth=new Material(shader);earth.SetFloat("_Terrain",1);
            shade=new Material(Resources.Load<Shader>("Footing"));
            decal=new Mesh{
                vertices=new[]{new Vector3(-1,0,-1),new Vector3(-1,0,1),new Vector3(1,0,1),new Vector3(1,0,-1)},
                uv=new[]{Vector2.zero,Vector2.up,Vector2.one,Vector2.right},
                triangles=new[]{0,1,2,0,2,3}
            };
            InitFlight();
            FitPanels();
            fauna=new Material(Resources.Load<Shader>("Fauna"));
            foreach(var key in new[]{"rime","stackVent","observatory","compressor","bellRib","iceFoil","fieldBelt","prismCrest","brineGills","carapace","iris"})Load(key);
            System.Buffer.BlockCopy(Resources.Load<TextAsset>("moraRun").bytes,0,capture,0,capture.Length*4);
            foreach(var key in new[]{"kneeHub","elbowHub","shard","shelf0","shelf1","shelf2","talus0","talus1","fan0","fan1","fan2","rushes"})Load(key);
            projection=new Material(Resources.Load<Shader>("Cast"));

            float[] h=new float[144];System.Buffer.BlockCopy(Resources.Load<TextAsset>("terrace").bytes,0,h,0,576);
            var v=new List<Vector3>();var tri=new List<int>();
            for(int j=0;j<=160;j++)for(int i=0;i<=160;i++){
                int z=v.Count;
                float x=Grid(i),y=Grid(j);
                float relief=SmoothStep(0,1,(Max(Abs(x),Abs(y))-22)/54);
                float ridge=PerlinNoise(x*.024f+1,y*.024f+1);
                v.Add(new Vector3(x,-.03f+h[i%12*12+j%12]*.07f+relief*(ridge*ridge*22-2),y));
                if(i*j>0)tri.AddRange(new[]{z-162,z-1,z,z-162,z,z-161});
            }
            bed=new Mesh();bed.SetVertices(v);bed.SetTriangles(tri,0);bed.RecalculateNormals();
            foreach(string name in new[]{"bot.body","bot.boot","bot.helmet","bot.leg","bot.sleeve","glove","bot.R","bot.M","bot.M.claw","stack1","stack3","veinBed","drone","intake","stock","cistern","shelter","relay","parcel","rawMineral","surveyMast"})Load(name);
            for(int i=0;i<9;i++)Load("spire"+i);
            MakeBanks();
        }
        void Load(string name){
            using(var r=new BinaryReader(new MemoryStream(Resources.Load<TextAsset>(name).bytes))){
                int n=r.ReadInt32();var triangles=new int[r.ReadInt32()];
                var vertices=new Vector3[n];var normals=new Vector3[n];var colors=new Color32[n];
                for(int i=0;i<n;i++){
                    vertices[i]=new Vector3(r.ReadSingle(),r.ReadSingle(),r.ReadSingle());
                    normals[i]=new Vector3(r.ReadSingle(),r.ReadSingle(),r.ReadSingle());
                    colors[i]=new Color32(r.ReadByte(),r.ReadByte(),r.ReadByte(),r.ReadByte());
                }
                for(int i=0;i<triangles.Length;i++)triangles[i]=r.ReadInt32();
                slots[name]=new Mesh{name=name,vertices=vertices,normals=normals,colors32=colors,triangles=triangles};
            }
        }
        void Part(string id,Vector3 p,Quaternion q,float size=1,Color? tint=null){
            props.SetColor("_Tint",tint??Color.white);
            var model=Matrix4x4.TRS(p,q,Vector3.one*size);
            Graphics.DrawMesh(slots[id],model,crew?suit:drawingCreature?fauna:metal,0,eye,0,props);
            if(_aboveGround<=70&&(crew||id=="cHull"||id=="heart"||id=="tideRay"||id=="geode"||id=="crown"||id=="bellRib"||id=="iceFoil"||id=="observatory"||id=="compressor"||id=="stackVent"||id=="rime"||id=="pincer"||id=="shelter"||id=="intake"||id=="cistern"||id.StartsWith("shelf")))
                Graphics.DrawMesh(slots[id],model,projection,0,eye,0,props);
            if(crew)Graphics.DrawMesh(slots[id],model,trace,0,eye);
        }
        void Static(string id,Vector2 p,float scale,float h=0,float a=0){
            Part(id,At(p,h),Quaternion.Euler(0,a,0),scale);
        }
        public Vector2 Screen(Vector2 p,float h=0){
            var v=eye.WorldToScreenPoint(At(p,h));return new Vector2(v.x,UnityEngine.Screen.height-v.y);
        }
        public static float Pitch(Voyage g)=>52-g.inspect*(24-7*g.focus);
        public void Frame(Voyage g){
            if(g.Transit||g.touchdown>0){FlightCamera(g);return;}
            eye.orthographic=true;
            eye.orthographicSize=Max(Lerp(6.05f+g.focus*1.13f,2.82f+g.focus*1.12f,g.inspect),4.95f/eye.aspect);
            var rot=Quaternion.Euler(Pitch(g),0,0);
            var focus=Vector2.Lerp(g.pos,g.arena,g.focus*.29f);
            eye.transform.SetPositionAndRotation(At(focus,.46f+.34f*g.inspect)+impactOffset(g)-rot*Vector3.forward*36,rot);
        }
        void Shadow(Vector2 p,float radius){
            var center=At(p,.015f)+Vector3.right*radius*.28f;
            Graphics.DrawMesh(decal,Matrix4x4.TRS(center,Quaternion.identity,new Vector3(radius*1.28f,1,radius*.82f)),shade,0,eye);
        }
        public void Draw(Voyage g){
            _aboveGround=g.Transit?g.height:0;
            Shader.SetGlobalFloat("_Province",g.Region);
            Flight(g);
            if(g.Transit&&g.height>=750)return;
            Graphics.DrawMesh(bed,Matrix4x4.identity,earth,0,eye);
            Landscape(g);
            if(!g.Transit)Shadow(g.pos,.82f);Shadow(g.ore,1.45f);
            Shadow(g.post+new Vector2(1,1.9f),2.75f);Shadow(g.post+new Vector2(4,1),1.9f);
            foreach(var rock in g.rocks)Shadow(rock,1.28f);
            foreach(var enemy in g.foes)Shadow(enemy.p,enemy.scale*1.22f);
            for(int i=0;i<77;i++){
                float x=Sin(i*12.772f)*29,z=(i%2==0?1:-1)*(12+Abs(Cos(i*17.31f))*9);
                Static(i%2==0?"stack1":"stack3",new Vector2(x,z),.45f+i%7*.47f,0,i*57);
            }
            for(int i=0;i<g.rocks.Length;i++)Static(g.Region==1?"rime":g.Region==2?"stackVent":"shelf"+i%3,g.rocks[i],.91f,0,g.rocks[i].x*71);
            Static(g.Region==1?"observatory":g.Region==2?"compressor":"intake",g.spring+Vector2.up*1.6f,.72f);
            Static(g.Region==1?"observatory":g.Region==2?"compressor":"shelter",g.post+new Vector2(1,1.9f),1.15f);
            if(g.Region!=0){
                for(int i=-6;i<=6;i++){
                    float x=i*3.48f;
                    Static(g.Region==1?"rime":"stackVent",new Vector2(x,11.2f+Sin(i*55)),1.5f+Cos(i*13)*.83f,0,i*64);
                    if(i%2==0)Static(g.Region==1?"observatory":"compressor",new Vector2(x+2,15),2,0,i*31);
                }
            }
            Static("cistern",g.post+new Vector2(4,1),.9f);
            Static("stock",g.post+new Vector2(2,-.9f),.92f);
            Static("relay",g.ship+new Vector2(-2,1),.58f);
            Static("surveyMast",g.post+new Vector2(-1,1.6f),.8f);
            Static("veinBed",g.ore,1);
            if(g.minerals==0)for(int i=0;i<9;i++)Static("spire"+i,g.ore,1.12f);
            if(g.cleared&&!g.secured)Static("parcel",g.reward,1.5f,.68f,g.time*55);
            foreach(var p in g.loot)Static("rawMineral",p,.21f,.24f,g.time*60);
            if(g.Transit||g.touchdown>.4f)return;
            Fragments(g);
            drawingCreature=true;
            foreach(var t in g.foes)Creature(g,t);
            drawingCreature=false;
            props.Clear();
            for(int i=0;i<g.Drones;i++)Part("drone",At(g.Drone(i),1.6f+.13f*Sin(i+g.time*5)),Quaternion.Euler(0,g.time*90,0),.4f,new Color(.6f,1.5f,2));
            crew=true;Mora(g);crew=false;
        }
    }
}
