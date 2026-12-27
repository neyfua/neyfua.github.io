const clips = document.querySelectorAll('video');
const descriptions = document.querySelectorAll('article');
const play = document.querySelector('.play');
const switcher = document.querySelector('.switcher');
let current = 0;

function select(index) {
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
}

switcher.querySelectorAll('button').forEach((button, i) => {
  const step = i === 0 ? -1 : 1;
  button.onclick = () => select((current + step + clips.length) % clips.length);
});
switcher.hidden = false;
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

const viewer = document.querySelector('dialog');
const enlarged = viewer.querySelector('img');
for (const link of document.querySelectorAll('.stills a')) {
  link.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    clips[current].pause();
    enlarged.src = link.href;
    enlarged.alt = link.querySelector('img').alt;
    viewer.showModal();
  };
}
