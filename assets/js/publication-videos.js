(() => {
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const playbackThreshold = 0.15;
  const loadTimeoutMs = 8000;

  const previews = Array.from(document.querySelectorAll('.publication-showcase'), (video) => {
    const figure = video.closest('.publication-figure');
    const playButton = figure.querySelector('[data-showcase-play]');
    let onscreen = false;
    let manualPlayback = false;
    let userPaused = false;
    let awaitingManualRetry = false;
    let retried = false;
    let loadTimer;

    const canPlayHere = () => onscreen && !document.hidden;
    const wantsPlayback = () => canPlayHere() && !userPaused &&
      (!motionPreference.matches || manualPlayback);

    const setPlaying = (playing) => {
      figure.toggleAttribute('data-showcase-playing', playing);
      const label = playing ? 'Pause showcase' : 'Play showcase';
      playButton.setAttribute('aria-label', label);
      playButton.title = label;
    };

    const stopLoading = () => {
      clearTimeout(loadTimer);
      loadTimer = undefined;
      delete figure.dataset.showcaseLoading;
    };

    const preload = () => {
      if (!video.hasAttribute('src')) {
        video.preload = 'metadata';
        video.src = video.dataset.source;
      }
    };

    const resetVideo = () => {
      delete figure.dataset.showcaseReady;
      video.load();
    };

    const showRetryButton = () => {
      awaitingManualRetry = true;
      stopLoading();
      video.pause();
      setPlaying(false);
    };

    const recoverPlayback = () => {
      stopLoading();
      if (!wantsPlayback() || awaitingManualRetry) return;
      if (retried) {
        showRetryButton();
        return;
      }
      retried = true;
      resetVideo();
      play();
    };

    const startLoading = () => {
      if (loadTimer !== undefined) return;
      figure.dataset.showcaseLoading = '';
      loadTimer = setTimeout(recoverPlayback, loadTimeoutMs);
    };

    const play = () => {
      preload();
      if (video.error) {
        recoverPlayback();
        return;
      }
      if (video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) startLoading();
      if (!video.paused) return;
      video.play().catch((error) => {
        if (error.name !== 'AbortError' && !video.error && wantsPlayback()) {
          showRetryButton();
        }
      });
    };

    const updatePlayback = () => {
      if (wantsPlayback() && !awaitingManualRetry) {
        play();
      } else {
        video.pause();
        stopLoading();
      }
    };

    playButton.hidden = false;
    playButton.addEventListener('click', () => {
      userPaused = !video.paused && !awaitingManualRetry;
      manualPlayback = !userPaused;
      if (!userPaused) {
        if (awaitingManualRetry) resetVideo();
        awaitingManualRetry = false;
        retried = false;
        play();
      } else {
        updatePlayback();
      }
    });

    video.addEventListener('loadeddata', () => {
      figure.dataset.showcaseReady = '';
    });

    video.addEventListener('playing', () => {
      stopLoading();
      if (!wantsPlayback() || awaitingManualRetry) {
        video.pause();
        return;
      }
      figure.dataset.showcaseReady = '';
      setPlaying(true);
    });

    video.addEventListener('pause', () => {
      if (!video.paused) return;
      stopLoading();
      setPlaying(false);
    });

    video.addEventListener('error', () => {
      delete figure.dataset.showcaseReady;
      setPlaying(false);
      recoverPlayback();
    });

    video.addEventListener('waiting', () => {
      if (!video.paused && wantsPlayback()) startLoading();
    });

    const refreshVisibility = () => {
      // A restored page can retain intersection entries from before it was hidden.
      const bounds = video.getBoundingClientRect();
      const visibleWidth = Math.max(0, Math.min(bounds.right, innerWidth) - Math.max(bounds.left, 0));
      const visibleHeight = Math.max(0, Math.min(bounds.bottom, innerHeight) - Math.max(bounds.top, 0));
      const area = bounds.width * bounds.height;
      onscreen = area > 0 && visibleWidth * visibleHeight / area >= playbackThreshold;
    };

    return {
      video,
      updateVisibility() {
        refreshVisibility();
        updatePlayback();
      },
      updatePlayback,
      preloadIfAllowed() {
        if (!motionPreference.matches) preload();
      },
      resume() {
        refreshVisibility();
        if (wantsPlayback()) {
          retried = false;
          if (awaitingManualRetry) resetVideo();
          awaitingManualRetry = false;
        }
        updatePlayback();
      },
    };
  });

  if (!previews.length) return;

  if ('IntersectionObserver' in window) {
    const previewByVideo = new Map(previews.map((preview) => [preview.video, preview]));
    const visibilityObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => previewByVideo.get(entry.target).updateVisibility());
    }, { threshold: playbackThreshold });
    const preloadObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) previewByVideo.get(entry.target).preloadIfAllowed();
      });
    }, { rootMargin: '300px 0px' });
    previews.forEach(({ video }) => {
      visibilityObserver.observe(video);
      preloadObserver.observe(video);
    });
  } else {
    window.addEventListener('scroll', () => previews.forEach((preview) => preview.updateVisibility()), { passive: true });
    window.addEventListener('resize', () => previews.forEach((preview) => preview.updateVisibility()));
  }

  // Recheck geometry after the browser restores the active tab or page.
  let resumeFrame;
  const resumeVisiblePreviews = () => {
    if (document.hidden || resumeFrame !== undefined) return;
    resumeFrame = requestAnimationFrame(() => {
      resumeFrame = undefined;
      if (!document.hidden) previews.forEach((preview) => preview.resume());
    });
  };
  window.addEventListener('focus', resumeVisiblePreviews);
  window.addEventListener('pageshow', resumeVisiblePreviews);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      previews.forEach((preview) => preview.updatePlayback());
    } else {
      resumeVisiblePreviews();
    }
  });
  motionPreference.addEventListener('change', resumeVisiblePreviews);
  resumeVisiblePreviews();
})();
