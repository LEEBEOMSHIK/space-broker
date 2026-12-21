// Local weapon space uses metres along bore/shaft, across the grip and above.
const PersonalModels=(()=>{
  const colors={
    rush:[181,52,32],gun:[47,49,60],bot:[49,100,155],matter:[96,150,154],
    well:[90,48,114],life:[182,182,104],wall:[198,119,34],time:[148,46,111]
  };
  const tips={rush:.48,gun:1.53,bot:.65,matter:.83,well:1.02,life:.84,wall:1.36,time:.73};
  const emit={rush:[255,118,37],gun:[255,192,63],bot:[43,232,255],matter:[142,255,247],
    life:[180,255,55],well:[201,121,255],wall:[255,158,32],time:[255,86,165]};
  function draw({g,k,at,other,body,tube,skin,list,world}){
    if(typeof FieldArms!=='undefined'&&FieldArms.ready)return FieldArms.draw({g,k,at,other,list,world});
    const b=g.gasBattle,id=b.swarm.crew.major,w=b.swarm.personal;
    const dark=[28,33,43],steel=[121,137,149],white=[231,222,199],gold=[213,148,63],ink=colors[id],light=emit[id];
    const PI=Math.PI,tau=PI*2,C=Math.cos,S=Math.sin;
    const metal=8.73;
    const rod=(a,z,r,c=steel,t=r,mat=metal,n=10)=>tube(at(...a),at(...z),r,t,c,mat,n);
    const ball=(p,r,c,m=metal)=>body(at(...p),[r,r,r],c,m);
    const shaft=(a,z,r,c,t=r,m=metal)=>rod([a],[z],r,c,t,m,14);
    function shell(rows,c,mat=8.63){
      const section=[[.66,-1],[1,-.62],[1,.64],[.71,1],[-.71,1],[-1,.64],[-1,-.62],[-.66,-1]];
      const rings=rows.map(([x,r,h,y=0,z=0])=>section.map(([v,u])=>world(at(x,y+r*v,z+h*u))));
      skin(rings,c,mat);
      list.push({p:rings[0].slice().reverse(),color:c,mat},{p:rings.at(-1),color:c,mat});
    }
    function box(a,z,r,h,c,y=0,l=0,mat=8.63){
      const d=Math.min(.035,(z-a)*.18);
      shell([[a,r*.78,h*.8,y,l],[a+d,r,h,y,l],[z-d,r,h,y,l],[z,r*.85,h*.82,y,l]],c,mat);
    }
    function hoop(x,r,t,c,axis=0,h=0,start=0,sweep=tau,m=metal,n=20){
      const p=u=>axis===0?[x,r*C(u),h+r*S(u)]:axis===1?[x+r*C(u),0,h+r*S(u)]:[x+r*C(u),r*S(u),h];
      for(let j=0;j<n;j++)rod(p(start+j*sweep/n),p(start+(j+1)*sweep/n),t,c,t,m,6);
    }
    const black=[13,17,24],titanium=[85,94,106],brass=[176,108,42],polished=[204,209,203];
    function bolt(x,y,z,r=.014){
      const s=Math.sign(y);
      rod([x,y-.008*s,z],[x,y+.004*s,z],r,steel,r,metal,8);
      rod([x,y+.003*s,z],[x,y+.006*s,z],r*.51,black,r*.5,metal,6);
    }
    function rib(a,z,r=.032){
      shaft(a,z,r,dark,r,8.8);
      for(let i=0;i<7;i++){
        const x=a+.138*i*(z-a);
        shaft(x,x+(z-a)*.092,r+.0015,i===0||i===6?titanium:[49,49,53],r+.002,8.8);
      }
    }
    function lever(x,y,h,c=dark){
      rod([x,y,h-.093],[x,y,h+.093],.032,c,.032,8.8);
      for(const i of [-1,1])rod([x,y,h+.077*i],[x,y,h+.092*i],.039,titanium);
    }
    function trigger(){
      lever(0,0,-.159);
      box(-.062,.053,.045,.018,ink,0,-.261);
      box(-.039,.083,.039,.043,dark,0,-.07);
      rod([.055,0,-.069],[.04,0,-.123],.012,gold,.008);
      rod([.025,0,-.137],[.114,0,-.125],.011,titanium);
      rod([.114,0,-.125],[.127,0,-.054],.011,titanium);
    }
    function jacket(a,b,r,z,h,c,n=5){
      for(const s of [-1,1]){
        const y=r*s;
        box(a,b,.012,h,c,y,z);
        box(a+.024,b-.024,.006,h*.56,black,y+.014*s,z);
        for(let j=0;j<n;j++){
          const x=a+.044+(b-a-.088)*(j+.5)/n;
          rod([x-.01,y+.019*s,z-h*.39],[x+.006,y+.019*s,z+h*.37],.008,j%3===0?light:steel,.008,j%3===0?6:metal,6);
        }
        bolt(a+.016,y+.014*s,z,.011);bolt(b-.016,y+.014*s,z,.011);
      }
    }
    function hose(points,r=.017){
      for(let j=1;j<points.length;j++){
        rod(points[j-1],points[j],r,black,r,8.8);
        const p=points[j-1].map((x,i)=>x*.78+.22*points[j][i]);
        rod(points[j-1],p,r*1.16,j%2?steel:brass);
      }
    }
    function edge(length,width){
      const knife=id==='gun',saber=id==='time';
      rib(-.115,.115);
      shaft(-.153,-.11,.042,titanium,.047);shaft(-.16,-.15,.031,light,.035,6);
      shaft(.085,.142,.05,gold,.066);
      for(const s of [-1,1]){
        rod([.123,0,0],[.09,s*width*1.45,0],.052,steel,.028);
        rod([.09,s*width*1.45,0],[.205,s*width*1.86,0],.029,ink,.004);
      }
      const curve=saber?.16:knife?.005:.065;
      const stations=[[.13,.6,0],[.23,1,0],[.54*length,.85,.09],[.80*length,.55,.35],[length,.01,1]];
      shell(stations.map(([x,f,q])=>[x,width*f,.039*f,-q*curve]),titanium);
      for(const s of [-1,1]){
        for(let j=1;j<stations.length;j++){
          const point=([x,f,q],v)=>[x,s*width*f*v-q*curve,.004];
          const a=stations[j-1],b=stations[j];
          rod(point(a,.99),point(b,.99),.017,light,j===4?.003:.016,6);
          rod(point(a,.83),point(b,.83),.014,polished,j===4?.002:.013);
          rod([a[0],-a[2]*curve,s*.039*a[1]],[b[0],-b[2]*curve,s*.039*b[1]],.011,knife?gold:light,j===4?.002:.01,knife?metal:6);
        }
        box(.15,.35,.037,.019,ink,0,s*.042);
        for(let i=0;i<(knife?3:7);i++){
          const x=.19+.049*i;
          rod([x,-.045,s*.048],[x+.017,.041,s*.048],.011,i%2?steel:ink,.008);
        }
      }
      shaft(.157,.247,.061,ink,.054);
      for(const s of [-1,1]){
        for(let i=1;i<stations.length;i++){
          const bevel=([x,f,q])=>[x,s*width*f*1.095-q*curve,.003];
          rod(bevel(stations[i-1]),bevel(stations[i]),.0075,[255,244,215],i===4?.001:.0075,6,6);
        }
        rod([.13,.016,s*.056],[.237,.016,s*.057],.018,titanium,.011);
        rod([.154,0,s*.059],[.18,0,s*.063],.012,gold);
      }
    }
    if(!k.tool){
      if(id==='rush'){edge(.94,.079);at=other;edge(.94,.079)}
      if(id==='gun'){edge(.56,.061);shaft(.1,.15,.069,gold)}
      if(id==='time'){
        edge(1.28,.105);
        for(const a of [-1,1])rod([.12,.13*a,0],[.67,.17*a,0],.035,white,.002);
      }
      if(id==='bot'){
        const u=poseTime(),open=Math.min(1,Math.max(0,(.395-u)*12)+Math.max(0,(u-.57)*7));
        const t=Math.max(0,Math.min(1,(u-.17)/.17,(.72-u)/.32));
        const end=.63+1.48*t*t*(3-2*t);
        for(const s of [-1,1]){
          lever(s>0?-.012:.023,s*.109,0);
          for(const z of [-.105,.105])rod([0,s*.109,z],[.14,s*.109,z],.029,steel);
          hose([[.12,.136*s,.06],[.22,.208*s,.094],[.37,.202*s,.072],[.46,.115*s,.026]]);
        }
        box(.09,.45,.164,.151,white);jacket(.145,.378,.16,.01,.064,ink);
        shaft(.36,end,.064,polished);
        shaft(.39,(.4+end)*.5,.093,ink);
        for(let j=1;j<4;j++){
          const x=.39+(end-.39)*j*.25;
          shaft(x,x+.048,j<=2?.099:.077,j===2?brass:titanium);
        }
        for(const a of [-1,1])rod([.37,.112*a,.056],[end,.112*a,.056],.026,ink);
        shaft(end-.12,end,.148,gold);shaft(end-.051,end+.01,.153,dark);
        shaft(end-.034,end-.019,.156,light,.156,6);
        const spread=.145+.142*open;
        for(let j=0;j<3;j++){
          const y=C(j*tau/3),z=S(j*tau/3);
          rod([end,.115*y,.115*z],[end+.22,spread*y,spread*z],.089,white,.066);
          rod([end+.22,spread*y,spread*z],[end+.47,(.028+.105*open)*y,(.028+.105*open)*z],.075,dark,.014);
          ball([end+.22,spread*y,spread*z],.075,ink);
        }
      }
      if(id==='matter'){
        shaft(-.76,1.33,.029,titanium);rib(-.21,-.015);rib(.109,.309);
        for(const a of [-.7,.39,.88])shaft(a,a+.27,.037,ink);
        shaft(.57,1.22,.034,light,.034,6);
        for(const x of [-.74,-.32,.32,.78,1.19,1.32])shaft(x,x+.055,.061,gold);
        const row=[];
        for(let j=0;j<=14;j++){
          const u=j/14,a=.65-2.39*u;
          row.push([.7+.73*C(a),.17*(1-u)+.008,.12*(1-u)+.003,.9*S(a)-.38,.055*u]);
        }
        shell(row,[103,172,187],metal);
        for(let i=1;i<row.length;i++){
          const p=([x,r,h,y,z])=>[x+r*.64,y,z+h*.5];
          rod(p(row[i-1]),p(row[i]),.026,i<6?steel:polished,.016);
          if(i%2===0&&i<12){
            const [x,r,h,y,z]=row[i];
            rod([x-r*.59,y,z+h],[x+r*.68,y+.04,z+h*.51],.015,white,.006);
          }
        }
        for(let j=1;j<row.length;j++){
          const p=([x,r,h,y,z])=>[x-r*.56,y,z+h];
          rod(p(row[j-1]),p(row[j]),.019,light,.014,6);
        }
        for(let j=0;j<4;j++)rod([1.31-j*.072,0,0],[1.6-j*.2,.18+j*.062,.16],.126,white,.001);
      }
      if(id==='well'){
        shaft(-.39,.66,.03,brass);rib(-.22,0);rib(.121,.307);
        for(const x of [-.36,.03,.34,.43,.55,.62])shaft(x,x+.044,.048,gold,.053);
        const rope=PersonalRig.flail(poseTime(),b.time,w,k.fx,at);
        for(let j=0;j<7;j++){
          const [x,y,z]=rope[j],link=at;
          at=(u,v,h)=>link(u,y+v,h);
          hoop(x,.072,.018,j%2?steel:gold,1+j%2,z,0,tau,metal,8);
          at=link;
        }
        const handle=at,[end,sideways,lag]=rope[8];
        at=(x,y=0,z=0)=>handle(x+end-1.53,y+sideways,z);
        ball([1.53,0,lag],.366,[40,21,62]);ball([1.52,0,lag],.33,ink);
        for(let j=0;j<3;j++)hoop(1.53,.367,.029,gold,j,lag);
        hoop(1.53,.379,.014,light,0,lag,0,tau,6);
        for(let j=0;j<8;j++){
          const a=j*tau/8;
          rod([1.53,.342*C(a),lag+.342*S(a)],[1.53,.407*C(a),lag+.407*S(a)],.053,steel,.028);
        }
      }
      if(id==='life'){
        rib(-.12,.10);shaft(-.16,-.12,.045,brass);shaft(.10,.32,.047,gold);shaft(.125,.265,.056,light,.046,6);
        for(const a of [-1,1])rod([.11,a*.055,0],[.32,a*.048,0],.015,ink);
        let a=[.31,0,0];
        for(let j=1;j<=15;j++){
          const u=j/15,t=poseTime(),f=Math.exp(-((t-.51-.092*(u-.5))**2)/.018);
          const h=[.31+(1.02+1.21*f)*u,.32*S(u*6-11*t)*u*(1-f),-.52*u*(1-f)+.13*S(9*u-14*t)];
          if(j%2)rod(h,[h[0]-.092,h[1]+.081*S(j*3),h[2]+.112*C(j*3)],.034,ink,.002);
          rod(a,h,.046-.029*u,[138,178,48]);if(j%2)ball(h,.041,light,6);a=h;
        }
      }
      if(id==='wall'){
        box(.136,.285,.517,.662,dark);
        for(const a of [-1,1]){
          lever(a>0?-.012:.023,a*.168,0);
          for(const h of [-.105,.105])rod([0,a*.168,h],[.2,a*.168,h],.033,steel);
          box(.124,.33,.037,.591,titanium,a*.52);
          box(.095,.134,.075,.38,ink,a*.365);
          for(let j=-2;j<=2;j++)bolt(.21,a*.56,j*.241,.025);
          for(const z of [-.57,.57])box(.11,.326,.285,.053,ink,a*.21,z);
        }
        for(let j=-1;j<=1;j++){
          const h=.415*j;
          box(.27,.393,.493,.196,titanium,0,h);
          box(.348,.45,.471,.174,j===0?gold:ink,0,h);
          jacket(.21,.407,.498,h,.096,ink,3);
          for(const a of [-1,1]){
            rod([.43,a*.32,h],[.56+.17*Math.exp(-((poseTime()-.6)**2)/.004),a*.32,h],.098,steel);
            rod([.56+.17*Math.exp(-((poseTime()-.6)**2)/.004),a*.32,h],[.60+.17*Math.exp(-((poseTime()-.6)**2)/.004),a*.32,h],.109,dark);
          }
          box(.445,.462,.19,.016,light,0,h,6);
        }
      }
      return;
    }
    function poseTime(){return k.fx?1-k.fx.life/k.fx.duration:0}
    function pistol(){
      trigger();
      box(-.128,.287,.069,.056,dark,0,-.034);
      box(-.102,.078,.032,.016,titanium,0,.095);
      box(-.11,.35,.084,.081,ink);box(.01,.29,.085,.024,white,0,.07);
      jacket(-.092,.264,.083,.014,.044,titanium,6);
      for(const a of [-1,1]){
        box(-.072,.13,.008,.014,brass,.077*a,-.052);
        box(.154,.34,.012,.012,dark,.081*a,-.057);
        for(let i=0;i<3;i++)bolt(.19+i*.053,a*.097,-.056,.009);
        box(.285,.324,.02,.084,titanium,.086*a);
      }
      for(const u of [-1,1])for(const v of [-1,1]){
        box(.306,.459,.045,.041,gold,.048*u,.044*v);
        box(.455,.48,.035,.031,black,.048*u,.044*v);
        box(.479,.482,.017,.014,light,.048*u,.044*v,6);
      }
    }
    if(id==='rush'){pistol();at=other;pistol();return}
    if(id==='time'){
      if(w.shots.some(a=>a.kind==='disc'))return;
      lever(0,0,-.065);
      for(const s of [-1,1])rod([0,0,-.065+s*.104],[.118,0,s*.32],.031,gold);
      for(let j=0;j<6;j++){
        const a=j*PI/3;
        rod([.33+.375*C(a),0,.375*S(a)],[.33+.51*C(a+.33),0,.51*S(a+.33)],.071,polished,.003);
      }
      hoop(.33,.39,.056,ink,1,.0);
      for(let j=0;j<3;j++){
        hoop(.33,.455,.041,white,1,0,j*tau/3,1.5,metal,9);
        hoop(.33,.37,.017,light,1,0,j*tau/3,1.45,6,8);
      }
      return;
    }
    box(-.38,.39,.092,.098,dark);box(-.42,-.21,.089,.12,ink);
    trigger();
    const [fx,fy,fz]=PersonalRig.fore[id];
    rod([fx-.11,fy,fz],[fx+.113,fy,fz],.032,dark,.032,8.8);
    for(const x of [fx-.113,fx+.113])rod([x,fy,fz],[x,fy,0],.026,titanium);
    jacket(-.273,-.037,.1,-.015,.053,steel);
    for(const s of [-1,1]){
      box(-.4,-.28,.025,.071,titanium,s*.071);
      bolt(-.36,.101*s,-.018);
    }
    for(let i=0;i<4;i++)box(-.18+i*.073,-.142+i*.073,.099,.029,light,0,.036,6);
    if(id==='gun'){
      box(.03,.64,.102,.08,ink);shaft(.33,1.47,.034,light,.026,6);
      for(const a of [-1,1]){
        box(.32,1.53,.046,.045,titanium,0,a*.087);
        box(.94,1.39,.043,.009,brass,0,a*.137);
        box(1.4,1.53,.072,.052,ink,0,a*.092);
        jacket(.81,1.24,.049,a*.084,.033,steel,8);
        rod([-.18,0,.19],[.382,0,.19],.061,[39,55,69],.084,8.9,12);
      }
      for(let j=0;j<10;j++)shaft(.35+j*.057,.377+j*.057,.078,gold);
      box(.01,.22,.047,.06,dark,0,.121);
      rod([-.17,0,.19],[.37,0,.19],.067,steel,.097);
      for(const x of [-.17,.24,.33])rod([x,0,.19],[x+.028,0,.19],.097,gold);
    }else if(id==='bot'){
      box(.06,.52,.196,.116,ink);box(.42,.62,.198,.126,white);
      for(const s of [-1,1])box(.60,.65,.081,.088,dark,s*.095);
      box(.04,.095,.089,.051,dark,0,.165);
      box(.091,.102,.071,.033,light,0,.165,6);
      jacket(.168,.44,.197,.005,.064,white);
      for(const s of [-1,1]){
        box(.11,.476,.054,.01,black,.121*s,.12);
        box(.117,.193,.051,.026,gold,.121*s,.147);
        box(.641,.658,.054,.06,titanium,.095*s);
        box(.653,.664,.038,.017,light,.095*s,0,6);
      }
    }else if(id==='matter'){
      shaft(.14,.6,.114,white);shaft(.59,.71,.132,steel);
      shell([[.7,.105,.095],[.84,.247,.127]],white);
      box(.835,.852,.198,.082,light,0,0,6);
      for(let j=-3;j<=3;j++)box(.782,.864,.009,.084,titanium,.052*j);
      for(const s of [-1,1])hose([[-.31,s*.081,0],[-.244,s*.18,-.063],[-.07,s*.189,-.021],[.19,s*.132,.029],[.37,s*.107,.013],[.53,s*.086,0]]);
      jacket(.168,.47,.112,.02,.043,ink);
      rod([-.12,0,.14],[.43,0,.14],.085,ink);
      for(const x of [-.08,.04,.2,.37])rod([x,0,.14],[x+.036,0,.14],.093,steel);
    }else if(id==='life'){
      shaft(.07,.65,.112,white,.136);
      for(let j=0;j<7;j++){
        const a=tau*j/7;
        rod([.49,.091*C(a),.091*S(a)],[.86,.202*C(a),.202*S(a)],.085,gold,.006);
      }
      shaft(.63,.75,.127,light,.08,6);
      for(const s of [-1,1]){
        rod([-.02,s*.081,.18],[.48,s*.081,.18],.014,brass);
        for(let j=0;j<4;j++)rod([.08+j*.117,s*.105,-.001],[.179+j*.117,s*.137,.019],.021,ink,.01);
      }
      for(let i=0;i<6;i++)for(const s of [-1,1])ball([.08*i,.06*s,.169],.057,i%2?ink:light);
      for(const x of [-.04,.45])rod([x,0,.159],[x+.044,0,.159],.11,gold);
    }else if(id==='well'){
      shaft(.24,1.02,.137,ink,.165);
      for(const x of [.36,.78,.94])shaft(x,x+.049,.18,gold);
      for(let i=0;i<3;i++)hoop(.59,.36,.029,gold,i);
      for(let i=0;i<6;i++){
        const a=i*PI/3+b.time;
        rod([.54,.331*C(a),.331*S(a)],[.694,.34*C(a),.34*S(a)],.041,brass,.008);
      }
      jacket(.018,.227,.095,0,.056,ink);
      hoop(.59,.33,.018,light,0,0,0,tau,6);shaft(1.02,1.04,.124,light,.11,6);
    }else if(id==='wall'){
      box(-.19,.42,.181,.176,ink);shaft(.34,.53,.208,dark);
      jacket(-.139,.274,.18,.059,.054,titanium);
      for(const s of [-1,1]){
        box(.003,.38,.019,.027,brass,.184*s,-.054);
        bolt(.33,.19*s,.048,.025);
      }
      for(let j=0;j<6;j++){
        const a=j*tau/6+(w.rotor||0),y=.127*C(a),z=.127*S(a);
        rod([.4,y,z],[1.36,y,z],.053,steel);
        rod([1.295,y,z],[1.38,y,z],.058,titanium);
        rod([1.376,y,z],[1.389,y,z],.041,w.rpm>.55&&j===0?light:black);
        rod([.81,y,z],[.84,y,z],.057,gold);
      }
      for(const x of [.54,.84,1.22])shaft(x,x+.071,.193,x>1?gold:dark);
      for(let j=0;j<=14;j++){
        const u=j/14,y=.18+.29*u-.19*u*u,z=-.08-.35*S(PI*u*.86);
        const x=-.068-.38*u*u;
        box(x+.008,x+.086,.034,.033,dark,y,z);
        rod([x,y,z],[x+.155,y,z],.023,gold,.017);
      }
    }
  }
  return {draw,tips,emit,colors};
})();
