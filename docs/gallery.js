function initGallery() {
  const clips = document.querySelectorAll('video');
  const descriptions = document.querySelectorAll('article');
  const play = document.querySelector('.play');
  const switcher = document.querySelector('.switcher');
  let current = 0;

  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const timing = { duration: 560, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'both' };
  let finishSlide;

  function select(index, step) {
    finishSlide?.();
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
    const edge = step > 0 ? 'inset(0 0 0 88%)' : 'inset(0 88% 0 0)';
    const outgoing = [clips[previous], descriptions[previous]];
    for (const element of outgoing) {
      element.inert = true;
      element.hidden = false;
    }
    const animations = [
      clip.animate([
        { clipPath: edge, translate: `${step * 12}%` },
        { clipPath: 'inset(0)', translate: '0' },
      ], timing),
      clips[previous].animate([{ opacity: 1 }, { opacity: .55 }], timing),
      descriptions[previous].animate([
        { opacity: 1, translate: '0' },
        { opacity: 0, translate: `${-step * 16}px` },
      ], { duration: 200, easing: 'ease-in', fill: 'both' }),
      descriptions[current].animate([
        { opacity: 0, translate: `${step * 16}px` },
        { opacity: 1, translate: '0' },
      ], { delay: 200, duration: 360, easing: 'ease-out', fill: 'both' }),
    ];
    finishSlide = () => {
      animations[0].onfinish = null;
      for (const animation of animations) animation.cancel();
      for (const element of outgoing) {
        element.hidden = true;
        element.inert = false;
      }
      finishSlide = null;
    };
    animations[0].onfinish = finishSlide;
  }

  switcher.querySelectorAll('button').forEach((button, i) => {
    const step = i === 0 ? -1 : 1;
    button.onclick = () => select((current + step + clips.length) % clips.length, step);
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
