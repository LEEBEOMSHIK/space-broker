using System;
using System.Collections.Generic;
using UnityEngine;

namespace OriginOrbit
{
    // One column per leg, plus the origin and the destination. Same branching constraints as slo-route.js.
    public sealed class Passage
    {
        public sealed class Node
        {
            public string id,title,gift;
            public int[] patrol;
            public int depth,index,heal;
            public readonly List<Node> next=new List<Node>();
            public bool visited,visible,reachable;
            public bool Quiet=>patrol.Length==0;
            public string Description=>id=="flag"?"기함 격파":Quiet?"통과":"적 "+patrol.Length+"기";
        }
        public readonly List<List<Node>> layers=new List<List<Node>>();
        public readonly List<string> rewards=new List<string>();
        public readonly int design;
        public string BossName=>new[]{"이클립스","시타델","고대 관측기"}[design];
        public int Total=>layers.Count-2;
        public Node current;
        public int selected,range=1,level,chain;
        public float reserve;
        public const int DockRepair=30, DockGuard=5;
        public readonly int ChainPower,ChainGuard;
        public readonly float ChainPierce;
        public const float ReserveFraction=.11f;
        public bool CombatChain=>chain>=3;
        public bool earned;
        public Node Choice=>current.next[selected];
        public bool Final=>current.depth==Total;
        readonly System.Random random;
        public bool Has(string id)=>rewards.Contains(id);
        public float Power=>level*10+(CombatChain?ChainPower:chain==2?23:0)+(Has("belt")?35:0)+(Has("wreck")?30:0)
            +(Has("rack")?45:0)+(Has("elite")?35:0)+(Has("storm")?20:0)+(Has("raiders")?15:0)-(Has("merchant")?10:0);
        public float Guard=>level*5+(CombatChain?ChainGuard:chain==2?9:0)+(Has("lee")?10:0)+(Has("dock")?DockGuard:0)+(Has("haven")?8:0)+(Has("signal")?5:0);
        public Passage(int seed,int rank=1){
            ChainPower=rank==2?60:52;
            ChainGuard=rank==2?24:16;
            ChainPierce=rank==2?.23f:.18f;
            random=new System.Random(seed);
            design=random.Next(3);
            int extra=random.Next(4);
            bool swap=random.Next(2)>0;
            Add(Group(Make("port","출발","",0)));
            Add(Group(Make("relay","관측 중계기","두 구역 앞 탐지",15,1,0,1),Make("belt","파편대","화력 +35%",15,2,0,2,1)));
            var outer=new List<List<Node>>{
                Group(Make("jet","분사 회랑","추력 +22%",30,0,1,0,2),Make("dock","정비소","예비 수리 · 방어 +"+DockGuard+"%",DockRepair),Make("array","집광탑","보조 레이저",30,2,1,1,2)),
                Group(Make("convoy","호위선단",swap?"반응 장갑":"유도 미사일",swap?30:15,0,1,1,0,2),Make("forge","궤도 공창",swap?"유도 미사일":"반응 장갑",swap?15:30,2,2,0,1))
            };
            Shuffle(outer);foreach(var layer in outer)Add(layer);
            Add(Group(Make("gate","봉쇄선","봉쇄 해제",20,3,0,1,2)));
            var specials=new List<List<Node>>{
                Group(Make("merchant","암시장","수리 · 화력 −10%",55),Make("elite","정예대","화력 +35%",15,3,2,1,2,0)),
                Group(Make("signal","잔향","탐지 +2 · 방어 +5%",0),Make("raiders","약탈단","화력 +15%",25,1,0,2,1)),
                Group(Make("storm","전자 폭풍","화력 +20%",0),Make("haven","정박항","방어 +8%",10))};
            Shuffle(specials);
            var inner=new List<List<Node>>{
                Group(Make("wreck","난파선","화력 +30%",0),Make("lee","그늘길","방어 +10%",0)),
                Group(Make("cache","보급고","긴급 수리",40),Make("rack","가속 궤도","화력 +45%",0))};
            inner.AddRange(specials.GetRange(0,extra));Shuffle(inner);
            foreach(var layer in inner)Add(layer);
            Add(Group(Make("flag",BossName,"항로 보고서",20,4)));
            Add(Group(Make("goal","목적지","진입",0)));
            for(int d=0;d<=Total;d++){
                var a=layers[d];var b=layers[d+1];
                int fork=a.Count==2&&b.Count==2?random.Next(3):0;
                foreach(var n in a)foreach(var m in b){
                    if(b.Count==3&&(m.index<n.index||m.index>n.index+1))continue;
                    if(a.Count==3&&b.Count==2&&n.index!=1&&m.index!=n.index/2)continue;
                    if(fork==n.index+1&&n.index!=m.index)continue;
                    n.next.Add(m);
                }
            }
            current=layers[0][0];current.visited=true;Reveal();
        }
        Node Make(string id,string title,string gift,int heal,params int[] enemies){
            int rotation=random.Next(3);
            for(int i=0;i<enemies.Length;i++)if(enemies[i]<3)enemies[i]=(rotation+enemies[i])%3;
            Shuffle(enemies);
            return new Node{id=id,title=title,gift=gift,heal=heal,patrol=enemies};
        }
        void Shuffle<T>(IList<T> a){
            for(int i=a.Count-1;i>0;i--){int j=random.Next(i+1);T t=a[i];a[i]=a[j];a[j]=t;}
        }
        List<Node> Group(params Node[] nodes)=>new List<Node>(nodes);
        void Add(List<Node> layer){
            Shuffle(layer);
            for(int i=0;i<layer.Count;i++){layer[i].depth=layers.Count;layer[i].index=i;}
            layers.Add(layer);
        }
        void Reveal(){
            foreach(var layer in layers)foreach(var n in layer){n.reachable=n==current;n.visible=n.visited||n.id=="goal";}
            foreach(var layer in layers)foreach(var n in layer)if(n.reachable)
                foreach(var m in n.next){m.reachable=true;m.visible|=m.depth<=current.depth+range;}
        }
        public void Enter(){
            current=Choice;selected=0;earned=false;
        }
        public void Collect(){
            if(earned||current.depth==0||current.depth>Total)throw new InvalidOperationException("Invalid reward");
            earned=current.visited=true;
            rewards.Add(current.id);
            if(current.depth<4&&!current.Quiet){level++;chain++;}
            if(current.id=="dock")chain=0;
            if(current.id=="relay")range=2;
            if(current.id=="signal")range+=2;
            Reveal();
        }
    }
}
