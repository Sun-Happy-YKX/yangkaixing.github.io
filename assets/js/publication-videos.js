(() => {
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const updateLabel = (button, label) => {
    button.setAttribute('aria-label', label);
    button.title = label;
  };

  const previews = Array.from(document.querySelectorAll('.publication-showcase'), (video) => {
    const figure = video.closest('.publication-figure');
    const playButton = figure.querySelector('[data-showcase-play]');
    let onscreen = false;
    let manualPlayback = false;
    let userPaused = false;
    const stopLoading = () => delete figure.dataset.showcaseLoading;

    const play = () => {
      if (video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) {
        figure.dataset.showcaseLoading = '';
      }
      if (!video.hasAttribute('src')) {
        video.src = video.dataset.source;
      }
      video.play().catch(() => {
        stopLoading();
        playButton.hidden = false;
      });
    };

    const updatePlayback = () => {
      if (onscreen && !document.hidden && !userPaused &&
          (!motionPreference.matches || manualPlayback)) {
        play();
      } else {
        video.pause();
        stopLoading();
      }
    };

    playButton.hidden = !motionPreference.matches;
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
      stopLoading();
      figure.dataset.showcaseReady = '';
      figure.dataset.showcasePlaying = '';
      playButton.hidden = false;
      updateLabel(playButton, 'Pause showcase');
      if (!onscreen || document.hidden) video.pause();
    });

    video.addEventListener('pause', () => {
      stopLoading();
      delete figure.dataset.showcasePlaying;
      updateLabel(playButton, 'Play showcase');
    });

    video.addEventListener('error', () => {
      stopLoading();
      delete figure.dataset.showcaseReady;
      delete figure.dataset.showcasePlaying;
      playButton.hidden = true;
    });

    video.addEventListener('waiting', () => {
      if (!video.paused && onscreen && !document.hidden) {
        figure.dataset.showcaseLoading = '';
      }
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
        previewByVideo.get(entry.target).setVisible(entry.intersectionRatio >= 0.15);
      });
    }, { threshold: 0.15 });
    previews.forEach((preview) => observer.observe(preview.video));
    motionPreference.addEventListener('change', updateAll);
    document.addEventListener('visibilitychange', updateAll);
  } else {
    previews.forEach((preview) => preview.setVisible(true));
  }
})();
