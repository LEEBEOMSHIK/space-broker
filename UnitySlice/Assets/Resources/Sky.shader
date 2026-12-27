Shader "Orbit/Atmosphere" {
 Properties{_Soil("Soil",2D)="white"{} _Weather("Clouds",2D)="white"{} _Hills("Hills",2D)="white"{}}
 SubShader{Tags {"Queue"="Background"} Pass{Cull Off ZWrite Off ZTest Always
 CGPROGRAM
 #pragma target 3.0
 #pragma vertex vert
 #pragma fragment frag
 #include "UnityCG.cginc"
 struct V{float4 pos:SV_POSITION;float3 ray:TEXCOORD0;};
 V vert(float4 p:POSITION){V o;o.pos=UnityObjectToClipPos(p);o.ray=mul(unity_ObjectToWorld,p).xyz-_WorldSpaceCameraPos;return o;}
 float _Province;
 float _SloAltitude,_SloClock;
 sampler2D _Weather,_Soil,_Hills;
 float layer(float2 p){
    float f=0,w=.5;
    for(int j=0;j<5;j++){
        f+=w*tex2Dlod(_Weather,float4(p,0,0)).r;
        p=mul(float2x2(1.87,-.93,.93,1.87),p);
        w*=.51;
    }
    return f;
 }
 float4 frag(V i):SV_Target{
    float3 d=normalize(i.ray);
    float h=_SloAltitude*.001;
    float2 uv=float2(atan2(d.x,d.z)*.24+.52,clamp(.214+d.y*.73,.008,.992));
    float3 sky=tex2D(_Hills,uv).rgb;
    float3 haze=float3(.78,.53,.42);
    // Continue the mesas into the valley floor without a flat horizon band.
    float2 groundUV=_WorldSpaceCameraPos.xz*.001+d.xz*max(.15,h)/max(.04,-d.y);
    float3 valley=tex2D(_Soil,groundUV*.22).rgb*.68+tex2D(_Soil,groundUV*2.7).rgb*.32;
    float groundLight=layer(groundUV*.134);
    valley=lerp(haze,valley+(.5-groundLight)*.35,.68);
    sky=lerp(sky,valley,smoothstep(.026,.208,-d.y));
    sky=lerp(sky,haze,.35*exp(-abs(d.y+.07)*14));
    float radius=1150,eye=radius+h;
    float limb=-sqrt(max(0,h*(2*radius+h)))/eye;
    float edge=limb-d.y;
    float3 stars=tex2Dlod(_Weather,float4(d.xz*1.32+d.xy*2.55,0,0)).rgb;
    float3 night=float3(.009,.019,.052)+smoothstep(.953,.998,stars.x)*stars.y;
    float3 air=float3(.22,.49,.92)*exp(-abs(edge)*36)+float3(.67,.87,1)*exp(-abs(edge)*187);
    float3 sun=normalize(float3(-.51,.21,.92));
    float glow=saturate(dot(sun,d));
    float3 orbit=night;
    if(edge>0){
        float path=-eye*d.y-sqrt(max(0,eye*eye*d.y*d.y-h*(2*radius+h)));
        float2 xz=d.xz*path+float2(.04*_SloClock,-h*.72);
        float3 sand=tex2D(_Soil,xz*.0061).rgb;
        float3 dirt=tex2D(_Soil,xz*.081).rgb;
        float2 warp=float2(layer(xz*.00052),layer(xz*.00066+7));
        float tone=layer(xz*.0025+warp*.047);
        float3 crust=sand*.65+dirt*.31+float3(.49,.41,.33)*(tone-.36);
        float2 coord=xz*float2(.0017,.0026)+warp*.063;
        float clouds=smoothstep(.37,.68,layer(coord));
        float shadow=smoothstep(.37,.68,layer(coord+.0015));
        orbit=lerp(crust*(1-shadow*.37),float3(1,.95,.86),clouds*.96);
        orbit=lerp(orbit,float3(.55,.69,.84),.58*exp(-edge*11));
    }
    float fog=smoothstep(.21,3.6,h);
    float3 lower=lerp(sky,lerp(haze,float3(.92,.79,.65),.55),fog*.35);
    float3 col=lerp(lower,orbit+air,smoothstep(1.15,11,h));
    col+=float3(1,.68,.38)*(.31*pow(glow,26)+pow(glow,650));
    float crossing=exp(-abs(h-4.0)*1.21);
    if(_Province>.5&&_Province<1.5)col=col.bgr*float3(.72,1.13,1.26)+float3(.036,.075,.09);
    if(_Province>1.5)col=col*float3(1.04,.63,.8)+col.r*float3(.02,.015,.48);
    return float4(lerp(col,float3(.98,.9,.81),crossing*(.24+.66*layer(d.xz*.18+_SloClock*.019))),1);
 }
 ENDCG
 }} }
