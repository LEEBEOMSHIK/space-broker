using UnityEngine;
using static UnityEngine.Mathf;
namespace OriginOrbit
{
    public sealed partial class BrokerGame
    {
        Material sheet;
        Texture current;
        void Bind(Texture texture, Color tint,bool mask=false){
            if(current!=texture){
                Flush();
                current=texture;
                sheet.mainTexture=current;sheet.SetFloat("_Mask",mask?1:0);sheet.SetPass(0);GL.Begin(GL.QUADS);
            }
            GL.Color(tint);
        }
        void Flush(){if(current!=null)GL.End();current=null;}
        static void Corner(Vector2 p,float u,float v){GL.TexCoord2(u,v);GL.Vertex3(p.x,p.y,0);}
        static void Quad(Vector2 a,Vector2 b,Vector2 c,Vector2 d,Rect uv){
            Corner(a,uv.xMin,uv.yMax);Corner(b,uv.xMax,uv.yMax);
            Corner(c,uv.xMax,uv.yMin);Corner(d,uv.xMin,uv.yMin);
        }
        static readonly Rect all=new Rect(0,0,1,1);
        void Tile(Texture tex,Vector2 p,Vector2 right,Vector2 down,Color color,Rect uv){
            Bind(tex,color);Quad(p,p+right,p+right+down,p+down,uv);
        }
        void Box(float x,float y,float w,float h,Color c){
            Tile(Texture2D.whiteTexture,new Vector2(x,y),new Vector2(w,0),new Vector2(0,h),c,all);
        }
        void Text(float x,float y,string s,float size,Color c,float width=0,TextAnchor align=TextAnchor.MiddleLeft){
            Flush();
            int fs=Max(10,RoundToInt(size*u));
            var style=FontStyle.Bold;
            font.RequestCharactersInTexture(s,fs,style);
            CharacterInfo glyph;
            float advance=0;
            if(align==TextAnchor.MiddleCenter){
                foreach(char ch in s)if(font.GetCharacterInfo(ch,out glyph,fs,style))advance+=ch==' '?fs*.32f:glyph.advance;
                x+=(width-advance)*.5f;
            }
            x=Round(x);y=Round(y+fs*1.21f);
            Bind(font.material.mainTexture,c,true);
            foreach(char ch in s){
                if(!font.GetCharacterInfo(ch,out glyph,fs,style))continue;
                float l=x+glyph.minX,r=x+glyph.maxX,b=y-glyph.minY,t=y-glyph.maxY;
                Corner(new Vector2(l,t),glyph.uvTopLeft.x,glyph.uvTopLeft.y);
                Corner(new Vector2(r,t),glyph.uvTopRight.x,glyph.uvTopRight.y);
                Corner(new Vector2(r,b),glyph.uvBottomRight.x,glyph.uvBottomRight.y);
                Corner(new Vector2(l,b),glyph.uvBottomLeft.x,glyph.uvBottomLeft.y);
                x+=ch==' '?fs*.32f:glyph.advance;
            }
        }
        void Line(Vector2 a,Vector2 b,Color c,float weight=2){
            var d=b-a;var w=new Vector2(-d.y,d.x).normalized*weight*u;
            Tile(Texture2D.whiteTexture,a-w*.5f,d,w,c,all);
        }
        void Bloom(Vector2 p,float r,Color c){
            Tile(glow,p-Vector2.one*r,new Vector2(2*r,0),new Vector2(0,2*r),c,all);
        }
        void Sprite(string id,Vector2 center,float width,float angle=0,int cell=-1,Color? tint=null){
            var tex=images[id];float a=angle*Deg2Rad;
            var right=new Vector2(Cos(a),Sin(a))*width;
            var down=new Vector2(-right.y,right.x)*tex.height/tex.width;
            var uv=cell<0?all:new Rect(cell%4*.25f+.004f,.75f-cell/4*.25f+.004f,.242f,.242f);
            Tile(tex,center-(right+down)*.5f,right,down,tint??Color.white,uv);
        }
        void Cover(string id,float alpha){
            var tex=images[id];
            float w=Max(W,H*tex.width/tex.height),h=w*tex.height/tex.width;
            Tile(tex,new Vector2((W-w)/2,(H-h)/2),new Vector2(w,0),new Vector2(0,h),Fade(Color.white,alpha),all);
        }
        void Backdrop(string id,float dim){Cover(id,1);Box(0,0,W,H,Fade(navy,dim));}
    }
}
