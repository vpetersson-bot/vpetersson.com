/**
 * Swap a YouTube thumbnail link (.yt-facade) for the real player on click.
 *
 * Embedding the player up front costs ~1 MB of third-party script and sets
 * cookies on every episode page view, whether or not the video is played.
 */
(function initializeYouTubeFacade(): void {
  'use strict';

  function activate(facade: HTMLAnchorElement): void {
    const id = facade.dataset.youtubeId;
    if (!id) return;

    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1`;
    iframe.title = facade.dataset.title || 'YouTube video';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    iframe.allowFullscreen = true;
    facade.replaceWith(iframe);
    iframe.focus();
  }

  document.querySelectorAll<HTMLAnchorElement>('a.yt-facade').forEach((facade) => {
    facade.addEventListener('click', (e: MouseEvent) => {
      // Let modified clicks (new tab/window) go to YouTube as normal links.
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      activate(facade);
    });
  });
})();
