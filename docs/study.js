function initStudy() {
  const clip = document.querySelector('video');
  const replay = document.querySelector('.slow');
  const frames = document.querySelectorAll('[data-frame]');

  function mark(selected) {
    for (const frame of frames) frame.setAttribute('aria-pressed', frame === selected);
  }

  for (const frame of frames) {
    frame.onclick = () => {
      clip.pause();
      clip.preload = 'auto';
      // Seek inside the frame, not on a rounded WebM timestamp boundary.
      clip.currentTime = (Number(frame.dataset.frame) + 0.5) / 60;
      mark(frame);
      clip.scrollIntoView({ block: 'nearest' });
    };
  }
  clip.onplay = () => mark(null);
  clip.onseeked = () => {
    const number = Math.floor(clip.currentTime * 60);
    if (clip.paused) mark(document.querySelector(`[data-frame="${number}"]`));
  };
  clip.onended = () => { clip.playbackRate = 1; };
  replay.hidden = false;
  replay.onclick = () => {
    clip.currentTime = 0;
    clip.playbackRate = 0.5;
    clip.play().catch(() => {
      if (clip.paused) clip.playbackRate = 1;
    });
    clip.scrollIntoView({ block: 'nearest' });
  };
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) clip.pause();
  }).observe(clip);
}
