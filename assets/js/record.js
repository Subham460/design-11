/* Awadh Hospital Pharmacy — stock + price list search and filters */
(function () {
  'use strict';

  function normalise(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function applyCount(el, shown) {
    var template = el.getAttribute('data-template') || '{shown} of {total}';
    el.textContent = template.replace('{shown}', String(shown)).replace('{total}', el.getAttribute('data-total') || String(shown));
  }

  /* ---------- Stock ---------- */
  function initStock() {
    var root = document.querySelector('[data-stock-root]');
    if (!root) return;

    var input = root.querySelector('[data-stock-search]');
    var clearBtn = root.querySelector('[data-stock-clear]');
    var filters = Array.prototype.slice.call(root.querySelectorAll('[data-stock-filter]'));
    var rows = Array.prototype.slice.call(root.querySelectorAll('[data-stock-row]'));
    var countEl = root.querySelector('[data-stock-count]');
    var emptyEl = root.querySelector('[data-stock-empty]');
    var resetBtn = root.querySelector('[data-stock-reset]');
    var tableWrap = root.querySelector('.tablewrap');
    var activeStatus = 'all';

    function render() {
      var query = normalise(input ? input.value : '');
      var tokens = query ? query.split(' ') : [];
      var shown = 0;

      rows.forEach(function (row) {
        var haystack = row.getAttribute('data-search') || '';
        var statusOk = activeStatus === 'all' || row.getAttribute('data-status') === activeStatus;
        var queryOk = tokens.every(function (token) {
          return haystack.indexOf(token) !== -1;
        });
        var visible = statusOk && queryOk;
        row.hidden = !visible;
        if (visible) shown += 1;
      });

      if (clearBtn) clearBtn.hidden = query.length === 0;
      if (countEl) applyCount(countEl, shown);
      if (emptyEl) emptyEl.hidden = shown !== 0;
      if (tableWrap) tableWrap.hidden = shown === 0;
      root.setAttribute('data-shown', String(shown));
    }

    if (input) {
      input.addEventListener('input', render);
      input.addEventListener('search', render);
    }

    filters.forEach(function (button) {
      button.addEventListener('click', function () {
        activeStatus = button.getAttribute('data-stock-filter') || 'all';
        filters.forEach(function (other) {
          var on = other === button;
          other.classList.toggle('is-active', on);
          other.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        render();
      });
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (input) {
          input.value = '';
          input.focus();
        }
        render();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        activeStatus = 'all';
        filters.forEach(function (other) {
          var on = other.getAttribute('data-stock-filter') === 'all';
          other.classList.toggle('is-active', on);
          other.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        if (input) {
          input.value = '';
          input.focus();
        }
        render();
      });
    }

    render();
  }

  /* ---------- Price list ---------- */
  function initPrices() {
    var root = document.querySelector('[data-price-root]');
    if (!root) return;

    var input = root.querySelector('[data-price-search]');
    var clearBtn = root.querySelector('[data-price-clear]');
    var rows = Array.prototype.slice.call(root.querySelectorAll('[data-price-row]'));
    var countEl = root.querySelector('[data-price-count]');
    var emptyEl = root.querySelector('[data-price-empty]');
    var resetBtn = root.querySelector('[data-price-reset]');
    var tableWrap = root.querySelector('.tablewrap');

    function render() {
      var query = normalise(input ? input.value : '');
      var tokens = query ? query.split(' ') : [];
      var shown = 0;

      rows.forEach(function (row) {
        var haystack = row.getAttribute('data-search') || '';
        var visible = tokens.every(function (token) {
          return haystack.indexOf(token) !== -1;
        });
        row.hidden = !visible;
        if (visible) shown += 1;
      });

      if (clearBtn) clearBtn.hidden = query.length === 0;
      if (countEl) applyCount(countEl, shown);
      if (emptyEl) emptyEl.hidden = shown !== 0;
      if (tableWrap) tableWrap.hidden = shown === 0;
      root.setAttribute('data-shown', String(shown));
    }

    if (input) {
      input.addEventListener('input', render);
      input.addEventListener('search', render);
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (input) {
          input.value = '';
          input.focus();
        }
        render();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (input) {
          input.value = '';
          input.focus();
        }
        render();
      });
    }

    render();
  }

  initStock();
  initPrices();
})();
