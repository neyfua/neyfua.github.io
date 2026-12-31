function initGallery() {
  const clips = document.querySelectorAll('video');
  const descriptions = document.querySelectorAll('article');
  const play = document.querySelector('.play');
  const switcher = document.querySelector('.switcher');
  let current = 0;

  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let finishFade;

  function select(index) {
    finishFade?.();
    const previous = current;
    clips[current].pause();
    clips[current].controls = false;
    clips[current].hidden = descriptions[current].hidden = true;
    current = index;
    const clip = clips[current];
    clip.hidden = descriptions[current].hidden = false;
    if (clip.currentTime > 0) clip.load();
    switcher.querySelector('b').textContent = String(current + 1).padStart(2, '0');
    play.querySelector('.duration').textContent = clip.dataset.duration;
    play.hidden = false;

    if (previous === current || !motion.matches) return;
    const outgoing = [clips[previous], descriptions[previous]];
    for (const element of outgoing) {
      element.inert = true;
      element.hidden = false;
    }
    const timing = { duration: 210, delay: 80, easing: 'ease-out', fill: 'both' };
    const animations = [
      clip.animate({ opacity: [0, 1] }, timing),
      descriptions[current].animate({ opacity: [0, 1] }, timing),
      ...outgoing.map(element => element.animate(
        { opacity: [1, 0] }, { duration: 130, easing: 'ease-in', fill: 'both' },
      )),
    ];
    finishFade = () => {
      animations[0].onfinish = null;
      for (const animation of animations) animation.cancel();
      for (const element of outgoing) {
        element.hidden = true;
        element.inert = false;
      }
      finishFade = null;
    };
    animations[0].onfinish = finishFade;
  }

  switcher.querySelectorAll('button').forEach((button, i) => {
    const step = i === 0 ? -1 : 1;
    button.onclick = () => select((current + step + clips.length) % clips.length);
  });
  switcher.hidden = clips.length < 2;
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) clips[current].pause();
  }).observe(document.querySelector('.screen'));
  select(0);

  play.onclick = () => {
    const clip = clips[current];
    play.hidden = true;
    clip.controls = true;
    clip.focus();
    clip.play().catch(error => {
      if (error.name !== 'AbortError') console.error(error);
    });
  };
}
