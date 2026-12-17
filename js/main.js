/* =========================================================
   КРОСССНАБ — интерактив лендинга
   ========================================================= */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  var selectedSize = "41";

  /* ---------- Заглушки для фото, которые не загрузились ---------- */
  document.querySelectorAll(".media > img").forEach(function (img) {
    var box = img.closest(".media");
    if (!box) return;
    function broken() { box.classList.add("is-broken"); }
    function ok() { box.classList.remove("is-broken"); }
    if (img.complete && img.naturalWidth === 0) broken();
    img.addEventListener("error", broken);
    img.addEventListener("load", ok);
  });

  /* ---------- Видео в hero: если локального файла нет, остаётся слайдшоу ---------- */
  var video = document.getElementById("heroVideo");
  if (video) {
    var source = video.querySelector("source");
    if (source) source.addEventListener("error", function () { video.classList.add("is-hidden"); });
    video.addEventListener("loadeddata", function () { video.classList.add("is-ready"); });
    video.addEventListener("error", function () { video.classList.add("is-hidden"); });
    var play = video.play();
    if (play && typeof play.catch === "function") play.catch(function () {});
  }

  /* ---------- Живой таймер 72 часа ---------- */
  var KEY = "crosssnab_deadline_v1";
  var HOURS = 72;
  var params = new URLSearchParams(window.location.search);
  var deadline;

  try {
    if (params.has("reset")) localStorage.removeItem(KEY);
  } catch (e) { /* приватный режим — просто работаем без localStorage */ }

  try { deadline = Number(localStorage.getItem(KEY)); } catch (e) { deadline = 0; }
  if (!deadline || deadline < Date.now() || !isFinite(deadline)) {
    deadline = Date.now() + HOURS * 3600000;
    try { localStorage.setItem(KEY, String(deadline)); } catch (e) {}
  }

  function pad(n) { return String(n).padStart(2, "0"); }

  function tickCountdown() {
    var left = Math.max(0, deadline - Date.now());
    var values = {
      h: Math.floor(left / 3600000),
      m: Math.floor((left % 3600000) / 60000),
      s: Math.floor((left % 60000) / 1000)
    };

    document.querySelectorAll("[data-countdown]").forEach(function (clock) {
      ["h", "m", "s"].forEach(function (unit) {
        var el = clock.querySelector('[data-unit="' + unit + '"]');
        if (!el) return;
        var value = pad(values[unit]);
        if (el.textContent !== value) {
          el.textContent = value;
          el.classList.remove("tick");
          void el.offsetWidth;
          el.classList.add("tick");
        }
      });
    });

    var progress = document.getElementById("offerProgress");
    if (progress) progress.style.width = (left / (HOURS * 3600000) * 100).toFixed(2) + "%";
  }

  tickCountdown();
  window.setInterval(tickCountdown, 1000);

  /* ---------- Хедер, бегущая строка и липкий таймер ---------- */
  var header = document.getElementById("siteHeader");
  var ticker = document.querySelector(".ticker");
  var dock = document.getElementById("timerDock");
  var heroCta = document.getElementById("heroCta");

  function onScroll() {
    var y = window.pageYOffset;
    if (header) header.classList.toggle("is-scrolled", y > 40);
    if (ticker) ticker.classList.toggle("is-hidden", y > 170);
    if (dock && heroCta) {
      dock.classList.toggle("is-visible", heroCta.getBoundingClientRect().bottom < 0);
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Появление блоков при скролле ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(function (el) { observer.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in-view"); });
  }

  /* ---------- Карусель лайфстайл-фото ---------- */
  var track = document.getElementById("lifestyleTrack");
  if (track) {
    var slides = Array.prototype.slice.call(track.children);
    var dotsBox = document.getElementById("lifestyleDots");
    var dots = [];

    slides.forEach(function (_, i) {
      var dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", "Фото " + (i + 1));
      dot.addEventListener("click", function () { goTo(i); });
      dotsBox.appendChild(dot);
      dots.push(dot);
    });

    function step() {
      if (slides.length < 2) return slides[0].getBoundingClientRect().width;
      return slides[1].getBoundingClientRect().left - slides[0].getBoundingClientRect().left;
    }
    function goTo(i) {
      var index = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: slides[index].offsetLeft - track.offsetLeft, behavior: "smooth" });
    }
    function syncDots() {
      var current = Math.round(track.scrollLeft / step());
      dots.forEach(function (dot, i) { dot.classList.toggle("is-active", i === current); });
    }

    document.getElementById("lifestylePrev").addEventListener("click", function () {
      goTo(Math.round(track.scrollLeft / step()) - 1);
    });
    document.getElementById("lifestyleNext").addEventListener("click", function () {
      goTo(Math.round(track.scrollLeft / step()) + 1);
    });
    track.addEventListener("scroll", syncDots, { passive: true });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); goTo(Math.round(track.scrollLeft / step()) - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); goTo(Math.round(track.scrollLeft / step()) + 1); }
    });
    window.addEventListener("resize", syncDots);
    syncDots();
  }

  /* ---------- Галерея Air Force 1 (свои фото и видео по номерам) ---------- */
  var photoCounts = { 1: 7, 2: 6, 4: 7, 5: 7, 7: 9, 11: 9 };

  function photos(group) {
    return Array.from({ length: photoCounts[group] }, function (_, i) {
      return "assets/images/" + group + "-" + (i + 1) + ".jpg";
    });
  }
  function thumbsFor(group) {
    var all = photos(group);
    var list = all.slice(1, 7);
    while (list.length < 6) list.push(all[0]);
    return list;
  }

  var models = [
    { group: 1, name: "Air Force 1 '07 White", desc: "Белая классика · пара 01", stock: "Осталось 2 пары в 42-м размере", price: "12 900 ₽", old: "16 100 ₽", label: "WHITE", video: "assets/video/1-%D0%B2%D0%B8%D0%B4%D0%B5%D0%BE.MOV" },
    { group: 2, name: "Air Force 1 '07 Triple Black", desc: "Чёрная классика · пара 02", stock: "Осталось 3 пары в 41-м размере", price: "13 400 ₽", old: "16 900 ₽", label: "BLACK", video: "assets/video/2-%D0%B2%D0%B8%D0%B4%D0%B5%D0%BE.MOV" },
    { group: 4, name: "Air Force 1 High '07", desc: "Высокий верх · пара 04", stock: "Осталась 1 пара в 43-м размере", price: "14 200 ₽", old: "17 500 ₽", label: "HIGH", video: "assets/video/4%20%D0%B2%D0%B8%D0%B4%D0%B5%D0%BE.MOV" },
    { group: 5, name: "Air Force 1 Photon Dust", desc: "Серый акцент · пара 05", stock: "Осталось 4 пары в 40-м размере", price: "13 900 ₽", old: "17 200 ₽", label: "DUST", video: "assets/video/5%20-%20%D0%B2%D0%B8%D0%B4%D0%B5%D0%BE.MOV" },
    { group: 7, name: "Air Force 1 Color Accent", desc: "Цветной акцент · пара 07", stock: "Осталось 2 пары в 42-м размере", price: "14 500 ₽", old: "18 000 ₽", label: "ACCENT", video: "assets/video/7%20-%20%D0%B2%D0%B8%D0%B4%D0%B5%D0%BE.MOV" },
    { group: 11, name: "AF1 Collab Limited", desc: "Лимитированная коллаборация · пара 11", stock: "Осталась 1 пара в 41-м размере", price: "18 900 ₽", old: "24 000 ₽", label: "LIMITED", video: "assets/video/11%20%D0%B2%D0%B8%D0%B4%D0%B5%D0%BE.MOV" }
  ];
  models.forEach(function (item) {
    item.src = photos(item.group)[0];
    item.thumbs = thumbsFor(item.group);
  });

  var stage = document.getElementById("af1Stage");
  var main = document.getElementById("af1Main");
  var thumbs = document.getElementById("af1Thumbs");
  var af1Video = document.getElementById("af1Video");
  var lightbox = document.getElementById("lightbox");
  var lightboxImage = document.getElementById("lightboxImage");
  var lightboxCaption = document.getElementById("lightboxCaption");
  var pairStripRow = document.getElementById("pairStripRow");

  if (stage && main && thumbs) {
    var current = 0;
    var thumbButtons = [];
    var stockEl = document.getElementById("af1Stock");
    var counter = document.getElementById("af1Counter");
    var fallbackLabel = stage.querySelector(".media__fallback span");
    var fallbackCount = stage.querySelector(".media__fallback small");

    function loadPairVideo(src) {
      if (!af1Video) return;
      af1Video.classList.remove("is-ready");
      af1Video.classList.add("is-hidden");
      af1Video.pause();
      af1Video.src = src;
      af1Video.load();
      af1Video.onloadeddata = function () {
        af1Video.classList.remove("is-hidden");
        af1Video.classList.add("is-ready");
      };
      af1Video.onerror = function () { af1Video.classList.add("is-hidden"); };
      var attempt = af1Video.play();
      if (attempt && typeof attempt.catch === "function") attempt.catch(function () {});
    }

    function showPhoto(n) {
      var item = models[current];
      var src = n === 0 ? item.src : item.thumbs[n - 1];
      main.classList.add("is-fading");
      var preload = new Image();
      preload.onload = preload.onerror = function () {
        main.src = src;
        main.alt = item.name + " — фото " + (n + 1);
        window.requestAnimationFrame(function () { main.classList.remove("is-fading"); });
      };
      preload.src = src;
      thumbButtons.forEach(function (b, i) { b.classList.toggle("is-active", i === n); });
    }

    function buildThumbs(item) {
      thumbs.innerHTML = "";
      thumbButtons = [];
      item.thumbs.forEach(function (src, i) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("aria-label", item.name + " — фото " + (i + 2));
        var im = document.createElement("img");
        im.src = src;
        im.alt = "";
        im.loading = "lazy";
        im.addEventListener("error", function () { btn.classList.add("is-missing"); });
        btn.appendChild(im);
        btn.addEventListener("click", function () {
          showPhoto(i + 1);
          openLightbox(i + 1);
        });
        thumbs.appendChild(btn);
        thumbButtons.push(btn);
      });
    }

    /* Иконки всех пар: выбор пары переключает видео и галерею */
    function buildPairStrip() {
      if (!pairStripRow) return;
      pairStripRow.innerHTML = "";
      models.forEach(function (item, i) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("aria-label", item.name + " — включить видео пары");
        var im = document.createElement("img");
        im.src = item.src;
        im.alt = "";
        im.loading = "lazy";
        im.addEventListener("error", function () { btn.classList.add("is-missing"); });
        var label = document.createElement("span");
        label.textContent = "№" + item.group + " · " + item.label;
        btn.appendChild(im);
        btn.appendChild(label);
        btn.addEventListener("click", function () { showModel(i); });
        pairStripRow.appendChild(btn);
      });
    }

    function showModel(i) {
      current = (i + models.length) % models.length;
      var item = models[current];

      counter.textContent = pad(current + 1);
      if (fallbackLabel) fallbackLabel.textContent = item.label;
      if (fallbackCount) fallbackCount.textContent = pad(current + 1) + " / " + pad(models.length);
      document.getElementById("af1Name").textContent = item.name;
      document.getElementById("af1Desc").textContent = item.desc;
      document.getElementById("af1Price").textContent = item.price;
      document.getElementById("af1OldPrice").textContent = item.old;
      if (stockEl) stockEl.textContent = item.stock;
      if (pairStripRow) {
        Array.prototype.slice.call(pairStripRow.children).forEach(function (b, i) {
          b.classList.toggle("is-active", i === current);
        });
      }

      buildThumbs(item);
      showPhoto(0);
      loadPairVideo(item.video);
      updateCtaLinks();
    }

    /* Увеличенный просмотр фото */
    var lightboxIndex = 0;

    function pairPhotos() {
      var item = models[current];
      return [item.src].concat(item.thumbs);
    }

    function renderLightbox() {
      if (!lightbox || !lightboxImage) return;
      var list = pairPhotos();
      var n = (lightboxIndex + list.length) % list.length;
      lightboxImage.src = list[n];
      lightboxImage.alt = models[current].name + " — фото " + (n + 1);
      if (lightboxCaption) {
        lightboxCaption.textContent = models[current].name + " · " + pad(n + 1) + " / " + pad(list.length);
      }
    }

    function openLightbox(n) {
      if (!lightbox) return;
      lightboxIndex = n || 0;
      renderLightbox();
      lightbox.classList.add("is-open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      var close = document.getElementById("lightboxClose");
      if (close) close.focus();
    }

    function closeLightbox() {
      if (!lightbox) return;
      lightbox.classList.remove("is-open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }

    function stepLightbox(delta) {
      var list = pairPhotos();
      lightboxIndex = (lightboxIndex + delta + list.length) % list.length;
      showPhoto(lightboxIndex);
      renderLightbox();
    }

    if (lightbox) {
      document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
      document.getElementById("lightboxPrev").addEventListener("click", function () { stepLightbox(-1); });
      document.getElementById("lightboxNext").addEventListener("click", function () { stepLightbox(1); });
      lightbox.addEventListener("click", function (e) {
        if (e.target === lightbox || e.target.classList.contains("lightbox__figure")) closeLightbox();
      });
      document.addEventListener("keydown", function (e) {
        if (!lightbox.classList.contains("is-open")) return;
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowLeft") stepLightbox(-1);
        if (e.key === "ArrowRight") stepLightbox(1);
      });
      main.addEventListener("click", function () { openLightbox(0); });
      main.style.cursor = "zoom-in";
    }

    document.getElementById("af1Prev").addEventListener("click", function () { showModel(current - 1); });
    document.getElementById("af1Next").addEventListener("click", function () { showModel(current + 1); });
    buildPairStrip();
    showModel(0);
  }

  /* ---------- Выбор размера ---------- */
  var sizeRow = document.getElementById("sizeRow");
  var sizeHint = document.getElementById("sizeHint");

  var sizeStock = {
    36: "Нет в наличии", 37: "Есть 5 пар", 38: "Есть 6 пар", 39: "Есть 4 пары",
    40: "Есть 4 пары", 41: "Есть 3 пары", 42: "Осталось 2 пары", 43: "Осталась 1 пара",
    44: "Под заказ", 45: "Под заказ", 46: "Под заказ"
  };

  if (sizeRow) {
    sizeRow.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-size]");
      if (!btn || btn.disabled) return;
      sizeRow.querySelectorAll("button").forEach(function (b) { b.classList.remove("is-active"); });
      btn.classList.add("is-active");
      selectedSize = btn.dataset.size;
      if (sizeHint) sizeHint.textContent = selectedSize + " — " + sizeStock[selectedSize];
      var stock = document.getElementById("af1Stock");
      if (stock) stock.textContent = sizeStock[selectedSize] + " в " + selectedSize + "-м размере";
      updateCtaLinks();
    });
  }

  /* ---------- CTA ведут в Telegram с выбранной парой и размером ---------- */
  function updateCtaLinks() {
    var nameEl = document.getElementById("af1Name");
    var name = nameEl ? nameEl.textContent : "Air Force 1";
    var text = encodeURIComponent("Хочу " + name + ", размер " + selectedSize + " — зафиксируй цену на 72 часа");
    document.querySelectorAll("[data-cta]").forEach(function (a) {
      a.href = "https://t.me/crosssnab?text=" + text;
    });
  }
  updateCtaLinks();
})();
