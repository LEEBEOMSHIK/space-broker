// The demonstration has its own clock and poses. It never advances the sortie.
const ZoneGuide=(()=>{
  const mint='#edc589',white='#fff1d3',dim='#d5b77f';
  const storageKey=kind=>'origin-orbit.tutorial.'+kind+(kind==='link'?'.v3':'.v2');
  function create(){
    const done=new Set();
    for(const k of ['shift','collapse','link']){
      try{if(localStorage.getItem(storageKey(k))==='1')done.add(k)}catch{}
    }
    let kind=null,page=0,elapsed=0,still=null,hover=0,screen;
    let lesson=null;
    const pages=()=>lesson?lesson.clips.length:3;
    function beginLink(b,view,manual=false){
      const s=b?.swarm;
      if(kind||b?.mode!=='combat'||!s?.personal||b.practice||s.run?.options)return false;
      if(!manual&&(done.has('link')||!(s.personal.open?.until>b.time)))return false;
      const id=s.crew.major;
      // 36 fps, frames in the final loop. A second tap stops Vega's orb.
      // Each pair lists the ranged inputs first, then the melee inputs.
      const cues={
        rush:   [[[56],[71]],[[65],[38]]],
        gun:    [[[41],[107]],[[59],[38]]],
        bot:    [[[53],[75]],[[65],[38]]],
        matter: [[[66],[94]],[[64],[38]]],
        well:   [[[42,63],[106]],[[87,101],[38]]],
        life:   [[[52],[81]],[[67],[38]]],
        wall:   [[[56],[102]],[[71],[38]]],
        time:   [[[49],[76]],[[65],[38]]]
      };
      if(!Object.hasOwn(cues,id))return false;
      const session=lesson={id,clips:[],inputs:cues[id]};
      show('link',view);
      if(view.parentElement){
        session.inset=document.createElement('div');
        session.inset.className='link-demo';
        session.inset.setAttribute('aria-hidden','true');
        session.prompt=document.createElement('span');
        session.parts=['kbd','b','kbd'].map(tag=>document.createElement(tag));
        session.prompt.append(...session.parts);
        view.after(session.inset);
      }
      // Prepare only this pilot's lessons. Changing pages does not require
      // another network request or a seek into an unrelated action.
      for(const suffix of ['','-reverse','-aura','-cast']){
        const path='assets/guide/link-'+id+suffix+'.mp4?v=steps1';
        const video=document.createElement('video');
        video.muted=true;video.playsInline=true;video.loop=true;video.preload='auto';
        video.disablePictureInPicture=true;
        const clip={video};
        session.clips.push(clip);
        const start=blob=>{
          if(lesson!==session)return;
          if(blob)clip.url=URL.createObjectURL(blob);
          video.src=clip.url||path;
          if(session.video===video)video.play().catch(()=>{});
        };
        fetch(path).then(r=>r.ok?r.blob():null).then(start,()=>start(null));
      }
      selectStep();
      return true;
    }
    function selectStep(){
      const previous=lesson.video;
      if(previous){
        previous.pause();
        if(previous.readyState)previous.currentTime=0;
        previous.remove();
      }
      const {video}=lesson.clips[page];
      lesson.video=video;
      lesson.inset?.replaceChildren(video,lesson.prompt);
      if(video.src)video.play().catch(()=>{});
    }
    function stepPrompt(hint,now,finish){
      const frame=Math.floor(now*36);
      if(page<2){
        const [shots,swings]=lesson.inputs[page];
        const active=taps=>taps.some(start=>frame>=start&&frame<start+13);
        const keys=page?['F','Space']:['Space','F'];
        const lit=active(shots)?page*2:active(swings)?2-page*2:-1;
        return {labels:[hint(keys[0]),'→',hint(keys[1])],lit};
      }
      if(page===2){
        const remaining=Math.min(4,Math.max(0,(152-frame)/36));
        return {labels:[hint('Q'),(Math.ceil(remaining*10)/10).toFixed(1)+' s',''],lit:frame>=8&&remaining>0?0:-1};
      }
      const button=hint('Q');
      return {labels:[button,finish,''],lit:frame>=38&&frame<59?0:-1};
    }
    function show(k,view){
      still=document.createElement('canvas');still.width=view.width;still.height=view.height;
      still.getContext('2d').drawImage(view,0,0);
      screen=view;screen.setAttribute?.('data-guide',k);
      kind=k;page=elapsed=hover=0;
    }
    function begin(s,view){
      if(kind||!s?.overhead||s.encounter!=='live'||s.mode!=='combat')return false;
      const a=s.enemies.find(e=>e.design==='C')?.cast;
      const k=a?.collapse&&!a.collapse.fired?'collapse':
        a?.preview&&(!a.shift||a.shift.pulses<2)?'shift':null;
      if(!k||done.has(k))return false;
      show(k,view);return true;
    }
    function navigate(dir){
      if(!kind||!dir||dir<0&&!page)return false;
      if(dir>0&&page===pages()-1){
        if(lesson){
          lesson.inset?.remove();
          for(const {video,url} of lesson.clips){
            video.pause();video.removeAttribute('src');video.load();
            if(url)URL.revokeObjectURL(url);
          }
          lesson=null;
        }
        done.add(kind);
        try{localStorage.setItem(storageKey(kind),'1')}catch{}
        screen.removeAttribute?.('data-guide');screen=null;kind=null;still=null;return true;
      }
      page+=Math.sign(dir);elapsed=hover=0;
      if(lesson)selectStep();
      return false;
    }
    function layout(w,h){
      const cssWidth=screen.clientWidth||screen.getBoundingClientRect().width||w;
      const scale=Math.min(w/716,h/534,1.12*w/cssWidth);
      return {scale,left:(w-676*scale)/2,top:(h-494*scale)/2};
    }
    function hit(view,x,y){
      const r=view.getBoundingClientRect(),l=layout(view.width,view.height);
      const u=((x-r.left)*view.width/r.width-l.left)/l.scale;
      const v=((y-r.top)*view.height/r.height-l.top)/l.scale;
      hover=v>=432&&v<=476?(u>=467&&u<=654?1:page&&u>=22&&u<=158?-1:0):0;
      return hover;
    }
    function paint(c,w,h,tr,dt=0){
      if(!kind)return;
      elapsed+=dt;
      const l=layout(w,h),t=elapsed%3.4;
      const text=(v,x,y,size,color=white,align='left',max=622)=>{
        c.fillStyle=color;c.font='bold '+size+'px "Segoe UI","Malgun Gothic",sans-serif';
        c.textAlign=align;c.textBaseline='middle';c.fillText(v,x,y,max);
      };
      const box=(x,y,width,height,r,ink,edge)=>{
        c.beginPath();c.roundRect(x,y,width,height,r);
        c.fillStyle=ink;c.fill();
        if(edge){c.strokeStyle=edge;c.lineWidth=1.2;c.stroke()}
      };
      // Between UI changes only the video rectangle moves. Avoid copying the
      // entire high-DPI battle canvas and typesetting the lesson every tick.
      const ui=lesson&&[w,h,l.scale,page,hover,PilotInput.pad,PilotInput.revision,PilotInput.buttons?.[0]].join('/');
      const videoOnly=lesson&&dt>0&&lesson.ui===ui;
      if(lesson){
        const frame=Math.floor(lesson.video.currentTime*36);
        if(videoOnly&&lesson.frame===frame)return;
        lesson.frame=frame;lesson.ui=ui;
      }
      // The two automatic moves share one manual finisher.
      if(lesson&&!lesson.moves)lesson.moves=tr('linkMoves_'+lesson.id).split('|');
      const finish=lesson?.moves[4];
      c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
      if(videoOnly){
        c.translate(l.left,l.top);c.scale(l.scale,l.scale);
        c.fillStyle='#081324';c.fillRect(20,58,636,248);
      }else{
        c.drawImage(still,0,0,w,h);c.fillStyle='#010716bd';c.fillRect(0,0,w,h);
        c.translate(l.left,l.top);c.scale(l.scale,l.scale);
        if(lesson?.inset)Object.assign(lesson.inset.style,{
          left:(l.left+22*l.scale)*100/w+'%',top:(l.top+60*l.scale)*100/h+'%',
          width:632*l.scale*100/w+'%',height:244*l.scale*100/h+'%'
        });
        box(0,0,676,494,24,'#081324','#ddb275');
        box(5,5,666,484,20,'#081324','#765935');
        box(24,23,4,16,1,mint);box(32,23,4,16,1,mint);
        text(tr('tutorPause'),48,31,14,mint);
        text(lesson?tr('tutorLink')+'  /  '+(page<2?lesson.moves[page*2]:finish):tr(kind==='shift'?'tutorShift':'tutorCollapse'),338,31,20,white,'center',300);
        text('0'+(page+1)+'   /   0'+pages(),651,31,15,dim,'right');
      }
      c.save();c.beginPath();c.roundRect(22,60,632,244,7);c.clip();
      c.translate(22,60);c.scale(.632,.632);
      let fraction=t/3.4;
      const hint=s=>{
        if(!lesson)return PilotInput.hint(s);
        if(PilotInput.format)return PilotInput.format('wave',s);
        if(!PilotInput.pad)return s;
        return s.split(/\bQ\b/).map(PilotInput.waveHint).join(tr('tutorPadLeft'));
      };
      if(lesson){
        const {video}=lesson;
        const now=video.currentTime;
        fraction=video.duration?now/video.duration:0;
        if(!lesson.inset&&video.readyState>=2)c.drawImage(video,0,0,1000,386);
        const {labels,lit}=stepPrompt(hint,now,finish);
        if(lesson.prompt){
          lesson.parts.forEach((el,i)=>{
            if(el.textContent!==labels[i])el.textContent=labels[i];
            el.classList.toggle('pressed',i===lit);
          });
          lesson.inset.style.setProperty('--lesson-progress',fraction);
        }else{
          const prompt=labels.join('  ').trim();
          box(20,310,Math.max(245,prompt.length*17),58,11,'#081324ed','#e2b978');
          text(prompt,40,338,26,mint);
        }
      }else demonstration(c,kind,page,t);
      c.restore();
      if(fraction>0)box(23,302,630*fraction,2,1,mint);
      if(videoOnly){c.restore();return}
      if(lesson&&page<2){
        const order=tr('linkOrders').split('|');
        text(tr('linkRule'),27,327,16,white,'left',403);
        text(hint(tr('linkSwitch')),649,327,14,'#c3d8e7','right',210);
        for(let i=0;i<2;i++){
          const active=page===i,y=359+i*34,ink=active?mint:'#a7bdce';
          box(23,y-15,630,30,6,active?'#30271e':'#102033',active?'#af8858':null);
          if(active)box(24,y-10,3,20,1,mint);
          text(order[i],35,y,14,ink,'left',115);
          text(lesson.moves[i*2],163,y,16,ink,'left',113);
          text(lesson.moves[i*2+1],289,y,15,active?white:'#bdd0df','left',353);
        }
      }else{
        const key=(lesson?'linkGuide':kind==='shift'?'shiftGuide':'collapseGuide')+(page+1);
        const message=tr(key,{name:finish}).split('|');
        text(hint(message[0]),27,336,21);text(hint(message[1]),27,367,16,'#c3d8e7');
        text(hint(message[2]),27,392,16,'#c3d8e7');
      }
      c.fillStyle='#254050';c.fillRect(22,415,632,1);
      if(page){
        box(22,432,136,44,22,hover===-1?'#284458':'#122534','#ba965d');
        text((PilotInput.pad?PilotInput.buttons[1]:'←')+'   '+tr('tutorPrev'),90,454,16,white,'center',118);
      }
      for(let j=0;j<pages();j++)box(327+(j-(pages()-1)/2)*29,452,22,4,2,j===page?mint:'#335263');
      box(467,432,187,44,22,hover===1?'#ffdfad':mint);
      text(tr(page===pages()-1?'tutorResume':'tutorNext')+'   '+PilotInput.label('Enter'),560,454,17,'#101725','center',164);
      c.restore();
    }
    return {begin,beginLink,navigate,paint,hit,get active(){return !!kind},get page(){return page}};
  }

  // Loop a staged manoeuvre with the actual ship, boss and telegraph renderers.
  function demonstration(c,kind,page,t){
    const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
    const final=kind==='collapse',impact=t>=2.72;
    const u=page===0&&final?.18*ease(t/2):ease((t-.36)/1.8);
    const x=757,y=193,theta=Math.PI;
    const boss={design:'C',x,y,z:0,open:1,age:t,defense:{center:theta,width:.45,charge:0}};
    const a=boss.cast={pattern:'gravity',age:t,sign:1,warn:.6,step:1,rage:true};
    const turn=page===2?.52*Math.sin(2.2*t-1):0;
    const radius=final?(page===2?205:360):270;
    let p;
    if(final){
      const f=a.collapse={bearing:theta,half:page===2?.47:.49,inner:page===2?145:285,
        outer:page===2?242:450,index:page===2?1:0,time:2.72,left:Math.max(0,2.72-t),
        fired:impact,flash:impact?Math.max(0,1-(t-2.72)/.28):0};
      const drift=page===2?Math.sin(t*4)*9:0;
      p={x:x-radius-(page===2?175:219)*(1-u)+drift,y:y+66*(1-u),a:-.23*(1-u)};
      const d=Math.hypot(x-p.x,y-p.y);
      f.safe=d>=f.inner&&d<=f.outer;
    }else{
      const preview=page===0&&t<.78;
      const cross=ease((t-(page===0?.78:.36))/1.6);
      const bearing=page===2?-.48+.96*ease((t-.4)/2.4):.37-.23*cross;
      const b=theta+bearing;
      const path=page===2?bearing:-.46+.62*cross;
      p={x:x-radius*Math.cos(path),y:y-radius*Math.sin(path),a:path};
      if(preview)a.preview={bearing:b,left:.5*(1-t/.78)};
      else {
        const first=page===2?1.16:2.72;
        const pulses=Number(t>=first)+Number(page===2&&impact);
        const last=pulses===2?2.72:first;
        a.shift={bearing:b,safe:Math.abs(path-bearing)<=.68,pulses,
          remaining:Math.max(0,(pulses?2.72:first)-t),progress:Math.min(1,t/first),
          flash:pulses?Math.max(0,1-(t-last)/.25):0};
      }
    }
    c.fillStyle='#060e21';c.fillRect(0,0,1000,390);
    c.drawImage(Art.sky,0,0,1000,390);
    HybridFlight.paintDefense(c,boss,{x,y,k:1},{width:1000,height:390});
    c.save();c.translate(x,y);c.rotate(Math.PI+.07*Math.sin(1.8*t));c.scale(128,128);
    FlagshipModels.overhead(c,boss);c.restore();
    Art.ship(c,p.x,p.y,p.a,.12+Math.sin(Math.PI*u)*1.6,t,1.2,0,turn);
    if(final)HybridFlight.paintSanctuary(c,{enemies:[boss],encounter:'live'},p);
    if(final&&page===0&&impact){
      c.fillStyle='rgba(255,70,48,'+(.58*(1-ease((t-2.72)/.38)))+')';
      c.fillRect(0,0,1000,390);
    }
    const fade=Math.max(0,(t-3.1)/.3,1-t/.16);
    if(fade){c.fillStyle='rgba(3,12,24,'+fade+')';c.fillRect(0,0,1000,390)}
  }
  return {create};
})();
