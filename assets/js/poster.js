/* Awadh Hospital Pharmacy — fit the A4 poster to the screen (print CSS ignores this) */
(function () {
  'use strict';

  var A4_WIDTH_PX = (210 / 25.4) * 96; /* 793.7px */
  var A4_HEIGHT_PX = (297 / 25.4) * 96; /* 1122.5px */

  function init() {
    var scaleEl = doc.getElementById('poster-scale');
    if (!scaleEl) return;
    var stage = scaleEl.parentElement;
    var poster = scaleEl.querySelector('.poster');
    if (!stage || !poster) return;

    var frame = 0;

    function fit() {
      frame = 0;
      var isScreen = !window.matchMedia('print').matches;
      if (!isScreen) {
        scaleEl.style.transform = '';
        scaleEl.style.margin = '';
        scaleEl.style.height = '';
        stage.style.height = '';
        return;
      }

      var style = window.getComputedStyle(stage);
      var padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      var padLeft = parseFloat(style.paddingLeft);
      var padTop = parseFloat(style.paddingTop);
      var padBottom = parseFloat(style.paddingBottom);
      var available = Math.max(120, stage.clientWidth - padX);
      /* 2% breathing room so the sheet edge and border are visible */
      var scale = Math.min(1, (available * 0.985) / A4_WIDTH_PX);
      var scaledWidth = A4_WIDTH_PX * scale;
      /* Centre the scaled sheet using a top-left origin so a sheet wider than
         the phone viewport never drifts off to the right. */
      var offset = Math.max(0, (stage.clientWidth - scaledWidth) / 2) - padLeft;
      scaleEl.style.margin = '0';
      scaleEl.style.transformOrigin = 'top left';
      scaleEl.style.transform = 'translateX(' + offset + 'px) scale(' + scale + ')';
      scaleEl.style.height = A4_HEIGHT_PX + 'px';
      stage.style.height = padTop + A4_HEIGHT_PX * scale + padBottom + 'px';
    }

    function schedule() {
      if (frame) return;
      frame = window.requestAnimationFrame(fit);
    }

    window.addEventListener('resize', schedule);
    window.addEventListener('beforeprint', fit);
    window.addEventListener('afterprint', fit);
    if (window.ResizeObserver) new ResizeObserver(schedule).observe(stage);
    fit();
  }

  var doc = document;
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
