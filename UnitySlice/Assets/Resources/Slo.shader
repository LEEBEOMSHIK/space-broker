Shader "Orbit/Slo" {
 Properties{ _Crew("Suit stencil",Float)=0  _Soil("Surface",2D)="white"{}  _Tint("Tint", Color)=(1,1,1,1) _Terrain("Terrain", Float)=0 }
 SubShader{ Pass{ Cull Off Blend SrcAlpha OneMinusSrcAlpha
 Stencil {Ref [_Crew] Comp Always Pass Replace}
 CGPROGRAM
 #pragma target 3.0
 #pragma vertex vert
 #pragma fragment frag
 #include "UnityCG.cginc"
 #include "Joint.cginc"
 struct Out {float4 clip:SV_POSITION; float3 pos:TEXCOORD0; float3 n:TEXCOORD1; float4 col:COLOR;};
 float4 _Tint;
 sampler2D _Soil;
 float _Province;
 float _Crew,_Terrain,_SloClock,_SloAltitude;
 Out vert(appdata_full v){
    BendJoint(v.vertex,v.normal);Out o; o.clip=UnityObjectToClipPos(v.vertex);
    o.pos=mul(unity_ObjectToWorld,v.vertex).xyz;
    o.n=UnityObjectToWorldNormal(v.normal);o.col=v.color;return o;
 }
 float hash(float2 p){float3 a=frac(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return frac((a.x+a.y)*a.z);}
 float noise(float2 p){
    float2 f=frac(p); f=f*f*(3-2*f); float2 i=floor(p);
    return lerp(lerp(hash(i),hash(i+float2(1,0)),f.x),lerp(hash(i+float2(0,1)),hash(i+1),f.x),f.y);
 }
 float4 frag(Out i):SV_Target {
    float3 n=normalize(i.n),v=normalize(_WorldSpaceCameraPos-i.pos);
    float3 l=normalize(float3(-.64,.88,.15));
    float3 albedo=i.col.rgb*_Tint.rgb;
    float distanceToEye=length(_WorldSpaceCameraPos-i.pos);
    float fog=smoothstep(95,430,distanceToEye);
    float3 mist=float3(.78,.53,.42);
    if(_Terrain>.5){
       float2 p=i.pos.xz;
       float d=abs(p.y-7.6+sin(p.x*.55)*.44+noise(p*2)*.17);
       float2 warp=tex2D(_Soil,p*.013).rg;
       float3 grain=tex2D(_Soil,p/11+warp*.045).rgb;
       float3 broad=tex2D(_Soil,p/42).rgb;
       float3 grit=tex2D(_Soil,p/2.9).rgb;
       float basin=noise(p*.074+warp*.35);
       float erosion=noise(p*.34+warp*.53);
       float stripe=abs(frac(3.4*basin+erosion*.45)-.5);
       float3 rock=grain*.47+broad*.45+grit*.32-float3(.22,.13,.072);
       float3 cool=float3(.31,.189,.199);
       rock=lerp(rock,cool,smoothstep(.52,.92,basin+.12*erosion)*.52);
       rock*=.81+.24*erosion+.14*smoothstep(.03,.28,stripe);
       float pavement=smoothstep(.47,.63,noise(p*1.1+basin))*.21;
       rock+=pavement*(noise(p*5.4)-.5)*float3(.95,.76,.54);
       float detail=grit.r*.46+grain.r*.54;

       float3 slope=ddx(detail)*normalize(ddx(i.pos))+ddy(detail)*normalize(ddy(i.pos));
       n=normalize(n-1.67*slope);
       float light=saturate(dot(n,l)*.71+.43);
       albedo=rock*lerp(float3(.48,.6,.82),float3(1.14,1.09,1.02),light);
       if(_Province>.5 && _Province<1.5){
           float fault=1-smoothstep(.016,.062,abs(erosion*.35+basin-.74));
           albedo=lerp(float3(.075,.19,.32),float3(.78,.93,1),saturate((detail+erosion*.62-.09)*light));
           albedo+=float3(.08,.36,.45)*fault;
       }else if(_Province>1.5){
           albedo=lerp(float3(.08,.035,.13),float3(.57,.27,.36),saturate(erosion*light*1.65))+.16*grain;
           albedo+=float3(.31,.12,.022)*pow(saturate(1-stripe*4),3);
       }
       albedo*=lerp(.59,1,smoothstep(1.87,2.66,d));
       if(d<1.92){
          float2 u=p*float2(1.8,9);
          float t=_SloClock;
          float ripple=noise(u+float2(t*1.7,sin(p.x*2+t)))*.65+noise(u*2.74-float2(-t,t))*.35;
          float depth=smoothstep(.23,1.96,d+.34*ripple);
          float3 water=lerp(float3(.02,.197,.27),float3(.09,.56,.55),depth);
          water+=float3(.19,.23,.22)*smoothstep(.32,.71,ripple)*(.35+.65*depth);
          water=lerp(water,rock*.8+.095,smoothstep(1.25,1.97,d+ripple*.19)*.61);
          float caustic=pow(saturate(.95-abs(ripple-.62)*2),12);
          water+=float3(.13,.22,.21)*caustic+.46*smoothstep(.67,.864,ripple);
          water+=.29*smoothstep(1.78,1.92,d+ripple*.14)*(.4+.6*sin(p.x*19-t+9*ripple));
          if(_Province>.5 && _Province<1.5)water=water*.58+float3(.31,.45,.53);
          if(_Province>1.5)water=water.bgr*float3(1.65,.72,.45)+float3(.15,.02,.12);
          albedo=lerp(water,albedo,smoothstep(1.79,1.91,d));
       }
       return float4(lerp(albedo,mist,.42*fog),1-fog);
    }
    if(i.col.a<.27&&i.col.r>i.col.b*1.18&&_Crew<.5){
        float2 plane=i.pos.xz+float2(.53,.85)*i.pos.y;
        float rock=tex2D(_Soil,plane*.46).r;
        float lamina=sin(i.pos.y*33+4*noise(plane*.91));
        albedo*=.51+.47*rock+.075*lamina;
        albedo+=.145*(tex2D(_Soil,plane*1.48).rgb-float3(.63,.34,.195));
        i.col.a*=.42;
    }
    if(_Crew<.5 && i.col.a<.27 && _Province>.5){
        float lum=dot(albedo,float3(.35,.5,.15));
        if(_Province<1.5)albedo=lerp(albedo,float3(.58,.78,.95)*(lum+.39),.71);
        else albedo=lerp(albedo,float3(.66,.205,.41)*(lum+.21),.62);
    }
    float key=saturate(dot(n,l)*.78+.32);
    float rim=pow(saturate(1-dot(n,v)),3);
    float spec=pow(saturate(dot(normalize(l+v),n)),32)*(.13+i.col.a*.62);
    float3 col=albedo*lerp(float3(.48,.53,.72),float3(1.28,1.16,1.04),key);
    float3 refl=reflect(-v,n);
    col+=rim*float3(.119,.17,.22)+spec*lerp(.48,1,saturate(i.col.a*2));
    col+=i.col.a*float3(.17,.24,.32)*smoothstep(.32,.51,refl.y)*(.42+.58*rim);
    col+=i.col.a*float3(.4,.23,.12)*(1-smoothstep(.02,.17,abs(refl.y)));
    if(i.col.a>.995)col=albedo*1.74+.14;
    return float4(lerp(col,mist,.42*fog),1-fog);
 }
 ENDCG
 }} }
