/* Boot. */
(function () {
  "use strict";
  const M = window.M;
  M.engine.load();
  M.engine.onChange = M.ui.render;
  M.ui.render();
})();
