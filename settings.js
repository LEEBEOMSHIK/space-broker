// Shared by the title and the paused game. Changes are live, never part of a voyage save.
const SettingsMenu=(()=>{
  const $=id=>document.getElementById(id);
  const tr=Origin.t, prefs=Origin.settings;
  const icons={
    gameplay:'M12 2 22 21 12 16 2 21Z M12 9V16',
    display:'M2 4H22V17H2Z M12 17V21 M7 21H17 M5 7H9 M5 7V10',
    audio:'M3 10H7L12 5V19L7 14H3Z M16 8Q20 12 16 16 M19 5Q26 12 19 19',
    controls:'M9 6H15Q19 5 20 9L22 17Q22 22 17 17L15 15H9L7 17Q2 22 2 17L4 9Q5 5 9 6Z M6 11H10M8 9V13 M15 11H15.3 M17 9H17.3',
    access:'M1 12Q12 -3 23 12Q12 27 1 12Z M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12Z',
    ore:'M2 16 8 20 18 20 22 12 18 10 17 13 16 5 12 2 8 6 8 12 5 9 2 10Z M8 12 10 20 12 8 8 6 M12 8 16 5 M17 13 14 20 M2 10 6 15 8 14',
    aim:'M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12Z M12 1V8 M12 16V23 M1 12H8 M16 12H23 M11 12H13',
    globe:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12Z M12 2Q2 12 12 22Q22 12 12 2 M2 12H22 M4 6Q12 10 20 6 M4 18Q12 14 20 18'
  };
  const glyph=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
  const toggle=[false,true], auto=['fitManual','fitAuto'];
  const fire=(slot,name,initial)=>({slot,key:'fireModes',name,initial,values:toggle,labels:auto,help:'fireHelp',icon:'aim'});
  const tabs={
    gameplay:[
      {key:'autoGather',name:'gatherMode',initial:false,values:toggle,labels:['gatherHold','gatherAuto'],icon:'ore'},
      fire('main','primaryGun',false),fire('laser','laserFit',true),fire('missile','fitMissile',false),fire('drone','fitDrone',true)
    ],
    display:[
      {key:'fullscreen',initial:false,values:toggle},
      {key:'quality',initial:1,values:[.5,.75,1],labels:['lowQuality','midQuality','highQuality']},
      {key:'scale',initial:1,values:[.5,.75,1]},
      {key:'shake',initial:100,min:0,max:100},
      {key:'hudScale',initial:100,values:[85,100,115]},
      {key:'fps',initial:false,values:toggle}
    ],
    audio:[
      {key:'sound',initial:false,values:toggle},
      {key:'fx',initial:84,min:0,max:100},
      {key:'bgm',initial:55,min:0,max:100}
    ],
    controls:[
      {key:'sensitivity',min:25,max:200,initial:100},
      {key:'invertY',initial:false,values:toggle}
    ],
    access:[
      {key:'language',initial:Origin.resolveLanguage(navigator.language),values:['ko','en','ja','zh-Hans'],icon:'globe'},
      {key:'visibility',name:'pilotVisibility',initial:'fade',values:['fade','tint','off'],labels:['visibility_fade','visibility_tint','visibility_off']},
      {key:'colorMode',initial:'none',values:['none','protan','deutan','tritan'],labels:['off','protan','deutan','tritan']},
      {key:'subtitles',initial:true,values:toggle},
      {key:'captionSize',initial:100,values:[85,100,125,150]},
      {key:'captionBG',initial:false,values:toggle},
      {key:'motion',initial:!matchMedia('(prefers-reduced-motion: reduce)').matches,values:toggle}
    ]
  };
  const tabIds=Object.keys(tabs);
  let root,host,caller,onChange,modes,tab,rows,chosen,resetPending=false;
  const active=()=>!!root&&!root.hidden;
  const name=r=>tr(r.name||r.key);
  const current=r=>r.slot?(modes?.[r.slot]??prefs.fireModes[r.slot]??r.initial):
    r.key==='fullscreen'?!!document.fullscreenElement:prefs[r.key];
  function value(r){
    const v=current(r);
    if(r.key==='language')return $('originLanguage').querySelector('[value="'+v+'"]').textContent;
    if(['hudScale','captionSize'].includes(r.key))return v+'%';
    if(r.key==='scale')return Math.round(v*100)+'%';
    if(!r.values)return v+'%';
    return tr((r.labels||['off','on'])[r.values.indexOf(v)]);
  }
  function describe(row){
    if(!row)return;
    if(chosen!==row){
      chosen?.removeAttribute('data-picked');
      chosen=row;row.dataset.picked='';
      const icon=icons[row.item.icon]?row.item.icon:tab;
      $('settingDial').innerHTML=glyph(icon);
    }
    const r=row.item;
    $('settingsInfo').querySelector('h3').textContent=name(r);
    const desc=r.key==='autoGather'?(prefs.autoGather?'gatherAutoHint':'gatherHoldHint'):
      r.key==='fullscreen'&&!document.fullscreenEnabled?'noFullscreen':r.help||r.key+'Help';
    $('settingDescription').textContent=tr(desc);
  }
  function refresh(row){
    const r=row.item,text=value(r);
    row.querySelector('output').textContent=text;
    row.setAttribute('aria-label',name(r)+' · '+text);
    row.classList.toggle('engaged',current(r)===true);
    const slider=row.querySelector('input');
    if(slider){
      slider.value=current(r);
      slider.style.setProperty('--fill',100*(slider.value-r.min)/(r.max-r.min)+'%');
      slider.setAttribute('aria-valuetext',text);
    }
    if(row===chosen)describe(row);
  }
  function saved(ok){$('settingsStatus').textContent=tr(ok?'prefSaved':'prefTemporary')}
  function cancelReset(){
    resetPending=false;
    $('settingsReset').textContent=tr('resetTab');
  }
  async function apply(row,v){
    const r=row.item;
    cancelReset();
    if(r.key==='fullscreen'){
      try{
        if(v)await document.documentElement.requestFullscreen();
        else await document.exitFullscreen();
      }catch{$('settingsStatus').textContent=tr('noFullscreen')}
      return;
    }
    if(r.key==='quality'){
      prefs.quality=v;prefs.scale=v;onChange('scale');refresh(rows.querySelector('[data-pref=scale]'));
    }
    if(r.slot){
      prefs.fireModes[r.slot]=v;
      if(modes)modes[r.slot]=v;
    }else if(r.key==='language')Origin.setLanguage(v);
    else prefs[r.key]=v;
    visuals();
    const ok=Origin.save();
    onChange(r.key);
    if(r.key==='language'){
      render(tab);
      rows.querySelector('[data-pref=language]').focus();
    }else refresh(row);
    saved(ok);
  }
  function change(row,dir){
    if(row.disabled)return;
    const r=row.item,v=current(r),a=r.values;
    const next=a?a[(a.indexOf(v)+dir+a.length)%a.length]:Math.min(r.max,Math.max(r.min,v+dir*5));
    if(next!==v)apply(row,next);
  }
  function addRow(r){
    const row=document.createElement(r.values?'button':'label');
    row.item=r;
    row.dataset.pref=r.slot||r.key;
    row.className='pref-row';
    row.innerHTML='<span></span><div>'+(r.values?
      '<i data-step="-1">‹</i><output></output><i data-step="1">›</i>':
      '<input type="range" step="1"><output></output>')+'</div>';
    row.firstChild.textContent=name(r);
    const slider=row.querySelector('input');
    if(slider){
      slider.min=r.min;slider.max=r.max;
      slider.setAttribute('aria-label',name(r));
      slider.oninput=()=>apply(row,Number(slider.value));
    }else{
      row.type='button';
      row.disabled=r.key==='fullscreen'&&!document.fullscreenEnabled;
      row.onclick=e=>change(row,Number(e.target.dataset.step)||1);
    }
    (slider||row).setAttribute('aria-describedby','settingDescription');
    row.onpointerenter=()=>describe(row);
    row.addEventListener('focusin',()=>describe(row));
    rows.append(row);refresh(row);
  }
  function hints(){
    const pad=PilotInput.pad,k=PilotInput.buttons;
    $('settingsClose').innerHTML='<kbd>'+(pad?k[1]:'Esc')+'</kbd> '+tr('back');
    $('settingsKeys').innerHTML='<kbd>↑ ↓</kbd> '+tr('move')+'　<kbd>← →</kbd> '+tr('adjust')+
      '　<kbd>'+(pad?k[0]:'Enter')+'</kbd> '+tr('choose');
    for(const el of rows.querySelectorAll('[data-binding]'))if(el!==listening)refreshBinding(el);

  }
  let editor=null,scheme='field',listening;
  function endCapture(){
    PilotInput.listen(null);
    if(listening){
      listening.removeAttribute('data-wait');
      listening.querySelector('output').textContent=PilotInput.bindingName(scheme,editor,listening.bindingSlot);
      listening=null;
    }
  }
  function rebind(value){
    const row=listening;
    endCapture();
    if(!row||value===null)return;
    if(!PilotInput.assign(scheme,editor,row.bindingSlot,value)){
      $('settingsStatus').textContent=tr('keyInvalid');return;
    }
    prefs.bindings=PilotInput.mappings;
    onChange('bindings');PilotInput.updateHints();
    saved(Origin.save());
    for(const b of rows.querySelectorAll('[data-binding]'))refreshBinding(b);
    row.focus();
  }
  function refreshBinding(row){
    const value=PilotInput.bindingName(scheme,editor,row.bindingSlot);
    row.querySelector('output').textContent=value;
    row.setAttribute('aria-label',row.firstChild.textContent+' '+value);
  }
  function bindingButton(text,click,help){
    const b=document.createElement('button');
    b.type='button';b.className='pref-row';
    b.innerHTML='<span></span><div><output></output><i>›</i></div>';
    b.firstChild.textContent=text;
    b.item={name:text,help,icon:'controls'};
    b.addEventListener('focusin',()=>describe(b));b.onpointerenter=()=>describe(b);
    b.onclick=click;
    rows.append(b);return b;
  }
  function editorBody(){
    const groups=['field','wave','flight','land'];
    const pick=bindingButton(tr(editor),e=>switchGroup(e.target.dataset.step==='-1'?-1:1),'keyHelp');
    function switchGroup(dir){
      scheme=groups[(groups.indexOf(scheme)+dir+groups.length)%groups.length];
      render('controls');rows.firstChild.focus();
    }
    pick.dataset.group=scheme;
    pick.innerHTML='<span>'+tr(editor)+'</span><div><i data-step="-1">‹</i><output>'+tr('group_'+scheme)+'</output><i>›</i></div>';
    for(const [slot,command] of PilotInput.bindings(scheme,editor)){
      const key=command===' '?'Space':command;
      const specific='bind_'+scheme+'_'+key;
      const title=tr(specific)===specific?tr('bind_'+key):tr(specific);
      const row=bindingButton(title,()=>{
        if(listening){endCapture();return}
        cancelReset();listening=row;row.dataset.wait='';
        row.querySelector('output').textContent=tr(editor==='keys'?'pressKey':'pressButton');
        row.focus();
        if(editor==='pad')PilotInput.listen(rebind);
      },'keyHelp');
      row.dataset.binding=String(slot);row.bindingSlot=slot;
      refreshBinding(row);
    }
  }
  function exitEditor(){
    const previous=editor;
    endCapture();editor=null;render('controls');
    rows.querySelector('[data-editor='+previous+']').focus();
  }
  function render(id){
    endCapture();
    if(id!=='controls')editor=null;
    rows.dataset.edit=editor||'';
    rows.scrollTop=0;
    tab=id;chosen=null;cancelReset();
    const nav=$('settingsTabs');
    nav.replaceChildren();
    for(const group of tabIds){
      const btn=document.createElement('button');
      btn.type='button';btn.role='tab';btn.id='prefs-'+group;
      btn.tabIndex=group===id?0:-1;
      btn.setAttribute('aria-controls','settingsRows');
      btn.setAttribute('aria-selected',String(group===id));
      btn.innerHTML=glyph(group)+'<span>'+tr('tab_'+group)+'</span>';
      btn.onclick=()=>{endCapture();editor=null;render(group);selectedTab().focus()};
      nav.append(btn);
    }
    rows.setAttribute('aria-labelledby','prefs-'+id);
    rows.replaceChildren();
    if(editor)editorBody();
    else{
      for(const r of tabs[id])addRow(r);
      if(id==='controls')for(const device of ['keys','pad']){
        const button=bindingButton(tr(device),()=>{
          editor=device;render('controls');rows.firstChild.focus();
        },'keyHelp');
        button.dataset.editor=device;
      }
    }
    hints();
    describe(rows.querySelector('.pref-row:not(:disabled)'));
  }
  const selectedTab=()=>$('settingsTabs').querySelector('[aria-selected=true]');
  const items=()=>[selectedTab(),...rows.querySelectorAll('button:enabled,input'),$('settingsReset'),$('settingsClose')];
  function close(){
    if(listening){endCapture();return}
    if(editor){exitEditor();return}
    root.hidden=true;host.inert=false;caller.focus({preventScroll:true});
    onChange=modes=null;
  }
  function navigate(k,shift=false){
    if(k==='Escape'){close();return}
    const el=document.activeElement,list=items(),i=list.indexOf(el);
    const dir=k==='ArrowLeft'||k==='ArrowUp'||k==='Tab'&&shift?-1:1;
    if(k==='Tab'||k==='ArrowDown'||k==='ArrowUp'){
      list[(i+dir+list.length)%list.length].focus();return;
    }
    if(k==='Enter'||k===' '){
      if(el===selectedTab())list[1].focus();
      else if(list.includes(el)&&el.type!=='range')el.click();
      return;
    }
    if(k==='ArrowLeft'||k==='ArrowRight'){
      const row=el.closest('.pref-row');
      if(row?.dataset.group)row.querySelector(dir<0?'i:first-child':'i:last-child').click();
      else if(row?.dataset.binding||row?.dataset.editor)return;
      else if(row)change(row,dir);
      else{render(tabIds[(tabIds.indexOf(tab)+dir+tabIds.length)%tabIds.length]);selectedTab().focus()}
    }
  }
  function init(){
    root=$('settingsMenu');rows=$('settingsRows');
    $('settingsClose').onclick=close;
    root.addEventListener('pointerdown',e=>{if(listening&&!listening.contains(e.target))endCapture()},true);
    $('settingsReset').onclick=()=>{
      if(!resetPending){resetPending=true;$('settingsReset').textContent=tr('confirmTab');return}
      cancelReset();
      if(tab==='controls'){
        if(editor){delete prefs.bindings[scheme][editor];prefs.bindings=PilotInput.configure(prefs.bindings)}
        else prefs.bindings=PilotInput.configure({});
        onChange('bindings');PilotInput.updateHints();saved(Origin.save());
        if(editor){render(tab);rows.firstChild.focus();return}
      }
      for(const row of [...rows.querySelectorAll('[data-pref]')].reverse()){
        if(current(row.item)!==row.item.initial)apply(row,row.item.initial);
      }
    };
    $('settingsReset').onblur=cancelReset;
    root.addEventListener('focusin',e=>{if(e.target!==$('settingsReset'))cancelReset()});
    document.addEventListener('fullscreenchange',()=>{
      if(active()&&tab==='display')refresh(rows.querySelector('[data-pref=fullscreen]'));
    });
    addEventListener('keydown',e=>{
      if(!active())return;
      if(listening){
        e.preventDefault();e.stopImmediatePropagation();
        if(e.repeat)return;
        if(e.key==='Escape')endCapture();
        else if(editor==='keys'&&!e.metaKey&&!e.ctrlKey&&!e.altKey)rebind(PilotInput.rawKey(e));
        return;
      }
      if(e.metaKey||e.ctrlKey||e.altKey)return;
      e.stopImmediatePropagation();
      if(!['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Enter',' ','Escape','Tab'].includes(e.key))return;
      e.preventDefault();
      if(!e.repeat||e.key.startsWith('Arrow'))navigate(e.key,e.shiftKey);
    },true);
  }
  function open(button,callback,fireModes){
    if(!root)init();
    host=$(Origin.title?'origin':'game');
    caller=button;onChange=callback;modes=fireModes;
    host.inert=true;root.hidden=false;
    $('settingsStatus').textContent=tr('prefAutosave');
    render('gameplay');selectedTab().focus();
  }
  function visuals(){
    const doc=document.documentElement;
    doc.dataset.colorMode=prefs.colorMode;
    doc.dataset.captions=prefs.subtitles?'on':'off';
    doc.dataset.captionBg=prefs.captionBG?'strong':'normal';
    doc.style.setProperty('--caption-size',prefs.captionSize/100);
    doc.style.setProperty('--hud-size',prefs.hudScale/100);
  }
  visuals();
  return {open,navigate,hints,get active(){return active()}};
})();
