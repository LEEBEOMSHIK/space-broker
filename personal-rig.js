// Curves in suit space. Both hands are solved from the prop, including during locomotion.
const PersonalRig=(()=>{
  const {sin,cos,PI,hypot,sqrt}=Math;
  const add=(p,v,s=1)=>p.map((x,i)=>x+s*v[i]),sub=(a,b)=>add(a,b,-1);
  const mix=(a,b,t)=>add(a,sub(b,a),t);
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  const unit=v=>v.map(x=>x/(hypot(...v)||1));
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const clamp=t=>Math.min(1,Math.max(0,t)),smooth=t=>(t=clamp(t),t*t*(3-2*t));
  function pulse(t,a,b,c){return smooth((t-a)/(b-a))*(1-smooth((t-b)/(c-b)))}
  // Nonuniform Hermite tangents keep the hands moving through the contact key.
  function sample(keys,t){
    let j=0;while(j<keys.length-2&&t>keys[j+1][0])j++;
    const a=keys[j],b=keys[j+1],p=keys[j-1]||a,q=keys[j+2]||b;
    const h=b[0]-a[0],s=clamp((t-a[0])/h),u=smooth(s);
    return a.slice(1).map((x,k)=>{
      const i=k+1,y=b[i],m=p===a?0:h*(y-p[i])/(b[0]-p[0]),n=q===b?0:h*(q[i]-x)/(q[0]-a[0]);
      return x+(y-x)*u+s*(1-s)*((1-s)*m-s*n);
    });
  }
  // Grip centre in the shoulder frame, then heading, pitch and edge roll.
  // One-handed weapons start at the dominant shoulder, pairs at the sternum.
  const cycle=(rest,...beats)=>[[0,...rest],...beats,[1,...rest]];
  const paths={
    gun:cycle([.316,.053,-.355,-.54,.52,1.21],
      [.18,.229,.153,-.21,-.22,.31,1.16],[.29,.272,.103,-.145,-.044,.061,.86],
      [.415,.738,-.096,-.143,-.014,-.09,.69],[.462,.701,-.092,-.168,-.035,-.14,.68],
      [.64,.247,.056,-.204,-.32,-.08,.94],[.81,.24,.096,-.385,-.83,.183,1.19]),
    bot:cycle([.318,.035,-.271,.17,-.32,.085],
      [.166,.239,.066,-.174,.115,-.024,.015],[.34,.523,.022,-.111,0,-.138,-.031],
      [.426,.458,.02,-.126,.016,-.153,-.035],[.607,.221,.013,-.245,-.18,-.055,-.127],
      [.793,.293,.026,-.31,-.08,-.411,-.066]),
    matter:cycle([.406,.042,-.31,1.13,.4,.978],
      [.173,.334,.116,-.253,1.68,.42,.43],[.323,.316,.131,-.309,1.146,-.144,-.08],
      [.43,.379,.065,-.317,.31,-.34,.08],[.572,.364,-.129,-.275,-.737,-.095,.41],
      [.704,.407,-.122,-.24,-.47,.368,.18],[.83,.387,-.029,-.25,.616,.629,.365]),
    well:cycle([.358,.018,-.292,1.087,.238,-.14],
      [.193,.327,.087,-.254,1.518,.417,-.19],[.38,.287,.15,-.136,1.66,.53,-.24],
      [.513,.378,.111,-.173,.91,.179,.033],[.60,.451,.02,-.234,.088,-.209,.04],
      [.726,.359,-.12,-.242,-.471,.051,.157],[.866,.296,-.039,-.366,.502,.192,.01]),
    life:cycle([.328,.172,-.378,.21,.103,.68],
      [.15,.242,.296,-.144,.965,.513,.45],[.322,.018,.503,.103,1.797,.687,.08],
      [.431,.336,.398,.103,1.125,.48,.19],[.51,.628,.033,-.077,.01,-.061,.24],
      [.65,.468,-.146,-.235,-.641,-.054,.57],[.855,.33,.036,-.329,-.161,.236,.66]),
    wall:cycle([.364,.035,-.321,-.486,-.07,.048],
      [.198,.32,.012,-.279,-.207,.04,.031],[.352,.251,-.004,-.271,-.059,.089,.015],
      [.482,.221,0,-.259,-.013,.068,0],[.597,.59,0,-.212,0,.008,0],
      [.664,.532,-.011,-.226,.059,.042,0],[.827,.344,.011,-.3,.14,-.064,-.038]),
    time:cycle([.306,.228,-.401,.17,-.34,1.22],
      [.119,.019,.492,-.127,1.652,-.018,1.04],[.21,.163,.533,.106,1.5,.057,.51],
      [.335,.636,.048,-.112,.128,-.161,.194],[.469,.438,-.355,-.169,-1.226,-.259,-.062],
      [.593,.249,-.286,-.241,-1.659,.226,-.34],[.771,.293,.152,-.358,-.323,.531,.36])
  };
  // Each stance describes a support triangle: lead leg, fore/aft split,
  // half-width, foot turnout, stance depth and step length.
  const guards={
    gun:   {lead: 1,split:.244,width:.162,toe:.41,sink:.069,step:.402},
    bot:   {lead:-1,split:.125,width:.334,toe:.28,sink:.081,step:.106},
    matter:{lead: 1,split:.18,width:.304,toe:.34,sink:.059,step:.255},
    well:  {lead: 1,split:.21,width:.239,toe:.38,sink:.06,step:.198},
    life:  {lead:-1,split:.096,width:.312,toe:.33,sink:.041,step:.148},
    wall:  {lead:-1,split:.245,width:.365,toe:.23,sink:.122,step:.193},
    time:  {lead: 1,split:.231,width:.23,toe:.49,sink:.071,step:.336}
  };
  // Pelvis yaw, rib yaw, torso pitch, forward weight, lateral transfer, knee yield.
  const loading={
    gun:cycle([-.39,-.59,.185,-.03,.026,0],
      [.203,-.236,-.326,.145,-.057,-.07,.068],[.415,-.675,-.965,.413,.245,.08,.161],
      [.495,-.61,-.819,.402,.193,.077,.145],[.72,-.226,-.32,.095,-.072,-.057,.075]),
    bot:cycle([.05,.091,.126,-.063,-.03,0],
      [.168,.151,.212,.073,-.124,-.054,.064],[.34,-.097,-.23,.247,.094,.031,.068],
      [.469,-.012,-.071,.236,.033,.01,.109],[.674,.15,.25,.035,-.135,-.064,.08]),
    matter:cycle([-.35,-.486,.171,-.006,-.024,0],
      [.211,.497,.597,.153,-.108,-.11,.069],[.43,-.784,-.945,.291,.117,.136,.18],
      [.61,-.89,-1.14,.237,.086,.082,.109],[.851,-.125,-.25,.074,-.024,-.04,.038]),
    well:cycle([-.263,-.356,.099,-.028,-.068,0],
      [.326,.34,.639,.038,-.117,-.144,.082],[.599,-.705,-.861,.381,.106,.107,.145],
      [.738,-.936,-1.04,.341,.047,.133,.182],[.903,-.402,-.496,.159,-.041,-.022,.08]),
    life:cycle([.175,.182,.107,-.056,.046,0],
      [.31,.604,.782,.039,-.109,.098,.054],[.51,-.66,-.762,.219,.114,-.097,.066],
      [.63,-.71,-.82,.273,.074,-.115,.092],[.839,-.04,-.127,.138,-.065,.011,.031]),
    wall:cycle([.297,.336,.149,-.057,.069,0],
      [.298,.175,.195,.245,-.083,.034,.08],[.46,.036,.047,.275,-.134,.029,.144],
      [.597,-.131,-.109,.341,.18,-.079,.118],[.7,-.08,-.03,.296,.107,-.045,.147],[.84,.158,.17,.189,-.049,.03,.086]),
    time:cycle([-.256,-.433,.194,-.046,-.024,0],
      [.16,.472,.732,.101,-.112,-.083,.072],[.335,-.626,-.754,.322,.191,.11,.184],
      [.491,-.91,-1.138,.255,.122,.085,.172],[.695,-.398,-.683,.131,.048,.022,.028],[.845,.012,.081,.08,-.051,-.034,.063])
  };
  // Wrist targets relative to each moving shoulder (lateral is outwards).
  // Last two channels are pronation and blade cant about the forearm.
  const leadCut=[
    [0,.357,.117,-.486,-.06,.67],[.12,.16,.362,-.184,.71,.64],
    [.172,.195,.444,-.061,1.15,.61],[.244,.425,.299,-.141,1.58,.64],
    [.31,.522,.005,-.247,1.965,.79],[.399,.433,-.248,-.253,2.06,.71],
    [.498,.331,-.212,-.321,1.78,.61],[.638,.222,.136,-.478,1.51,.53],
    [.815,.175,.242,-.41,.82,.49],[1,.357,.117,-.486,-.06,.67]
  ];
  const returnCut=[
    [0,.281,.183,-.249,-.49,.46],[.151,.214,.149,-.296,.14,.51],
    [.331,.062,.512,.064,1.31,.72],[.445,.091,.479,.044,1.58,.64],
    [.532,.328,.386,-.157,2.02,.58],[.63,.544,.055,-.187,1.89,.72],
    [.729,.429,-.241,.005,1.38,.58],[.82,.373,-.126,.043,.49,.42],
    [.923,.289,.13,-.159,-.35,.39],[1,.281,.183,-.249,-.49,.46]
  ];
  // Weapon-space keys: chamber, contact and follow-through. Keep the
  // hand frames on the prop, then solve the two elbows from the shoulders.
  const reverse={
    gun:[[.205,-.205,-.16,-1.51,-.25,-.6],[.53,.021,-.08,.06,.14,-1.04],[.142,.451,.062,1.43,.35,-.47]],
    bot:[[.29,-.08,-.239,-.38,-.08,-.27],[.57,.034,-.089,0,-.14,.03],[.192,.061,-.141,.28,.21,.12]],
    matter:[[.372,-.19,-.209,-.94,.22,.64],[.455,.019,-.247,.46,.045,.24],[.301,.183,-.068,1.67,.275,.38]],
    well:[[.292,-.168,-.214,-.922,.238,-.27],[.451,.051,-.122,.29,.024,.25],[.231,.147,-.021,1.62,.504,.02]],
    life:[[.208,-.311,-.12,-1.32,.39,-.19],[.611,-.046,-.209,.04,.051,.22],[.162,.418,.06,1.41,.53,.58]],
    wall:[[.22,.013,-.187,-.124,.024,-.276],[.295,-.134,-.154,-.748,.035,-.39],[.38,-.113,-.249,-.557,-.07,-.145]],
    time:[[.187,-.283,-.38,-1.05,-.881,.2],[.566,.021,-.265,-.085,.037,.037],[.307,.24,.206,1.07,1.13,.37]]
  };
  const finish={
    gun:[[.21,.231,.049,.41,.305,.83],[.76,-.08,-.074,-.04,.027,1.03],[.66,-.162,-.096,-.219,-.098,.88]],
    bot:[[.256,.049,.29,.04,.777,.12],[.474,.04,-.443,.018,-.632,.05],[.386,.032,-.372,-.117,-.561,-.144]],
    matter:[[.286,.16,-.117,1.629,.352,.134],[.456,.029,-.268,.44,-.132,.274],[.318,-.112,-.176,-.83,.1,.6]],
    well:[[.173,.05,.282,1.24,1.42,-.348],[.427,.024,-.35,.021,-.422,.08],[.356,-.033,-.323,-.198,-.383,.184]],
    life:[[.106,.329,.138,1.05,1.15,.16],[.583,.025,-.174,.075,-.095,.22],[.292,-.192,-.307,-.747,-.455,.15]],
    wall:[[.277,-.044,-.227,-.35,.19,.18],[.526,.04,-.137,.11,.072,.056],[.485,.017,-.212,.034,-.012,.018]],
    time:[[.174,.21,.241,.812,1.214,.423],[.583,-.053,-.166,-.086,-.19,.2],[.267,-.318,-.316,-1.316,-.41,-.28]]
  };
  const cutAt=id=>id==='rush'?.31:CrewStroke.set[id].contacts[0];
  function through(id,t,keys,rest){
    const h=cutAt(id);
    return sample(cycle(rest,[h*.48,...keys[0]],[h,...keys[1]],[h+(1-h)*.36,...keys[2]]),t);
  }
  function connected(fx,t,read){
    const current=read(fx?.stage,t),prev=fx?.from;
    if(!prev)return current;
    const blend=smooth(t/(cutAt(fx.stroke)*.79));
    if(blend===1)return current;
    return mix(read(prev.stage,prev.phase),current,blend);
  }
  function knifePair(sign,t,stage){
    const curve=sign>0?leadCut:returnCut,rest=curve[0].slice(1);
    if(stage==null)return sample(curve,t);
    if(stage<2){
      const active=stage===0?sign===1:sign===-1;
      if(!active)return mix(rest,[.246,.328,-.197,.681,.69],pulse(t,0,.36,.96));
      return mix(sample(leadCut,Math.min(.49,t)),rest,smooth((t-.437)/.563));
    }
    return through('rush',t,stage===2?
      [[.19,.427,.105,.61,.75],[.531,-.101,-.115+.086*sign,1.86,.84],[.332,-.31,-.262+.093*sign,2.33,.52]]:
      [[.285,-.191,-.26,1.926,.68],[.49,.269,-.168,1.374,.86],[.18,.452,-.211,1.56,.53]],rest);
  }
  function handlePath(id,stage,t){
    if(!stage){
      const p=sample(paths[id],t);
      if(id==='well')p[3]-=.29*pulse(t,.25,.603,.79);
      return p;
    }
    return through(id,t,(stage===1?reverse:finish)[id],paths[id][0].slice(1));
  }
  function sabre(shoulder,sign,pose,t,step,clock){
    const [f,l,h,roll,cant]=connected(pose.action?.fx,t,(stage,u)=>knifePair(sign,u,stage));
    const idle=1-smooth(t/.14)+smooth((t-.82)/.18);
    const arm=pose.profile?.loco?.arms;
    const sway=(sign*(.079*step+.044*(arm?.swing||0))+.008*sin(clock*3))*idle;
    const kick=pose.action?.kick||0;
    const offset=[f+sway-.046*kick,sign*(l-.27*sway),h+.44*sway];
    const record=pose.action?.take;
    if(record){
      const active=sign>0?1-smooth((t-.34)/.2):smooth((t-.3)/.22);
      const gain=active*record.weight*(1-.94*pose.drive);
      offset[0]+=gain*.24*record.hand[0];
      offset[1]+=gain*.19*sign*record.hand[1];
      offset[2]+=gain*.27*record.hand[2];
    }
    const length=armLength(pose),a=unit(offset);
    const span=Math.min(hypot(...offset),length*1.98);
    const wrist=add(shoulder,a,span);
    // The elbow pole is carried around with the reach, avoiding a flip when
    // the wrist passes directly below or across the shoulder.
    const transport=(axis,v)=>add(v,add([1,0,0],axis),-dot(v,axis)/(1+axis[0]));
    const pole=transport(a,[0,.66*sign,-.751265]);
    const elbow=add(mix(shoulder,wrist,.5),unit(pole),sqrt(length**2-.25*span**2));
    const fore=unit(sub(wrist,elbow));
    const radial=transport(fore,[0,sign*sin(roll),cos(roll)]);
    const u=add(radial.map(x=>x*cos(cant)),fore,sin(cant));
    const w=add(fore.map(x=>x*cos(cant)),radial,-sin(cant));
    const v=cross(u,w).map(x=>x*sign);
    // Glove heel is offset from the axis of the oval grip.
    const palmHeel=add(wrist,fore,.084);
    const p=add(add(add(wrist,w,.103),v,-.025),u,.023);
    const frame=(i=0,j=0,k=0)=>p.map((x,d)=>x+i*u[d]+j*v[d]+k*w[d]);
    // The hot edge faces out of the knuckles. Mirror the second hand only.
    const at=(x=0,y=0,z=0)=>frame(x,sign*z,-y);
    return {at,chain:{shoulder,elbow,wrist,palmHeel,frame,grasp:{r:.02,sabre:true}}};
  }
  function edgePoint(u){
    return [.147+.808*u,-.066-.098*u+.048*u*u,0];
  }
  // A forward hip drive precedes the rib cage and the hand. On the
  // return the torso brakes while the mass at the tip finishes its arc.
  // Channels: pelvis lead, lateral bank, elbow clearance, rear heel lift.
  const chain={
    rush:[.049,.092,.54,.24],gun:[.058,.094,.49,.27],
    bot:[.032,.041,.88,.11],matter:[.079,.166,.85,.34],
    well:[.085,.158,.82,.33],life:[.072,.131,.62,.18],
    wall:[.054,.039,.95,.24],time:[.064,.133,.56,.29]
  };
  // Sample the recorded skeleton once in the same time domain as the hit.
  // The blade/handle constraints take priority near each contact, and the
  // capture fades into live locomotion at either end of the clip.
  function capture(id,t){
    if(typeof PropTakes==='undefined'||!PropTakes[id])return null;
    const frames=PropTakes[id],x=clamp(t)*(frames.length-1),i=Math.min(frames.length-2,Math.floor(x));
    const weight=smooth(t/.136)*(1-smooth((t-.684)/.316));
    const v=frames[i].map((n,j)=>(n+(frames[i+1][j]-n)*(x-i))*.001);
    const limit=(a,d)=>Math.max(-d,Math.min(a,d));
    const mirror=id==='time'?-1:1,turn=id==='rush'?1-2*smooth((t-.347)/.23):mirror;
    const knee=k=>({swing:limit(v[k],.36),lift:limit(v[k+1],.19),pitch:limit(v[k+2],.54),
      pole:limit(v[k+3],.63),bend:limit(v[k+4],.16)});
    const legs=[knee(13),knee(18)];
    if(id==='matter'||id==='time'||id==='gun')legs.reverse();
    return {weight,legs,hip:limit(v[0]*(id==='gun'?-1:turn),1.3),turn:limit(v[1]*turn,1.7),
      lean:limit(v[2],.56),roll:limit(v[3]*turn,.52),root:[limit(v[4],.26),limit(v[5]*mirror,.23),limit(v[6],.14)],
      hand:[limit(v[7],.49),limit(v[8]*mirror,.55),limit(v[9],.51)],elbow:[limit(v[10],.36),limit(v[11]*mirror,.42),limit(v[12],.37)]};
  }
  // Redirect the measured trunk and shoulder motion through the next
  // side of the guard. Reverse cuts lead from the opposite hip.
  function cutBody(id,t,stage){
    const a=recordedStroke(id,t);
    if(stage==null)return a;
    const h=cutAt(id),load=pulse(t,0,h*.51,h),push=pulse(t,h*.41,h,h+(1-h)*.68);
    if(id==='rush'){
      const sign=stage===1?-1:1;
      const yaw=sign*(.54*load-.72*pulse(t,h*.5,h+.109,.89));
      a.hips=yaw*.82;a.shoulders=yaw;a.drive=push;a.plant=smooth(t/.25)*(1-smooth((t-.51)/.448));
      a.raise=.26*load;a.tilt=.148+.287*push;a.bank=.052*yaw;
      a.shift=[.189*push-.06*load,.085*yaw,-.047-.143*push-.05*load];
      a.heel=.34*push;
    }else if(stage===1){
      const twist=id==='wall'?-.7:id==='bot'?.46:1;
      const swing=twist*(-.74*load+.98*pulse(t,h*.52,h+.094,.918));
      const w=pulse(t,0,h,.96);
      a.hips=.44*a.hips+.88*swing;a.shoulders=.37*a.shoulders+swing;
      a.bank=-.71*a.bank;a.shift[1]=-.8*a.shift[1];
      a.shift[0]+=w*(id==='wall'?.135:-.043);
      a.shift[2]+=(id==='time'?.11:-.027)*w;
      a.tilt+=w*(id==='wall'?.18:-.045);
    }else if(stage===2){
      const heavy=id==='well'||id==='bot',lift=heavy?.115:.035;
      a.hips*=.77;a.shoulders*=heavy?.42:.87;
      a.shift[0]+=.073*push;
      a.shift[2]+=lift*load-(heavy?.116:.066)*push;
      a.tilt+=(heavy?.272:.119)*push-.13*load;
      a.raise+=load*(heavy?.68:.29);
      a.bank+=.066*push;
    }
    // Wind up against the back boot. The pelvis starts before the ribs;
    // pushing through a hit then releases into the follow-through.
    if(stage!=null){
      const direction=stage===1?1:-1;
      const down=id==='well'||id==='bot',jab=id==='wall'||id==='gun';
      const wind=pulse(t,.018,h*.5,h*.93);
      const drive=pulse(t,h*.53,h,h+.245);
      const sweep=pulse(t,h*.58,h+.054,h+.32);
      const hips=pulse(t,h*.34,h-.018,h+.23);
      const scale=stage>=2?1.14:1;
      const torque=direction*scale*(jab?.48:down?.61:1);
      a.hips+=torque*(.35*hips-.26*wind);
      a.shoulders+=torque*(.42*sweep-.38*wind);
      a.shift[0]+=scale*(.099*drive-.085*wind);
      a.shift[1]+=torque*(.054*wind-.051*hips);
      a.shift[2]-=.05*wind+(down?.08:.044)*sweep;
      a.tilt+=.067*drive-.12*wind;
      a.bank+=torque*(.128*wind-.104*sweep);
      // Load the rear boot, then decelerate the mass past contact. A thrust
      // retracts along the arm while long handles pull across the hips.
      const carry=pulse(t,h*.85,h+.105,h+.83*(1-h));
      const brace=pulse(t,h*.64,h,h+.32*(1-h));
      if(id==='well'){
        a.shift[2]-=.068*wind+.049*carry;
        a.shoulders+=direction*(.29*carry-.22*wind);
        a.tilt+=.127*carry-.11*wind;
        a.shift[1]-=direction*.082*carry;
      }else if(id==='bot'){
        a.shift[0]+=.09*brace-.073*wind;
        a.shift[2]-=.046*wind+.057*carry;
        a.tilt+=.089*brace;
      }else if(id==='wall'){
        a.bank-=.14*brace;
        a.shift[0]+=.093*carry;
        a.shift[2]-=.062*drive;
        a.tilt+=.116*drive;
      }else if(id==='gun'){
        a.shift[0]+=.069*brace-.048*carry;
        a.shoulders-=.093*direction*carry;
      }else if(id==='matter'){
        a.shoulders+=direction*.27*carry;
        a.bank-=direction*.119*carry;
      }else if(id==='life'){
        a.shoulders-=direction*.19*carry;
        a.shift[0]-=.057*carry;
      }else if(id==='rush'){
        a.bank-=.078*direction*carry;
        a.hips+=.15*direction*drive;
      }else if(id==='time'){
        a.raise+=.158*carry;
        a.shoulders+=direction*.16*carry;
      }
    }
    return a;
  }
  function stroke(id,t,fx){
    const a=cutBody(id,t,fx?.stage),prev=fx?.from;
    a.fx=fx;
    if(fx?.brace){
      const {age=0,seconds,power}=fx.brace;
      const recoil=power*(pulse(age,0,seconds*.88,seconds+.09)-.23*pulse(age,seconds+.04,seconds+.117,seconds+.2));
      const direction=fx.stage===1?1:-1;
      a.shift[0]-=.061*recoil;
      a.shift[2]-=.046*recoil;
      a.tilt-=.095*recoil;
      a.shoulders-=.148*direction*recoil;
      a.bank+=.067*direction*recoil;
      a.kick=recoil;
    }
    if(!prev)return a;
    const h=cutAt(id);
    // Belt starts to unwind before the ribs and the trailing hand.
    const hip=smooth(t/(h*.56)),rib=smooth(t/(h*.715));
    if(rib===1)return a;
    const p=cutBody(id,prev.phase,prev.stage);
    for(const field of ['hips','shoulders','tilt','raise','drive','plant','bank','heel','flare']){
      const w=field==='hips'||field==='plant'?hip:rib;
      if(p[field]!=null&&a[field]!=null)a[field]=p[field]+w*(a[field]-p[field]);
    }
    a.shift=mix(p.shift,a.shift,hip);
    if(a.take&&p.take){
      for(const field of ['hand','elbow'])a.take[field]=mix(p.take[field],a.take[field],rib);
      a.take.weight=p.take.weight+(a.take.weight-p.take.weight)*rib;
    }
    return a;
  }
  function recordedStroke(id,t){
    const action=baseStroke(id,t),m=capture(id,t);
    if(!m)return action;
    action.take=m;
    const w=m.weight;
    const wide=['rush','matter','time'].includes(id);
    const twist=wide?.53:.38;
    const open={rush:.39,gun:-.16,bot:.12,matter:.45,well:.12,life:.36,wall:.28,time:.01}[id];
    action.shoulders+=w*twist*(open+m.turn-action.shoulders);
    action.hips+=w*.47*(open*.6+m.hip-action.hips);
    action.tilt+=w*.45*(.167+m.lean-action.tilt);
    action.bank+=w*.45*(m.roll-action.bank);
    action.flare=(action.flare??.6)+w*.61*m.elbow[1];
    action.shift[0]+=w*(m.root[0]*.32-.16*action.shift[0]);
    action.shift[1]+=w*(m.root[1]*.33-.21*action.shift[1]);
    action.shift[2]+=w*(m.root[2]*.44-.22*(m.legs[0].bend+m.legs[1].bend));
    return action;
  }
  function baseStroke(id,t){
    const h=id==='rush'?.31:CrewStroke.set[id].contacts[0];
    const [lead,bank,elbow,heel]=chain[id];
    const load=pulse(t,0,h*.54,h+.01),push=pulse(t,h*.48,h,h+.31);
    const weight=smooth(t/.21)*(1-smooth((t-.73)/.27));
    const pelvis=t+lead*weight,ribs=t+.33*lead*weight;
    const plant=smooth((t-h*.13)/(h*.66))*(1-smooth((t-h-.137)/(1-h-.137)));
    const thrust=pulse(t,h*.39,h*.95,h+.225);
    const close=pulse(t,h-.012,h+.089,h+.239);
    if(id==='rush'){
      const turn=(u,a,b,c)=>a*pulse(u,0,.173,.332)-b*pulse(u,.185,.377,.66)+c*pulse(u,.443,.685,.973);
      const commit=pulse(t,.133,.31,.545)+.88*pulse(t,.5,.63,.889);
      const sink=pulse(pelvis,.047,.348,.968),pivot=turn(pelvis,1,1,1);
      return {stroke:{step:.32,lead:-1,split:.193,width:.226,toe:.42},
        plant:smooth(t/.235)*(1-smooth((t-.733)/.267)),heel:heel*commit,bank:bank*pivot,
        hips:turn(pelvis,.25,.40,.38),shoulders:turn(ribs,.45,.75,.67),
        drive:commit,raise:.28*load,slam:false,shift:[.144*commit-.049*load,.085*pivot,-.047-.124*sink],
        tilt:.14+.236*commit+.068*sink};
    }
    const guard=guards[id];
    const [hips,,,x,y,sink]=sample(loading[id],pelvis);
    const [,shoulders,tilt]=sample(loading[id],ribs);
    const sweep=id==='matter'||id==='well'||id==='time';
    return {stroke:guard,plant,hips,shoulders,drive:push,slam:false,raise:.24*load,
      flare:elbow+.28*load-.16*thrust+.18*close,
      bank:bank*(load-.88*thrust-(sweep?.72:.32)*close),
      heel:heel*pulse(t,h*.38,h-.009,h+.24),
      shift:[x+.038*thrust-.021*close,y,-guard.sink-sink-.034*load-.021*close],
      tilt:tilt+.067*thrust-.034*load};
  }
  function basis(p,yaw,pitch,bank){
    const x=[cos(yaw)*cos(pitch),sin(yaw)*cos(pitch),sin(pitch)],side=[-sin(yaw),cos(yaw),0];
    const y=add(side.map(v=>v*cos(bank)),cross(x,side),sin(bank)),z=cross(x,y);
    const at=(f=0,r=0,h=0)=>p.map((v,i)=>v+f*x[i]+r*y[i]+h*z[i]);
    return {at,x,y,z,origin:p};
  }
  const armLength=pose=>.303+.15*(pose.profile?.rise||0);
  const heelForward=-.127,heelSide=.028,heelHeight=.002;
  function grip(pose,sign,p,axis,out,r,trigger=false,loose=0){
    const socket=pose.socket([.035,.26*sign,1.395],sign);
    const u=unit(axis),v=unit(add(out,u,-dot(u,out))),w=cross(v,u).map(x=>x*sign);
    const frame=(i=0,j=0,k=0)=>p.map((x,d)=>x+u[d]*i+v[d]*j+w[d]*k);
    const fitted=trigger&&pose.profile?.id==='rush';
    const palmHeel=fitted?frame(heelHeight,heelSide,heelForward+.084):frame(-.023,r+.014,-.043);
    if((!trigger&&pose.action)||(pose.weaponMotion&&!fitted)){
      // Close the arm through the heel of the glove. The cuff lies on
      // the forearm line, even when the elbow folds across the ribs.
      const upper=.321+.15*(pose.profile?.rise||0),lower=upper+.084;
      const d=sub(palmHeel,socket),span=hypot(...d),aim=unit(d);
      const along=(span*span+upper*upper-lower*lower)/(2*Math.max(.001,span));
      const load=pose.profile?.loco?.load;
      const carry=pose.action?pose.strideLoad:(pose.profile?.loco?.carry||0);
      const support=carry*(load?.torque||0);
      const wide=(pose.action?.flare??(.57+.26*(pose.weaponMotion?.load||0)))+
        support*(.19*(load?.press||0)-(sign<0?.22:.085));
      // Let the off elbow trail behind the ribs as the hand opens out.
      const pole=loose?[-.9,sign*.32,-.69]:[-.35-.24*support,sign*wide,-1];
      const bend=unit(add(pole,aim,-dot(pole,aim)));
      const elbow=add(add(socket,aim,along),bend,sqrt(Math.max(0,upper**2-along**2)));
      const wrist=add(palmHeel,unit(sub(elbow,palmHeel)),.084);
      return {shoulder:socket,wrist,palmHeel,elbow,frame,grasp:{r,trigger,loose}};
    }
    const wrist=fitted?frame(heelHeight,heelSide,heelForward):add(palmHeel,unit(sub(socket,palmHeel)),.084);
    const a=unit(sub(wrist,socket)),pole=fitted?
      (sign>0?[-.32,.69,-.83]:[-1,-.96,-.82]):[-.46,sign*(.68+.13*pose.kick),-.94];
    const bend=unit(add(pole,a,-dot(pole,a)));
    const length=fitted?armLength(pose):.321+.15*(pose.profile?.rise||0);
    const elbow=add(mix(socket,wrist,.5),bend,sqrt(Math.max(fitted?0:.002,length**2-dot(sub(wrist,socket),sub(wrist,socket))*.25)));
    return {shoulder:socket,wrist,palmHeel,elbow,frame,grasp:{r,trigger,loose}};
  }
  // Recoil is evaluated per wrist in simulation time, including recovery
  // after the opposite hand fires. The muzzle and the visible slide share it.
  function response(w,clock,side){
    const t=clock-(w.firedAt?.[side]??-10);
    const snap=pulse(t,0,.041,.161);
    return {snap,slide:.032*pulse(t,0,.022,.086),
      press:1-smooth((t-.04)/.089),fold:pulse(t,.022,.082,.234),
      catchUp:pulse(t,.092,.176,.313),shoulder:pulse(t,.045,.112,.295)};
  }
  function barrelYaw(state,side,clock,rest){
    const shot=state.barrels?.[side];
    if(!shot)return rest;
    const u=Math.max(0,Math.min(1,(clock-shot.time-.042)/.105));
    return shot.offset+(rest-shot.offset)*smooth(u);
  }
  function pistol(root,sign,clock,state,g,pose){
    const {snap,fold,catchUp}=response(state,clock,sign);
    const forward=sign>0,phase=(pose.profile?.phase||0)*2*PI;
    const pace=pose.profile?.gait||0;
    const focus=state.focus||0;
    const wave=pace*sin(phase-.28*sign);
    const pump=idleArmSwing(pose,sign,focus);
    const idle=1-focus;
    const yaw=barrelYaw(state,sign,clock,sign*PersonalArms.crossAngle(g));
    const pitch=-.034+.186*snap-.054*catchUp-.152*idle+.009*wave+.14*pump;
    const bank=-sign*(.047+.069*fold+.08*idle);
    // Hold the lead wrist on the shoulder line through ignition. The slide
    // kicks first, then the elbow yields and the scapula takes the load.
    const other=response(state,clock,-sign).fold;
    const flex=forward?.149+idle*1.14+.349*fold-.052*catchUp:
      .54+1.03*idle+.49*fold-.11*other;
    const span=2*armLength(pose)*cos((flex-.41*pump)*.5);
    const line=unit(forward?[1,-.062+.026*fold,-.034+.011*wave+.014*snap-.21*idle]:
      [1,.094,-.11-.23*idle+.028*wave+.054*snap]);
    const wrist=add(root,unit(add(line,[0,0,1],.21*pump)),span);
    // Place the grip around the wrist, accounting for the offset of
    // the palm under barrel rise, rather than stretching the forearm.
    const q=basis(wrist,yaw,pitch,bank);
    const center=q.at(-heelForward,-sign*heelSide,-heelHeight);
    return basis(add(center,q.z,.159),yaw,pitch,bank);
  }
  const freeArm={
    gun:cycle([.194,-.117,-.377],[.19,.189,-.213,-.304],[.466,-.388,-.434,-.116],[.575,-.291,-.372,-.18],[.793,.171,-.097,-.351]),
    life:cycle([.223,-.182,-.335],[.32,.427,-.195,-.148],[.527,-.182,-.465,-.015],[.732,-.113,-.361,-.204]),
    time:cycle([.094,-.19,-.384],[.141,.256,-.183,-.28],[.38,-.309,-.49,-.128],[.596,-.162,-.321,-.332],[.785,.114,-.143,-.214])
  };
  // Recoil outlives the muzzle flash and the next trigger pull. Evaluate
  // each impulse on the battle clock, including during a weapon cooldown.
  function firingPose(id,w,t){
    const charge=w.charge||0,rpm=w.rpm||0,pressure=w.pressure||0;
    const r={back:0,lift:0,pitch:0,roll:0,yaw:0,load:0,bend:0,twist:0,sink:0,reach:0};
    const age=t-(w.lastShot??-10);
    const brace=charge+(w.railLoad||0)*(1-smooth(age/.22));
    if(id==='gun'){
      r.bend=.126*brace;r.sink=.074*brace;r.twist=-.18*brace;
      r.lift=.055*brace;r.reach=.043*brace;r.pitch=.025*brace;
    }else if(id==='matter'){
      r.bend=.151*pressure;r.sink=.085*pressure;r.roll=-.14*pressure;
      r.back=.046*pressure;r.lift=.062*pressure;r.twist=-.24*pressure;
      r.yaw=.104*sin(6*t)*pressure;r.pitch=(.035+.029*cos(6*t))*pressure;
    }else if(id==='wall'){
      r.bend=.193*rpm;r.sink=.138*rpm;r.twist=-.32*rpm;
      r.back=.065*rpm;r.lift=.084*rpm;r.roll=.11*rpm;r.pitch=.058*rpm;
    }else if(id==='time'){
      const u=w.throwStart!=null?t-w.throwStart-.16:age;
      const pull=pulse(u,-.16,-.077,.012),cast=pulse(u,-.069,.067,.42);
      const catchUp=pulse(t-(w.caught??-10),0,.067,.216);
      r.twist=.59*pull-.83*cast+.26*catchUp;
      r.sink=.094*pull+.064*cast+.047*catchUp;
      r.bend=.18*cast-.10*pull-.083*catchUp;r.reach=.067*cast-.057*catchUp;
    }
    for(const shot of w.kicks||[]){
      const u=t-shot;
      if(u<0||u>.69)continue;
      const hit=(peak,end,start=0)=>pulse(u,start,peak,end);
      switch(id){
        case 'gun': { // Stock, ribs, then the hand under the rail.
          const punch=hit(.048,.255),load=hit(.115,.386,.023),catchUp=hit(.302,.56,.15);
          r.back+=.114*punch;r.pitch+=.194*punch-.078*catchUp;
          r.load+=load;r.bend-=.17*load-.05*catchUp;r.twist+=.23*load;
          r.lift-=.054*catchUp;r.sink+=.047*hit(.173,.42,.048);break;
        }
        case 'bot': { // Eject, roll the receiver out, latch it back in.
          const eject=hit(.052,.219),latch=hit(.221,.47,.08);
          r.back+=.053*eject-.033*latch;r.roll+=.32*latch;
          r.pitch+=.083*eject-.073*latch;r.lift+=.058*latch;
          r.twist+=.19*eject-.195*latch;r.load+=.47*hit(.1,.29);break;
        }
        case 'well': {
          const lift=hit(.108,.377),sink=hit(.221,.574,.032);
          r.pitch+=.32*lift-.138*hit(.408,.67,.235);r.load+=sink;
          r.back+=.103*lift;r.sink+=.142*sink;r.bend-=.17*lift-.126*sink;
          r.twist+=.27*sink;r.lift-=.072*sink;break;
        }
        case 'life': {
          const toss=hit(.105,.368),pump=hit(.342,.649,.146);
          r.lift+=.109*toss-.078*pump;r.roll-=.36*pump;
          r.pitch+=.294*toss-.205*pump;r.back+=.045*toss-.04*pump;
          r.twist-=.34*toss-.23*pump;r.load+=.68*hit(.138,.409);
          r.bend+=.13*pump;r.sink+=.068*pump;break;
        }
        case 'wall':
          r.back+=.031*hit(.033,.098);r.pitch+=.052*hit(.042,.107);
          r.load+=.29*hit(.067,.148);break;
      }
    }
    return r;
  }
  function idleArmSwing(pose,sign,focus){
    const l=pose.profile?.loco;
    return l?sign*(1-focus)*l.carry*(.61*l.wave+.39*l.arms.swing):0;
  }
  function mount(g,k,pose){
    const b=g.gasBattle,id=b.swarm.crew.major,state=b.swarm.personal;
    const gait=pose.profile?.loco;
    const t=pose.t,step=gait?.wave??sin(g.stride||0)*Math.min(1,(g.speed||0)/5),clock=b.time||0;
    const momentum=state.inertia,loadFrame=gait?.load;
    const torque=loadFrame?.torque||0;
    // Forearm yields after the shoulder compresses. Offset the entire prop
    // before solving either hand, with a small delayed lift on recovery.
    const dip=torque*(.042*(loadFrame?.drop||0)-.019*(gait?.arms.catchUp||0)+.045*(loadFrame?.check||0));
    const shoulder=sign=>pose.socket([.035,.26*sign,1.395],sign);
    const chest=mix(shoulder(1),shoulder(-1),.5);
    const strike=k.tool===0;
    if(strike&&id==='rush'){
      const right=sabre(shoulder(1),1,pose,t,step,clock);
      const left=sabre(shoulder(-1),-1,pose,t,step,clock);
      return {at:right.at,other:left.at,arm:right.chain,support:left.chain};
    }
    const flying=id==='time'&&state.shots.find(a=>a.kind==='disc');
    const single=(sign)=>{
      const root=shoulder(sign);
      if(strike){
        const [x,y,h,a,e,c]=connected(pose.action?.fx,t,(stage,u)=>handlePath(id,stage,u));
        const carry=1-smooth(t/.14)+smooth((t-.84)/.16);
        const breath=sin(2.3*clock+(pose.profile?.rise||0)*4);
        const moving=momentum;
        const sway=carry*((moving?.18:.54)*step+.22*breath);
        const paired=['bot','wall','well','matter'].includes(id);
        const load=({bot:.52,wall:.34,well:.72,matter:.89,time:1.32,life:1.17,gun:.96})[id];
        const p=add(paired?chest:root,[x-.026*sway*load,y+.014*sway,h+.031*sway*load+.006*breath]);
        const kick=pose.action?.kick||0;
        p[0]-=kick*(id==='wall'?.104:.048);
        p[2]+=kick*(id==='bot'||id==='well'?-.042:.02);
        if(id==='wall')p[0]+=.042*kick; // Brace the face against the shoulder.
        if(id==='well')p[2]+=.06*pulse(t,.64,.77,.94);
        const take=pose.action?.take;
        if(take){
          const influence=take.weight*(1-.85*pose.drive);
          for(let j=0;j<3;j++)p[j]+=influence*(.32*take.hand[j]+.154*take.elbow[j]);
        }
        const winding=state.winding!=null;
        const held=winding?clock-state.winding:(state.spin||0)*.8;
        const wind=id==='well'?clamp(held/.62)*(winding?1:1-smooth(t/.21)):0;
        if(moving){
          // Pose the prop first. The hand constraints below then solve both
          // elbows against this single frame, including the first wind-up.
          const weight=carry*(1-wind);
          const arc=moving.swing*weight,roll=moving.roll*weight;
          const run=weight*(gait?.carry??Math.min(1,(g.speed||0)/6));
          const shield=id==='wall',long=id==='matter';
          const reach=paired?(shield?.067:.14):.39;
          p[0]+=arc*reach-run*(paired?.032:.079);
          p[1]+=.13*roll+(long?.053:shield?-.029:0)*run;
          p[2]+=run*(shield?.092:paired?.048:.063)+arc*reach*.46-weight*dip;
          return basis(p,a+.39*wind+.055*sway*load+roll*.46+(long?-.22:shield?-.13:.09)*run,
            e+.18*wind-.067*sway*load+arc*reach*1.74+run*(long?.17:shield?-.12:.078),
            c+.029*breath*carry+roll*.42);
        }
        return basis(p,a+.39*wind+.055*sway*load,e+.18*wind-.067*sway*load,c+.029*breath*carry);
      }
      if(id==='rush')return pistol(root,sign,clock,state,g,pose);
      if(id==='time'){
        const u=flying?clock-flying.time:clock-(state.throwStart??clock)-.16;
        const pull=state.throwStart!=null?pulse(u,-.16,-.092,0):0;
        const arc=state.throwStart!=null||flying?pulse(u,-.09,.01,.36):0;
        const catchUp=flying?.86*smooth((u-.47)/.23):.86*(1-smooth((clock-(state.caught??-1))/.21));
        const swing=idleArmSwing(pose,1,Math.max(pull,arc,catchUp,state.focus||0));
        return basis(add(root,[.36+.23*arc-.22*pull+.2*catchUp+.14*swing,.06+.28*pull-.17*arc,-.23+.13*arc+.12*pull+.12*catchUp+.09*swing]),-.32+.93*pull+.32*arc-.64*pulse(u,.015,.091,.32),.07-.12*arc+.28*swing,.53+.85*arc);
      }
      const [x,y,h]={
        gun:[.355,.155,-.072],bot:[.27,.084,-.213],matter:[.26,.107,-.245],
        well:[.26,.102,-.225],life:[.265,.092,-.23],wall:[.26,.125,-.305]
      }[id];
      const r=pose.weaponMotion;
      const free=state.finish||clock-state.lastShot<.09?0:1-(state.focus||0);
      const low=free*(gait?.carry??Math.min(1,(g.speed||0)/4));
      const trail=free*(momentum?.swing||0),bank=free*(momentum?.roll||0);
      const aim=(id==='gun'?-.028:id==='life'?.19:-.074)+r.pitch+.018*step
        -(.23+.21*torque)*low-.38*trail-1.35*dip*free;
      const point=add(chest,[x-r.back-.065*low+.14*trail,y+.012*step+.086*bank,
        h+r.lift+.012*sin(clock*3)-(.027+.048*torque)*low-dip*free]);
      const sway=r.yaw+.046*step*low+.18*bank;
      return basis(point,id==='wall'?barrelYaw(state,state.side,clock,sway):sway,aim,r.roll-.055-.063*r.load+.23*bank);
    };
    const m=single(1),{at,x,y,z}=m;
    const handle=(q,sign)=>grip(pose,sign,q.at(0,0,-.159),q.z,q.y.map(v=>v*sign),.032,true);
    let arm,support,other;
    function attach(){
      if(id==='rush'){
        const left=single(-1);other=left.at;
        arm=handle(m,1);support=handle(left,-1);
        arm.press=response(state,clock,1).press;
        support.press=response(state,clock,-1).press;
      }else if(strike){
        if(id==='wall'||id==='bot'){
          const r=id==='wall'?.209:.134;
          arm=grip(pose,1,at(-.012,r,0),z,y,.034);
          support=grip(pose,-1,at(.023,-r,0),z,y.map(v=>-v),.034);
        }else if(id==='matter'||id==='well'){
          arm=grip(pose,1,at(id==='matter'?.36:.215),x,z.map(v=>-v),.027);
          support=grip(pose,-1,at(id==='matter'?-.29:-.21),x,z,.027);
        }else arm=grip(pose,1,at(),x,z,.027);
      }else if(id==='time'){
        arm=grip(pose,1,at(0,0,-.065),z,y,.031,false,flying?1:0);
      }else{
        arm=handle(m,1);
        const f=fore[id];
        support=grip(pose,-1,at(f[0],f[1],f[2]),x,id==='wall'?z:z.map(v=>-v),.033);
      }
    }
    attach();
    // Keep the two sockets rigidly spaced. Project the whole prop into
    // reach of both hands, rather than extending the forearm on a wide arc.
    if((support||strike)&&id!=='rush'){
      const reach=.084+2*Math.sqrt((.321+.15*(pose.profile?.rise||0))**2-.002);
      const shift=[0,0,0];
      for(let pass=0;pass<4;pass++){
        let changed=false;
        for(const hand of support?[arm,support]:[arm]){
          const v=add(sub(hand.palmHeel,hand.shoulder),shift);
          const distance=hypot(...v);
          if(distance<=reach)continue;
          const pull=(distance-reach)/distance;
          for(let i=0;i<3;i++)shift[i]-=pull*v[i];
          changed=true;
        }
        if(!changed)break;
      }
      if(hypot(...shift)>1e-7){
        for(let i=0;i<3;i++)m.origin[i]+=shift[i];
        attach();
      }
    }
    // Pull the free arm back behind a thrust, open it to counter the lash
    // and scissor it across the recovery of the long, single-edged sword.
    if(!support){
      const p=add(shoulder(-1),strike?connected(pose.action?.fx,t,(stage,u)=>sample(freeArm[id],u)):
        [.25+.24*pose.weaponMotion.twist,-.15-.19*Math.abs(pose.weaponMotion.twist),-.26-.17*pose.weaponMotion.twist]);
      support=grip(pose,-1,p,[.43,-.31,.79],[0,-1,0],.022,false,.46+.52*pose.drive);
    }
    return {at,other,arm,support};
  }
  const fore={gun:[.344,-.034,-.157],bot:[.23,-.11,-.206],matter:[.303,-.052,-.195],well:[.24,-.063,-.201],life:[.25,-.06,-.19],wall:[.24,-.148,.27]};
  // The radius here is the actual grip radius. Keep the four pads tangent
  // to the grip cylinder and oppose the thumb on its back.
  function glove(chain,tube,skin,sweep,world,id,kick,list,sign){
    const {frame:f,grasp:{r,trigger,loose}}=chain;
    const dark=[26,27,34],rubber=[54,53,54],steel=[132,132,129],paint=PersonalModels.colors[id];
    if(list&&typeof FieldArms!=='undefined'&&FieldArms.ready){
      FieldArms.glove(list,world,chain,id,kick,sign);
    }else{
      const rows=[[-.071,.009,.031],[-.05,.023,.051],[.019,.026,.054],[.059,.021,.045],[.067,.008,.029]];
      const rings=rows.map(([u,d,h])=>Array.from({length:12},(_,i)=>{
        const a=PI*i/6;return world(f(u,r+.018+d*cos(a),-.014+h*sin(a)));
      }));
      skin(rings,rubber,8.8);
      for(let j=0;j<4;j++){
        const u=.046-.031*j,scale=[1,1.04,.97,.82][j],rad=.014*scale;
        const finger=trigger&&!j;
        const path=Array.from({length:8},(_,i)=>{
          const t=i/7,a=.19+t*(finger?1.89+.35*kick:3.42-.114*j)*(1-.86*loose);
          const radius=r+rad+.005*(1-t);
          return f(u+t*(.004-.003*j)+(finger?.018*t:0),radius*cos(a)+.009*loose*t,
            radius*sin(a)+loose*.108*t+(finger?(.042-.012*kick)*t:0));
        });
        sweep(path,path.map((_,i)=>rad*(i===7?.72:i<3?1.15:1)),dark,8.8,8);
        for(const i of [0,2,4]){
          tube(path[i],mix(path[i],path[i+1],.87),rad*(i?1.11:1.25),rad*1.08,i===0?paint:rubber,i===0?8.6:8.8,9);
        }
        const a=f(u,r+.041,-.036),b=f(u,r+.049,.014);
        tube(a,b,rad*.79,rad,paint,8.6,8);
        tube(mix(a,b,.73),mix(a,b,.85),rad,rad,steel,8.7,8);
      }
      const thumb=[[.004,r+.017,-.043],[.038,r+.01,-.058],[.064,.011,-r-.019],[.07,-.024,-r-.012],[.049,-r-.016,-.008],[.031,-r-.019,.009]];
      const tp=thumb.map(([u,v,w],i)=>f(u+.008*loose*i,v,w-.009*i*loose));
      sweep(tp,[.025,.023,.021,.019,.017,.013],dark,8.8,10);
      tube(tp[1],tp[2],.024,.022,paint,8.6,10);
      tube(tp[3],mix(tp[3],tp[4],.75),.020,.018,rubber,8.8,9);
    }
    if(chain.grasp.sabre&&list&&typeof FieldArms!=='undefined'&&FieldArms.ready)return;
    if(id==='rush'&&chain.grasp.trigger&&list&&typeof FieldArms!=='undefined'&&FieldArms.ready)return;
    const {wrist,palmHeel}=chain;
    if(!trigger&&list&&typeof FieldArms!=='undefined'&&FieldArms.ready){
      const cuff=t=>mix(chain.elbow,wrist,t);
      tube(cuff(.82),cuff(1.045),.058,.046,dark,8.8,16);
      tube(cuff(.906),cuff(.964),.058,.055,paint,8.6,16);
      tube(cuff(.968),cuff(.99),.054,.052,steel,8.7,16);
      return;
    }
    tube(wrist,palmHeel,.062,.05,dark,8.8,12);
    for(const t of [.12,.52])tube(mix(wrist,palmHeel,t),mix(wrist,palmHeel,t+.13),.062-.007*t,.062-.007*t,t<.2?paint:steel,8.7,12);
  }
  // Evaluate the articulated end of the weapon once in local grip space.
  // Both the web mesh and the swept edge sample these functions.
  function phase(fx,time){
    if(!fx)return 0;
    const raw=clamp(1-fx.life/fx.duration),hold=fx.bite;
    const t=fx.retimed?PersonalArms.progress(fx.stroke,raw,fx):raw;
    if(!hold||time<hold.time)return t;
    const u=(time-hold.time)/hold.duration;
    return u>=2.8?t:hold.phase+(t-hold.phase)*(.105+.895*smooth((u-.85)/1.95));
  }
  function flail(t,clock,w,fx,at){
    const rope=freeChain(t,clock,w,fx);
    if(!at)return rope;
    // Resolve the head against the pilot's ground plane by rotating the
    // entire chain about its anchor. Clamping the orb alone stretches links.
    const root=rope[0],z=at(...root)[2];
    const bounce=fx?.stage===2?.041*pulse(t,.6,.665,.74):0;
    // A hanging head reaches well beyond the planted foot, especially
    // on a bank. Carry it clear of the rise, then lower it for the strike.
    const carry=1-smooth(t/.32)+smooth((t-.79)/.21);
    const floor=.384+bounce+.194*carry;
    const up=unit([0,1,2].map(j=>at(...root.map((x,i)=>x+Number(i===j)))[2]-z));
    if(w.inertia){
      // Swing in suit space rather than the rolled grip frame. Rebuild
      // each link at its rest length and yield to the authored attack arc.
      const charge=w.winding!=null?clock-w.winding:(w.spin||0)*.8;
      const amount=carry*(1-smooth(charge/.24)*(1-smooth(t/.32)));
      const dx=w.inertia.swing*amount,dy=w.inertia.roll*amount;
      const base=at(...root),bias=[0,1,2].map(j=>{
        const q=at(...root.map((v,i)=>v+Number(j===i)));
        return dx*(q[0]-base[0])+dy*(q[1]-base[1]);
      });
      for(let i=8;i>0;i--)rope[i]=unit(add(unit(sub(rope[i],rope[i-1])),bias,.52+.13*i));
      for(let i=1;i<=8;i++)rope[i]=add(rope[i-1],rope[i],.89/8);
    }
    const tip=rope[8];
    if(at(...tip)[2]>=floor)return rope;
    const end=sub(tip,root),rise=dot(up,end),r=hypot(...end);
    const target=Math.max(-1,Math.min(1,(floor-z)/r));
    const tangent=unit(add(end,up,-rise));
    const turn=Math.asin(target)-Math.asin(Math.max(-1,Math.min(1,rise/r)));
    return rope.map(point=>{
      const v=sub(point,root),x=dot(tangent,v),y=dot(up,v);
      return add(add(point,tangent,x*(cos(turn)-1)-y*sin(turn)),up,x*sin(turn)+y*(cos(turn)-1));
    });
  }
  function freeChain(t,clock,w,fx){
    if(fx?.from&&t<.33){
      const last=freeChain(fx.from.phase,clock,w),next=freeChain(t,clock,w),u=smooth(t/.33);
      const rope=[last[0]];
      for(let j=1;j<next.length;j++){
        const dir=mix(sub(last[j],last[j-1]),sub(next[j],next[j-1]),u);
        rope.push(add(rope[j-1],unit(dir),.89/8));
      }
      return rope;
    }
    const held=w.winding!=null;
    const elapsed=held?clock-w.winding:(w.spin||0)*.8;
    const charge=clamp(elapsed/.24);
    const angle=9*charge*(elapsed+(held?0:Math.min(t,.36)*.48));
    const spin=charge*(held?1:1-smooth(t/.36));
    const cast=pulse(t,.34,.599,.985),swell=pulse(t,.59,.735,.89);
    const fall=-1.22+.27*Math.sin(t*PI*2)+1.29*cast-.10*swell;
    const lag=-.14+.92*Math.sin(PI*2*(t-.103))*sin(PI*t)-.34*pulse(t,.62,.757,.96);
    // A hanging chain relaxes into a curve. The links straighten under tension.
    const span=.89/8,rope=[[.64,0,0]];
    for(let j=0;j<8;j++){
      const u=(j-3.5)/7;
      const a=fall+u*(.68-.62*cast),y=lag-u*.75*(1-cast);
      const d=unit(mix([cos(a)*cos(y),cos(a)*sin(y),sin(a)],[.57,.82*cos(angle),.82*sin(angle)],spin));
      rope.push(add(rope[j],d,span));
    }
    return rope;
  }
  function claw(t,fx){
    if(fx?.from&&t<.175){
      const a=claw(fx.from.phase),c=claw(t),u=smooth(t/.175);
      return {travel:a.travel+(c.travel-a.travel)*u,spread:a.spread+(c.spread-a.spread)*u};
    }
    const extend=smooth((t-.218)/.122)*(1-smooth((t-.406)/.343));
    const spread=pulse(t,.026,.238,.368)-.24*pulse(t,.32,.404,.63);
    return {travel:1.48*extend,spread};
  }
  function lash(u,t,fx){
    if(fx?.from&&t<.27)return mix(lash(u,fx.from.phase),lash(u,t),smooth(t/.27));
    const snap=pulse(t,.19+u*.15,.425+u*.085,.74+u*.19);
    const ripple=sin(7*u-17*t)*sin(PI*t);
    return [.337+(.99+1.63*snap)*u,
      (.26*sin(6*u-4*PI*t)+.45*ripple)*u*(1-snap),
      -.54*u*(1-snap)+(.12*sin(9*u-4*PI*t)+.41*ripple*(1-snap))*clamp(u*6)];
  }
  const piston=t=>.16*pulse(t,.508,.597,.756);
  return {mount,firingPose,stroke,capture,fore,glove,response,phase,edgePoint,flail,claw,lash,piston};
})();
