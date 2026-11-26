(function () {
  var root = document.documentElement;
  root.classList.add("js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* тема */
  var THEME_KEY = "avtofederatsiya-theme";
  var toggles = document.querySelectorAll(".theme-toggle");

  function storedTheme() {
    try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; }
  }

  function currentTheme() {
    var set = root.getAttribute("data-theme");
    if (set) return set;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function paintToggles() {
    var dark = currentTheme() === "dark";
    toggles.forEach(function (btn) {
      var label = btn.querySelector(".theme-toggle-text");
      if (label) label.textContent = dark ? "Светлая тема" : "Тёмная тема";
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#101316" : "#f2f3f4");
  }

  var saved = storedTheme();
  if (saved === "dark" || saved === "light") root.setAttribute("data-theme", saved);
  paintToggles();

  toggles.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* хранилище недоступно */ }
      paintToggles();
    });
  });

  /* мобильное меню */
  var burger = document.querySelector(".burger");
  var menu = document.getElementById("mobile-menu");

  function setMenu(open) {
    if (!burger || !menu) return;
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    menu.hidden = !open;
  }

  if (burger && menu) {
    burger.addEventListener("click", function () {
      setMenu(burger.getAttribute("aria-expanded") !== "true");
    });
    menu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setMenu(false);
    });
    window.matchMedia("(min-width: 1024px)").addEventListener("change", function (e) {
      if (e.matches) setMenu(false);
    });
  }

  /* тень шапки */
  var header = document.querySelector(".site-header");
  if (header && "IntersectionObserver" in window) {
    var sentinel = document.createElement("div");
    sentinel.setAttribute("aria-hidden", "true");
    sentinel.style.cssText = "position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none;";
    document.body.insertBefore(sentinel, document.body.firstChild);
    new IntersectionObserver(function (entries) {
      header.classList.toggle("is-stuck", !entries[0].isIntersecting);
    }).observe(sentinel);
  }

  /* подсветка пункта меню */
  var navLinks = document.querySelectorAll(".nav a");
  var sectionMap = {};
  navLinks.forEach(function (a) {
    var id = (a.getAttribute("href") || "").replace("#", "");
    var el = id && document.getElementById(id);
    if (el) sectionMap[id] = a;
  });
  if ("IntersectionObserver" in window && Object.keys(sectionMap).length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = sectionMap[entry.target.id];
        if (!link) return;
        if (entry.isIntersecting) {
          navLinks.forEach(function (a) { a.removeAttribute("aria-current"); });
          link.setAttribute("aria-current", "true");
        } else if (link.getAttribute("aria-current")) {
          link.removeAttribute("aria-current");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(sectionMap).forEach(function (id) { spy.observe(document.getElementById(id)); });
  }

  /* появление блоков */
  var revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          obs.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealItems.forEach(function (el) { revealer.observe(el); });
  } else {
    revealItems.forEach(function (el) { el.classList.add("in"); });
  }

  /* загрузка фото */
  document.querySelectorAll(".media img").forEach(function (img) {
    var holder = img.closest(".media");

    function done() { if (holder) holder.classList.add("is-loaded"); }

    img.addEventListener("load", done);
    img.addEventListener("error", function () {
      var fallback = img.getAttribute("data-fallback");
      if (fallback && img.getAttribute("data-tried") !== "1") {
        img.setAttribute("data-tried", "1");
        img.src = fallback;
      } else {
        done();
      }
    });
    if (img.complete && img.naturalWidth > 0) done();
  });

  /* просмотр фото */
  var box = document.getElementById("lightbox");
  if (box && typeof box.showModal === "function") {
    var boxImg = box.querySelector("img");
    var boxCaption = box.querySelector(".lb-caption");

    document.querySelectorAll(".g-open").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var src = btn.querySelector("img");
        if (!src) return;
        boxImg.src = src.currentSrc || src.src;
        boxImg.alt = src.alt;
        boxCaption.textContent = src.alt;
        box.showModal();
      });
    });

    box.querySelector(".lb-close").addEventListener("click", function () { box.close(); });
    box.addEventListener("click", function (e) {
      if (e.target === box) box.close();
    });
    box.addEventListener("close", function () { boxImg.removeAttribute("src"); });
  } else {
    document.querySelectorAll(".g-open").forEach(function (btn) {
      btn.style.cursor = "default";
    });
  }

  /* форма заявки */
  var form = document.getElementById("lead-form");
  if (form) {
    var status = document.getElementById("form-status");
    var nameInput = document.getElementById("f-name");
    var phoneInput = document.getElementById("f-phone");

    function setError(input, text) {
      var field = input.closest(".field");
      var out = document.getElementById("e-" + input.name);
      if (field) field.classList.toggle("has-error", Boolean(text));
      if (out) out.textContent = text || "";
      input.setAttribute("aria-invalid", text ? "true" : "false");
    }

    function validate() {
      var ok = true;
      var name = nameInput.value.trim();
      var digits = phoneInput.value.replace(/\D/g, "");

      if (name.length < 2) {
        setError(nameInput, "Укажите, как к вам обращаться.");
        ok = false;
      } else {
        setError(nameInput, "");
      }

      if (digits.length < 10) {
        setError(phoneInput, "Введите телефон полностью, не меньше 10 цифр.");
        ok = false;
      } else {
        setError(phoneInput, "");
      }
      return ok;
    }

    [nameInput, phoneInput].forEach(function (input) {
      input.addEventListener("input", function () {
        if (input.getAttribute("aria-invalid") === "true") validate();
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      status.textContent = "";

      if (!validate()) {
        var firstBad = form.querySelector('[aria-invalid="true"]');
        if (firstBad) firstBad.focus();
        status.textContent = "Проверьте поля формы: заявка не отправлена.";
        return;
      }

      var data = new FormData(form);
      var lines = [
        "Имя: " + String(data.get("name") || "").trim(),
        "Телефон: " + String(data.get("phone") || "").trim(),
        "Автомобиль: " + (String(data.get("car") || "").trim() || "не указан"),
        "",
        String(data.get("message") || "").trim() || "Описание не добавлено."
      ];
      var href = "mailto:dimaok91@mail.ru" +
        "?subject=" + encodeURIComponent("Заявка с сайта Автофедерация") +
        "&body=" + encodeURIComponent(lines.join("\n"));

      status.textContent = "Открываем письмо в почтовой программе. Если оно не появилось, напишите нам ВКонтакте или позвоните.";
      window.location.href = href;
    });
  }
})();
