const clips = document.querySelectorAll('video');
const descriptions = document.querySelectorAll('article');
const play = document.querySelector('.play');
const switcher = document.querySelector('.switcher');
let current = 0;

const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const timing = { duration: 380, easing: 'cubic-bezier(.25,.8,.25,1)', fill: 'both' };
let finishSlide;

function select(index, step) {
  finishSlide?.();
  const previous = current;
  clips[current].pause();
  clips[current].hidden = descriptions[current].hidden = true;
  current = index;
  const clip = clips[current];
  clip.hidden = descriptions[current].hidden = false;
  clip.controls = false;
  if (clip.currentTime > 0) clip.load();
  switcher.querySelector('b').textContent = String(current + 1).padStart(2, '0');
  play.querySelector('.duration').textContent = clip.dataset.duration;
  play.hidden = false;

  if (previous === current || !motion.matches) return;
  const animations = [];
  const offset = direction => `calc(${direction * 100}% + ${direction * 1.5}rem)`;
  const outgoing = [clips[previous], descriptions[previous]];
  for (const element of outgoing) {
    element.inert = true;
    element.hidden = false;
    animations.push(element.animate([{ translate: '0' }, { translate: offset(-step) }], timing));
  }
  for (const element of [clip, descriptions[current], play]) {
    animations.push(element.animate([{ translate: offset(step) }, { translate: '0' }], timing));
  }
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
