function initArchive() {
  const videos = document.querySelectorAll('video');
  const hover = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (!entry.isIntersecting) entry.target.pause();
  });
  for (const video of videos) {
    observer.observe(video);
    video.onplay = () => {
      for (const other of videos) if (other !== video) other.pause();
    };
    let preview = false;
    video.onpointerenter = event => {
      if (event.pointerType !== 'mouse' || !hover.matches || !video.paused || video.currentTime) return;
      preview = true;
      video.play().catch(() => { preview = false; });
    };
    video.onpointerdown = video.onkeydown = () => { preview = false; };
    video.onpointerleave = () => {
      if (!preview) return;
      preview = false;
      video.pause();
      video.load();
    };
  }
}
