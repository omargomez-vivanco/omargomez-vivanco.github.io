const reducedPreviewMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if ("IntersectionObserver" in window) {
  const previews = new Map();

  const shouldAnimate = (state) => state.visible && !reducedPreviewMotion.matches && !document.hidden && !state.failed;

  const updatePreview = (preview, state) => {
    const active = shouldAnimate(state);
    if (!preview.matches("video")) {
      preview.classList.toggle("is-preview-animating", active);
      return;
    }

    const video = preview;
    if (!active) {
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
      const preview = entry.target;
      const state = previews.get(preview);
      state.visible = entry.isIntersecting && entry.intersectionRatio > 0;
      updatePreview(preview, state);
    }
  });

  for (const video of document.querySelectorAll(".project-feature-media video[data-src]")) {
    const state = { visible: false, failed: false };
    previews.set(video, state);
    video.addEventListener("playing", () => {
      if (!shouldAnimate(state)) {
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

  for (const overlay of document.querySelectorAll("[data-preview-motion]")) {
    previews.set(overlay, { visible: false });
    observer.observe(overlay);
  }

  const updatePreviews = () => {
    for (const [preview, state] of previews) updatePreview(preview, state);
  };
  reducedPreviewMotion.addEventListener("change", updatePreviews);
  document.addEventListener("visibilitychange", updatePreviews);
}
