/* Boot. */
(function () {
  "use strict";
  const M = window.M;
  M.engine.load();
  M.engine.onChange = M.ui.render;
  M.engine.notify = msg => M.ui.toast(msg);
  M.ui.render();

  const codexBtn = document.getElementById("codexBtn");
  if (codexBtn) codexBtn.addEventListener("click", () => M.ui.openCodex());

  if (!M.engine.save.tutorialSeen) M.ui.openTutorial();

  /* Installed app: the service worker caches the shell so the game opens offline.
     It needs an http origin, so a file:// window simply skips this. */
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
