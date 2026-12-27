using UnityEngine;
using static UnityEngine.Mathf;
namespace OriginOrbit
{
    public sealed partial class BrokerGame
    {
        enum Page { Live, Title, Prologue, Difficulty, Station, Contract, Archive, Epilogue, Restart, Options, Hangar }
        enum Key { None, Accept, Return, Left, Right, First, Second, Third, View, Salvage, Menu }
        Page page,previous;
        int leaf,cursor;
        float elapsed,noticeTime;
        string notice="";
        bool risk,visit,muted,automatic,latched;
        Logbook book,prior;
        const string SaveKey="OriginOrbit.Story.1";
        bool campaign=true;
        void Boot(){
#if SLICE_QA
            campaign=System.Environment.GetEnvironmentVariable("ORIGIN_CAMPAIGN")=="1";
            if(!campaign){ResetRun();return;}
            book=new Logbook();
#else
            book=Restore(PlayerPrefs.GetString(SaveKey,""))??Restore(PlayerPrefs.GetString(SaveKey+".prev",""))??new Logbook{funds=Max(0,balance)};
            muted=PlayerPrefs.GetInt("OriginOrbit.Muted")==1;
            automatic=PlayerPrefs.GetInt("OriginOrbit.Gather")==1;
            AudioListener.volume=muted?0:1;
#endif
            ResetRun();Open(Page.Title);
        }
        static Logbook Restore(string json){
            if(string.IsNullOrEmpty(json))return null;
            try{
                var b=JsonUtility.FromJson<Logbook>(json);
                return b!=null&&b.Valid?b:null;
            }catch(System.ArgumentException){return null;}
        }
        void Save(){
            if(!book.Valid)throw new System.InvalidOperationException("Invalid station account");
            balance=book.funds;
#if !SLICE_QA
            var old=PlayerPrefs.GetString(SaveKey,"");
            if(Restore(old)!=null)PlayerPrefs.SetString(SaveKey+".prev",old);
            PlayerPrefs.SetString(SaveKey,JsonUtility.ToJson(book));
            PlayerPrefs.Save();
#endif
        }
        void Open(Page p){
            page=p;leaf=0;elapsed=noticeTime=0;latched=false;
            if(p==Page.Station){risk=visit=false;cursor=0;}
            if(p==Page.Hangar)cursor=book.craft;
            if(p==Page.Difficulty)cursor=book.rank;
            if(p==Page.Contract){risk=false;visit=book.endings==1;}
            if(p!=Page.Live&&music.clip!=tunes["departure"]){music.clip=tunes["departure"];music.Play();}
        }
        void Notify(string msg){notice=msg;noticeTime=2;}
        void Options(){previous=page;Open(Page.Options);}
        static Key Keys(){
            if(Input.GetKeyDown(KeyCode.Escape))return Key.Return;
            if(Input.GetKeyDown(KeyCode.E)||Input.GetKeyDown(KeyCode.Return))return Key.Accept;
            if(Input.GetKeyDown(KeyCode.Alpha1))return Key.First;
            if(Input.GetKeyDown(KeyCode.Alpha2))return Key.Second;
            if(Input.GetKeyDown(KeyCode.Alpha3))return Key.Third;
            if(Input.GetKeyDown(KeyCode.A)||Input.GetKeyDown(KeyCode.LeftArrow))return Key.Left;
            if(Input.GetKeyDown(KeyCode.D)||Input.GetKeyDown(KeyCode.RightArrow))return Key.Right;
            if(Input.GetKeyDown(KeyCode.Tab))return Key.View;
            if(Input.GetKeyDown(KeyCode.R))return Key.Salvage;
            if(Input.GetKeyDown(KeyCode.O))return Key.Menu;
            return Key.None;
        }
        void Choose(Key k){
            if(k==Key.None)return;
            bool ok=k==Key.Accept,back=k==Key.Return;
            g.Sound?.Invoke(11);
            switch(page){
                case Page.Title:
                    if(ok)Open(book.opened?Page.Station:Page.Prologue);
                    else if(k==Key.Menu)Options();
                    else if(k==Key.Salvage&&book.opened)Open(Page.Restart);
                    else if(back)Application.Quit();
                    break;
                case Page.Restart:
                    if(k==Key.Salvage){prior=book;book=new Logbook();Open(Page.Prologue);}
                    else if(back)Open(Page.Title);
                    break;
                case Page.Prologue:
                    if(back){if(leaf>0)leaf--;else {if(prior!=null)book=prior;prior=null;Open(Page.Title);}}
                    else if(ok&&++leaf>=3)Open(Page.Difficulty);
                    break;
                case Page.Difficulty:
                    if(back){if(prior!=null)book=prior;prior=null;Open(book.opened?Page.Station:Page.Title);}
                    else if(k==Key.Left||k==Key.Right)cursor=(cursor+(k==Key.Left?2:1))%3;
                    else if(ok){prior=null;book.opened=true;book.rank=cursor;Save();Open(Page.Station);}
                    break;
                case Page.Station:
                    if(back)Open(Page.Title);
                    else if(k==Key.View)Open(Page.Archive);
                    else if(k==Key.Menu)Options();
                    else if(k==Key.Third)Open(Page.Difficulty);
                    else if(k==Key.First||k==Key.Second){
                        if(book.Fit(k==Key.First)){Save();Notify("격납고   /   개조 완료");}
                        else Notify("석영 3개가 필요합니다. 최대 강화는 +3입니다.");
                    }else if(k==Key.Salvage){
                        if(book.Salvage()){Save();Notify("회수한 파편에서 석영 3개를 추출했습니다.");}
                        else Notify("파편 10개가 필요합니다.");
                    }else if(ok){
                        if(book.charts>book.research){
                            if(book.Research(catalog)){Save();Notify(Logbook.Tech[book.research-1]+" 연구 완료");}
                            else Notify("연구비 부족");
                        }else if(book.endings==3)Open(Page.Archive);
                        else Open(Page.Hangar);
                    }
                    break;
                case Page.Archive:
                    if(back||ok)Open(Page.Station);
                    else if(k==Key.First&&(book.endings&1)>0){visit=false;Open(Page.Epilogue);}
                    else if(k==Key.Second&&(book.endings&2)>0){visit=true;Open(Page.Epilogue);}
                    break;
                case Page.Hangar:
                    if(back)Open(Page.Station);
                    else if(k==Key.Left||k==Key.Right){cursor=(cursor+(k==Key.Left?10:1))%11;g.Sound?.Invoke(33);}
                    else if(ok){book.craft=cursor;Save();Open(Page.Contract);}
                    break;
                case Page.Contract:
                    if(back)Open(Page.Hangar);
                    else if(k==Key.First&&book.charts<3)risk=!risk;
                    else if((k==Key.Left||k==Key.Right)&&book.charts==3&&book.endings==0)visit=!visit;
                    else if(ok){ResetRun();Open(Page.Live);Advance(new Orders{Use=true},1f/60);}
                    break;
                case Page.Epilogue:
                    if(ok&&++leaf>=3)Open(Page.Station);
                    else if(back&&leaf>0)leaf--;
                    break;
                case Page.Options:
                    if(k==Key.First){muted=!muted;AudioListener.volume=muted?0:1;}
                    else if(k==Key.Second)automatic=!automatic;
                    else if(k==Key.Third)Screen.fullScreen=!Screen.fullScreen;
                    if(ok||back){
#if !SLICE_QA
                        PlayerPrefs.SetInt("OriginOrbit.Muted",muted?1:0);
                        PlayerPrefs.SetInt("OriginOrbit.Gather",automatic?1:0);PlayerPrefs.Save();
#endif
                        Open(previous);
                    }
                    break;
            }
        }
        void Finish(){
            Open(g.paid&&g.mission==3?Page.Epilogue:Page.Station);
        }
        void GatherInput(ref Orders k){
            if(!automatic||g.stage!=Stage.Shore||g.Fighting||g.touchdown>0){latched=false;return;}
            if(k.Move.sqrMagnitude>0||!g.Prompt.StartsWith("E 홀드"))latched=false;
            else if(k.Use)latched=!latched;
            k.Hold=latched;
        }
    }
}
