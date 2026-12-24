const SCRIPT_URL='https://script.google.com/macros/s/AKfycbxyhuQI69BhzxYKzX07mcFqro-vC40xPjcHOY8coCYT7YCDK_c16vJncFPdwEcAfKed/exec';
const dialog=document.querySelector('#join-dialog');
const form=document.querySelector('#join-form');
const statusText=document.querySelector('.form-status');
const formHelp=document.querySelector('.form-help');
const menuButton=document.querySelector('.menu-toggle');
const primaryNav=document.querySelector('#primary-nav');
document.querySelectorAll('img[data-fallback-src]').forEach(image=>{
  const useFallback=()=>{
    if(image.dataset.fallbackUsed==='true') return;
    image.dataset.fallbackUsed='true';
    image.src=image.dataset.fallbackSrc;
  };
  image.addEventListener('error',useFallback);
  // Handle images that already failed before this script ran.
  if(image.complete&&image.naturalWidth===0) useFallback();
});
const closeMenu=()=>{primaryNav.classList.remove('open');menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','Open navigation')};
menuButton.addEventListener('click',()=>{
  const open=menuButton.getAttribute('aria-expanded')!=='true';
  primaryNav.classList.toggle('open',open);
  menuButton.setAttribute('aria-expanded',String(open));
  menuButton.setAttribute('aria-label',open?'Close navigation':'Open navigation');
});
primaryNav.querySelectorAll('a').forEach(link=>link.addEventListener('click',closeMenu));
document.addEventListener('keydown',event=>{if(event.key==='Escape') closeMenu()});
document.querySelectorAll('[data-open-form]').forEach(button=>button.addEventListener('click',()=>{
  const program=button.dataset.program;
  if(program) document.querySelector('#program-select').value=program;
  dialog.showModal();
}));
document.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog) dialog.close()});
form.addEventListener('submit',async event=>{
  event.preventDefault();
  const submit=form.querySelector('.submit');
  const payload=Object.fromEntries(new FormData(form));
  payload.submitted_at=new Date().toLocaleString('ko-KR',{timeZone:'Asia/Seoul'});
  submit.disabled=true; submit.textContent='Sending…'; statusText.textContent=''; statusText.classList.remove('is-success'); formHelp.hidden=true;
  try{
    // text/plain keeps this a simple request, so the reply is readable and a failed save is not shown as sent.
    const response=await fetch(SCRIPT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)});
    const reply=await response.text();
    if(!response.ok||/^\s*<|"(?:status|result)"\s*:\s*"(?:error|fail)|"(?:ok|success)"\s*:\s*false|^\s*error/i.test(reply)) throw new Error('Request was not saved');
    form.reset(); statusText.classList.add('is-success'); statusText.textContent='Thanks — we’ll contact you soon.'; submit.textContent='Request sent';
    setTimeout(()=>{dialog.close();submit.disabled=false;submit.textContent='Send my request';statusText.textContent=''},1800);
  }catch(error){statusText.textContent='Your request was not sent. Please try again.';formHelp.hidden=false;submit.disabled=false;submit.textContent='Send my request'}
});
const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(!entry.isIntersecting) return;
  if(!reduceMotion) entry.target.animate(
    [{opacity:.2,transform:'translateY(24px)'},{opacity:1,transform:'translateY(0)'}],
    {duration:480,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'}
  );
  observer.unobserve(entry.target);
}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(element=>observer.observe(element));
// Brand video (same behaviour as theboxis.com): load near the viewport, autoplay muted when visible,
// pause when scrolled away. Reduced motion / data saver: show a play button instead of autoplay.
(function initBrandVideos(){
  const videos=document.querySelectorAll('[data-brand-video]');
  if(!videos.length) return;
  const saveData=Boolean(navigator.connection&&navigator.connection.saveData);
  const autoplay=!reduceMotion&&!saveData;
  const small=window.matchMedia('(max-width: 768px)').matches;
  videos.forEach(video=>{
    const frame=video.closest('.brand-video__frame');
    const playButton=frame&&frame.querySelector('[data-brand-video-play]');
    const soundButton=frame&&frame.querySelector('[data-brand-video-sound]');
    let loaded=false, pausedByUser=false;
    const load=()=>{if(loaded) return; loaded=true; video.src=small?video.dataset.srcSmall:video.dataset.srcLarge; video.preload='auto'};
    const showPlay=visible=>{if(playButton) playButton.hidden=!visible};
    const play=()=>{load(); const attempt=video.play(); if(attempt&&attempt.catch) attempt.then(()=>showPlay(false)).catch(()=>showPlay(true))};
    if(!autoplay) showPlay(true);
    if(playButton) playButton.addEventListener('click',()=>{pausedByUser=false;play()});
    video.addEventListener('click',()=>{
      if(video.paused){pausedByUser=false;play()} else {pausedByUser=true;video.pause();showPlay(true)}
    });
    if(soundButton) soundButton.addEventListener('click',()=>{
      video.muted=!video.muted;
      soundButton.setAttribute('aria-pressed',String(!video.muted));
      soundButton.textContent=video.muted?'🔇 Sound on':'🔊 Sound off';
      if(video.paused){pausedByUser=false;play()}
    });
    const watch=()=>{
      if(!('IntersectionObserver' in window)){if(autoplay) play(); return}
      new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)) load()},{rootMargin:'300px 0px'}).observe(video);
      new IntersectionObserver(entries=>entries.forEach(entry=>{
        if(entry.isIntersecting&&autoplay&&!pausedByUser) play();
        else if(!entry.isIntersecting&&!video.paused) video.pause();
      }),{threshold:.4}).observe(video);
    };
    // Let the hero photo load first.
    if(document.readyState==='complete') watch(); else window.addEventListener('load',watch,{once:true});
  });
})();
