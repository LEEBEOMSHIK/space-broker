using UnityEngine;
using System.Collections.Generic;
using static UnityEngine.Mathf;

namespace OriginOrbit
{
    public sealed partial class BrokerGame:MonoBehaviour
    {
        public Voyage Game {get;private set;}
        Voyage g=>Game;
        OrbitCatalog catalog;
        Camera eye;
        Shore shore;
        bool paused;
        int balance;
        AudioSource music,fx;
        readonly Dictionary<string,AudioClip> tunes=new Dictionary<string,AudioClip>();
        readonly List<AudioClip> sounds=new List<AudioClip>();
        readonly Dictionary<string,Texture2D> images=new Dictionary<string,Texture2D>();
        Texture2D glow;
        Font font;

        float W=>Screen.width;
        float H=>Screen.height;
        float u=>Min(W/1280,H/720);
        float scale=>Min(W/32,H/18);
        const string Wallet="SloSlice.Wallet.1";
        void Start(){
            Application.targetFrameRate=60;
            eye=gameObject.AddComponent<Camera>();eye.clearFlags=CameraClearFlags.SolidColor;
            sheet=new Material(Resources.Load<Shader>("FlightHud"));eye.backgroundColor=navy;eye.allowHDR=false;
#if SLICE_QA
            eye.enabled=false;eye.targetTexture=new RenderTexture(Screen.width,Screen.height,24,RenderTextureFormat.ARGB32);
#endif
            gameObject.AddComponent<AudioListener>();
            music=gameObject.AddComponent<AudioSource>();music.loop=true;music.volume=.26f;
            fx=gameObject.AddComponent<AudioSource>();fx.volume=.52f;
            foreach(var name in new[]{"departure","undertow","redline"})tunes[name]=Clip(name,Resources.Load<TextAsset>(name).bytes);
            var bank=Resources.Load<TextAsset>("slo-impacts").bytes;
            for(int i=0;i<84;i++)sounds.Add(Clip("Fx"+i,bank,i*36000,36000));
            Voyage.masks=Resources.Load<TextAsset>("hullMasks").bytes;
            LoadFleet();
            var mora=Resources.Load<TextAsset>("moraCombat").bytes;
            for(int i=0;i<8;i++)sounds.Add(Clip("Mora"+i,mora,i*36000,36000));
            var fleet=Resources.Load<TextAsset>("fleetAudio").bytes;
            for(int i=0;i<18;i++)sounds.Add(Clip("Fleet"+i,fleet,i*36000,36000));
            foreach(var name in new[]{"C","slo-scrap","slo-fleet","slo-nebula","waterline","berth","slo-limb","ruan-call"})images[name]=Resources.Load<Texture2D>(name);
            font=Font.CreateDynamicFontFromOSFont(new[]{"Malgun Gothic","맑은 고딕","Arial"},24);
            glow=new Texture2D(64,64,TextureFormat.RGBA32,false);
            for(int i=0;i<4096;i++){
                float f=Clamp01(1-Vector2.Distance(new Vector2(i%64,i/64),new Vector2(31.5f,31.5f))/32);
                glow.SetPixel(i%64,i/64,new Color(1,1,1,f*f));
            }
            glow.Apply();
            catalog=OrbitCatalog.Read(Resources.Load<TextAsset>("OrbitCatalog"));
            shore=new Shore(eye);
            balance=PlayerPrefs.GetInt(Wallet,0);
            Boot();
        }
        AudioClip Clip(string key,byte[] b,int offset=0,int len=0){
            if(len==0)len=b.Length;
            var data=new float[len/2];
            for(int i=0;i<data.Length;i++)data[i]=System.BitConverter.ToInt16(b,offset+2*i)/32768f;
            var clip=AudioClip.Create(key,data.Length,1,24000,false);clip.SetData(data,0);return clip;
        }
        void ResetRun(){
            int routeSeed=UnityEngine.Random.Range(0,4096);
#if SLICE_QA
            if(campaign&&fleetFilm)routeSeed=102;
            if(campaign&&!VoyageFilm.Active){
                routeSeed=100+book.serial;
                while(new Passage(routeSeed).design!=book.serial%3)routeSeed++;
            }
#endif
            Game=campaign?new Voyage(catalog,book,risk,visit,routeSeed):new Voyage(catalog);
            latched=false;music.mute=false;
            var variations=new int[18];
            g.Sound=group=>{
                int i=group>=18?92+group-18:group<14?group*6+(variations[group]++%6):84+(group-14)*2+variations[group]++%2;
#if SLICE_QA
                VoyageFilm.Cue(i);
#endif
                fx.PlayOneShot(sounds[i],i>=90?.51f:i>=88?1.05f:i>=84?.82f:i/6==7?.32f:.85f);
            };
            paused=false;SwitchMusic();
        }
        void SwitchMusic(){
            var song=tunes[g.stage==Stage.Orbit?"redline":g.Ground?"undertow":"departure"];
            if(music.clip!=song){music.clip=song;music.Play();}
        }
        public void Advance(Orders orders,float dt){
            var before=g.stage;
            int steps=Max(1,CeilToInt(dt*60));
            for(int i=0;i<steps;i++){
                g.Step(orders,dt/steps);
                if(before!=g.stage)break;
                orders.Slip=0;orders.Guard=orders.Skill=orders.Missile=orders.Manual=false;
                orders.Zoom=orders.Use=orders.Pair=orders.Beacon=orders.Swarm=orders.Burst=false;
            }
            if(before!=g.stage){
                SwitchMusic();
                if(g.stage==Stage.Settled&&g.paid){
                    if(campaign){if(book.Settle(g))Save();}
                    else balance+=g.Earnings;
                }
            }
        }
        Vector2 Map(Vector2 p,float h=0)=>g.Ground?shore.Screen(p,h):new Vector2(W/2+p.x*scale,H/2-p.y*scale);
        void Update(){
            elapsed+=Time.unscaledDeltaTime;noticeTime-=Time.unscaledDeltaTime;
            if(page==Page.Live&&g.Ground)shore.Frame(g);
#if SLICE_QA
            var pilot=FindAnyObjectByType<SliceCheck>();
            if(campaign&&VoyageFilm.Active)EarthPilot(pilot);
            else if(campaign)CampaignPilot(pilot);
            else if(VoyageFilm.Active){
                // Capture two complete simulation ticks, even across a scene transition.
                for(int tick=0;tick<2;tick++)
                    Advance(VoyageFilm.Input(pilot,g,tick),1f/60);
            }else Advance(pilot.Pilot(g),Min(.08f,Time.deltaTime));
#else
            if(page!=Page.Live){Choose(Keys());return;}
            bool back=Input.GetKeyDown(KeyCode.Escape);
            if(back&&g.stage!=Stage.Offer){paused=!paused;music.mute=paused;}
            if(paused){
                if(Input.GetKeyDown(KeyCode.Q))Application.Quit();
                if(Input.GetKeyDown(KeyCode.O))Options();
                if(Input.GetKeyDown(KeyCode.R)){music.mute=false;paused=false;Open(Page.Station);}
            }else{
                bool use=Input.GetKeyDown(KeyCode.E)||Input.GetKeyDown(KeyCode.Return);
                if(g.stage==Stage.Settled||g.stage==Stage.Lost){
                    if(use)Finish();
                }else{
                    var mouse=Input.mousePosition;
                    var dir=new Vector2(mouse.x,H-mouse.y)-Map(g.pos,g.Ground?1:0);
                    dir.y/=(g.Ground?-Sin(Shore.Pitch(g)*Deg2Rad):-1);
                    var k=new Orders{
                        Move=new Vector2((Input.GetKey(KeyCode.D)?1:0)-(Input.GetKey(KeyCode.A)?1:0),
                          (Input.GetKey(KeyCode.W)?1:0)-(Input.GetKey(KeyCode.S)?1:0)),
                        Aim=dir,Zoom=Input.GetKeyDown(KeyCode.V),Use=use,Back=back,Hold=Input.GetKey(KeyCode.E),
                        Fire=Input.GetMouseButton(0)||Input.GetKey(KeyCode.Space),
                        Bash=Input.GetMouseButtonDown(1)||Input.GetKeyDown(KeyCode.F),
                        Brake=Input.GetKey(KeyCode.S)||Input.GetMouseButton(1),
                        Burst=Input.GetKeyDown(KeyCode.LeftShift),Pair=Input.GetKeyDown(KeyCode.Alpha1),
                        Beacon=Input.GetKeyDown(KeyCode.Alpha2),Swarm=Input.GetKeyDown(KeyCode.U)
                    };
                    if(g.stage==Stage.Fork){k.Pair=Input.GetKeyDown(KeyCode.A)||Input.GetKeyDown(KeyCode.LeftArrow);k.Beacon=Input.GetKeyDown(KeyCode.D)||Input.GetKeyDown(KeyCode.RightArrow);}
                    if(g.Flying){
                        k.Skill=Input.GetKeyDown(KeyCode.H);k.Guard=Input.GetKeyDown(KeyCode.C);
                        k.Manual=Input.GetKeyDown(KeyCode.Y);k.Missile=Input.GetKeyDown(KeyCode.Q);
                        k.Slip=(Input.GetKeyDown(KeyCode.Z)?1:0)-(Input.GetKeyDown(KeyCode.X)?1:0);
                        k.Brake=Input.GetMouseButton(1);k.Bash=Input.GetKeyDown(KeyCode.F);}
                    GatherInput(ref k);
                    Advance(k,Min(.08f,Time.deltaTime));
                }
            }
#endif
            if(page==Page.Live&&(g.stage==Stage.Shore||g.Transit)){shore.Frame(g);shore.Draw(g);}
#if SLICE_QA
            eye.Render();
#endif
        }
        static readonly Color navy=new Color32(6,18,34,255), ink=new Color32(5,17,30,233),
            ice=new Color32(239,246,244,255),cyan=new Color32(101,229,219,255),gold=new Color32(255,200,121,255),
            red=new Color32(255,112,95,255),gray=new Color32(152,183,197,255);
        static Color Fade(Color c,float a){c.a=a;return c;}
        void Panel(float x,float y,float w,float h,Color accent){
            float bevel=Min(14*u,h*.23f);
            Box(x,y,w-bevel,h,ink);
            Tile(Texture2D.whiteTexture,new Vector2(x+w-bevel,y),Vector2.right*bevel,Vector2.up*(h-bevel),ink,all);
            var p=new Vector2(x+w-bevel,y+h);
            Bind(Texture2D.whiteTexture,ink);
            Quad(p,p-Vector2.up*bevel,p+new Vector2(bevel,-bevel),p,all);
            Line(p,p+new Vector2(bevel,-bevel),accent,2);
            Box(x,y,3*u,h*.56f,accent);Box(x+3*u,y,w-3*u,1,Fade(accent,.44f));
            Box(x,y+h*.63f,3*u,h*.37f,Fade(accent,.44f));
        }
        void Bar(float x,float y,float width,float n,Color c){
            Box(x,y,width,5*u,Fade(gray,.25f));Box(x,y,width*Clamp01(n),5*u,c);
        }
        void Ring(Vector2 p,float r,Color c,float h=1,int amount=40){
            Vector2 last=p+Vector2.right*r;
            for(int i=1;i<=amount;i++){
                float a=i*PI/20;var v=p+new Vector2(Cos(a),h*Sin(a))*r;
                Line(last,v,c,1.6f);last=v;
            }
        }
        void OnPostRender(){
            if(g==null)return;
            GL.PushMatrix();
            GL.LoadPixelMatrix(0,W,H,0);
            if(page!=Page.Live)ConsolePage();
            else if(g.stage==Stage.Crossing)Passage();
            else if(g.stage==Stage.Fork)Route();
            else if(campaign&&(g.stage==Stage.Offer||g.stage==Stage.Receipt||g.stage==Stage.Settled||g.stage==Stage.Lost))Result();
            else if(g.touchdown>0)Landing();
            else if(g.Flying||g.stage==Stage.Shore)Battle();
            else if(g.stage==Stage.Approach||g.stage==Stage.Ascent)Landing();
            else Card();
            if(paused&&page==Page.Live){
                Box(0,0,W,H,Fade(navy,.84f));
                Text(0,H*.41f,"항해 일시정지",32,ice,W,TextAnchor.MiddleCenter);
                Text(0,H*.53f,"Esc   계속     /     O   설정     /     R   항해 포기     /     Q   종료",18,cyan,W,TextAnchor.MiddleCenter);
            }
            Flush();GL.PopMatrix();
#if SLICE_QA
            if(VoyageFilm.Active&&campaign)WriteEarth();
            else if(VoyageFilm.Active)VoyageFilm.Write(g);
            else SliceCheck.Capture();
#endif
        }
        void Card(){
            bool trade=g.stage==Stage.Offer||g.stage==Stage.Receipt,done=g.stage==Stage.Settled,fail=g.stage==Stage.Lost;
            Backdrop(trade?"waterline":fail?"slo-limb":"berth",.32f);
            float x=W*.07f,y=H*.5f-202*u;
            Panel(x,y,580*u,404*u,gold);
            x+=34*u;
            Text(x,y+28*u,trade?"SLO     /     나루 급수 조합      •      루안":"ORIGIN  ORBIT       /       항해  01",16,gold);
            Text(x,y+66*u,trade?(g.sold?"정보 전송 완료":"슬로의 새 물길"):done?"정거장 귀환 완료":fail?"구조 신호 수신":"물길의 행방",37,ice);
            string[] lines=trade?(g.sold?new[]{"루안    “분석값이 맞아요. 여기라면 물을 길을 수 있어요.”","급수 조합에 수원 좌표와 수질을 전송했습니다.","원본 보관    /    선내 기록실     ·     +"+g.Earnings+" 아크"}:
                new[]{"루안    “물통은 충분해요. 어디서 채울지가 문제죠.”","모라    “석영층 아래 물이 흘러요. 이 좌표를 보세요.”","슬로  (−8, 5)    /    H₂O    ·    286 K    /    "+g.world.chart}):
                done?new[]{"모라     ·     C형 다목적 생활선     /     슬로 항해 정산","격파  "+g.kills+"     ·     석영  "+g.minerals+"     ·     파편  "+g.fragments,"정보 수익   +"+g.Earnings+" 아크       잔액   "+balance+" 아크"}:
                fail?new[]{"우주선 또는 우주복의 내구도가 소진됐습니다.","항해 중 모은 자료를 잃었습니다.","정거장 계좌    /    "+balance+" 아크"}:
                new[]{"“강물이 말라 가요. 새 수원을 찾으면 제가 살게요.”","슬로에서 물을 채취하고 석영 능선의 관측 기록을","확보해 주세요. 마을에서 기다릴게요.     — 루안"};
            for(int i=0;i<3;i++)Text(x,y+(145+38*i)*u,lines[i],18,i==2?cyan:ice);
            Text(x,y+276*u,trade?(g.sold?"정보 판매 완료    /    이륙은 착륙선에서":"기본 "+g.world.value+"   +   의뢰 "+g.world.bonus+" 아크     /     Esc  보류"):done||fail?"우주 정보상    /    모라":"C    다목적 생활선      /      모라   ·   로봇공학자",16,gray);
            Box(x,y+323*u,510*u,52*u,cyan);
            Text(x+18*u,y+332*u,"E      "+(trade?(g.sold?"대화 마치기":"수원 정보 판매     +"+(g.world.value+g.world.bonus)+" 아크"):done||fail?"다음 항해 준비":"의뢰 수락 후 출항"),19,navy);
            if(trade)Sprite("ruan-call",new Vector2(W*.755f,H*.5f),Min(W*.38f,470*u));
            else if(!done&&!fail){Bloom(new Vector2(.762f*W,H*.49f),310*u,Fade(cyan,.35f));Sprite("C",new Vector2(.762f*W,H*.49f),280*u,22);}
        }
        void Landing(){
            bool down=g.stage==Stage.Approach,land=g.touchdown>0;
            float h=g.height;
            if(land||h<6){
                float dust=(land?g.touchdown/1.65f:1-h/6)*(down||land?1:g.thrust);
                for(int i=0;i<56;i++){
                    float r=Repeat(i*.384f+g.time*1.26f,1),a=i*23.72f;
                    var p=shore.Screen(g.ship+new Vector2(g.Transit?g.pos.x:0,(down?-.23f:.23f)*h)+new Vector2(Sin(a),Cos(a))*(.8f+4*r),.08f+r*.47f);
                    Bloom(p,(42+132*r)*u,Fade(new Color(1,.72f,.45f),.36f*dust*Sin(r*PI)));
                }
            }
            float y=H-99*u;
            float x=30*u;
            Color accent=shore.heat>.38f?new Color(1,.5f,.22f):cyan;
            Panel(x,y,262*u,69*u,accent);
            Text(x+17*u,y+6*u,g.world.name+"    /    "+(land?"착륙 완료":down?h>5200?"대기권 진입":h>75?"지표 접근":"착륙 절차":"궤도 상승"),16,accent);
            Text(x+17*u,y+32*u,land?"모라    ·    하선 준비":(h>=1000?(h/1000).ToString("F1")+" km":h.ToString("F1")+" m")+"     "+(down?"↓  ":"↑  ")+(g.descent>=1000?(g.descent/1000).ToString("F1")+" km/s":g.descent.ToString("F1")+" m/s"),18,ice);
            if(land)return;
            Panel(W-344*u,y,314*u,69*u,gold);
            Text(W-326*u,y+5*u,down?"A D   진입 편차    "+g.pos.x.ToString("+0.0;-0.0;0")+" m":"W   주추진     /     A D   기체 선회",16,ice);
            Text(W-326*u,y+33*u,down?(h>75?"중앙 정렬   ·   지상 75 m부터 감속":"S   역추진      착지 한계 4.0 m/s"):"이탈 고도     136 km",15,down&&h<22&&g.descent>4?red:gold);
            if(down){
                float mid=W*.5f;
                for(int i=-10;i<=10;i++)Box(mid+i*13*u,y+34*u,2*u,(i%5==0?13:6)*u,Abs(i)<=3?cyan:ice);
                Box(mid+(g.pos.x*13-2)*u,y+24*u,4*u,26*u,gold);
            }else Bar(W-325*u,y+58*u,270*u,g.climb/11.88f,cyan);
            if(g.clock<.42f)Box(0,0,W,H,Fade(navy,1-g.clock/.42f));
        }
    }
}
