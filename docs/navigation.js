function initPage(main) {
  switch (main.dataset.page) {
    case 'gallery': initGallery(); break;
    case 'archive': initArchive(); break;
    case 'study': initStudy(); break;
  }
}

initPage(document.querySelector('main'));

// Leave the editor, downloads and external links to normal document navigation.
window.navigation?.addEventListener('navigate', event => {
  const url = new URL(event.destination.url);
  if (!event.canIntercept || event.hashChange || event.downloadRequest != null || event.formData ||
      event.navigationType === 'reload' || url.origin !== location.origin || url.search ||
      !/^\/(?:about\/|(?:work|blog)\/(?:[a-z0-9-]+\/)?)?$/.test(url.pathname)) return;

  const { signal } = event;
  event.intercept({
    async handler() {
      try {
        const response = await fetch(url, { signal, mode: 'same-origin', redirect: 'error' });
        if (!response.ok) throw new Error('Page unavailable');
        const html = await response.text();
        if (signal.aborted) return;
        const page = new DOMParser().parseFromString(html, 'text/html');
        const main = page.querySelector('main#main[data-page]');
        if (!main || main.dataset.page === 'write') throw new Error('Incompatible page');

        document.querySelectorAll('main video').forEach(video => video.pause());
        document.querySelector('main').replaceWith(main);
        document.title = page.title;
        document.querySelector('meta[name=description]').content = page.querySelector('meta[name=description]').content;
        document.querySelector('header nav').replaceWith(page.querySelector('header nav'));
        initPage(main);
        document.dispatchEvent(new Event('pagechange'));
      } catch {
        if (!signal.aborted) location.reload();
      }
    },
  });
});
