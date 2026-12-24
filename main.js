(() => {
  'use strict';
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(x, max));
  const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const ease = 'cubic-bezier(.19,.87,.2,1)';
  const root = document.documentElement;
  const settings = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = $('#motion');
  const mobile = $('#mobile-nav');
  const openMenu = $('#open-menu');
  const header = $('#mast');
  const film = $('#theater');
  const player = $('#player');
  const globe = $('.scene');
  const locator = $('.locator');
  const track = $('#track');
  const sat = $('#sat');
  const trail = $('#trail');
  const trailLen = trail.getTotalLength();
  const hero = $('.hero');
  const flight = $('#flight');
  const flightCanvas = $('.cockpit');
  const path = $('.plot-line');
  const pathLength = path.getTotalLength();
  const vessel = $('#vessel');
  const sprite = $('#vessel canvas');
  const ctx = sprite.getContext('2d');
  const horizon = $('.terrain');
  const phase = $('#phase');
  const phaseButtons = $$('.phase-controls button');
  const filmPoster = $('#film img');
  const chapters = $$('section[data-chapter]');
  const navLinks = $$('#main-nav a, #mobile-nav a');
  const shutter=$('#aperture'), beat=$('strong',shutter);
  let entryMotion;
  try { entryMotion = localStorage.getItem('perilune-motion'); } catch {}
  let moving = entryMotion ? entryMotion === 'on' : !settings.matches;
  let transitions = false, frame = 0, firstPass = true;
  let aimX = 0, aimY = 0, dx = 0, dy = 0, last = 0;
  let chapter = '', phaseIndex = -1, lastSprite = -1, atlas, renderMoon, inView = true;
  let metrics = {}, dirty = true;

  function queue() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function measure() {
    const h = innerHeight;
    metrics = {
      h, w:innerWidth, max:Math.max(document.body.scrollHeight - h,1),
      hero:hero.offsetHeight, start:flight.offsetTop, range:Math.max(1,flight.offsetHeight - flightCanvas.offsetHeight),
      film:$('#film').offsetTop, chapters:chapters.map(section=>[section.id,section.offsetTop]),
      orb:globe.offsetWidth,
    };
    dirty = false;
  }
  function resize(){ dirty = true;queue(); }
  new ResizeObserver(resize).observe(document.body);
  window.addEventListener('resize', resize, {passive:true});
  window.addEventListener('scroll', queue, {passive:true});
  window.addEventListener('pageshow', resize);
  document.addEventListener('visibilitychange', () => { last = 0;queue(); });
  window.addEventListener('pointermove', e => {
    if (!moving || !inView || e.pointerType!=='mouse' || film.open) return;
    aimX = e.clientX / innerWidth - .5;
    aimY = e.clientY / innerHeight - .5;
    queue();
  },{passive:true});
  document.addEventListener('pointerleave', () => {aimX=aimY=0;queue();});

  // Phase text changes when scroll crosses a physical event on the illustrated path.
  const phases = [
    ['Deorbit','A short burn against the direction of travel lowers the orbit. The lander coasts toward the south pole.'],
    ['Braking','Most of the initial speed is sideways. Guidance has to choose when to fire the engine and how much fuel to spend slowing down.'],
    ['Approach','Navigation estimates height and speed from noisy sensors. The pilot can take over for the final approach.'],
    ['Touchdown','The legs must absorb the last of the motion. After engine cutoff, will the lander stay upright on uneven ground?']
  ];
  function setPhase(i){
    if(i===phaseIndex)return;
    const direction=i>phaseIndex?1:-1;
    phaseIndex=i;
    $('h3',phase).textContent=phases[i][0];
    $('p',phase).textContent=phases[i][1];
    phaseButtons.forEach((button,n)=>button.setAttribute('aria-pressed',String(i===n)));
    if(moving && !firstPass){
      [...phase.children].forEach((el,n)=>{
        el.getAnimations().forEach(a=>a.cancel());
        el.animate([{clipPath:'inset(0 98% 0 0)',transform:'translateY('+direction*23+'px)'},{clipPath:'inset(-5% -3% -5% -3%)',transform:'none'}],{duration:380,delay:44*n,easing:ease,fill:'backwards'});
      });
    }
  }
  phaseButtons.forEach((b,i)=>b.addEventListener('click',()=>{
    measure();
    const p = [.04,.365,.617,.94][i];
    window.scrollTo({top:metrics.start+metrics.range*p,behavior:'instant'});
    setPhase(i);queue();
  }));
  // Wait until the visitor approaches the flight chapter to decode the turntable.
  const preload = new IntersectionObserver(entries=>{
    if(!entries.some(e=>e.isIntersecting))return;
    preload.disconnect();
    horizon.src=horizon.dataset.src;
    const image = new Image();
    image.decoding='async';image.src='media/flight.webp';
    image.decode().then(()=>{atlas=image;queue()}).catch(()=>{});
  },{rootMargin:'0px 0px -1px'});
  preload.observe(flight);
  function sequence(progress){
    const i = Math.min(3,Math.floor(progress*4));
    setPhase(i);
    const p=moving?progress:(i+.5)/4;
    const f = Math.round((.65*p+.35*smooth(p))*35);
    if(atlas && lastSprite !== f){
      ctx.clearRect(0,0,512,512);
      ctx.drawImage(atlas,f%6*512,Math.floor(f/6)*512,512,512,0,0,512,512);
      vessel.classList.add('loaded');
      lastSprite=f;
    }
    flightCanvas.style.setProperty('--prog',p.toFixed(5));
    const pt=path.getPointAtLength(p*pathLength);
    $('#craft-point').setAttribute('cx',pt.x);$('#craft-point').setAttribute('cy',pt.y);
    const vertical=-12+32*p, horizontal=-11+27*p;
    const size=.92+.20*Math.sin(p*Math.PI)-.08*p;
    vessel.style.transform='translate3d('+horizontal+'%,'+vertical+'%,0) rotate('+(-23*(1-smooth(p*1.26)))+'deg) scale('+size+')';
    horizon.style.transform='translate3d(0,'+(27-18*smooth(p))+'%,0) scale('+(1.16+.78*p)+') rotate('+(-10+10*p)+'deg)';
  }
  function tick(now){
    frame=0;
    if(dirty)measure();
    const m=metrics, y=Math.max(0,scrollY),dt=Math.min(now-last,60);
    last=now;
    header.classList.toggle('solid',y>Math.min(m.hero*.76,90));
    $('.reading').style.transform='scaleX('+clamp(y/m.max)+')';
    const active=m.chapters.filter(([,top])=>top<=y+m.h*.34).at(-1)?.[0];
    if(active!==chapter){
      chapter=active;
      navLinks.forEach(a=>a.hash==='#'+chapter?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
    }
    inView=y<m.hero;
    if(inView){
      const a=1-Math.exp(-dt/80);
      dx=moving?dx+(aimX-dx)*a:0;
      dy=moving?dy+(aimY-dy)*a:0;
      const p=moving?clamp(y/m.hero):0;
      globe.style.transform='translate3d('+(dx*13)+'px,'+(dy*10+p*m.hero*.30)+'px,0) scale('+(1+p*p*.60)+')';
      $('.hero-copy').style.opacity=1-smooth((p-.08)/.44);
      $('.hero-copy').style.translate='0 '+(-p*m.hero*.13)+'px';
      const yaw=dx*.055+p*.072, pitch=dy*.052-p*.053;
      if(renderMoon)renderMoon(yaw,pitch,m.orb);
      // Project the same surface point on the rotating globe for the reticle.
      const u=-.3508353,v=.2025548,z=.910;
      const tx=(u*(Math.cos(yaw)-1)+z*Math.sin(yaw))*.5;
      const ty=(v*(Math.cos(pitch)-1)-(z*Math.cos(yaw)-u*Math.sin(yaw))*Math.sin(pitch))*.5;
      const follow=renderMoon?'translate3d('+(tx*m.orb)+'px,'+(-ty*m.orb)+'px,0)':'';
      locator.style.transform=track.style.transform=follow;
      const distance=moving?.68+dx*.38+p*.31:.68;
      const point=trail.getPointAtLength(trailLen*distance);
      sat.setAttribute('cx',point.x);sat.setAttribute('cy',point.y);
      trail.style.strokeDashoffset=1-distance;
      if(moving && !film.open && mobile.hidden && (Math.abs(dx-aimX)+Math.abs(dy-aimY)>.0005)) queue();
    }
    const u=clamp((y-m.start+m.h)/m.h);
    if(moving && u>.01 && u<.99 && !transitions){
      shutter.hidden=false;
      const cut0=100*smooth((u-.51)/.48),cut1=100*(1-smooth((u-.01)/.48));
      shutter.style.clipPath='inset('+cut0+'% 0 '+cut1+'% 0)';
      beat.style.transform='translate3d('+((.5-u)*65)+'vw,0,0) skewX(-7deg)';
    } else if(!shutter.hidden)shutter.hidden=true;
    if(y+m.h>=m.start-25 && y<m.start+m.range+m.h+25)sequence(clamp((y-m.start)/m.range));
    if(y+m.h>m.film && moving)filmPoster.style.transform='scale('+(1.04+.1*clamp((m.film-y)/m.h))+')';
    firstPass=false;
  }

  function configureMotion(value){
    moving=value;
    document.body.classList.toggle('motion-user',value);
    motion.setAttribute('aria-pressed',String(moving));
    $('b',motion).textContent=moving?'on':'off';
    document.body.classList.toggle('still',!moving);
    if(!moving){
      aimX=aimY=0;
      document.getAnimations().filter(a=>a instanceof Animation && !a.id.startsWith('wipe')).forEach(a=>a.cancel());
      filmPoster.style.transform='';
    }else bootMoon();
    queue();
  }
  motion.addEventListener('click',()=>{
    configureMotion(!moving);
    try{localStorage.setItem('perilune-motion',moving?'on':'off')}catch{}
  });
  settings.addEventListener('change',e=>configureMotion(!e.matches));

  function menu(show){
    mobile.hidden=!show;
    openMenu.setAttribute('aria-expanded',String(show));
    openMenu.setAttribute('aria-label',show?'Close menu':'Open menu');
    header.classList.toggle('menu-up',show);
    root.classList.toggle('lock',show||film.open);
    $('main').inert=show;$('footer').inert=show;
    if(show)$('a',mobile).focus({preventScroll:true});
    else queue();
  }
  openMenu.onclick=()=>menu(mobile.hidden);
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && !mobile.hidden){menu(false);openMenu.focus();}});
  matchMedia('(max-width:900px)').addEventListener('change',e=>{if(!e.matches&&!mobile.hidden)menu(false)});

  // One clock controls the four strips and chapter lettering. Commit at full cover.
  const wipe=$('.wipe');
  async function navigate(id,updateURL=true){
    if(transitions)return;
    const section=document.getElementById(id);
    if(!section)return;
    transitions=true;
    const label=$('strong',wipe);
    label.textContent=section.dataset.chapter;
    const transition=moving && document.activeElement?.className!=='skip';
    const panels=$$('.wipe div');
    const cover=(from,to,entering)=>Promise.all(panels.map((el,n)=>{
      const frames=[{transform:'translateY('+from+'%)'},{transform:'translateY('+to+'%)'}];
      return el.animate(frames,{id:'wipe'+n,delay:n*24,duration:entering?218:336,easing:entering?'cubic-bezier(.65,0,.85,.5)':ease,fill:'both'}).finished.catch(()=>{});
    }));
    if(transition){
      wipe.classList.add('active');
      label.animate([{opacity:0,transform:'translateY(26%)'},{opacity:1,transform:'none'}],{id:'wipe-title',delay:135,duration:181,fill:'both',easing:ease});
      await cover(101,0,true);
    }
    if(!mobile.hidden)menu(false);
    if(updateURL && location.hash!=='#'+id)history.pushState(null,'','#'+id);
    section.setAttribute('tabindex','-1');
    section.focus({preventScroll:true});
    window.scrollTo({top:section.offsetTop,behavior:'instant'});
    resize();
    if(transition){
      await new Promise(resolve=>setTimeout(resolve,92));
      label.animate([{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(0 0 100% 0)'}],{id:'wipe-hide',duration:179,fill:'both',easing:ease});
      await cover(0,-101,false);
      wipe.classList.remove('active');
      wipe.getAnimations({subtree:true}).forEach(a=>a.cancel());
    }
    transitions=false;queue();
  }
  $$('a[href^="#"]:not(.skip)').forEach(a=>a.addEventListener('click',e=>{
    if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();navigate(a.hash.slice(1));
  }));
  window.addEventListener('popstate',()=>{if(!mobile.hidden)menu(false);queue()});

  // The film stays outside the initial request graph, even on a fast connection.
  let trigger;
  $$('[data-play]').forEach(button=>button.addEventListener('click',e=>{
    if(!film.showModal || e.metaKey||e.ctrlKey)return;
    e.preventDefault();
    trigger=button;
    if(!player.hasAttribute('src'))player.src=button.getAttribute('href');
    film.showModal();root.classList.add('lock');
    player.play().catch(()=>{});
  }));
  const dismissFilm=()=>{player.pause();film.close()};
  $('#close').onclick=dismissFilm;
  film.addEventListener('cancel',()=>player.pause());
  film.addEventListener('click',e=>{if(e.target===film)dismissFilm()});
  film.addEventListener('close',()=>{
    player.pause();
    root.classList.remove('lock');
    trigger?.focus({preventScroll:true});queue();
  });
  player.addEventListener('error',()=>{$('.film-error').hidden=false});
  player.addEventListener('loadedmetadata',()=>{$('.film-error').hidden=true});
  document.addEventListener('keydown',e=>{
    if(film.open && (e.code==='Space'||e.key.toLowerCase()==='k') && e.target!==player && (e.target!==$('#close')||e.code!=='Space')){
      e.preventDefault();if(player.paused)player.play().catch(()=>{});else player.pause();
    }
  });

  const regions=[
    {id:'cabeus-b',name:'Peak near Cabeus B',terrain:'A high point near Cabeus B crater.',latitude:83.65,longitude:-68.73},
    {id:'haworth',name:'Haworth',terrain:'An area around Haworth crater.',latitude:86.77,longitude:-22.62},
    {id:'malapert',name:'Malapert Massif',terrain:'A mountainous massif in the polar highlands.',latitude:85.99,longitude:-0.24},
    {id:'mouton-plateau',name:'Mons Mouton Plateau',terrain:'A plateau in the Mons Mouton highlands.',latitude:84.30,longitude:30.60},
    {id:'mouton',name:'Mons Mouton',terrain:'A separate candidate area near Mons Mouton.',latitude:85.42,longitude:31.68},
    {id:'nobile-1',name:'Nobile Rim 1',terrain:'A candidate area along the Nobile crater rim.',latitude:85.43,longitude:37.33},
    {id:'nobile-2',name:'Nobile Rim 2',terrain:'A second candidate region on the Nobile crater rim.',latitude:83.95,longitude:58.79},
    {id:'gerlache-2',name:'de Gerlache Rim 2',terrain:'A candidate area on the de Gerlache crater rim.',latitude:88.23,longitude:-65.11},
    {id:'slater',name:'Slater Plain',terrain:'A plain in the lunar south-polar terrain.',latitude:87.17,longitude:125.46}
  ];
  const regionMap=$('#region-model');
  const regionMapArt=$('#region-model-art');
  const regionMarkers=$$('.region-poi');
  const regionReset=$('#region-reset');
  function zoomToRegion(marker){
    const scale=2.7;
    const x=regionMapArt.clientWidth*Number(marker.dataset.x)/100;
    const y=regionMapArt.clientHeight*Number(marker.dataset.y)/100;
    const dx=regionMap.clientWidth/2-x*scale;
    const dy=regionMap.clientHeight/2-y*scale;
    regionMapArt.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+scale+')';
    regionMap.classList.add('is-zoomed');
    regionReset.disabled=false;
  }
  function resetRegionMap(){
    regionMapArt.style.transform='';
    regionMap.classList.remove('is-zoomed');
    regionReset.disabled=true;
  }
  function selectRegion(marker){
    if(regionMap.classList.contains('is-zoomed') && marker.getAttribute('aria-pressed')==='true'){
      resetRegionMap();
      return;
    }
    const index=regions.findIndex(region=>region.id===marker.dataset.region);
    if(index<0)return;
    const region=regions[index];
    regionMarkers.forEach(button=>button.setAttribute('aria-pressed',String(button===marker)));
    $('#region-index').textContent='Region '+String(index+1).padStart(2,'0')+' / 09';
    $('#region-name').textContent=region.name;
    $('#region-description').textContent=region.terrain;
    $('#region-latitude').textContent=region.latitude.toFixed(2)+'° S';
    $('#region-longitude').textContent=Math.abs(region.longitude).toFixed(2)+'° '+(region.longitude<0?'W':'E');
    const poleDistance=(90-region.latitude)*Math.PI/180*1737.4;
    $('#region-pole-distance').textContent=Math.round(poleDistance)+' km';
    zoomToRegion(marker);
  }
  regionMarkers.forEach(marker=>marker.addEventListener('click',()=>selectRegion(marker)));
  regionReset.addEventListener('click',resetRegionMap);
  $$('.plan-list details').forEach(block=>block.addEventListener('toggle',()=>{
    if(block.open && moving && !firstPass)block.lastElementChild.animate([{opacity:0,transform:'translateY(-9px)'},{opacity:1,transform:'none'}],{duration:285,easing:ease});
    resize();
  }));

  // Slice masks are removed after each reveal, leaving one accessible heading.
  function slices(node) {
    if(!moving||node.querySelector('.slice'))return;
    const content=node.textContent;
    const layer=document.createElement('span');
    layer.className='slice';layer.setAttribute('aria-hidden','true');
    node.style.color='transparent';node.appendChild(layer);
    const jobs=Array.from({length:5},(_,i)=>{
      const sliver=document.createElement('span');
      sliver.textContent=content;
      sliver.style.cssText='position:absolute;inset:0;color:'+(node.closest('.light')?'var(--ink)':'var(--chalk)')+';clip-path:inset('+(i*20-.14)+'% -3% '+(79.85-i*20)+'% -3%)';
      layer.appendChild(sliver);
      return sliver.animate([{opacity:0,transform:'translateX('+(i%2?-64:80)+'px)'},{opacity:1,transform:'none'}],{duration:520,delay:33*i,easing:ease,fill:'backwards'}).finished.catch(()=>{});
    });
    Promise.all(jobs).then(()=>{layer.remove();node.style.color='';});
  }
  const reveals=new IntersectionObserver(entries=>entries.forEach(item=>{
    if(item.isIntersecting){slices(item.target);reveals.unobserve(item.target)}
  }),{threshold:.16});
  $$('.sliced').forEach(node=>reveals.observe(node));
  function intro(){
    if(!moving || scrollY>10)return;
    const title=$('#title span');
    const chars=Array.from(title.textContent,letter=>{
      const el=document.createElement('i');el.textContent=letter;el.className='glyph';return el;
    });
    title.replaceChildren(...chars);
    chars.forEach((glyph,i)=>glyph.animate([
      {clipPath:'inset(100% 0 0 0)',transform:'translateY(36%) skewX(-9deg)'},
      {clipPath:'inset(0% -2% 0 0)',transform:'translateY(0) skewX(0)'}],
      {duration:643,delay:30+i*29,easing:ease,fill:'backwards'}));
    for(const [i,item] of $$('.hero .kicker,.intro,.hero .watch,.hero-base').entries()){
      item.animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:525,delay:127+i*83,fill:'backwards',easing:ease});
    }
    $('#trail').animate([{strokeDashoffset:1},{strokeDashoffset:.32}],{duration:950,delay:230,easing:ease,fill:'backwards'});
    $('#orb').animate([{transform:'scale(.88) translate(14%,7%)',opacity:.16},{transform:'none',opacity:1}],{duration:1095,easing:ease});
    $('.loop').animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:1300,delay:130,easing:ease,fill:'backwards'});
    $('.leader path').animate([{strokeDasharray:1,strokeDashoffset:1},{strokeDasharray:1,strokeDashoffset:0}],{duration:450,delay:630,easing:ease,fill:'backwards'});
  }
  let requested=false;
  function bootMoon(){
    if(requested || navigator.connection?.saveData || !moving || location.protocol==='file:')return;
    requested=true;
    const script=document.createElement('script');
    script.src='lunar.js';script.onload=async()=>{
      try{
        renderMoon=await window.periluneMesh($('#moon'),$('#moon-texture'));
        queue();
      }catch{ /* The high-resolution lunar plate remains in place. */ }
    };
    document.head.appendChild(script);
  }
  configureMotion(moving);intro();queue();
})();
