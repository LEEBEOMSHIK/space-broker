#if SLICE_QA
using System;
using System.Collections.Generic;
using System.IO;
using System.Net.Sockets;
using UnityEngine;
using OriginOrbit;

// Recorder transport is compiled out of the playable build.
static class VoyageFilm
{
    static TcpClient client;
    static BinaryWriter output;
    static Texture2D frame;
    static int count,half;
    static bool done;
    static readonly List<int> cues=new List<int>();
    public static bool Active=>output!=null;
    public static void Open(){
        if(!int.TryParse(Environment.GetEnvironmentVariable("SLO_FILM_PORT"),out var port))return;
        client=new TcpClient("127.0.0.1",port);
        output=new BinaryWriter(client.GetStream());
        Time.captureFramerate=30;
        Application.quitting+=()=>{output.Dispose();client.Close();};
    }
    public static void Cue(int id){
        if(Active)cues.Add(id+half*128);
    }
    public static Orders Input(SliceCheck driver,Voyage g,int tick){
        half=tick;
        // Give each conversation page time to read. These are regular player inputs.
        if(g.stage==Stage.Berth||g.stage==Stage.Offer||g.stage==Stage.Receipt)
            return new Orders{Use=g.clock>(g.stage==Stage.Receipt?3.4f:4.8f)};
        if(g.stage==Stage.Settled||g.stage==Stage.Lost)return default;
        var k=driver.Pilot(g);
        if(g.stage==Stage.Approach)k.Brake=g.height<14.5f;
        return k;
    }
    public static void SetTick(int tick){half=tick;}
    public static void Write(Voyage g,int meta=-1,bool finished=false,bool success=false){
        if(done)return;
        if(!frame)frame=new Texture2D(Screen.width,Screen.height,TextureFormat.RGB24,false);
        frame.ReadPixels(new Rect(0,0,frame.width,frame.height),0,0,false);
        byte[] jpeg=frame.EncodeToJPG(92);
        done=meta>=0?finished:g.stage==Stage.Settled&&g.clock>=4||g.stage==Stage.Lost||g.time>=160;
        output.Write(jpeg.Length);
        output.Write(count++);
        output.Write(meta>=0?count/30f:g.time);
        output.Write(meta>=0?meta:(int)g.stage);
        output.Write(g.minerals);
        output.Write(g.phase);
        output.Write(g.kills);
        output.Write(g.Earnings);
        output.Write((g.sample?1:0)|(g.secured?2:0)|(g.analyzed?4:0)|(g.paid?8:0)|(g.Boss!=null?16:0)|(done?32:0));
        output.Write(g.Drones);
        output.Write(cues.Count);
        foreach(int c in cues)output.Write((byte)c);
        cues.Clear();
        output.Write(jpeg);
        if(done){output.Flush();Application.Quit((meta>=0?success:g.paid)?0:2);}
    }
}
#endif
