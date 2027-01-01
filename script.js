/* ==========================================================================
   Networks Study Hub — Offline Interactive UX Engine
   Floating Deep Dive Modal | Lightbox | Scroll-Spy | Quick Shortcuts |
   Interactive MCQs | Study Mode | Dark Mode | Print Auto-Open
   ========================================================================== */
(function () {
  const root = document.documentElement;
  if (localStorage.getItem("net-sum-theme") === "dark") {
    root.setAttribute("data-theme", "dark");
  }
  if (localStorage.getItem("net-sum-mode") === "en-only") {
    root.setAttribute("data-study-mode", "en-only");
  }

  document.addEventListener("DOMContentLoaded", function () {
    // 1. Reading Progress + Back to Top
    const progressEl = document.querySelector(".read-progress");
    const backTopBtn = document.getElementById("back-to-top");
    function onScroll() {
      const y = window.scrollY || document.documentElement.scrollTop;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      if (progressEl && h > 0) {
        progressEl.style.width = Math.min(100, Math.max(0, (y / h) * 100)) + "%";
      }
      if (backTopBtn) backTopBtn.classList.toggle("visible", y > 400);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    if (backTopBtn) {
      backTopBtn.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    // 2. Dark Mode Toggle
    const themeBtn = document.getElementById("theme-toggle");
    const sunSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
    const moonSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    function syncTheme() {
      if (!themeBtn) return;
      const dark = root.getAttribute("data-theme") === "dark";
      themeBtn.innerHTML = dark ? sunSvg : moonSvg;
      themeBtn.title = dark ? "الوضع النهاري" : "الوضع الليلي";
      themeBtn.setAttribute("aria-label", themeBtn.title);
    }
    syncTheme();
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        const dark = root.getAttribute("data-theme") === "dark";
        if (dark) {
          root.removeAttribute("data-theme");
          localStorage.setItem("net-sum-theme", "light");
        } else {
          root.setAttribute("data-theme", "dark");
          localStorage.setItem("net-sum-theme", "dark");
        }
        syncTheme();
      });
    }

    // 3. Segmented Study Mode
    const modeBtns = document.querySelectorAll(".mode-opt[data-mode]");
    function syncMode() {
      const cur = root.getAttribute("data-study-mode") === "en-only" ? "en-only" : "bilingual";
      modeBtns.forEach(function (b) {
        const active = b.dataset.mode === cur;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
    }
    syncMode();
    modeBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.dataset.mode === "en-only") {
          root.setAttribute("data-study-mode", "en-only");
          localStorage.setItem("net-sum-mode", "en-only");
        } else {
          root.removeAttribute("data-study-mode");
          localStorage.setItem("net-sum-mode", "bilingual");
        }
        syncMode();
      });
    });

    // 4. Print
    const printBtn = document.getElementById("print-btn");
    if (printBtn) printBtn.addEventListener("click", function () { window.print(); });

    // 5. Mobile Drawer + Quick Rail Shortcuts (Lab / Zatoona / Q&A)
    const menuBtn = document.getElementById("menu-toggle");
    const sidebar = document.getElementById("sidebar");
    const backdrop = document.getElementById("sidebar-backdrop");
    function closeDrawer() {
      if (sidebar) sidebar.classList.remove("open");
      if (backdrop) backdrop.classList.remove("open");
    }
    if (menuBtn && sidebar) {
      menuBtn.addEventListener("click", function () {
        sidebar.classList.toggle("open");
        if (backdrop) backdrop.classList.toggle("open");
      });
    }
    if (backdrop) backdrop.addEventListener("click", closeDrawer);

    // Inject clean 3-chip quick jump bar above TOC if on a lecture page
    if (sidebar && !sidebar.querySelector(".rail-shortcuts")) {
      const hasLab = document.getElementById("s-lab");
      const hasZat = document.getElementById("s-zatoona");
      const hasQa  = document.getElementById("s-qa");
      if (hasLab || hasZat || hasQa) {
        const bar = document.createElement("div");
        bar.className = "rail-shortcuts";
        bar.innerHTML =
          (hasLab ? '<a class="rail-chip" href="#s-lab">المعمل</a>' : '') +
          (hasZat ? '<a class="rail-chip" href="#s-zatoona">الزتونة</a>' : '') +
          (hasQa  ? '<a class="rail-chip" href="#s-qa">الأسئلة</a>' : '');
        const scrollBox = sidebar.querySelector(".sidebar-scroll");
        if (scrollBox) sidebar.insertBefore(bar, scrollBox);
      }
    }

    if (sidebar) {
      sidebar.querySelectorAll("a").forEach(function (a) {
        a.addEventListener("click", closeDrawer);
      });
    }

    // 6. Instant TOC Search (searches section text + Deep Dive templates)
    const searchInput = document.getElementById("toc-search");
    if (searchInput && sidebar) {
      const items = Array.from(sidebar.querySelectorAll(".toc-list[data-filterable] li"));
      searchInput.addEventListener("input", function () {
        const q = searchInput.value.trim().toLowerCase();
        items.forEach(function (li) {
          const link = li.querySelector("a");
          if (!q) {
            li.classList.remove("hidden-by-search");
            return;
          }
          let hay = (link ? link.textContent : "").toLowerCase();
          const href = link ? link.getAttribute("href") : "";
          if (href && href.startsWith("#")) {
            const sec = document.querySelector(href);
            if (sec) {
              hay += " " + sec.textContent.toLowerCase();
              const tpl = sec.querySelector("template.deep-tpl");
              if (tpl) hay += " " + tpl.innerHTML.toLowerCase();
            }
          }
          li.classList.toggle("hidden-by-search", !hay.includes(q));
        });
      });
    }

    // 7. Scroll-Spy
    const spyLinks = Array.from(document.querySelectorAll(".toc-list a[href^='#']"));
    const sections = spyLinks.map(function (a) { return document.querySelector(a.getAttribute("href")); }).filter(Boolean);
    if ("IntersectionObserver" in window && sections.length) {
      const obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            const id = "#" + e.target.id;
            spyLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === id); });
          }
        });
      }, { rootMargin: "-16% 0px -72% 0px", threshold: 0 });
      sections.forEach(function (s) { obs.observe(s); });
    }

    // 8. FLOATING ACADEMIC DEEP DIVE MODAL (<dialog>)
    const deepTriggers = Array.from(document.querySelectorAll(".deep-btn[data-deep]"));
    if (deepTriggers.length > 0) {
      const modal = document.createElement("dialog");
      modal.className = "deep-modal";
      modal.innerHTML =
        '<div class="deep-window">' +
          '<div class="deep-win-head">' +
            '<div>' +
              '<span class="deep-win-badge">Academic Deep Dive · First Principles</span>' +
              '<h3 class="deep-win-title"></h3>' +
            '</div>' +
            '<button type="button" class="deep-win-close" aria-label="إغلاق">✕</button>' +
          '</div>' +
          '<div class="deep-win-body"></div>' +
          '<div class="deep-win-foot">' +
            '<button type="button" class="deep-nav-btn" id="deep-prev">→ الشرح السابق</button>' +
            '<span class="deep-counter"></span>' +
            '<button type="button" class="deep-nav-btn" id="deep-next">الشرح التالي ←</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);

      const titleEl = modal.querySelector(".deep-win-title");
      const bodyEl = modal.querySelector(".deep-win-body");
      const counterEl = modal.querySelector(".deep-counter");
      const prevBtn = modal.querySelector("#deep-prev");
      const nextBtn = modal.querySelector("#deep-next");
      const closeBtn = modal.querySelector(".deep-win-close");
      let currentIdx = 0;

      function openDeepAt(idx) {
        currentIdx = idx;
        const btn = deepTriggers[idx];
        const tpl = document.getElementById(btn.dataset.deep);
        if (!tpl) return;
        titleEl.textContent = btn.dataset.title || "الشرح الأكاديمي التفصيلي";
        bodyEl.innerHTML = "";
        bodyEl.appendChild(tpl.content.cloneNode(true));
        bodyEl.scrollTop = 0;
        counterEl.textContent = (idx + 1) + " / " + deepTriggers.length;
        prevBtn.disabled = idx === 0;
        nextBtn.disabled = idx === deepTriggers.length - 1;
        if (!modal.open) {
          if (typeof modal.showModal === "function") modal.showModal();
          else modal.setAttribute("open", "");
        }
      }

      deepTriggers.forEach(function (btn, idx) {
        btn.addEventListener("click", function () { openDeepAt(idx); });
      });
      prevBtn.addEventListener("click", function () { if (currentIdx > 0) openDeepAt(currentIdx - 1); });
      nextBtn.addEventListener("click", function () { if (currentIdx < deepTriggers.length - 1) openDeepAt(currentIdx + 1); });
      closeBtn.addEventListener("click", function () { modal.close(); });
      modal.addEventListener("click", function (e) { if (e.target === modal) modal.close(); });
    }

    // 9. Image Lightbox (<dialog>)
    const zoomFrames = document.querySelectorAll("figure .diagram-frame");
    if (zoomFrames.length > 0) {
      const dlg = document.createElement("dialog");
      dlg.className = "lightbox-dialog";
      dlg.innerHTML =
        '<div class="lightbox-shell">' +
          '<button type="button" class="lightbox-close" aria-label="إغلاق">✕</button>' +
          '<img src="" alt="">' +
          '<div class="lightbox-caption"></div>' +
        '</div>';
      document.body.appendChild(dlg);
      const lbImg = dlg.querySelector("img");
      const lbCap = dlg.querySelector(".lightbox-caption");

      zoomFrames.forEach(function (frame) {
        frame.addEventListener("click", function () {
          const img = frame.querySelector("img");
          if (!img) return;
          lbImg.src = img.src;
          lbImg.alt = img.alt;
          const cap = frame.closest("figure").querySelector("figcaption");
          lbCap.textContent = cap ? cap.textContent : img.alt;
          if (typeof dlg.showModal === "function") dlg.showModal();
          else dlg.setAttribute("open", "");
        });
      });
      dlg.querySelector(".lightbox-close").addEventListener("click", function () { dlg.close(); });
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    }

    // 10. Interactive MCQ Self-Test
    const mcqCards = Array.from(document.querySelectorAll(".mcq-card[data-answer]"));
    mcqCards.forEach(function (card) {
      const right = card.dataset.answer;
      const opts = Array.from(card.querySelectorAll(".mcq-opt"));
      const det = card.querySelector("details");
      opts.forEach(function (btn) {
        btn.addEventListener("click", function () {
          opts.forEach(function (o) { o.classList.remove("is-correct", "is-wrong"); });
          const chosen = btn.dataset.opt;
          if (chosen === right) {
            btn.classList.add("is-correct");
          } else {
            btn.classList.add("is-wrong");
            const rightBtn = opts.find(function (o) { return o.dataset.opt === right; });
            if (rightBtn) rightBtn.classList.add("is-correct");
          }
          if (det) det.open = true;
        });
      });
    });

    // 11. Expand / Collapse All Q&A Answers
    const toggleQaBtn = document.getElementById("toggle-all-qa");
    if (toggleQaBtn) {
      toggleQaBtn.addEventListener("click", function () {
        const all = document.querySelectorAll(".qa-item details, .mcq-card details");
        const anyClosed = Array.from(all).some(function (d) { return !d.open; });
        all.forEach(function (d) { d.open = anyClosed; });
        toggleQaBtn.textContent = anyClosed ? "إخفاء كل الإجابات" : "إظهار كل الإجابات";
      });
    }

    // 12. Print auto-open answers
    window.addEventListener("beforeprint", function () {
      document.querySelectorAll(".qa-item details, .mcq-card details").forEach(function (d) {
        if (!d.open) { d.dataset.wasClosed = "1"; d.open = true; }
      });
    });
    window.addEventListener("afterprint", function () {
      document.querySelectorAll("details[data-was-closed='1']").forEach(function (d) {
        d.open = false;
        delete d.dataset.wasClosed;
      });
    });
  });
})();
