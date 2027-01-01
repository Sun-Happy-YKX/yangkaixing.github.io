(() => {
  const loadTimeoutMs = 8000;
  const previews = new Map();

  document.querySelectorAll('.publication-showcase').forEach((video) => {
    const figure = video.closest('.publication-figure');
    const button = figure.querySelector('[data-showcase-play]');
    const caption = figure.querySelector('[data-showcase-cues]');
    if (caption) {
      const initialText = caption.textContent;
      const cues = JSON.parse(caption.dataset.showcaseCues).reverse();
      const updateCaption = () => {
        const cue = cues.find(({ time }) => time <= video.currentTime);
        const text = cue?.text ?? initialText;
        if (caption.textContent !== text) caption.textContent = text;
      };
      video.addEventListener('timeupdate', updateCaption);
      video.addEventListener('seeked', updateCaption);
      video.addEventListener('emptied', updateCaption);
    }
    let requested = false;
    let retried = false;
    let loadTimer;
    let playAttempt = 0;

    const updateButton = () => {
      figure.toggleAttribute('data-showcase-playing', requested);
      const label = requested ? 'Pause showcase' : 'Play showcase';
      button.setAttribute('aria-label', label);
      button.title = label;
    };

    const stopLoading = () => {
      clearTimeout(loadTimer);
      loadTimer = undefined;
      delete figure.dataset.showcaseLoading;
    };

    const pause = () => {
      requested = false;
      playAttempt++;
      stopLoading();
      updateButton();
      video.pause();
    };

    const resetVideo = () => {
      delete figure.dataset.showcaseReady;
      video.load();
    };

    const retry = () => {
      stopLoading();
      if (!requested) return;
      if (retried) {
        pause();
        return;
      }
      retried = true;
      resetVideo();
      play();
    };

    const startLoading = () => {
      if (loadTimer !== undefined) return;
      figure.dataset.showcaseLoading = '';
      loadTimer = setTimeout(retry, loadTimeoutMs);
    };

    const play = () => {
      if (video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) startLoading();
      const attempt = ++playAttempt;
      video.play().catch((error) => {
        if (!requested || attempt !== playAttempt || error.name === 'AbortError') return;
        if (video.error) {
          retry();
        } else {
          pause();
        }
      });
    };

    button.hidden = false;
    button.addEventListener('click', () => {
      if (requested) {
        pause();
        return;
      }
      requested = true;
      retried = false;
      updateButton();
      if (video.error) resetVideo();
      play();
    });

    video.addEventListener('playing', () => {
      if (!requested) {
        video.pause();
        return;
      }
      stopLoading();
      figure.dataset.showcaseReady = '';
    });

    video.addEventListener('pause', () => {
      if (video.paused && requested) pause();
    });

    video.addEventListener('ended', pause);

    video.addEventListener('waiting', () => {
      if (requested) startLoading();
    });

    video.addEventListener('error', () => {
      if (!video.error) return;
      delete figure.dataset.showcaseReady;
      if (requested) retry();
    });

    previews.set(figure, pause);
  });

  if (!previews.size) return;

  const pauseAll = () => previews.forEach((pause) => pause());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseAll();
  });
  window.addEventListener('pagehide', pauseAll);

  const publicationSection = document.querySelector('[data-publication-tabs]');
  const panelObserver = new MutationObserver((changes) => {
    changes.forEach(({ target }) => {
      if (target.hidden) {
        target.querySelectorAll('.publication-figure').forEach((figure) => previews.get(figure)?.());
      }
    });
  });
  publicationSection.querySelectorAll('.publication-panel').forEach((panel) => {
    panelObserver.observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  });
})();
