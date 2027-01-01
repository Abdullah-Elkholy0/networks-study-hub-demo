/* ==========================================================================
   Networks Study Hub — Interactive Simulation Lab Workbench Engine (v2)
   100% Offline | Factually Audited | Focus Fullscreen Mode | Keyboard Nav
   - Lab 1 (#lab-lec1): Hub vs Switch vs Router | Topologies & Link Failure | Firewalls
   - Lab 2 (#lab-lec2): End-to-End Encapsulation, Routing & Flow Control (HTTPS/TCP 443 vs VoIP/UDP 5004)
   - Lab 3 (#lab-lec3): DNS+HTTP | Email (SMTP/POP3/IMAP) | DHCP DORA (True Broadcasts) | FTP (21/20)
   ========================================================================== */
(function () {
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* Shared Focus-Mode Backdrop Manager */
  let activeExpandedLab = null;
  let backdropEl = null;

  function setExpanded(shell, expand, btn) {
    if (expand) {
      if (activeExpandedLab && activeExpandedLab !== shell) {
        activeExpandedLab.classList.remove("is-expanded");
      }
      if (!backdropEl) {
        backdropEl = document.createElement("div");
        backdropEl.className = "lab-backdrop";
        backdropEl.addEventListener("click", function () {
          if (activeExpandedLab) {
            const b = activeExpandedLab.querySelector("[data-act='expand']");
            setExpanded(activeExpandedLab, false, b);
          }
        });
        document.body.appendChild(backdropEl);
      }
      backdropEl.style.display = "block";
      shell.classList.add("is-expanded");
      document.body.classList.add("lab-focus-open");
      activeExpandedLab = shell;
      if (btn) btn.textContent = "✕ إغلاق التكبير";
    } else {
      shell.classList.remove("is-expanded");
      document.body.classList.remove("lab-focus-open");
      if (backdropEl) backdropEl.style.display = "none";
      if (activeExpandedLab === shell) activeExpandedLab = null;
      if (btn) btn.textContent = "⛶ تكبير المعمل";
    }
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && activeExpandedLab) {
      const b = activeExpandedLab.querySelector("[data-act='expand']");
      setExpanded(activeExpandedLab, false, b);
    }
  });

  /* Generic Workbench Renderer */
  function mountWorkbench(mount, config) {
    let scenarioKey = config.scenarios[0].key;
    let stepIdx = 0;
    let timer = null;

    function currentScenario() {
      return config.scenarios.find(function (s) { return s.key === scenarioKey; }) || config.scenarios[0];
    }

    function stopPlay() {
      if (timer) { clearInterval(timer); timer = null; }
      const pBtn = mount.querySelector("[data-act='play']");
      if (pBtn) pBtn.textContent = "▶ تشغيل";
    }

    function render() {
      const sc = currentScenario();
      const steps = sc.steps;
      if (stepIdx >= steps.length) stepIdx = steps.length - 1;
      const st = steps[stepIdx];
      const pct = steps.length > 1 ? Math.round((stepIdx / (steps.length - 1)) * 100) : 100;

      const tabsHtml = config.scenarios.map(function (s) {
        return '<button type="button" class="lab-tab' + (s.key === scenarioKey ? " active" : "") + '" data-sc="' + esc(s.key) + '">' + esc(s.label) + '</button>';
      }).join("");

      const dotsHtml = steps.map(function (s, i) {
        const cls = i === stepIdx ? "current" : (i < stepIdx ? "done" : "");
        return '<button type="button" class="lab-step-dot ' + cls + '" data-i="' + i + '">' + (i + 1) + '. ' + esc(s.tag) + '</button>';
      }).join("");

      const pduHtml = (st.pdu || []).map(function (seg) {
        return '<div class="pdu-seg ' + seg.cls + (seg.isNew ? " is-new" : "") + '">' +
          esc(seg.t) + '<small>' + esc(seg.sub) + '</small></div>';
      }).join("");

      const kvHtml = (st.kv || []).map(function (item) {
        return '<div class="lab-kv' + (item.hl ? " is-highlight" : "") + '">' +
          '<span class="lab-kv-k">' + esc(item.k) + '</span>' +
          '<span class="lab-kv-v">' + esc(item.v) + '</span>' +
        '</div>';
      }).join("");

      const isExp = mount.querySelector(".lab-shell") && mount.querySelector(".lab-shell").classList.contains("is-expanded");

      mount.innerHTML =
        '<div class="lab-shell' + (isExp ? " is-expanded" : "") + '" tabindex="0">' +
          '<div class="lab-header">' +
            '<div class="lab-tabs" role="tablist">' + tabsHtml + '</div>' +
            '<div class="lab-controls">' +
              '<button type="button" class="lab-btn" data-act="prev"' + (stepIdx === 0 ? " disabled" : "") + '>السابق</button>' +
              '<button type="button" class="lab-btn primary" data-act="play">' + (timer ? "⏸ إيقاف" : "▶ تشغيل") + '</button>' +
              '<button type="button" class="lab-btn" data-act="next"' + (stepIdx === steps.length - 1 ? " disabled" : "") + '>التالي</button>' +
              '<button type="button" class="lab-btn" data-act="reset" title="إعادة من البداية">↺</button>' +
              '<button type="button" class="lab-btn" data-act="expand">' + (isExp ? "✕ إغلاق التكبير" : "⛶ تكبير المعمل") + '</button>' +
            '</div>' +
          '</div>' +

          '<div class="lab-timeline-wrap">' +
            '<div class="lab-progress-meta">' +
              '<span>الخطوة <strong>' + (stepIdx + 1) + '</strong> من ' + steps.length + '</span>' +
              '<span class="lab-step-title-live">' + esc(st.title) + '</span>' +
            '</div>' +
            '<div class="lab-progress-track"><div class="lab-progress-fill" style="width:' + pct + '%"></div></div>' +
            '<div class="lab-steps-rail">' + dotsHtml + '</div>' +
          '</div>' +

          '<div class="lab-body">' +
            '<div class="lab-visual-col">' +
              '<div class="lab-stage">' + sc.draw(st, stepIdx) + '</div>' +
              (pduHtml ? (
                '<div class="pdu-bar-wrap">' +
                  '<div class="pdu-bar-label"><span>' + esc(st.pduTitle || "Live Data / Frame State") + '</span><span>' + esc(st.pduBadge || "") + '</span></div>' +
                  '<div class="pdu-blocks">' + pduHtml + '</div>' +
                '</div>'
              ) : '') +
            '</div>' +
            '<div class="lab-inspector-grid">' +
              '<div class="lab-panel">' +
                '<div class="lab-panel-title">Live Protocol &amp; Network State</div>' +
                '<div class="lab-kv-grid">' + kvHtml + '</div>' +
              '</div>' +
              '<div class="lab-panel">' +
                '<div class="lab-panel-title">Step Explanation</div>' +
                '<p class="lab-explain-en">' + esc(st.en) + '</p>' +
                '<p class="lab-explain-ar">' + esc(st.ar) + '</p>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="lab-kbd-hint">' +
            '<span>استخدم أسهم الكيبورد <code>←</code> / <code>→</code> للتنقل، و <code>Space</code> للتشغيل التلقائي</span>' +
            '<span>' + esc(sc.footerNote || "Offline Interactive Simulator") + '</span>' +
          '</div>' +
        '</div>';

      const shell = mount.querySelector(".lab-shell");
      if (isExp) activeExpandedLab = shell;

      // Scroll active step pill into view gently inside the horizontal rail
      const curDot = mount.querySelector(".lab-step-dot.current");
      if (curDot && curDot.parentElement) {
        const rail = curDot.parentElement;
        rail.scrollLeft = Math.max(0, curDot.offsetLeft - rail.clientWidth / 2 + curDot.clientWidth / 2);
      }

      // Bind scenario tabs
      mount.querySelectorAll("[data-sc]").forEach(function (b) {
        b.addEventListener("click", function () {
          stopPlay();
          scenarioKey = b.dataset.sc;
          stepIdx = 0;
          render();
        });
      });

      // Bind step dots
      mount.querySelectorAll("[data-i]").forEach(function (b) {
        b.addEventListener("click", function () {
          stopPlay();
          stepIdx = parseInt(b.dataset.i, 10);
          render();
        });
      });

      // Bind controls
      mount.querySelector("[data-act='prev']").addEventListener("click", function () {
        stopPlay();
        if (stepIdx > 0) { stepIdx--; render(); }
      });
      mount.querySelector("[data-act='next']").addEventListener("click", function () {
        stopPlay();
        if (stepIdx < steps.length - 1) { stepIdx++; render(); }
      });
      mount.querySelector("[data-act='reset']").addEventListener("click", function () {
        stopPlay();
        stepIdx = 0;
        render();
      });
      mount.querySelector("[data-act='expand']").addEventListener("click", function (e) {
        const nowExp = !shell.classList.contains("is-expanded");
        setExpanded(shell, nowExp, e.currentTarget);
      });
      mount.querySelector("[data-act='play']").addEventListener("click", function () {
        if (timer) { stopPlay(); return; }
        if (stepIdx >= steps.length - 1) stepIdx = 0;
        render();
        timer = setInterval(function () {
          if (stepIdx < currentScenario().steps.length - 1) {
            stepIdx++;
            render();
          } else {
            stopPlay();
          }
        }, 2300);
        const pb = mount.querySelector("[data-act='play']");
        if (pb) pb.textContent = "⏸ إيقاف";
      });

      // Keyboard navigation when workbench is focused
      shell.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") {
          e.preventDefault(); stopPlay();
          if (stepIdx < currentScenario().steps.length - 1) { stepIdx++; render(); }
        } else if (e.key === "ArrowLeft") {
          e.preventDefault(); stopPlay();
          if (stepIdx > 0) { stepIdx--; render(); }
        } else if (e.key === " ") {
          e.preventDefault();
          const pb = mount.querySelector("[data-act='play']");
          if (pb) pb.click();
        }
      });
    }

    render();
  }

  /* ========================================================================
     LAB 1: LECTURE 1 — HUB/SWITCH/ROUTER, TOPOLOGIES & FAULT TEST, FIREWALLS
     ======================================================================== */
  function initLab1(mount) {
    function drawDeviceSvg(st) {
      const mode = st.mode; // hub_flood, hub_col, sw_uni, sw_bcast, rtr_route, rtr_block
      const isHub = mode.startsWith("hub");
      const isSw = mode.startsWith("sw");
      const isRtr = mode.startsWith("rtr");

      const devTitle = isHub ? "HUB (Layer 1)" : (isSw ? "SWITCH (Layer 2)" : "ROUTER (Layer 3)");
      const devSub = isHub ? "Repeats bits · Half-Duplex" : (isSw ? "MAC Table · Full-Duplex" : "IP Routing Table · Breaks Bcast");
      const devFill = isHub ? "#fef3c7" : (isSw ? "#e0f2fe" : "#dcfce7");
      const devStroke = isHub ? "#d97706" : (isSw ? "#0284c7" : "#15803D");

      function flowPath(d, color, label, lx, ly) {
        return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="3" stroke-dasharray="7 5" class="svg-flow-anim" marker-end="url(#l1a)"/>' +
          (label ? '<rect x="' + (lx - 58) + '" y="' + (ly - 11) + '" width="116" height="19" rx="5" fill="' + color + '"/><text x="' + lx + '" y="' + (ly + 2) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff">' + esc(label) + '</text>' : '');
      }

      let overlays = "";
      if (mode === "hub_flood") {
        overlays =
          flowPath("M 155 110 L 315 110", "#d97706", "Frame A → B", 235, 93) +
          flowPath("M 465 86 L 595 54", "#0353A4", "Delivered to B", 532, 48) +
          flowPath("M 465 134 L 595 166", "#B91C1C", "Flooded to C!", 532, 178);
      } else if (mode === "hub_col") {
        overlays =
          flowPath("M 155 110 L 315 110", "#B91C1C", "A sends bits", 235, 93) +
          flowPath("M 595 166 L 465 134", "#B91C1C", "C sends at same time!", 532, 178) +
          '<circle cx="390" cy="110" r="24" fill="#fee2e2" stroke="#B91C1C" stroke-width="2.5"/>' +
          '<text x="390" y="114" text-anchor="middle" font-size="11" font-weight="800" fill="#b91c1c">COLLISION!</text>';
      } else if (mode === "sw_uni") {
        overlays =
          flowPath("M 155 110 L 315 110", "#0284c7", "Dst MAC: 0B", 235, 93) +
          flowPath("M 465 86 L 595 54", "#15803D", "Port 2 ONLY ✓", 532, 48) +
          '<text x="545" y="168" text-anchor="middle" font-size="10" font-weight="700" fill="#64748b">Port 3 stays silent (isolated)</text>';
      } else if (mode === "sw_bcast") {
        overlays =
          flowPath("M 155 110 L 315 110", "#7c3aed", "Dst: FF:FF:FF:FF", 235, 93) +
          flowPath("M 465 86 L 595 54", "#7c3aed", "Broadcast → B", 532, 48) +
          flowPath("M 465 134 L 595 166", "#7c3aed", "Broadcast → C", 532, 178);
      } else if (mode === "rtr_route") {
        overlays =
          flowPath("M 155 110 L 315 110", "#15803D", "Dst IP: 10.0.0.50", 235, 93) +
          flowPath("M 465 110 L 595 110", "#0353A4", "Routed to LAN 2 ✓", 530, 93);
      } else if (mode === "rtr_block") {
        overlays =
          flowPath("M 155 110 L 315 110", "#7c3aed", "LAN 1 Broadcast", 235, 93) +
          '<rect x="468" y="96" width="120" height="28" rx="6" fill="#fee2e2" stroke="#B91C1C" stroke-width="1.5"/>' +
          '<text x="528" y="114" text-anchor="middle" font-size="10" font-weight="800" fill="#b91c1c">✕ BLOCKED AT R1</text>';
      }

      const rightNodes = isRtr ? (
        '<rect x="600" y="76" width="150" height="68" rx="10" fill="#f0fdf4" stroke="#15803D" stroke-width="1.8"/>' +
        '<text x="675" y="102" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">LAN 2 Server</text>' +
        '<text x="675" y="119" text-anchor="middle" font-size="10" fill="#475569">IP: 10.0.0.50</text>' +
        '<text x="675" y="133" text-anchor="middle" font-size="9" fill="#15803D">Separate Broadcast Domain</text>'
      ) : (
        '<rect x="600" y="22" width="150" height="64" rx="10" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>' +
        '<text x="675" y="46" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">Host B (Port 2)</text>' +
        '<text x="675" y="63" text-anchor="middle" font-size="9.5" fill="#475569">MAC: ...00:00:0B</text>' +
        '<text x="675" y="77" text-anchor="middle" font-size="9" fill="#64748b">192.168.1.20</text>' +
        '<rect x="600" y="134" width="150" height="64" rx="10" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>' +
        '<text x="675" y="158" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">Host C (Port 3)</text>' +
        '<text x="675" y="175" text-anchor="middle" font-size="9.5" fill="#475569">MAC: ...00:00:0C</text>' +
        '<text x="675" y="189" text-anchor="middle" font-size="9" fill="#64748b">192.168.1.30</text>'
      );

      return '<svg viewBox="0 0 770 220" role="img" aria-label="Hub Switch Router Simulator">' +
        '<defs><marker id="l1a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#0353A4"/></marker></defs>' +
        '<line x1="150" y1="110" x2="320" y2="110" stroke="#cbd5e1" stroke-width="2.5"/>' +
        (isRtr
          ? '<line x1="460" y1="110" x2="600" y2="110" stroke="#cbd5e1" stroke-width="2.5"/>'
          : '<line x1="460" y1="88" x2="600" y2="54" stroke="#cbd5e1" stroke-width="2.5"/><line x1="460" y1="132" x2="600" y2="166" stroke="#cbd5e1" stroke-width="2.5"/>') +
        '<rect x="18" y="76" width="136" height="68" rx="10" fill="#EDF4FC" stroke="#0353A4" stroke-width="2"/>' +
        '<text x="86" y="102" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">Host A (Port 1)</text>' +
        '<text x="86" y="119" text-anchor="middle" font-size="9.5" fill="#475569">192.168.1.10</text>' +
        '<text x="86" y="133" text-anchor="middle" font-size="9" fill="#0353A4">MAC: ...00:00:0A</text>' +
        '<rect x="320" y="72" width="144" height="76" rx="12" fill="' + devFill + '" stroke="' + devStroke + '" stroke-width="2.2" class="svg-node-active"/>' +
        '<text x="392" y="104" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">' + devTitle + '</text>' +
        '<text x="392" y="123" text-anchor="middle" font-size="9.2" fill="#334155">' + devSub + '</text>' +
        rightNodes + overlays +
      '</svg>';
    }

    function drawTopoSvg(st) {
      const t = st.topo;
      if (t === "bus") {
        return '<svg viewBox="0 0 770 210" role="img" aria-label="Bus Topology Break">' +
          '<rect x="60" y="136" width="24" height="16" rx="3" fill="#475569"/><text x="72" y="166" text-anchor="middle" font-size="9" fill="#475569">Term</text>' +
          '<rect x="686" y="136" width="24" height="16" rx="3" fill="#475569"/><text x="698" y="166" text-anchor="middle" font-size="9" fill="#475569">Term</text>' +
          '<line x1="84" y1="144" x2="365" y2="144" stroke="#B91C1C" stroke-width="4"/>' +
          '<line x1="405" y1="144" x2="686" y2="144" stroke="#B91C1C" stroke-width="4"/>' +
          '<text x="385" y="150" text-anchor="middle" font-size="18" font-weight="900" fill="#B91C1C">✕</text>' +
          '<rect x="315" y="164" width="140" height="22" rx="6" fill="#fee2e2" stroke="#B91C1C"/><text x="385" y="179" text-anchor="middle" font-size="10" font-weight="800" fill="#b91c1c">Backbone Cut = ALL DOWN</text>' +
          [165, 310, 460, 605].map(function (x, i) {
            return '<line x1="' + x + '" y1="92" x2="' + x + '" y2="144" stroke="#94a3b8" stroke-width="2.2"/>' +
              '<rect x="' + (x - 42) + '" y="44" width="84" height="48" rx="8" fill="#fef2f2" stroke="#B91C1C" stroke-width="1.6"/>' +
              '<text x="' + x + '" y="66" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">PC ' + (i + 1) + '</text>' +
              '<text x="' + x + '" y="82" text-anchor="middle" font-size="9.5" fill="#B91C1C">Offline</text>';
          }).join("") +
        '</svg>';
      }
      if (t === "ring") {
        const pts = [[385, 36], [565, 105], [385, 174], [205, 105]];
        return '<svg viewBox="0 0 770 210" role="img" aria-label="Ring Topology Break">' +
          '<path d="M 385 36 L 565 105 L 385 174 L 205 105" fill="none" stroke="#94a3b8" stroke-width="2.6"/>' +
          '<line x1="205" y1="105" x2="385" y2="36" stroke="#B91C1C" stroke-width="3" stroke-dasharray="6 5"/>' +
          '<text x="292" y="66" text-anchor="middle" font-size="18" font-weight="900" fill="#B91C1C">✕</text>' +
          '<rect x="305" y="92" width="160" height="26" rx="6" fill="#fee2e2" stroke="#B91C1C"/><text x="385" y="109" text-anchor="middle" font-size="10" font-weight="800" fill="#b91c1c">Ring Broken = Loop Stops</text>' +
          pts.map(function (p, i) {
            return '<rect x="' + (p[0] - 42) + '" y="' + (p[1] - 20) + '" width="84" height="40" rx="8" fill="#fef2f2" stroke="#B91C1C" stroke-width="1.6"/>' +
              '<text x="' + p[0] + '" y="' + (p[1] + 4) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">Node ' + (i + 1) + '</text>';
          }).join("") +
        '</svg>';
      }
      if (t === "star_pc" || t === "star_hub") {
        const hubFail = t === "star_hub";
        const nodes = [[140, 52, "PC 1", !hubFail], [630, 52, "PC 2", false], [140, 162, "PC 3", !hubFail], [630, 162, "PC 4", !hubFail]];
        return '<svg viewBox="0 0 770 210" role="img" aria-label="Star Topology Test">' +
          nodes.map(function (n) {
            const ok = n[3];
            return '<line x1="385" y1="105" x2="' + n[0] + '" y2="' + n[1] + '" stroke="' + (ok ? "#0353A4" : "#B91C1C") + '" stroke-width="' + (ok ? "2.6" : "2.6") + '"' + (ok ? "" : ' stroke-dasharray="6 5"') + '/>' +
              (!ok && !hubFail ? '<text x="510" y="76" text-anchor="middle" font-size="17" font-weight="900" fill="#B91C1C">✕</text>' : '') +
              '<rect x="' + (n[0] - 48) + '" y="' + (n[1] - 24) + '" width="96" height="48" rx="9" fill="' + (ok ? "#EDF4FC" : "#fef2f2") + '" stroke="' + (ok ? "#0353A4" : "#B91C1C") + '" stroke-width="1.8"/>' +
              '<text x="' + n[0] + '" y="' + (n[1] - 2) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">' + n[2] + '</text>' +
              '<text x="' + n[0] + '" y="' + (n[1] + 14) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + (ok ? "#15803D" : "#B91C1C") + '">' + (ok ? "Online ✓" : "Down ✕") + '</text>';
          }).join("") +
          '<rect x="320" y="76" width="130" height="58" rx="11" fill="' + (hubFail ? "#fee2e2" : "#e0f2fe") + '" stroke="' + (hubFail ? "#B91C1C" : "#0284c7") + '" stroke-width="2.2"/>' +
          '<text x="385" y="102" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0f172a">Central Switch</text>' +
          '<text x="385" y="120" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + (hubFail ? "#b91c1c" : "#0284c7") + '">' + (hubFail ? "FAILED (SPOF!)" : "Active ✓") + '</text>' +
        '</svg>';
      }
      // Full Mesh (5 nodes = 10 links)
      const mPts = [[385, 32], [545, 76], [490, 174], [280, 174], [225, 76]];
      let edges = "";
      for (let i = 0; i < mPts.length; i++) {
        for (let j = i + 1; j < mPts.length; j++) {
          const cut = (i === 0 && j === 1) || (i === 1 && j === 2);
          const reroute = (i === 0 && j === 4) || (i === 4 && j === 2) || (i === 2 && j === 3);
          edges += '<line x1="' + mPts[i][0] + '" y1="' + mPts[i][1] + '" x2="' + mPts[j][0] + '" y2="' + mPts[j][1] + '" stroke="' + (cut ? "#B91C1C" : (reroute ? "#0353A4" : "#cbd5e1")) + '" stroke-width="' + (reroute ? "3" : (cut ? "2.4" : "1.6")) + '"' + (cut ? ' stroke-dasharray="5 5"' : (reroute ? ' stroke-dasharray="7 4" class="svg-flow-anim"' : "")) + '/>';
        }
      }
      return '<svg viewBox="0 0 770 210" role="img" aria-label="Full Mesh Rerouting">' +
        edges +
        '<text x="468" y="48" font-size="15" font-weight="900" fill="#B91C1C">✕</text>' +
        '<text x="526" y="130" font-size="15" font-weight="900" fill="#B91C1C">✕</text>' +
        mPts.map(function (p, i) {
          return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="22" fill="#EDF4FC" stroke="#0353A4" stroke-width="2"/>' +
            '<text x="' + p[0] + '" y="' + (p[1] + 4) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0f172a">N' + (i + 1) + '</text>';
        }).join("") +
        '<rect x="575" y="142" width="175" height="44" rx="8" fill="#ecfdf5" stroke="#15803D"/>' +
        '<text x="662" y="161" text-anchor="middle" font-size="10" font-weight="800" fill="#15803D">5 Nodes = 5×4/2 = 10 Links</text>' +
        '<text x="662" y="177" text-anchor="middle" font-size="9.2" fill="#334155">2 links cut → Auto-rerouted ✓</text>' +
      '</svg>';
    }

    function drawFwSvg(st) {
      const fwName = st.fwName;
      const fwSub = st.fwSub;
      const blocked = st.blocked;
      return '<svg viewBox="0 0 770 200" role="img" aria-label="Firewall Inspection Pipeline">' +
        '<defs><marker id="fwa" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#0353A4"/></marker></defs>' +
        '<rect x="20" y="64" width="150" height="72" rx="10" fill="' + (blocked ? "#fef2f2" : "#EDF4FC") + '" stroke="' + (blocked ? "#B91C1C" : "#0353A4") + '" stroke-width="2"/>' +
        '<text x="95" y="94" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">' + esc(st.srcLabel) + '</text>' +
        '<text x="95" y="114" text-anchor="middle" font-size="9.5" fill="#475569">' + esc(st.srcSub) + '</text>' +
        '<rect x="300" y="48" width="170" height="104" rx="12" fill="#fff7ed" stroke="#ea580c" stroke-width="2.3" class="svg-node-active"/>' +
        '<text x="385" y="84" text-anchor="middle" font-size="12" font-weight="800" fill="#9a3412">' + esc(fwName) + '</text>' +
        '<text x="385" y="104" text-anchor="middle" font-size="9.5" fill="#475569">' + esc(fwSub) + '</text>' +
        '<rect x="318" y="118" width="134" height="22" rx="5" fill="' + (blocked ? "#fee2e2" : "#dcfce7") + '"/>' +
        '<text x="385" y="133" text-anchor="middle" font-size="9.5" font-weight="800" fill="' + (blocked ? "#b91c1c" : "#15803d") + '">' + esc(st.verdict) + '</text>' +
        '<rect x="595" y="64" width="155" height="72" rx="10" fill="#f8fafc" stroke="#64748b" stroke-width="1.8"/>' +
        '<text x="672" y="94" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">' + esc(st.dstLabel) + '</text>' +
        '<text x="672" y="114" text-anchor="middle" font-size="9.5" fill="#475569">' + esc(st.dstSub) + '</text>' +
        '<path d="M 172 100 L 296 100" fill="none" stroke="' + (blocked ? "#B91C1C" : "#0353A4") + '" stroke-width="3" stroke-dasharray="7 5" class="svg-flow-anim" marker-end="url(#fwa)"/>' +
        (blocked
          ? '<line x1="474" y1="100" x2="590" y2="100" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="4 4"/><text x="532" y="92" text-anchor="middle" font-size="10" font-weight="800" fill="#B91C1C">DROPPED ✕</text>'
          : '<path d="M 474 100 L 590 100" fill="none" stroke="#15803D" stroke-width="3" stroke-dasharray="7 5" class="svg-flow-anim" marker-end="url(#fwa)"/><text x="532" y="88" text-anchor="middle" font-size="10" font-weight="800" fill="#15803D">ALLOWED ✓</text>') +
      '</svg>';
    }

    mountWorkbench(mount, {
      scenarios: [
        {
          key: "devices",
          label: "1. Hub vs. Switch vs. Router",
          footerNote: "Lecture 1 · OSI Layers 1, 2 & 3 Devices",
          draw: drawDeviceSvg,
          steps: [
            {
              tag: "Hub Flood", mode: "hub_flood",
              title: "Hub (Layer 1) — Unfiltered Flooding to ALL Ports",
              pduTitle: "Physical Signal Propagation", pduBadge: "OSI Layer 1",
              pdu: [{ t: "Raw Bits", sub: "Repeated to Port 2 & Port 3", cls: "l1", isNew: true }],
              kv: [
                { k: "Device / Layer", v: "Hub · Layer 1", hl: true },
                { k: "Address Read", v: "None (Zero Intelligence)" },
                { k: "Collision Domain", v: "1 (All Ports Shared)", hl: true },
                { k: "Duplex Mode", v: "Half-Duplex Only" }
              ],
              en: "Host A sends data meant only for Host B. Because a Hub operates at Layer 1 and cannot read MAC or IP addresses, it blindly repeats the electrical signal out of EVERY port—so Host C also receives it.",
              ar: "الـ Hub شغال في الطبقة الأولى ومابيفهمش لا MAC ولا IP، فبيبعت الإشارة لكل البورتات؛ يعني Host C بيستلم نسخة من بيانات B بدون داعي (أمان ضعيف وزحمة)."
            },
            {
              tag: "Hub Collision", mode: "hub_col",
              title: "Hub — Shared Collision Domain Causes Signal Collision",
              pduTitle: "Medium State", pduBadge: "Half-Duplex Conflict",
              pdu: [{ t: "COLLISION!", sub: "Host A + Host C signals corrupted", cls: "err", isNew: true }],
              kv: [
                { k: "Transmission", v: "A & C send simultaneously", hl: true },
                { k: "Collision Domain", v: "1 Shared Domain" },
                { k: "Result", v: "Corrupted bits → Retransmit", hl: true },
                { k: "Performance", v: "Low (Obsolete in modern LANs)" }
              ],
              en: "All ports on a Hub share a single Collision Domain and operate in Half-Duplex. When Host A and Host C transmit at the exact same instant, their electrical signals collide and get destroyed.",
              ar: "بما إن كل بورتات الـ Hub في Collision Domain واحد وبيشتغلوا Half-Duplex، لو جهازين بعتوا في نفس اللحظة الإشارات بتتصادم وتبوظ."
            },
            {
              tag: "Switch Unicast", mode: "sw_uni",
              title: "Switch (Layer 2) — Selective Forwarding via MAC Table",
              pduTitle: "Ethernet Layer 2 Frame", pduBadge: "OSI Layer 2",
              pdu: [
                { t: "MAC Header", sub: "Src: ...0A → Dst: ...0B", cls: "l2", isNew: true },
                { t: "Payload", sub: "Sent to Port 2 ONLY", cls: "l7" }
              ],
              kv: [
                { k: "Device / Layer", v: "Switch · Layer 2", hl: true },
                { k: "Address Read", v: "48-bit MAC Address", hl: true },
                { k: "Collision Domain", v: "1 per Port (Isolated!)" },
                { k: "Duplex Mode", v: "Full-Duplex Supported" }
              ],
              en: "A Switch inspects the Destination MAC (...00:00:0B) in its MAC Address Table and forwards the frame ONLY to Port 2 (Host B). Host C stays completely silent—higher security, Full-Duplex, and zero collisions.",
              ar: "السويتش ذكي (L2): بيقرأ الـ MAC Address ويبص في جدول الـ MAC ويوصل الفريم لبورت Host B فقط! كل بورت بقى Collision Domain مستقل وبيدعم Full-Duplex."
            },
            {
              tag: "Switch Broadcast", mode: "sw_bcast",
              title: "Switch — Broadcast Frame Still Floods All Ports in VLAN",
              pduTitle: "Broadcast Frame", pduBadge: "1 Broadcast Domain / VLAN",
              pdu: [
                { t: "MAC Broadcast", sub: "Dst: FF:FF:FF:FF:FF:FF", cls: "l2", isNew: true },
                { t: "ARP / Broadcast", sub: "Flooded to B & C", cls: "l4" }
              ],
              kv: [
                { k: "Broadcast Domain", v: "1 per VLAN (NOT broken)", hl: true },
                { k: "Collision Domain", v: "1 per Port (Broken ✓)" },
                { k: "Behavior", v: "Floods all ports except source" },
                { k: "Use Case", v: "LANs & Offices (Most common)" }
              ],
              en: "Exam favorite: A Switch breaks Collision Domains (one per port), but it does NOT break Broadcast Domains by default—a broadcast frame (FF:FF:FF:FF:FF:FF) is still flooded to every port in the same VLAN.",
              ar: "معلومة امتحان ذهبية: السويتش بيكسر الـ Collision Domain (كل بورت لوحده)، لكنه ما بيكسرش الـ Broadcast Domain (البرودكاست بيوصل لكل الأجهزة في نفس الـ VLAN)."
            },
            {
              tag: "Router Route", mode: "rtr_route",
              title: "Router (Layer 3) — Best-Path Routing Between Different Networks",
              pduTitle: "IP Layer 3 Packet", pduBadge: "OSI Layer 3",
              pdu: [
                { t: "IP Header", sub: "192.168.1.10 → 10.0.0.50", cls: "l3", isNew: true },
                { t: "Payload", sub: "Forwarded LAN 1 → LAN 2", cls: "l7" }
              ],
              kv: [
                { k: "Device / Layer", v: "Router · Layer 3", hl: true },
                { k: "Address Read", v: "IP Address (Routing Table)", hl: true },
                { k: "Scope", v: "Connects LAN ↔ LAN / WAN" },
                { k: "Duplex Mode", v: "Full-Duplex" }
              ],
              en: "When Host A (192.168.1.10) communicates with a remote server (10.0.0.50) in another network, the Router inspects the Layer 3 IP address, consults its Routing Table, and forwards the packet to LAN 2.",
              ar: "لما الوجهة تكون في شبكة مختلفة (IP مختلف)، السويتش ما يقدرش لوحده — الراوتر (L3) يقرأ الـ IP ويختار أفضل مسار ويوجه الباكت للشبكة التانية."
            },
            {
              tag: "Router Blocks Bcast", mode: "rtr_block",
              title: "Router — Separates Broadcast Domains (Blocks LAN Broadcasts)",
              pduTitle: "Broadcast Containment", pduBadge: "Network Boundary",
              pdu: [{ t: "LAN 1 Broadcast", sub: "Stopped at Router Interface", cls: "err", isNew: true }],
              kv: [
                { k: "Broadcast Domain", v: "Separates Domains (1/Intf)", hl: true },
                { k: "Collision Domain", v: "1 per Interface" },
                { k: "Benefit", v: "Stops broadcast storms" },
                { k: "Use Case", v: "Internet & Multi-Network WAN" }
              ],
              en: "Routers NEVER forward local Layer 2 broadcasts across interfaces by default. Therefore, every Router interface defines a separate Broadcast Domain—preventing broadcast storms from flooding the Internet.",
              ar: "الراوتر بيوقف أي Broadcast عند حدود الشبكة؛ عشان كده بنقول إنه بيكسر الـ Broadcast Domain ويحمي الشبكات التانية من الزحمة."
            }
          ]
        },
        {
          key: "topology",
          label: "2. Topologies & Link Failure",
          footerNote: "Lecture 1 · Physical Topology Resilience",
          draw: drawTopoSvg,
          steps: [
            {
              tag: "Bus Break", topo: "bus",
              title: "Bus Topology — Single Backbone Cut Kills Entire Network",
              pduTitle: "Fault Impact Analysis", pduBadge: "Single Point of Failure",
              pdu: [{ t: "Main Cable Cut", sub: "All 4 PCs lose connectivity", cls: "err", isNew: true }],
              kv: [
                { k: "Structure", v: "Shared Backbone Cable" },
                { k: "Fault Tolerance", v: "Very Low (All Down!)", hl: true },
                { k: "Collision Domain", v: "1 Shared Domain" },
                { k: "Cost / Cabling", v: "Cheap, minimal cabling" }
              ],
              en: "In a Bus topology, all devices tap into a single shared backbone cable with terminators at both ends. If the backbone cable breaks anywhere, signals reflect and the ENTIRE network goes down.",
              ar: "في الـ Bus كل الأجهزة متوصلة على كابل رئيسي واحد؛ لو الكابل ده اتقطع في أي حتة، الشبكة كلها بتقع فورًا (غير إن الأداء بيقل مع زيادة الأجهزة)."
            },
            {
              tag: "Ring Break", topo: "ring",
              title: "Ring Topology — One Broken Link Disrupts the Closed Loop",
              pduTitle: "Fault Impact Analysis", pduBadge: "Circular Path",
              pdu: [{ t: "Loop Broken", sub: "Token/data cannot circulate", cls: "err", isNew: true }],
              kv: [
                { k: "Structure", v: "Closed Loop (Repeaters)" },
                { k: "Access Method", v: "Token Passing (No collisions)" },
                { k: "Fault Tolerance", v: "Low (1 break stops all)", hl: true },
                { k: "Scalability", v: "Hard to add devices" }
              ],
              en: "Each device in a Ring connects to exactly two neighbors, passing data unidirectionally (often using a Token for equal, collision-free access). However, a single broken link or dead node breaks the loop.",
              ar: "الـ Ring مفيهاش تصادم عشان الداتا بتمشي في اتجاه واحد بنظام الـ Token، لكن عيبها إن أي كابل أو جهاز يقع يقطع الدائرة كلها."
            },
            {
              tag: "Star (PC Cut)", topo: "star_pc",
              title: "Star Topology — Dedicated Link Isolates Single-Device Failure",
              pduTitle: "Fault Impact Analysis", pduBadge: "Failure Isolation ✓",
              pdu: [
                { t: "PC 2 Link Cut", sub: "Only PC 2 is offline", cls: "err" },
                { t: "PC 1, 3, 4", sub: "Continue working normally ✓", cls: "l3", isNew: true }
              ],
              kv: [
                { k: "Structure", v: "Central Managed Switch" },
                { k: "PC Link Failure", v: "Isolated (Rest stays UP!)", hl: true },
                { k: "Management", v: "Easy to add/remove PCs" },
                { k: "Adoption", v: "Most common LAN design" }
              ],
              en: "Because every station has its own dedicated point-to-point link to the central Switch, cutting PC 2's cable affects ONLY PC 2. All other devices remain completely unaffected—easy troubleshooting!",
              ar: "ميزة الـ Star الجبارة: لو كابل جهاز واحد اتقطع (PC 2)، هو بس اللي بيفصل وبقية الشبكة شغالة عادي جدًا وسهل تكتشف العطل."
            },
            {
              tag: "Star (Switch Cut)", topo: "star_hub",
              title: "Star Topology — Central Switch Failure Brings All Devices Down",
              pduTitle: "Fault Impact Analysis", pduBadge: "Central Dependency",
              pdu: [{ t: "Central Switch Dead", sub: "All connected PCs lose link", cls: "err", isNew: true }],
              kv: [
                { k: "Failed Element", v: "Central Switch", hl: true },
                { k: "Impact", v: "Entire LAN goes down", hl: true },
                { k: "Cabling", v: "Needs more cable than Bus" },
                { k: "Cost", v: "Higher (Switch + cabling)" }
              ],
              en: "The one major vulnerability of Star topology: every device depends on the central Switch. If that central Switch loses power or fails, ALL connected devices lose communication at once.",
              ar: "نقطة الضعف الوحيدة في الـ Star هي الجهاز المركزي (Switch): لو السويتش نفسه وقع، كل الأجهزة المتوصلة عليه بتفصل مرة واحدة."
            },
            {
              tag: "Mesh Reroute", topo: "mesh",
              title: "Full Mesh Topology — Multiple Paths & Automatic Redundancy",
              pduTitle: "Link Count Formula: N(N−1)/2", pduBadge: "Highest Fault Tolerance",
              pdu: [
                { t: "2 Links Cut", sub: "N1–N2 & N2–N3 down", cls: "err" },
                { t: "Redundant Path", sub: "Traffic reroutes via N5 → N3 ✓", cls: "l3", isNew: true }
              ],
              kv: [
                { k: "Full Mesh Formula", v: "N(N−1)/2 = 5×4/2 = 10 links", hl: true },
                { k: "Fault Tolerance", v: "Highest (Survives multi-cuts)", hl: true },
                { k: "Cost / Setup", v: "Very Expensive & Complex" },
                { k: "Use Case", v: "Data Centers / Critical Cores" }
              ],
              en: "In a Full Mesh of 5 devices, every node has a dedicated link to every other node (N(N−1)/2 = 10 links). Even if multiple links fail simultaneously, traffic immediately reroutes over backup paths.",
              ar: "في الـ Full Mesh كل جهاز متوصل بكل الأجهزة التانية (قانون N(N−1)/2)؛ لو كابلين اتقطعوا سوا الداتا بتلاقي مسار بديل فورًا، لكنه غالي جدًا ومعقد في الكابلات."
            }
          ]
        },
        {
          key: "firewall",
          label: "3. Firewall Types Inspector",
          footerNote: "Lecture 1 · Packet Filtering, Stateful, Proxy, WAF & NGFW",
          draw: drawFwSvg,
          steps: [
            {
              tag: "Packet Filter",
              fwName: "Packet Filtering FW", fwSub: "Access Control List (ACL)",
              srcLabel: "Incoming Packet", srcSub: "192.168.1.1 : 8080",
              dstLabel: "Internal LAN", dstSub: "Header Only Checked",
              verdict: "Header OK → Passed", blocked: false,
              title: "Packet Filtering Firewall — Checks Header Only Against ACL",
              pduTitle: "Inspected Packet Sections", pduBadge: "Low Cost · Low Security",
              pdu: [
                { t: "Header ✓", sub: "Src IP, Dst IP, Port 8080", cls: "l3", isNew: true },
                { t: "Payload (UNCHECKED!)", sub: "Hidden attack could slip by", cls: "err" },
                { t: "Trailer", sub: "End of packet", cls: "l2" }
              ],
              kv: [
                { k: "Mechanism", v: "Access Control List (ACL)", hl: true },
                { k: "Inspects", v: "Src/Dst IP + Port Number" },
                { k: "Payload Check?", v: "NO (Low Security!)", hl: true },
                { k: "Cost / Speed", v: "Simple, Fast & Low Cost" }
              ],
              en: "A Packet Filtering Firewall checks only the packet Header (Sender IP, Receiver IP, Port e.g. 192.168.1.1:8080) against an Access Control List (ACL). It is fast and cheap, but offers LOW security because it never looks inside the Payload.",
              ar: "الـ Packet Filtering بيفتّش الـ Header فقط (IP المرسل والمستقبل والبورت) بناءً على قائمة ACL. سريع ورخيص لكن أمانه ضعيف لأنه مبيبصش جوه الـ Payload."
            },
            {
              tag: "Stateful FW",
              fwName: "Stateful Inspection", fwSub: "Tracks Conversation List",
              srcLabel: "Hacker (Unsolicited)", srcSub: "Not in Conversation List",
              dstLabel: "User X PC", dstSub: "Active Session: X ↔ YouTube",
              verdict: "Not in State Table → BLOCK", blocked: true,
              title: "Stateful Inspection Firewall — Validates Against Active Conversation List",
              pduTitle: "State Table (Conversation List)", pduBadge: "More Secure",
              pdu: [
                { t: "Allowed Entry", sub: "User X IP ↔ YouTube IP", cls: "l3" },
                { t: "Hacker Packet", sub: "No matching outbound session!", cls: "err", isNew: true }
              ],
              kv: [
                { k: "Core Table", v: "Conversation List (State)", hl: true },
                { k: "How It Works", v: "Tracks active open sessions" },
                { k: "Unsolicited Attack", v: "Blocked Immediately ✕", hl: true },
                { k: "Security Level", v: "Higher than Packet Filtering" }
              ],
              en: "When User X visits YouTube, the Stateful Inspection Firewall logs the active session (X IP ↔ YouTube IP) in its Conversation List. When a hacker sends an unsolicited inbound packet with no matching session, it is immediately blocked.",
              ar: "الـ Stateful Firewall بيسجل جدول المحادثات المفتوحة (Conversation List)؛ لو دخلت على يوتيوب يسمح لرد يوتيوب بس، وأي هاكر يبعت باكت من غير جلسة مفتوحة يترفض فورًا."
            },
            {
              tag: "Proxy FW",
              fwName: "Proxy Firewall", fwSub: "Intermediary Gateway",
              srcLabel: "Internal User", srcSub: "Request to Proxy First",
              dstLabel: "Internet (YouTube)", dstSub: "Sees Proxy IP Only",
              verdict: "Mediated & Verified ✓", blocked: false,
              title: "Proxy Firewall — Acts as Intermediary Between Internal User & Internet",
              pduTitle: "Two Separate Connections", pduBadge: "Hides Internal Identity",
              pdu: [
                { t: "Conn 1", sub: "User ↔ Proxy Firewall", cls: "l4", isNew: true },
                { t: "Conn 2", sub: "Proxy Firewall ↔ Internet", cls: "l7", isNew: true }
              ],
              kv: [
                { k: "Role", v: "Intermediary Server", hl: true },
                { k: "Direct Traffic?", v: "Blocked (Must pass Proxy)" },
                { k: "Privacy Benefit", v: "Hides internal client IP", hl: true },
                { k: "Trade-off", v: "Higher latency than ACL" }
              ],
              en: "A Proxy Firewall sits as a middleman: the internal client connects to the Proxy, and the Proxy initiates a separate request to the Internet. Direct internal-to-external traffic never occurs, hiding internal IPs.",
              ar: "الـ Proxy Firewall بيشتغل وسيط كامل: جهازك يكلم البروكسي، والبروكسي يكلم الإنترنت بدالك — فمفيش اتصال مباشر وبيخفي الـ IP الداخلي بتاعك."
            },
            {
              tag: "WAF (L7)",
              fwName: "Application FW (WAF)", fwSub: "Layer 7 · HTTP / HTTPS Rules",
              srcLabel: "Web Attacker", srcSub: "Malicious HTTP Payload",
              dstLabel: "Web Server", dstSub: "Protected by WAF Rules",
              verdict: "HTTP Attack → BLOCKED", blocked: true,
              title: "Web Application Firewall (WAF) — Protects Web Servers at Layer 7",
              pduTitle: "Layer 7 HTTP / HTTPS Inspection", pduBadge: "Application Layer",
              pdu: [
                { t: "HTTP/HTTPS Request", sub: "Inspected against WAF Rules", cls: "l7", isNew: true },
                { t: "Web Exploit", sub: "Blocked before Web Server", cls: "err", isNew: true }
              ],
              kv: [
                { k: "OSI Layer", v: "Layer 7 (Application)", hl: true },
                { k: "Target Traffic", v: "HTTP / HTTPS Web Traffic", hl: true },
                { k: "Protects", v: "Web Servers & Web Apps" },
                { k: "Action", v: "Blocks hacker, allows users" }
              ],
              en: "A Web Application Firewall (WAF) operates specifically at the Application Layer (Layer 7) in front of a Web Server. It parses HTTP/HTTPS traffic against security rules to block web attacks while forwarding legitimate users.",
              ar: "الـ WAF شغال في الطبقة السابعة (Application Layer) مخصوص لحماية الـ Web Servers؛ بيفحص ترافيك HTTP/HTTPS ويمنع هجمات الويب ويعدّي المستخدمين الطبيعيين."
            },
            {
              tag: "NGFW + IPS",
              fwName: "Next-Gen FW (NGFW)", fwSub: "URL Filter + DPI + IPS",
              srcLabel: "Hidden Malware", srcSub: "Allowed Port · Bad Payload",
              dstLabel: "Enterprise LAN", dstSub: "Protected End-to-End",
              verdict: "DPI + IPS → STOPPED", blocked: true,
              title: "Next-Generation Firewall (NGFW) — URL Filtering + DPI + IPS",
              pduTitle: "Full Deep Packet Inspection (DPI)", pduBadge: "Modern All-in-One Defense",
              pdu: [
                { t: "Header ✓", sub: "IP & Port checked", cls: "l3" },
                { t: "Payload (DPI!)", sub: "Deep-scanned for malware", cls: "err", isNew: true },
                { t: "IPS Action", sub: "Threat actively prevented", cls: "l4", isNew: true }
              ],
              kv: [
                { k: "Feature 1", v: "URL & Web Filtering" },
                { k: "Feature 2", v: "Deep Packet Inspection (DPI)", hl: true },
                { k: "Feature 3", v: "Intrusion Prevention (IPS)", hl: true },
                { k: "Coverage", v: "Header + Payload + Trailer" }
              ],
              en: "A Next-Generation Firewall (NGFW) integrates three powerful defenses in one platform: (1) URL/Web Filtering, (2) Deep Packet Inspection (DPI) inspecting full payloads, and (3) an Intrusion Prevention System (IPS) to actively block attacks.",
              ar: "الـ NGFW هو الجيل الأحدث اللي بيجمع 3 قدرات سوا: فلترة المواقع (URL Filtering)، فحص عميق لمحتوى الباكت كله (DPI)، ونظام منع الاختراق الفوري (IPS)."
            }
          ]
        }
      ]
    });
  }

  /* ========================================================================
     LAB 2: LECTURE 2 — END-TO-END DATA FLOW, ENCAPSULATION & FLOW CONTROL
     (100% Factually Corrected: HTTPS/TCP 443 vs VoIP/UDP 5004, rwnd in Bytes,
      48-bit MACs, Directly Connected Routing Table, FCS vs Checksum Clarity)
     ======================================================================== */
  function initLab2(mount) {
    function buildSteps(isTcp) {
      return [
        {
          tag: "L7 App", node: "A", hop: 0,
          title: isTcp ? "L7 Application — HTTPS Request Created (TCP Port 443)" : "L7 Application — Live VoIP Audio Created (UDP Port 5004)",
          pduTitle: "Active PDU: Data (Layer 7)", pduBadge: isTcp ? "HTTPS · Port 443" : "VoIP / RTP · Port 5004",
          pdu: [{ t: isTcp ? "HTTP GET /exam.pdf" : "VoIP Voice Frame (20ms)", sub: "Application Data", cls: "l7", isNew: true }],
          kv: [
            { k: "OSI Layer", v: "Layer 7 · Application", hl: true },
            { k: "Protocol", v: isTcp ? "HTTPS (TCP 443)" : "VoIP / RTP (UDP 5004)", hl: true },
            { k: "PDU Name", v: "Data" },
            { k: "End-to-End IPs", v: "192.168.10.10 → 192.168.20.20" }
          ],
          en: isTcp
            ? "User on PC A clicks to download exam.pdf over HTTPS. Layer 7 generates the request message targeting destination TCP Port 443 (with ephemeral source port 51420). PDU = Data."
            : "User on PC A speaks into a live VoIP call. Layer 7 generates a 20 ms real-time voice payload targeting UDP Port 5004—speed matters more than retransmitting an old millisecond of audio.",
          ar: isTcp
            ? "المستخدم على جهاز A طلب ملف exam.pdf عبر HTTPS (بورت 443). طبقة التطبيقات كوّنت الرسالة الأساسية، ولسه اسمها Data."
            : "المستخدم بيتكلم مكالمة صوتية VoIP (تطبيق حقيقي بيشتغل على UDP بورت 5004)، والسرعة هنا أهم من إعادة إرسال صوت قديم."
        },
        {
          tag: "L6 Pres", node: "A", hop: 0,
          title: isTcp ? "L6 Presentation — Translation, Compression & SSL/TLS Encryption" : "L6 Presentation — Audio Codec Encoding & Compression",
          pduTitle: "Active PDU: Formatted Data (Layer 6)", pduBadge: isTcp ? "SSL/TLS Encrypted" : "Compressed Voice Codec",
          pdu: [{ t: isTcp ? "SSL/TLS Encrypted Data" : "Compressed Audio Bits", sub: isTcp ? "Translated + Compressed + Encrypted" : "Codec Encoded", cls: "l7", isNew: true }],
          kv: [
            { k: "OSI Layer", v: "Layer 6 · Presentation", hl: true },
            { k: "Functions", v: isTcp ? "Translate + Compress + SSL" : "Translate + Compress", hl: true },
            { k: "Why HTTPS 443?", v: isTcp ? "Plain HTTP (80) has NO SSL!" : "Voice encoded for low bandwidth" },
            { k: "PDU Name", v: "Data" }
          ],
          en: isTcp
            ? "Layer 6 converts text to standard binary encoding, compresses it, and encrypts the payload using SSL/TLS (which is why this session uses HTTPS on Port 443, not unencrypted HTTP on Port 80)."
            : "Layer 6 encodes the audio stream into a compact digital voice codec (translation & compression) so it uses minimal bandwidth over the network.",
          ar: isTcp
            ? "طبقة الـ Presentation بترجم وتضغط وتشفر الداتا بـ SSL/TLS (عشان كده استخدمنا HTTPS على بورت 443 مش HTTP العادي على 80)."
            : "طبقة الـ Presentation بتحوّل الصوت لكود رقمي مضغوط (Codec) عشان يستهلك باندويدث أقل."
        },
        {
          tag: "L5 Sess", node: "A", hop: 0,
          title: "L5 Session — Orders Connection Open, Full-Duplex & Auth",
          pduTitle: "Active PDU: Session-Authorized Data (Layer 5)", pduBadge: "Full-Duplex Mode",
          pdu: [{ t: "Session Active", sub: "Auth ✓ | Full-Duplex | Ordered L4", cls: "l7", isNew: true }],
          kv: [
            { k: "OSI Layer", v: "Layer 5 · Session", hl: true },
            { k: "Role", v: "Gives Orders (L4 executes!)", hl: true },
            { k: "Transmission Mode", v: "Full-Duplex (Simultaneous)" },
            { k: "Security", v: "Authentication & Authorization" }
          ],
          en: "Layer 5 ensures session prerequisites exist, verifies Authentication & Authorization, sets Full-Duplex dialog mode, and GIVES ORDERS to Layer 4 to execute the actual transport mechanism.",
          ar: "طبقة الـ Session بتتأكد من صلاحيات الدخول وتحدد نظام Full-Duplex وتدي الأوامر (Give Orders) لطبقة الـ Transport عشان تبدأ التنفيذ الفعلي."
        },
        {
          tag: isTcp ? "L4 TCP" : "L4 UDP", node: "A", hop: 0,
          title: isTcp
            ? "L4 Transport (TCP) — Segmentation, Ports & Flow Control (rwnd)"
            : "L4 Transport (UDP) — Lightweight Header (No Handshake / No Flow Control)",
          pduTitle: "Active PDU: " + (isTcp ? "TCP Segment (Layer 4)" : "UDP Datagram / Segment (Layer 4)"),
          pduBadge: isTcp ? "Reliable · Flow Control ON" : "Fast · Connectionless",
          pdu: [
            {
              t: isTcp ? "TCP Header (20B)" : "UDP Header (8B)",
              sub: isTcp ? "51420→443 | Seq #1 | rwnd=16KB" : "52010→5004 | Len | Checksum",
              cls: "l4", isNew: true
            },
            { t: isTcp ? "Encrypted Data" : "Voice Payload", sub: "L7–L5 Payload", cls: "l7" }
          ],
          kv: [
            { k: "OSI Layer", v: "Layer 4 · Transport", hl: true },
            { k: "Ports (Src → Dst)", v: isTcp ? "51420 → 443" : "52010 → 5004", hl: true },
            { k: "Flow Control", v: isTcp ? "rwnd=16KB (100→10 Mbps!)" : "None (Best-Effort Speed)", hl: true },
            { k: "Reliability", v: isTcp ? "Seq # + Sliding Window ACKs" : "No Handshake / No Retransmit" }
          ],
          en: isTcp
            ? "TCP segments the data, attaches Ports (51420→443) and Seq #1. Mobile D advertises a smaller TCP Receive Window (rwnd = 16 KB in Bytes), throttling PC A's effective rate from 100 Mbps down to ~10 Mbps so Mobile D's buffer never overflows!"
            : "UDP attaches a minimal 8-byte header (Ports 52010→5004) with ZERO handshake, ZERO flow control, and ZERO retransmission—eliminating delay and jitter for live voice.",
          ar: isTcp
            ? "الـ TCP بيقطع الداتا ويحط البورتات و Seq #1. والموبايل D يبلغه بـ Receive Window أصغر (بالبايت: rwnd=16KB) عشان يخلي PC A يهدي سرعة الإرسال من 100 لـ 10 Mbps (Flow Control) وما يغرقش الموبايل!"
            : "الـ UDP بيحط هيدر خفيف 8 بايت فقط بدون Handshake ولا Flow Control ولا إعادة إرسال — عشان الصوت يوصل بأقل تأخير ممكن."
        },
        {
          tag: "L3 IP", node: "A", hop: 0,
          title: "L3 Network (IP) — End-to-End Logical Addressing (Constant!)",
          pduTitle: "Active PDU: IP Packet (Layer 3)", pduBadge: "IPs Never Change End-to-End",
          pdu: [
            { t: "IP Header", sub: "192.168.10.10 → 192.168.20.20", cls: "l3", isNew: true },
            { t: isTcp ? "TCP Header" : "UDP Header", sub: isTcp ? "51420→443" : "52010→5004", cls: "l4" },
            { t: "Payload", sub: "Data", cls: "l7" }
          ],
          kv: [
            { k: "OSI Layer", v: "Layer 3 · Network (IP)", hl: true },
            { k: "Src → Dst IP", v: "192.168.10.10 → 192.168.20.20", hl: true },
            { k: "Subnet Check", v: ".10.x/24 ≠ .20.x/24 (Remote!)" },
            { k: "Next Hop", v: "Default Gateway 192.168.10.1" }
          ],
          en: "Layer 3 wraps the Segment into a Packet with Src IP 192.168.10.10 and Dst IP 192.168.20.20. Because the destination is on a different /24 subnet, PC A decides to send the packet to its Default Gateway (Router R1: 192.168.10.1).",
          ar: "طبقة الـ Network بتحط عنوان الـ IP (ثابت من أول الرحلة لآخرها). الجهاز يكتشف إن .20.20 في شبكة مختلفة، فيقرر يبعته للـ Default Gateway (الراوتر R1)."
        },
        {
          tag: "L2 Frame+ARP", node: "A", hop: 0,
          title: "L2 Data Link + ARP — Hop-to-Hop 48-bit MACs & Trailer",
          pduTitle: "Active PDU: Ethernet Frame (Layer 2)", pduBadge: "BOTH Header & Trailer Added!",
          pdu: [
            { t: "L2 MAC Header", sub: "...00:0A → ...00:B1 (R1)", cls: "l2", isNew: true },
            { t: "IP Header", sub: "192.168.10.10 → .20.20", cls: "l3" },
            { t: isTcp ? "TCP" : "UDP", sub: isTcp ? "443" : "5004", cls: "l4" },
            { t: "Data", sub: "Payload", cls: "l7" },
            { t: "L2 Trailer", sub: "FCS (Error Check)", cls: "l2", isNew: true }
          ],
          kv: [
            { k: "OSI Layer", v: "Layer 2 · Data Link + ARP", hl: true },
            { k: "Src MAC (48-bit)", v: "00:1A:2B:00:00:0A" },
            { k: "Dst MAC (via ARP)", v: "00:1A:2B:00:00:B1 (R1 Left)", hl: true },
            { k: "L2 Trailer", v: "Ethernet FCS (CRC-32 Check)" }
          ],
          en: "ARP resolves Gateway IP 192.168.10.1 to its 48-bit MAC (00:1A:2B:00:00:B1). Layer 2 adds BOTH the MAC Header (for Hop 1 only) and an Error-Detection Trailer (Ethernet uses CRC-32 FCS; the lecture also illustrates error detection using Checksum/Parity).",
          ar: "الـ ARP جاب MAC الراوتر (48 بت). طبقة L2 هي الوحيدة اللي بتضيف Header (عناوين MAC للقفزة الأولى) و Trailer (فحص أخطاء FCS) سوا."
        },
        {
          tag: "L1 Bits (Hop 1)", node: "H1", hop: 1,
          title: "L1 Physical — Frame Encoded into Electrical Bits on LAN 1",
          pduTitle: "Active PDU: Physical Bits (Layer 1)", pduBadge: "Copper Electrical Impulses",
          pdu: [{ t: "10110010 01001110 11010101 ...", sub: "Bits traveling over Ethernet LAN 1 → Router R1", cls: "l1", isNew: true }],
          kv: [
            { k: "OSI Layer", v: "Layer 1 · Physical", hl: true },
            { k: "Medium / Signal", v: "Copper UTP · Electrical Impulses" },
            { k: "Hop", v: "Hop 1: PC A → Router R1 (G0/0)", hl: true },
            { k: "PDU Name", v: "Bits" }
          ],
          en: "PC A's NIC converts the complete Layer 2 Frame into raw binary bits and transmits them as electrical impulses across the LAN 1 Ethernet cable to Router R1's left port (G0/0).",
          ar: "كارت الشبكة (NIC) بيحوّل الفريم لأصفار ووحايد (Bits) ويبعتها كنبضات كهربائية في كابل النحاس لحد بورت الراوتر الشمال."
        },
        {
          tag: "Router R1", node: "R1", hop: 1,
          title: "Router R1 — Strips Old Frame, Routes IP & Rewrites 48-bit MACs!",
          pduTitle: "NEW Frame Built at Router R1 for Hop 2", pduBadge: "MAC Changes · IP Unchanged!",
          pdu: [
            { t: "NEW L2 MAC", sub: "...00:C2 → ...00:0D (Mobile D)", cls: "l2", isNew: true },
            { t: "SAME IP Header", sub: "192.168.10.10 → .20.20", cls: "l3" },
            { t: isTcp ? "TCP" : "UDP", sub: isTcp ? "443" : "5004", cls: "l4" },
            { t: "Data", sub: "Untouched", cls: "l7" },
            { t: "NEW Trailer", sub: "Recomputed FCS", cls: "l2", isNew: true }
          ],
          kv: [
            { k: "Routing Lookup", v: "Directly Connected (192.168.20.0/24)", hl: true },
            { k: "IP Addresses", v: "UNCHANGED (.10.10 → .20.20)", hl: true },
            { k: "NEW Src MAC", v: "00:1A:2B:00:00:C2 (R1 Right)", hl: true },
            { k: "NEW Dst MAC", v: "00:1A:2B:00:00:0D (Mobile D)", hl: true }
          ],
          en: "CRITICAL EXAM RULE: Router R1 strips the incoming L2 frame, verifies error check, reads unchanged Dst IP 192.168.20.20, matches its Directly Connected LAN 2 route (OSPF/RIP apply across multiple routers), resolves Mobile D's MAC via ARP, and builds a BRAND-NEW L2 Frame!",
          ar: "أهم لحظة في الامتحان: الراوتر يفك الفريم القديم، يقرأ الـ IP الثابت ويشوف جدول التوجيه (Directly Connected للشبكة 20.0)، ويبني فريم جديد بـ MAC بورت اليمين → MAC الموبايل، والـ IP ما بيتغيرش!"
        },
        {
          tag: "L1 Bits (Hop 2)", node: "H2", hop: 2,
          title: "L1 Physical — New Frame Transmitted Over LAN 2 (Wireless)",
          pduTitle: "Active PDU: Physical Bits (Hop 2)", pduBadge: "Wireless Electromagnetic Waves",
          pdu: [{ t: "01101101 10100110 11100010 ...", sub: "Bits traveling over LAN 2 Wi-Fi → Mobile D", cls: "l1", isNew: true }],
          kv: [
            { k: "OSI Layer", v: "Layer 1 · Physical", hl: true },
            { k: "Medium / Signal", v: "Wireless · Electromagnetic Waves" },
            { k: "Hop", v: "Hop 2: Router R1 (G0/1) → Mobile D", hl: true },
            { k: "Media Adaptation", v: "New L2 header fits Wi-Fi link" }
          ],
          en: "Router R1 transmits the freshly encapsulated Frame as electromagnetic waves across LAN 2 (Wi-Fi) toward Mobile D. Notice how L2 changed to match the new medium while L3 IP stayed intact.",
          ar: "الراوتر بيبعت الفريم الجديد على شبكة LAN 2 كـ موجات كهرومغناطيسية (واي فاي) للموبايل D."
        },
        {
          tag: "Decap L2→L3", node: "D", hop: 2,
          title: "Mobile D — Verifies MAC, Error Check & IP (Decapsulation)",
          pduTitle: "Decapsulation Moving UP the Stack", pduBadge: "Frame → Packet → Segment",
          pdu: [
            { t: isTcp ? "TCP Header" : "UDP Header", sub: isTcp ? "51420→443 | Seq #1" : "52010→5004", cls: "l4", isNew: true },
            { t: "Payload", sub: "Passed up to Layer 4", cls: "l7" }
          ],
          kv: [
            { k: "L2 Check", v: "Dst MAC ...00:0D ✓ & FCS Pass ✓", hl: true },
            { k: "L3 Check", v: "Dst IP 192.168.20.20 ✓", hl: true },
            { k: "Action", v: "Strips L2 Frame & L3 IP Header" },
            { k: "Next Layer", v: "Hands Segment to Layer 4" }
          ],
          en: "Mobile D's NIC matches its own 48-bit MAC (...00:0D) and confirms zero bit errors via the trailer check—stripping L2. Layer 3 matches its IP (192.168.20.20), strips the IP header, and passes the Segment up to Layer 4.",
          ar: "الموبايل بيتأكد إن الـ MAC بتاعه والفحص سليم فيفك غلاف L2، وبعدين يتأكد إن الـ IP بتاعه فيفك غلاف L3 ويسلم الـ Segment لـ L4."
        },
        {
          tag: isTcp ? "L4–L7 + ACK" : "L4–L7 Play", node: "D", hop: 3,
          title: isTcp
            ? "Mobile D — TCP Reassembly, ACK + rwnd Feedback & SSL Decrypt"
            : "Mobile D — UDP Delivers Instant Audio (No ACK Sent)",
          pduTitle: "Final Delivered Application Data", pduBadge: isTcp ? "Delivered + TCP ACK ✓" : "Played Immediately (No ACK)",
          pdu: [
            { t: isTcp ? "exam.pdf Ready ✓" : "Voice Played Live ✓", sub: isTcp ? "SSL Decrypted → Browser" : "Speaker Output", cls: "l7", isNew: true }
          ].concat(isTcp ? [{ t: "← TCP ACK #2", sub: "rwnd=16KB sent back to A", cls: "l4", isNew: true }] : []),
          kv: [
            { k: "L4 Action", v: isTcp ? "Desegment + Send ACK & rwnd" : "Read Port 5004 (No ACK)", hl: true },
            { k: "L6 Action", v: isTcp ? "Decrypt SSL + Decompress" : "Decode Audio Codec" },
            { k: "L7 Delivery", v: isTcp ? "Browser displays exam.pdf" : "VoIP app plays live voice", hl: true },
            { k: "Flow Result", v: isTcp ? "Zero loss · 10 Mbps matched" : "Ultra-low latency · Real-time" }
          ],
          en: isTcp
            ? "Layer 4 reassembles ordered segments and sends back a TCP ACK with updated rwnd so PC A keeps matching Mobile D's 10 Mbps pace. Layer 5 verifies the session, Layer 6 decrypts SSL, and Layer 7 delivers exam.pdf!"
            : "Layer 4 checks UDP Port 5004 and passes the voice frame immediately to the VoIP app without sending an ACK—if one packet drops, the call simply moves on with zero stall.",
          ar: isTcp
            ? "الـ TCP يجمع القطع بالترتيب ويبعت ACK مع حجم الـ rwnd عشان جهاز A يفضل ماشي على سرعة الموبايل؛ و L6 تفك تشفير SSL و L7 تعرض الملف سليم 100%!"
            : "الـ UDP يوصل الصوت فورًا للبرنامج بدون ما يرجّع ACK؛ عشان المكالمة تفضل لايف من غير تقطيع وتأخير."
        }
      ];
    }

    function drawTopology(st) {
      const n = st.node;
      const aA = n === "A";
      const aR = n === "R1";
      const aD = n === "D";
      const h1 = st.hop === 1 && n === "H1";
      const h2 = st.hop === 2 && n === "H2";
      const ack = st.hop === 3 && st.pdu.length > 1;

      return '<svg viewBox="0 0 780 185" role="img" aria-label="PC A to Router R1 to Mobile D Topology">' +
        '<defs><marker id="l2a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#0353A4"/></marker></defs>' +
        '<line x1="196" y1="88" x2="310" y2="88" stroke="' + (h1 ? "#0353A4" : "#cbd5e1") + '" stroke-width="' + (h1 ? "3.5" : "2.5") + '"' + (h1 ? ' stroke-dasharray="7 5" class="svg-flow-anim"' : "") + '/>' +
        '<line x1="470" y1="88" x2="584" y2="88" stroke="' + (h2 ? "#0353A4" : "#cbd5e1") + '" stroke-width="' + (h2 ? "3.5" : "2.5") + '"' + (h2 ? ' stroke-dasharray="7 5" class="svg-flow-anim"' : "") + '/>' +
        '<text x="253" y="75" text-anchor="middle" font-size="9.5" font-weight="700" fill="#64748b">LAN 1 · Copper</text>' +
        '<text x="527" y="75" text-anchor="middle" font-size="9.5" font-weight="700" fill="#64748b">LAN 2 · Wi-Fi</text>' +
        (h1 ? '<rect x="218" y="98" width="70" height="20" rx="5" fill="#0353A4"/><text x="253" y="111" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff">Bits →</text>' : '') +
        (h2 ? '<rect x="492" y="98" width="70" height="20" rx="5" fill="#0353A4"/><text x="527" y="111" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff">Bits →</text>' : '') +
        (ack ? '<path d="M 584 148 Q 390 176 196 148" fill="none" stroke="#d97706" stroke-width="2.4" stroke-dasharray="6 4" class="svg-flow-anim" marker-end="url(#l2a)"/><rect x="308" y="148" width="164" height="20" rx="6" fill="#fef3c7" stroke="#d97706"/><text x="390" y="161" text-anchor="middle" font-size="9.5" font-weight="800" fill="#92400e">← TCP ACK + rwnd (16KB)</text>' : '') +

        '<rect x="16" y="42" width="180" height="92" rx="11" fill="' + (aA ? "#EDF4FC" : "#f8fafc") + '" stroke="' + (aA ? "#0353A4" : "#94a3b8") + '" stroke-width="' + (aA ? "2.4" : "1.5") + '"' + (aA ? ' class="svg-node-active"' : "") + '/>' +
        '<text x="106" y="66" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">PC A (Sender · 100 Mbps)</text>' +
        '<text x="106" y="85" text-anchor="middle" font-size="10" fill="#334155">IP: 192.168.10.10/24</text>' +
        '<text x="106" y="102" text-anchor="middle" font-size="9.2" fill="#0353A4">MAC: 00:1A:2B:00:00:0A</text>' +
        '<text x="106" y="120" text-anchor="middle" font-size="8.8" fill="#64748b">Gateway: 192.168.10.1</text>' +

        '<rect x="310" y="38" width="160" height="100" rx="12" fill="' + (aR ? "#E8F1FC" : "#f8fafc") + '" stroke="' + (aR ? "#0466C8" : "#94a3b8") + '" stroke-width="' + (aR ? "2.4" : "1.5") + '"' + (aR ? ' class="svg-node-active"' : "") + '/>' +
        '<text x="390" y="62" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">Router R1 (L3)</text>' +
        '<text x="390" y="81" text-anchor="middle" font-size="9.3" fill="#0466C8">G0/0: .10.1 | ...00:B1</text>' +
        '<text x="390" y="98" text-anchor="middle" font-size="9.3" fill="#0353A4">G0/1: .20.1 | ...00:C2</text>' +
        '<text x="390" y="118" text-anchor="middle" font-size="8.8" fill="#64748b">Directly Connected Routes</text>' +

        '<rect x="584" y="42" width="180" height="92" rx="11" fill="' + (aD ? "#EDF4FC" : "#f8fafc") + '" stroke="' + (aD ? "#0353A4" : "#94a3b8") + '" stroke-width="' + (aD ? "2.4" : "1.5") + '"' + (aD ? ' class="svg-node-active"' : "") + '/>' +
        '<text x="674" y="66" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">Mobile D (Receiver · 10 Mbps)</text>' +
        '<text x="674" y="85" text-anchor="middle" font-size="10" fill="#334155">IP: 192.168.20.20/24</text>' +
        '<text x="674" y="102" text-anchor="middle" font-size="9.2" fill="#0353A4">MAC: 00:1A:2B:00:00:0D</text>' +
        '<text x="674" y="120" text-anchor="middle" font-size="8.8" fill="#64748b">Receiver Buffer: rwnd=16KB</text>' +
      '</svg>';
    }

    mountWorkbench(mount, {
      scenarios: [
        {
          key: "tcp",
          label: "HTTPS / TCP 443 (Reliable + SSL + Flow Control)",
          footerNote: "Lecture 2 · Authentic 48-bit MACs, HTTPS 443 & TCP rwnd Flow Control",
          draw: drawTopology,
          steps: buildSteps(true)
        },
        {
          key: "udp",
          label: "VoIP / UDP 5004 (Fast, Real-Time, Connectionless)",
          footerNote: "Lecture 2 · Genuine UDP Real-Time Workload (Zero Handshake / Zero ACKs)",
          draw: drawTopology,
          steps: buildSteps(false)
        }
      ]
    });
  }

  /* ========================================================================
     LAB 3: LECTURE 3 — DNS+HTTP, EMAIL, DHCP DORA (TRUE BROADCASTS), FTP
     ======================================================================== */
  function initLab3(mount) {
    function drawSeqSvg(nodes, arrows) {
      const xs = nodes.length === 3 ? [110, 385, 660] : [175, 595];
      let out = '<svg viewBox="0 0 770 190" role="img" aria-label="Application Protocol Sequence">' +
        '<defs><marker id="l3a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#0353A4"/></marker></defs>';
      nodes.forEach(function (nd, i) {
        out += '<rect x="' + (xs[i] - 78) + '" y="14" width="156" height="50" rx="10" fill="' + (nd.active ? "#EDF4FC" : "#f8fafc") + '" stroke="' + (nd.active ? "#0353A4" : "#94a3b8") + '" stroke-width="' + (nd.active ? "2.3" : "1.5") + '"' + (nd.active ? ' class="svg-node-active"' : "") + '/>' +
          '<text x="' + xs[i] + '" y="36" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0f172a">' + esc(nd.t) + '</text>' +
          '<text x="' + xs[i] + '" y="53" text-anchor="middle" font-size="9.2" fill="#475569">' + esc(nd.sub) + '</text>' +
          '<line x1="' + xs[i] + '" y1="64" x2="' + xs[i] + '" y2="178" stroke="#e2e8f0" stroke-width="2" stroke-dasharray="4 4"/>';
      });
      arrows.forEach(function (ar) {
        const x1 = xs[ar.from], x2 = xs[ar.to], y = ar.y;
        const c = ar.color || "#0353A4";
        out += '<line x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y + '" stroke="' + c + '" stroke-width="2.8" stroke-dasharray="7 5" class="svg-flow-anim" marker-end="url(#l3a)"/>' +
          '<rect x="' + ((x1 + x2) / 2 - 102) + '" y="' + (y - 22) + '" width="204" height="19" rx="5" fill="' + c + '"/>' +
          '<text x="' + ((x1 + x2) / 2) + '" y="' + (y - 9) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff">' + esc(ar.label) + '</text>';
      });
      return out + '</svg>';
    }

    mountWorkbench(mount, {
      scenarios: [
        {
          key: "web",
          label: "1. DNS + HTTP Web Fetch",
          footerNote: "Lecture 3 · http://www.cisco.com/index.html (DNS UDP 53 → HTTP TCP 80)",
          draw: function (st) { return drawSeqSvg(st.nodes, st.arrows); },
          steps: [
            {
              tag: "DNS Query",
              title: "Step 1 — DNS Query Resolves www.cisco.com (UDP Port 53)",
              nodes: [{ t: "Web Client", sub: "Browser", active: true }, { t: "DNS Server", sub: "UDP/TCP 53", active: true }, { t: "Cisco Web Server", sub: "198.133.219.25" }],
              arrows: [{ from: 0, to: 1, y: 112, label: "DNS Query: www.cisco.com (UDP 53)", color: "#0466C8" }],
              pduTitle: "DNS Request Message", pduBadge: "UDP Port 53",
              pdu: [{ t: "UDP 53", sub: "Fast Query", cls: "l4" }, { t: "DNS A-Record Query", sub: "www.cisco.com → ?", cls: "l7", isNew: true }],
              kv: [{ k: "Protocol", v: "DNS (UDP 53)", hl: true }, { k: "URL Part", v: "Domain: www.cisco.com" }, { k: "Record Type", v: "A Record (IPv4)" }, { k: "Why UDP?", v: "Single fast request/reply" }],
              en: "The user types http://www.cisco.com/index.html. Because IP packets require a numeric IP address, the client sends a DNS Query over UDP Port 53 to resolve the hostname.",
              ar: "المستخدم كتب اسم الموقع، والشبكة مابتفهمش أسماء — فالجهاز بيبعت DNS Query على UDP 53 عشان يعرف الـ IP بتاع www.cisco.com."
            },
            {
              tag: "DNS Reply",
              title: "Step 2 — DNS Server Returns IPv4 Address (198.133.219.25)",
              nodes: [{ t: "Web Client", sub: "Caches IP", active: true }, { t: "DNS Server", sub: "UDP/TCP 53", active: true }, { t: "Cisco Web Server", sub: "198.133.219.25" }],
              arrows: [{ from: 1, to: 0, y: 112, label: "DNS Reply: A = 198.133.219.25", color: "#15803D" }],
              pduTitle: "DNS Response Message", pduBadge: "Cached Locally",
              pdu: [{ t: "DNS Response", sub: "www.cisco.com = 198.133.219.25", cls: "l3", isNew: true }],
              kv: [{ k: "Resolved IP", v: "198.133.219.25", hl: true }, { k: "Caching", v: "Stored in local DNS cache" }, { k: "CLI Tool", v: "nslookup www.cisco.com" }, { k: "Next Step", v: "Open TCP Port 80 to server" }],
              en: "The DNS Server replies with the A Record (198.133.219.25). The client caches this answer locally so repeated visits avoid querying DNS again.",
              ar: "سيرفر الـ DNS يرد بالـ IP (198.133.219.25)، والجهاز يحفظه في الـ DNS Cache عشان لو دخلت تاني ما يسألش من أول وجديد."
            },
            {
              tag: "HTTP GET",
              title: "Step 3 — TCP Connection & HTTP GET /index.html (TCP Port 80)",
              nodes: [{ t: "Web Client", sub: "Browser", active: true }, { t: "DNS Server", sub: "Idle" }, { t: "Cisco Web Server", sub: "TCP Port 80", active: true }],
              arrows: [{ from: 0, to: 2, y: 112, label: "TCP 80 → HTTP GET /index.html", color: "#0353A4" }],
              pduTitle: "HTTP Request (Client → Server)", pduBadge: "TCP Port 80 (Plaintext)",
              pdu: [{ t: "TCP Port 80", sub: "Reliable Stream", cls: "l4" }, { t: "HTTP GET", sub: "/index.html (No SSL)", cls: "l7", isNew: true }],
              kv: [{ k: "Protocol / Port", v: "HTTP · TCP Port 80", hl: true }, { k: "HTTP Method", v: "GET (Request resource)", hl: true }, { k: "Security Note", v: "Unencrypted (Use HTTPS 443!)" }, { k: "File Requested", v: "/index.html" }],
              en: "After establishing a reliable TCP connection to 198.133.219.25:80, the browser sends an HTTP GET request asking for /index.html. Note: HTTP is NOT secure; HTTPS (TCP 443) adds SSL/TLS encryption.",
              ar: "المتصفح يفتح اتصال TCP 80 ويبعت HTTP GET لطلب صفحة index.html. تذكّر للامتحان: HTTP غير مشفر، أما HTTPS فبيستخدم تشفير SSL/TLS."
            },
            {
              tag: "200 OK",
              title: "Step 4 — Server Replies HTTP 200 OK + HTML Code Rendered",
              nodes: [{ t: "Web Client", sub: "Renders Page ✓", active: true }, { t: "DNS Server", sub: "Idle" }, { t: "Cisco Web Server", sub: "TCP Port 80", active: true }],
              arrows: [{ from: 2, to: 0, y: 112, label: "HTTP 200 OK + index.html", color: "#15803D" }],
              pduTitle: "HTTP Response (Server → Client)", pduBadge: "Page Displayed ✓",
              pdu: [{ t: "HTTP/1.1 200 OK", sub: "Status Header", cls: "l3", isNew: true }, { t: "<html>...</html>", sub: "Browser interprets code", cls: "l7", isNew: true }],
              kv: [{ k: "Status Code", v: "200 OK (Success)", hl: true }, { k: "Payload", v: "HTML code of index.html" }, { k: "Other Methods", v: "POST (send) · PUT (upload)" }, { k: "Browser Role", v: "Interprets HTML & displays UI" }],
              en: "The Cisco Web Server locates index.html and returns HTTP 200 OK along with the HTML code. The browser parses the HTML and displays the webpage.",
              ar: "السيرفر يرد بـ 200 OK ومعاه كود الـ HTML، والمتصفح يترجم الكود ويعرضلك الصفحة على الشاشة."
            }
          ]
        },
        {
          key: "email",
          label: "2. Email (SMTP / POP3 / IMAP)",
          footerNote: "Lecture 3 · Push (SMTP TCP 25) vs Pull (POP3 TCP 110 / IMAP)",
          draw: function (st) { return drawSeqSvg(st.nodes, st.arrows); },
          steps: [
            {
              tag: "SMTP Send",
              title: "Step 1 — Sender MUA Pushes Email to Outgoing Server (SMTP TCP 25)",
              nodes: [{ t: "Sender (MUA)", sub: "Email Client", active: true }, { t: "Mail Server (MTA)", sub: "SMTP TCP 25", active: true }, { t: "Recipient (MUA)", sub: "POP3 / IMAP" }],
              arrows: [{ from: 0, to: 1, y: 112, label: "SMTP Push (TCP Port 25)", color: "#0353A4" }],
              pduTitle: "Outgoing Mail Transfer", pduBadge: "SMTP = Push Protocol",
              pdu: [{ t: "TCP Port 25", sub: "Reliable", cls: "l4" }, { t: "SMTP Header+Body", sub: "From/To + Message", cls: "l7", isNew: true }],
              kv: [{ k: "Protocol", v: "SMTP (TCP Port 25)", hl: true }, { k: "Direction", v: "Client → Mail Server (Push)" }, { k: "Server Daemon", v: "MTA (Mail Transfer Agent)" }, { k: "Format", v: "Header + Message Body" }],
              en: "The sender's email client (MUA) uses SMTP on TCP Port 25 to push the email (header + body) to the Mail Transfer Agent (MTA). If the recipient is on another domain, SMTP also relays it server-to-server.",
              ar: "برنامج الإيميل بيبعت الرسالة للسيرفر باستخدام SMTP على بورت TCP 25 (دايمًا SMTP للـ إرسال / Push، سواء من عميل لسيرفر أو من سيرفر لسيرفر)."
            },
            {
              tag: "MDA Store",
              title: "Step 2 — MDA Stores Email Inside Recipient's Server Mailbox",
              nodes: [{ t: "Sender (MUA)", sub: "Sent ✓" }, { t: "Mail Server (MDA)", sub: "Stores in Mailbox", active: true }, { t: "Recipient (MUA)", sub: "Waiting" }],
              arrows: [],
              pduTitle: "Store-and-Forward Mailbox", pduBadge: "Recipient Can Be Offline!",
              pdu: [{ t: "Recipient Mailbox", sub: "Email stored until retrieved", cls: "l3", isNew: true }],
              kv: [{ k: "Agent", v: "MDA (Mail Delivery Agent)", hl: true }, { k: "Key Property", v: "Store-and-Forward", hl: true }, { k: "Online Needed?", v: "NO — waits in mailbox" }, { k: "Next Step", v: "Retrieve via POP3 or IMAP" }],
              en: "Email uses a Store-and-Forward architecture: the Mail Delivery Agent (MDA) places the email in the recipient's server mailbox, where it waits safely even if the recipient's device is offline.",
              ar: "الإيميل شغال بنظام Store-and-Forward: السيرفر (MDA) بيخزّن الرسالة في صندوق بريد المستقبل لحد ما يفتح جهازه ويسحبها."
            },
            {
              tag: "POP3 Pull",
              title: "Step 3A — POP3 (TCP 110): Downloads & DELETES From Server",
              nodes: [{ t: "Sender (MUA)", sub: "Done" }, { t: "Mail Server", sub: "POP3 TCP 110", active: true }, { t: "Recipient (PC)", sub: "Local Copy Only", active: true }],
              arrows: [{ from: 1, to: 2, y: 112, label: "POP3 (TCP 110): Download & Delete", color: "#d97706" }],
              pduTitle: "POP3 Retrieval Behavior", pduBadge: "Not Ideal for Multiple Devices",
              pdu: [{ t: "TCP Port 110", sub: "POP3", cls: "l4" }, { t: "Downloaded Locally", sub: "Removed from Server!", cls: "err", isNew: true }],
              kv: [{ k: "Protocol / Port", v: "POP3 · TCP Port 110", hl: true }, { k: "Server Copy?", v: "DELETED after download!", hl: true }, { k: "Best For", v: "Single device / ISP low storage" }, { k: "Limitation", v: "Not synced across phone+PC" }],
              en: "POP3 (TCP Port 110) downloads emails to the local device and removes them from the server by default—so it is NOT recommended if you read your email from both a laptop and a phone.",
              ar: "بروتوكول POP3 (بورت 110) بينزّل الإيميلات على جهازك ويمسحها من السيرفر — فما ينفعش لو بتفتح إيميلك من موبايل ولابتوب سوا."
            },
            {
              tag: "IMAP Sync",
              title: "Step 3B — IMAP: Copies to Client & KEEPS Original Synced on Server",
              nodes: [{ t: "Sender (MUA)", sub: "Done" }, { t: "Mail Server", sub: "Originals Kept ✓", active: true }, { t: "Recipient (Multi)", sub: "Phone + PC Synced", active: true }],
              arrows: [{ from: 1, to: 2, y: 112, label: "IMAP: Sync Copies (Originals Kept)", color: "#15803D" }],
              pduTitle: "IMAP Multi-Device Synchronization", pduBadge: "Best for Multi-Device ✓",
              pdu: [{ t: "IMAP Sync", sub: "Copies on Client · Originals on Server", cls: "l3", isNew: true }],
              kv: [{ k: "Protocol", v: "IMAP (TCP 143 [إضافة])", hl: true }, { k: "Server Copy?", v: "KEPT until manually deleted ✓", hl: true }, { k: "Best For", v: "Multiple devices & central backup" }, { k: "Exam Trap", v: "POP deletes · IMAP keeps!" }],
              en: "IMAP retrieves copies of messages while keeping the originals on the server until manually deleted—making it the ideal choice for accessing email across multiple devices.",
              ar: "الـ IMAP بيجيبلك نسخة ويسيب الأصل متخزن على السيرفر، فلو فتحت من الموبايل واللابتوب تلاقي كل إيميلاتك وفولدراتك متزامنة."
            }
          ]
        },
        {
          key: "dhcp",
          label: "3. DHCP DORA (True Broadcasts)",
          footerNote: "Lecture 3 · UDP 68 (Client) ↔ UDP 67 (Server) · DISCOVER & REQUEST are BOTH Broadcasts!",
          draw: function (st) { return drawSeqSvg(st.nodes, st.arrows); },
          steps: [
            {
              tag: "D — Discover",
              title: "D: DHCPDISCOVER — Client Broadcasts to ALL DHCP Servers on LAN",
              nodes: [{ t: "New Client", sub: "IP: 0.0.0.0 (UDP 68)", active: true }, { t: "DHCP Server 1", sub: "UDP 67 · Pool A", active: true }, { t: "DHCP Server 2", sub: "UDP 67 · Pool B", active: true }],
              arrows: [
                { from: 0, to: 1, y: 102, label: "BROADCAST: DHCPDISCOVER", color: "#0466C8" },
                { from: 0, to: 2, y: 146, label: "BROADCAST → Reaches Server 2 too!", color: "#0466C8" }
              ],
              pduTitle: "Broadcast Frame (0.0.0.0 → 255.255.255.255)", pduBadge: "UDP 68 → UDP 67",
              pdu: [{ t: "Broadcast IP", sub: "0.0.0.0 → 255.255.255.255", cls: "l3", isNew: true }, { t: "DHCPDISCOVER", sub: "Who can lease me an IP?", cls: "l7", isNew: true }],
              kv: [{ k: "Message 1 (D)", v: "DHCPDISCOVER", hl: true }, { k: "Delivery Type", v: "LAN BROADCAST (All Servers!)", hl: true }, { k: "Ports", v: "UDP 68 (Client) → UDP 67 (Server)" }, { k: "Client IP", v: "0.0.0.0 (No IP yet)" }],
              en: "A newly booted client has no IP address (0.0.0.0), so it sends a LAN Broadcast (255.255.255.255) DHCPDISCOVER message on UDP 68→67. EVERY DHCP server on the LAN (both Server 1 and Server 2) receives it.",
              ar: "أول خطوة (D): الجهاز لسه معندوش IP، فبيعمل Broadcast على الشبكة كلها بـ DHCPDISCOVER، وكل سيرفرات الـ DHCP (سيرفر 1 وسيرفر 2) بيستلموه."
            },
            {
              tag: "O — Offer",
              title: "O: DHCPOFFER — Both Available DHCP Servers Offer IP Leases",
              nodes: [{ t: "New Client", sub: "Receives Offers", active: true }, { t: "DHCP Server 1", sub: "Offers .1.50", active: true }, { t: "DHCP Server 2", sub: "Offers .1.51", active: true }],
              arrows: [
                { from: 1, to: 0, y: 102, label: "DHCPOFFER: 192.168.1.50/24", color: "#0353A4" },
                { from: 2, to: 0, y: 146, label: "DHCPOFFER: 192.168.1.51/24", color: "#0284c7" }
              ],
              pduTitle: "Lease Offers From Available Servers", pduBadge: "UDP 67 → UDP 68",
              pdu: [{ t: "Offer 1 (S1)", sub: "192.168.1.50 + GW + DNS", cls: "l3", isNew: true }, { t: "Offer 2 (S2)", sub: "192.168.1.51 + GW + DNS", cls: "l2", isNew: true }],
              kv: [{ k: "Message 2 (O)", v: "DHCPOFFER", hl: true }, { k: "Lease Bundle", v: "IP + Mask + Gateway + DNS", hl: true }, { k: "Ports", v: "UDP 67 → UDP 68" }, { k: "Client Choice", v: "Usually picks first offer (S1)" }],
              en: "Each available DHCP server responds with a DHCPOFFER containing an available IPv4 address, Subnet Mask, Default Gateway, DNS server, and Lease Duration. The client selects one (here Server 1).",
              ar: "تاني خطوة (O): كل سيرفر DHCP متاح بيرد بـ DHCPOFFER فيه IP مقترح + Subnet Mask + Gateway + DNS + مدة الإيجار."
            },
            {
              tag: "R — Request",
              title: "R: DHCPREQUEST — BROADCAST to ALL Servers Declaring Winner!",
              nodes: [{ t: "New Client", sub: "Picks Server 1", active: true }, { t: "DHCP Server 1", sub: "Selected ✓", active: true }, { t: "DHCP Server 2", sub: "Releases .1.51", active: true }],
              arrows: [
                { from: 0, to: 1, y: 102, label: "BROADCAST: DHCPREQUEST (Accept S1)", color: "#d97706" },
                { from: 0, to: 2, y: 146, label: "BROADCAST → Tells S2: Release .1.51!", color: "#d97706" }
              ],
              pduTitle: "Why DHCPREQUEST MUST Be a Broadcast!", pduBadge: "Notifies Winner & Declines Others",
              pdu: [{ t: "Broadcast IP", sub: "0.0.0.0 → 255.255.255.255", cls: "l4", isNew: true }, { t: "DHCPREQUEST", sub: "Selected Server = S1 (.1.50)", cls: "l7", isNew: true }],
              kv: [{ k: "Message 3 (R)", v: "DHCPREQUEST", hl: true }, { k: "Delivery Type", v: "LAN BROADCAST (Critical!)", hl: true }, { k: "Server 1 Action", v: "Proceeds to confirm lease" }, { k: "Server 2 Action", v: "Returns .1.51 to free pool" }],
              en: "EXAM ACCURACY KEY: DHCPREQUEST is sent as a BROADCAST to ALL servers (not unicast!). This simultaneously tells Server 1 'I accept 192.168.1.50' AND informs Server 2 that its offer (.1.51) was declined so it returns that IP to the pool.",
              ar: "تالت خطوة (R) ومعلومة مهمة جدًا: الـ DHCPREQUEST بيتبعت Broadcast لكل السيرفرات عشان يأكد اختياره لسيرفر 1 وفي نفس الوقت يبلّغ سيرفر 2 يرجّع الـ IP بتاعه للـ Pool!"
            },
            {
              tag: "A — Ack",
              title: "A: DHCPACK — Server 1 Confirms Lease & Client Configures NIC",
              nodes: [{ t: "Configured Host", sub: "192.168.1.50/24 ✓", active: true }, { t: "DHCP Server 1", sub: "Lease Active ✓", active: true }, { t: "DHCP Server 2", sub: "Pool Ready" }],
              arrows: [{ from: 1, to: 0, y: 112, label: "DHCPACK: Lease Confirmed ✓", color: "#15803D" }],
              pduTitle: "Host Fully Configured", pduBadge: "D-O-R-A Complete ✓",
              pdu: [{ t: "DHCPACK", sub: "192.168.1.50/24 · GW .1.1 · DNS 8.8.8.8", cls: "l3", isNew: true }],
              kv: [{ k: "Message 4 (A)", v: "DHCPACK", hl: true }, { k: "Assigned IP", v: "192.168.1.50 / 24", hl: true }, { k: "If IP Unavailable", v: "Server sends DHCPNAK → restart" }, { k: "Note on DHCPv6", v: "No default gateway via DHCPv6" }],
              en: "Server 1 returns DHCPACK confirming the lease. The client applies the IPv4 address, mask, gateway, and DNS to its NIC. (If the IP was taken in the meantime, the server sends DHCPNAK and DORA restarts.)",
              ar: "رابع خطوة (A): سيرفر 1 يبعت DHCPACK لتأكيد الإيجار، والجهاز يفعّل الـ IP والـ Gateway والـ DNS ويبدأ يشتغل على الشبكة فورًا."
            }
          ]
        },
        {
          key: "ftp",
          label: "4. FTP Dual-Port (TCP 21 & 20)",
          footerNote: "Lecture 3 · Why FTP Uses Two Separate TCP Connections vs SMB",
          draw: function (st) { return drawSeqSvg(st.nodes, st.arrows); },
          steps: [
            {
              tag: "Control (21)",
              title: "Step 1 — Control Connection Opened on TCP Port 21 (Commands & Auth)",
              nodes: [{ t: "FTP Client", sub: "Command Channel", active: true }, { t: "FTP Server", sub: "TCP 21 & TCP 20", active: true }],
              arrows: [{ from: 0, to: 1, y: 112, label: "TCP Port 21: USER / PASS / RETR file.zip", color: "#0466C8" }],
              pduTitle: "Connection #1: Control Channel", pduBadge: "TCP Port 21 (Stays Open)",
              pdu: [{ t: "TCP Port 21", sub: "Control Connection", cls: "l4", isNew: true }, { t: "FTP Commands", sub: "Login & Directory Commands", cls: "l7", isNew: true }],
              kv: [{ k: "Control Port", v: "TCP Port 21", hl: true }, { k: "Carries", v: "Commands & Replies ONLY" }, { k: "Carries File Data?", v: "NO (Separate channel!)", hl: true }, { k: "Transport", v: "TCP (Reliable)" }],
              en: "FTP begins by opening a Control Connection on TCP Port 21. This channel carries ONLY login credentials, navigation commands, and status replies—never the actual file bytes.",
              ar: "الـ FTP بيفتح أول اتصال على بورت TCP 21 وده للـ Control فقط (تسجيل دخول وأوامر رفع/تحميل)، ومبيمشيش فيه ملفات."
            },
            {
              tag: "Data (20)",
              title: "Step 2 — Separate Data Connection Opened on TCP Port 20 (File Transfer)",
              nodes: [{ t: "FTP Client", sub: "Receiving file.zip", active: true }, { t: "FTP Server", sub: "Sending via TCP 20", active: true }],
              arrows: [
                { from: 0, to: 1, y: 100, label: "TCP 21: Control stays open", color: "#94a3b8" },
                { from: 1, to: 0, y: 146, label: "TCP Port 20: Actual File Data (file.zip)", color: "#15803D" }
              ],
              pduTitle: "Connection #2: Data Channel", pduBadge: "TCP Port 20 (Closes After File)",
              pdu: [{ t: "TCP Port 20", sub: "Data Connection", cls: "l4", isNew: true }, { t: "file.zip Bytes", sub: "Push (Upload) or Pull (Download)", cls: "l3", isNew: true }],
              kv: [{ k: "Data Port", v: "TCP Port 20", hl: true }, { k: "Carries", v: "Actual File Content", hl: true }, { k: "Direction", v: "Client↔Server (Push or Pull)" }, { k: "vs. SMB", v: "SMB shares LAN files & printers persistently" }],
              en: "To transfer the actual file, FTP opens a SECOND TCP connection on Port 20 (Data Connection), which closes once the file finishes while Port 21 stays open. By contrast, SMB uses a single persistent LAN session for shared files and printers.",
              ar: "لما تبدأ تنزّل أو ترفع ملف، الـ FTP يفتح اتصال تاني منفصل على TCP 20 لنقل الداتا نفسها (عكس SMB اللي بيعمل جلسة مستمرة واحدة لمشاركة الملفات والطابعات في الـ LAN)."
            }
          ]
        }
      ]
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    const m1 = document.getElementById("lab-lec1");
    if (m1) initLab1(m1);
    const m2 = document.getElementById("lab-lec2");
    if (m2) initLab2(m2);
    const m3 = document.getElementById("lab-lec3");
    if (m3) initLab3(m3);
  });
})();
