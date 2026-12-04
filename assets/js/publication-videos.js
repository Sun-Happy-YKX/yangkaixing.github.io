(() => {
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const updateLabel = (button, label) => {
    button.setAttribute('aria-label', label);
    button.title = label;
  };

  document.querySelectorAll('[data-showcase-youtube]').forEach((button) => {
    const figure = button.closest('.publication-figure');
    const panel = button.closest('.publication-panel');
    let player;
    button.hidden = false;
    button.addEventListener('click', () => {
      player = document.createElement('iframe');
      player.className = 'publication-showcase';
      player.title = 'Official video demo';
      player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      player.allowFullscreen = true;
      player.src = `https://www.youtube-nocookie.com/embed/${button.dataset.showcaseYoutube}?autoplay=1&mute=1&playsinline=1&start=${button.dataset.showcaseStart}`;
      figure.append(player);
      figure.dataset.showcaseReady = '';
      button.hidden = true;
    });
    new MutationObserver(() => {
      if (panel.hidden && player) {
        player.remove();
        player = null;
        delete figure.dataset.showcaseReady;
        button.hidden = false;
      }
    }).observe(panel, {attributes: true, attributeFilter: ['hidden']});
  });

  const previews = Array.from(document.querySelectorAll('.publication-showcase'), (video) => {
    const figure = video.closest('.publication-figure');
    const playButton = figure.querySelector('[data-showcase-play]');
    let onscreen = false;
    let manualPlayback = false;
    let userPaused = false;

    const play = () => {
      if (!video.hasAttribute('src')) {
        video.src = video.dataset.source;
      }
      video.play().catch(() => {
        // The preview remains manually playable if the browser blocks autoplay.
      });
    };

    const updatePlayback = () => {
      if (onscreen && !document.hidden && !userPaused &&
          (!motionPreference.matches || manualPlayback)) {
        play();
      } else {
        video.pause();
      }
    };

    playButton.hidden = false;
    playButton.addEventListener('click', () => {
      userPaused = !video.paused;
      manualPlayback = !userPaused;
      if (userPaused) {
        video.pause();
      } else {
        play();
      }
    });

    video.addEventListener('loadeddata', () => {
      figure.dataset.showcaseReady = '';
    });

    video.addEventListener('playing', () => {
      figure.dataset.showcasePlaying = '';
      updateLabel(playButton, 'Pause showcase');
      if (!onscreen || document.hidden) video.pause();
    });

    video.addEventListener('pause', () => {
      delete figure.dataset.showcasePlaying;
      updateLabel(playButton, 'Play showcase');
    });

    video.addEventListener('error', () => {
      delete figure.dataset.showcaseReady;
      delete figure.dataset.showcasePlaying;
      playButton.hidden = true;
    });

    return {
      video,
      updatePlayback,
      setVisible(visible) {
        onscreen = visible;
        updatePlayback();
      },
    };
  });

  if (!previews.length) return;

  const updateAll = () => previews.forEach((preview) => preview.updatePlayback());

  if ('IntersectionObserver' in window) {
    const previewByVideo = new Map(previews.map((preview) => [preview.video, preview]));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        previewByVideo.get(entry.target).setVisible(entry.intersectionRatio >= 0.45);
      });
    }, { threshold: 0.45 });
    previews.forEach((preview) => observer.observe(preview.video));
    motionPreference.addEventListener('change', updateAll);
    document.addEventListener('visibilitychange', updateAll);
  } else {
    previews.forEach((preview) => preview.setVisible(true));
  }
})();
