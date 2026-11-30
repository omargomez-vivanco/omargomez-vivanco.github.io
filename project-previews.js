const reducedPreviewMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if ("IntersectionObserver" in window) {
  const previews = new Map();

  const updatePreview = (video, state) => {
    if (!state.visible || reducedPreviewMotion.matches || document.hidden || state.failed) {
      video.pause();
      video.classList.remove("is-playing");
      return;
    }

    if (!video.hasAttribute("src")) video.src = video.dataset.src;
    video.play().catch((error) => {
      if (error.name === "AbortError") return;
      state.failed = true;
      updatePreview(video, state);
    });
  };

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const video = entry.target;
      const state = previews.get(video);
      state.visible = entry.isIntersecting;
      updatePreview(video, state);
    }
  });

  for (const video of document.querySelectorAll(".project-feature-media video[data-src]")) {
    const state = { visible: false, failed: false };
    previews.set(video, state);
    video.addEventListener("playing", () => {
      if (!state.visible || reducedPreviewMotion.matches || document.hidden || state.failed) {
        video.pause();
        return;
      }
      video.classList.add("is-playing");
    });
    video.addEventListener("pause", () => video.classList.remove("is-playing"));
    video.addEventListener("error", () => {
      state.failed = true;
      updatePreview(video, state);
    });
    observer.observe(video);
  }

  const updatePreviews = () => {
    for (const [video, state] of previews) updatePreview(video, state);
  };
  reducedPreviewMotion.addEventListener("change", updatePreviews);
  document.addEventListener("visibilitychange", updatePreviews);
}
