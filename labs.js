/* ==========================================================================
   Networks Exam Summary — Offline Interactive Simulation Labs
   Lab 2: End-to-End Encapsulation, Routing (IP vs MAC), & Flow Control
   Lab 3: Application Layer Real-World Protocol Scenarios (HTTP+DNS, DHCP, Email)
   ========================================================================== */
(function () {
  document.addEventListener("DOMContentLoaded", function () {
    initLab2();
    initLab3();
  });

  /* ========================================================================
     LECTURE 2 LAB — End-to-End Data Journey & Encapsulation Simulator
     ======================================================================== */
  function initLab2() {
    const root = document.getElementById("lab-lec2");
    if (!root) return;

    let stepIdx = 0;
    let protoMode = "TCP"; // "TCP" | "UDP"
    let timer = null;

    function getSteps() {
      const isTcp = protoMode === "TCP";
      const l4Header = isTcp
        ? { cls: "l4", title: "TCP Header", sub: "51420 → 80 | Seq #1 | Win: 10Mbps" }
        : { cls: "l4", title: "UDP Header", sub: "51420 → 80 | Len: 64B (No Flow Ctrl)" };

      return [
        {
          short: "1. L7 App",
          node: "hostA",
          layer: 7,
          layerName: "Layer 7 — Application",
          pdu: "Data",
          protocol: "HTTP",
          flow: "User initiates request (100 Mbps PC → 10 Mbps Mobile/Server)",
          blocks: [{ cls: "l7", title: "HTTP Data", sub: "GET /exam.pdf", isNew: true }],
          en: "Host A's browser builds an application request ('GET /exam.pdf'). No network headers exist yet—this raw payload is simply called Data.",
          ar: "المتصفح على جهاز A يجهز طلب الصفحة كـ Data صافية قبل ما ينزل لباقي الطبقات."
        },
        {
          short: "2. L6 Pres",
          node: "hostA",
          layer: 6,
          layerName: "Layer 6 — Presentation",
          pdu: "Data",
          protocol: "ASCII / Compression / SSL",
          flow: "Translate → Compress → Encrypt payload",
          blocks: [{ cls: "l7", title: "Encrypted Data (SSL)", sub: "0x9F A4 3C 81…", isNew: true }],
          en: "Presentation Layer translates text to binary, compresses it to save bandwidth, and encrypts it via SSL so intermediate eavesdroppers cannot read it.",
          ar: "طبقة العرض بتترجم البيانات وتضغطها وتشفّرها عبر SSL عشان محدش يقدر يقرأها في الطريق."
        },
        {
          short: "3. L5 Sess",
          node: "hostA",
          layer: 5,
          layerName: "Layer 5 — Session",
          pdu: "Data",
          protocol: "Session Control (Full-Duplex)",
          flow: "AuthN / AuthZ verified · Session order issued",
          blocks: [{ cls: "l7", title: "Session + Encrypted Data", sub: "Full-Duplex | Session #42", isNew: true }],
          en: "Session Layer verifies authentication/authorization, sets Full-Duplex mode, and gives orders to open and manage the communication session.",
          ar: "طبقة الجلسة تتأكد من الصلاحيات وتحدد وضع الإرسال (Full-Duplex) وتدي أمر فتح الجلسة."
        },
        {
          short: "4. L4 Trans",
          node: "hostA",
          layer: 4,
          layerName: "Layer 4 — Transport (" + protoMode + ")",
          pdu: "Segment",
          protocol: isTcp ? "TCP (Connection-Oriented, Reliable)" : "UDP (Connectionless, Fast)",
          flow: isTcp
            ? "Flow Control ACTIVE: Throttles PC 100 Mbps → 10 Mbps + Seq #1"
            : "Flow Control OFF: Sends immediately at full rate (No ACK/Retransmission)",
          blocks: [
            Object.assign({}, l4Header, { isNew: true }),
            { cls: "l7", title: "Encrypted Data", sub: "Payload" }
          ],
          en: isTcp
            ? "Transport segments data, tags Source/Dest Ports (51420 → 80) & Sequence #1, and applies Flow Control (throttling 100 Mbps down to 10 Mbps so Host B's buffer doesn't overflow). PDU is now a Segment."
            : "UDP attaches minimal Source/Dest Ports (51420 → 80) with zero handshake, zero sequencing, and no flow control—faster, but lost segments are not recovered.",
          ar: isTcp
            ? "طبقة النقل بـ TCP بتقطّع البيانات وتضيف أرقام البورت والترتيب، وتعمل Flow Control فتنزّل سرعة الإرسال من 100 لـ 10 Mbps عشان تناسب المستقبل. اسم البيانات بقى Segment."
            : "مع UDP بيضيف البورتات ويبعت فورًا بأقصى سرعة بدون فتح اتصال ولا Flow Control ولا ضمان وصول."
        },
        {
          short: "5. L3 Net",
          node: "hostA",
          layer: 3,
          layerName: "Layer 3 — Network",
          pdu: "Packet",
          protocol: "IPv4 + Routing Check",
          flow: "Dst IP (192.168.20.20) is remote → Route to Gateway R1",
          blocks: [
            { cls: "l3", title: "IP Header", sub: "192.168.10.10 → 192.168.20.20", isNew: true },
            l4Header,
            { cls: "l7", title: "Data", sub: "Payload" }
          ],
          en: "Network Layer prepends Source IP (192.168.10.10) and Destination IP (192.168.20.20). These logical addresses stay CONSTANT for the entire end-to-end journey. PDU is now a Packet.",
          ar: "طبقة الشبكة بتضيف IP المرسل والمستقبل النهائي (هيفضلوا ثابتين طول الرحلة!)؛ اسم البيانات بقى Packet."
        },
        {
          short: "6. L2 Link",
          node: "hostA",
          layer: 2,
          layerName: "Layer 2 — Data Link (LAN 1 Ethernet)",
          pdu: "Frame",
          protocol: "Ethernet 802.3 + ARP",
          flow: "ARP resolved Gateway 192.168.10.1 → MAC BB:22",
          blocks: [
            { cls: "l2", title: "L2 Header (LAN 1)", sub: "MAC AA:11 → BB:22", isNew: true },
            { cls: "l3", title: "IP Header", sub: "192.168.10.10 → 192.168.20.20" },
            l4Header,
            { cls: "l7", title: "Data", sub: "Payload" },
            { cls: "l2", title: "L2 Trailer", sub: "Checksum / FCS", isNew: true }
          ],
          en: "Host A uses ARP to get Router R1's MAC (BB:22), then adds BOTH Frame Header (AA:11 → BB:22) and Frame Trailer (Checksum/FCS) for hop-to-hop delivery. PDU is now a Frame.",
          ar: "الجهاز يجيب MAC الراوتر (BB:22) بـ ARP، ويغلف الباكت بهيدر وتريلر فريم الإيثرنت؛ اسم البيانات بقى Frame."
        },
        {
          short: "7. L1 Bits",
          node: "link1",
          layer: 1,
          layerName: "Layer 1 — Physical (Copper Cable)",
          pdu: "Bits",
          protocol: "Electrical Signals (Copper)",
          flow: "Bit stream traveling across LAN 1 Copper medium",
          blocks: [
            { cls: "l1", title: "01001110 10110001 00101101 11001010…", sub: "Electrical Impulses on Copper Wire", isNew: true }
          ],
          en: "NIC encodes the entire Frame into raw 0s and 1s (Bits) and transmits them as electrical voltage impulses over the Copper cable toward Router R1.",
          ar: "كارت الشبكة بيحوّل الفريم كله لـ Bits ونبضات كهربائية بتمشي على كابل النحاس لحد راوتر R1."
        },
        {
          short: "8. Router R1",
          node: "router",
          layer: 3,
          layerName: "Router R1 (L1 → L2 → L3 → L2 → L1)",
          pdu: "Packet → New Frame",
          protocol: "IP Routing (OSPF) + New L2 Framing (Wi-Fi/LAN 2)",
          flow: "L2 stripped & rebuilt! MAC CHANGED (CC:33 → DD:44) · IP UNCHANGED",
          blocks: [
            { cls: "l2", title: "NEW L2 Header (LAN 2)", sub: "MAC CC:33 → DD:44 (CHANGED!)", isNew: true },
            { cls: "l3", title: "IP Header (SAME!)", sub: "192.168.10.10 → 192.168.20.20" },
            l4Header,
            { cls: "l7", title: "Data", sub: "Untouched" },
            { cls: "l2", title: "NEW Trailer", sub: "New FCS", isNew: true }
          ],
          en: "Router R1 ONLY decapsulates up to Layer 3! It checks L2 FCS, reads unchanged Dst IP (192.168.20.20), selects exit interface Port 2, and wraps the SAME IP Packet inside a NEW Frame (MAC CC:33 → DD:44).",
          ar: "اللحظة الأهم: الراوتر يفك الـ Frame القديم ويقرأ الـ IP (اللي ثابت ما اتغيرش!)، ويغلفه في Frame جديد بـ MAC جديد (CC:33 → DD:44) مناسب للوصلة التانية!"
        },
        {
          short: "9. Decap L1–L4",
          node: "hostB",
          layer: 4,
          layerName: "Host B — Decapsulation (L1 → L2 → L3 → L4)",
          pdu: "Frame → Packet → Segment",
          protocol: isTcp ? "Checksum ✓ → IP ✓ → TCP ACK" : "Checksum ✓ → IP ✓ → UDP Port 80",
          flow: isTcp
            ? "Checksum = 0000 ✓ · Dst IP matches ✓ · TCP sends ACK to Host A"
            : "Checksum = 0000 ✓ · Dst IP matches ✓ · UDP delivers directly (no ACK)",
          blocks: [
            Object.assign({}, l4Header, { isNew: true }),
            { cls: "l7", title: "Encrypted Data", sub: "Ready for L5–L7" }
          ],
          en: "Host B verifies Checksum (all zeros → Accept!), strips L2 & L3 headers after confirming MAC DD:44 & IP 192.168.20.20 match, then Transport reassembles Seq #1 and routes to Port 80.",
          ar: "المستقبل يفحص الـ Checksum (سليم ✓) ويفك هيدر الـ MAC والـ IP بالترتيب العكسي، وطبقة النقل توجّه البيانات لبورت 80."
        },
        {
          short: "10. Delivered",
          node: "hostB",
          layer: 7,
          layerName: "Host B — L6 Decrypt & L7 App Delivery",
          pdu: "Data (Delivered)",
          protocol: "SSL Decryption → HTTP Server (Port 80)",
          flow: "Complete End-to-End Transfer Successful ✓",
          blocks: [{ cls: "l7", title: "HTTP Data Received", sub: "GET /exam.pdf ✓", isNew: true }],
          en: "Layer 6 decrypts & decompresses the payload via SSL, and Layer 7 delivers the clean 'GET /exam.pdf' message to the Web Server application running on Port 80!",
          ar: "طبقة العرض تفك تشفير الـ SSL والضغط، وتوصل الرسالة صافية لبرنامج الويب سيرفر على بورت 80 بنجاح!"
        }
      ];
    }

    function renderTopologySvg(st) {
      const aAct = st.node === "hostA";
      const l1Act = st.node === "link1";
      const rAct = st.node === "router";
      const bAct = st.node === "hostB";
      const dotX = aAct ? 110 : l1Act ? 255 : rAct ? 400 : 690;
      const dotY = (l1Act) ? 74 : (rAct ? 74 : (st.layer <= 3 ? 110 : 54));

      function boxStroke(active) { return active ? "#0f766e" : "#cbd5e1"; }
      function boxFill(active) { return active ? "#f0fdfa" : "#f8fafc"; }

      return (
        '<svg viewBox="0 0 800 165" width="780" height="160" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Tahoma, sans-serif">' +
        // Links
        '<line x1="190" y1="74" x2="330" y2="74" stroke="' + (l1Act ? "#0f766e" : "#94a3b8") + '" stroke-width="' + (l1Act ? "4" : "2.5") + '"/>' +
        '<text x="260" y="60" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">LAN 1 (Copper)</text>' +
        '<line x1="470" y1="74" x2="610" y2="74" stroke="' + (bAct && st.layer === 4 ? "#0f766e" : "#94a3b8") + '" stroke-width="' + (bAct && st.layer === 4 ? "4" : "2.5") + '" stroke-dasharray="6,4"/>' +
        '<text x="540" y="60" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">LAN 2 (Wireless)</text>' +

        // Host A
        '<rect x="20" y="18" width="170" height="122" rx="10" fill="' + boxFill(aAct) + '" stroke="' + boxStroke(aAct) + '" stroke-width="' + (aAct ? "2.5" : "1.5") + '"/>' +
        '<text x="105" y="40" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">Host A (Sender)</text>' +
        '<text x="105" y="58" text-anchor="middle" font-size="11" fill="#334155">IP: 192.168.10.10</text>' +
        '<text x="105" y="74" text-anchor="middle" font-size="11" fill="#0369a1" font-weight="700">MAC: AA:11</text>' +
        '<text x="105" y="92" text-anchor="middle" font-size="10.5" fill="#64748b">Speed: 100 Mbps</text>' +
        '<rect x="42" y="102" width="126" height="24" rx="5" fill="' + (aAct ? "#0f766e" : "#e2e8f0") + '"/>' +
        '<text x="105" y="118" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + (aAct ? "#ffffff" : "#475569") + '">' + (aAct ? "Active: Layer " + st.layer : "OSI L7 → L1") + '</text>' +

        // Router R1
        '<rect x="330" y="24" width="140" height="114" rx="10" fill="' + boxFill(rAct) + '" stroke="' + boxStroke(rAct) + '" stroke-width="' + (rAct ? "2.5" : "1.5") + '"/>' +
        '<text x="400" y="45" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">Router R1 (L3)</text>' +
        '<text x="400" y="64" text-anchor="middle" font-size="10.5" fill="#0369a1" font-weight="700">P1: .10.1 | BB:22</text>' +
        '<text x="400" y="80" text-anchor="middle" font-size="10.5" fill="#0369a1" font-weight="700">P2: .20.1 | CC:33</text>' +
        '<rect x="348" y="94" width="104" height="26" rx="5" fill="' + (rAct ? "#ea580c" : "#e2e8f0") + '"/>' +
        '<text x="400" y="111" text-anchor="middle" font-size="10" font-weight="700" fill="' + (rAct ? "#ffffff" : "#475569") + '">' + (rAct ? "Rebuilding L2!" : "L1 ↔ L3 Only") + '</text>' +

        // Host B
        '<rect x="610" y="18" width="170" height="122" rx="10" fill="' + boxFill(bAct) + '" stroke="' + boxStroke(bAct) + '" stroke-width="' + (bAct ? "2.5" : "1.5") + '"/>' +
        '<text x="695" y="40" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">Host B (Receiver)</text>' +
        '<text x="695" y="58" text-anchor="middle" font-size="11" fill="#334155">IP: 192.168.20.20</text>' +
        '<text x="695" y="74" text-anchor="middle" font-size="11" fill="#0369a1" font-weight="700">MAC: DD:44</text>' +
        '<text x="695" y="92" text-anchor="middle" font-size="10.5" fill="#64748b">Speed: 10 Mbps | :80</text>' +
        '<rect x="632" y="102" width="126" height="24" rx="5" fill="' + (bAct ? "#0f766e" : "#e2e8f0") + '"/>' +
        '<text x="695" y="118" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + (bAct ? "#ffffff" : "#475569") + '">' + (bAct ? "Active: Layer " + st.layer : "OSI L1 → L7") + '</text>' +

        // Moving indicator badge
        '<circle cx="' + dotX + '" cy="' + (l1Act ? 74 : 151) + '" r="6" fill="#0f766e"/>' +
        '<text x="' + dotX + '" y="' + (l1Act ? 96 : 156) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0f766e">' + (l1Act ? "⚡ Bits" : "") + '</text>' +
        '</svg>'
      );
    }

    function render() {
      const steps = getSteps();
      const st = steps[stepIdx];

      // Rail
      const rail = root.querySelector(".lab-steps-rail");
      rail.innerHTML = steps
        .map(function (s, i) {
          const cls = i === stepIdx ? "current" : i < stepIdx ? "done" : "";
          return '<button type="button" class="lab-step-dot ' + cls + '" data-step="' + i + '">' + s.short + "</button>";
        })
        .join("");
      rail.querySelectorAll("button").forEach(function (b) {
        b.addEventListener("click", function () {
          stopPlay();
          stepIdx = Number(b.dataset.step);
          render();
        });
      });

      // Stage
      root.querySelector(".lab-stage").innerHTML = renderTopologySvg(st);

      // PDU strip
      root.querySelector(".pdu-bar-label").innerHTML =
        "<span>Live PDU Composition</span><span>PDU: <strong>" + st.pdu + "</strong></span>";
      root.querySelector(".pdu-blocks").innerHTML = st.blocks
        .map(function (bl) {
          return (
            '<div class="pdu-seg ' + bl.cls + (bl.isNew ? " is-new" : "") + '">' +
            bl.title + "<small>" + bl.sub + "</small></div>"
          );
        })
        .join("");

      // Inspector
      root.querySelector(".lab-meta-row").innerHTML =
        '<span class="lab-kv"><strong>Layer:</strong> ' + st.layerName + "</span>" +
        '<span class="lab-kv"><strong>Protocol:</strong> ' + st.protocol + "</span>" +
        '<span class="lab-kv"><strong>Control:</strong> ' + st.flow + "</span>";
      root.querySelector(".lab-explain-en").textContent = st.en;
      root.querySelector(".lab-explain-ar").textContent = st.ar;

      // Buttons
      root.querySelector("[data-act='prev']").disabled = stepIdx === 0;
      root.querySelector("[data-act='next']").disabled = stepIdx === steps.length - 1;
    }

    function stopPlay() {
      if (timer) {
        clearInterval(timer);
        timer = null;
        const pBtn = root.querySelector("[data-act='play']");
        if (pBtn) pBtn.textContent = "▶ تشغيل";
      }
    }

    root.querySelectorAll(".lab-tab[data-proto]").forEach(function (t) {
      t.addEventListener("click", function () {
        protoMode = t.dataset.proto;
        root.querySelectorAll(".lab-tab[data-proto]").forEach(function (x) {
          x.classList.toggle("active", x.dataset.proto === protoMode);
        });
        render();
      });
    });

    root.querySelector("[data-act='prev']").addEventListener("click", function () {
      stopPlay();
      if (stepIdx > 0) { stepIdx--; render(); }
    });
    root.querySelector("[data-act='next']").addEventListener("click", function () {
      stopPlay();
      if (stepIdx < getSteps().length - 1) { stepIdx++; render(); }
    });
    root.querySelector("[data-act='reset']").addEventListener("click", function () {
      stopPlay();
      stepIdx = 0;
      render();
    });
    root.querySelector("[data-act='play']").addEventListener("click", function (e) {
      if (timer) {
        stopPlay();
      } else {
        if (stepIdx === getSteps().length - 1) stepIdx = 0;
        e.target.textContent = "⏸ إيقاف";
        render();
        timer = setInterval(function () {
          if (stepIdx < getSteps().length - 1) {
            stepIdx++;
            render();
          } else {
            stopPlay();
          }
        }, 2100);
      }
    });

    render();
  }

  /* ========================================================================
     LECTURE 3 LAB — Multi-Scenario Application Layer Simulator
     ======================================================================== */
  function initLab3() {
    const root = document.getElementById("lab-lec3");
    if (!root) return;

    let scenario = "http"; // "http" | "dhcp" | "email"
    let emailMode = "IMAP"; // "IMAP" | "POP3"
    let stepIdx = 0;
    let timer = null;

    function getScenarioData() {
      if (scenario === "http") {
        return {
          nodes: [
            { id: "c", label: "Web Client", sub: "Browser" },
            { id: "d", label: "DNS Server", sub: "UDP / TCP 53" },
            { id: "w", label: "Web Server", sub: "198.133.219.25 :80" }
          ],
          steps: [
            {
              short: "1. Parse URL",
              from: 0, to: 0, arrow: "Parse 3 URL parts",
              proto: "URL Parser", port: "Local Browser",
              pdu: [{ cls: "l7", title: "Scheme: http", sub: "Protocol" }, { cls: "l3", title: "Host: www.cisco.com", sub: "FQDN" }, { cls: "l4", title: "File: /index.html", sub: "Resource" }],
              en: "User enters http://www.cisco.com/index.html. The browser splits the URL into Protocol (http), Server Name (www.cisco.com), and Filename (index.html).",
              ar: "المتصفح يفسّر الـ URL لـ 3 أجزاء: البروتوكول + اسم السيرفر + اسم الملف المطلوب."
            },
            {
              short: "2. DNS Query",
              from: 0, to: 1, arrow: "DNS Query: www.cisco.com?",
              proto: "DNS", port: "UDP 53",
              pdu: [{ cls: "l4", title: "UDP 53", sub: "Fast Query" }, { cls: "l7", title: "DNS Query", sub: "Resolve www.cisco.com → IP?" }],
              en: "Because TCP/IP needs a numeric IP, the browser sends a DNS Query over UDP port 53 to its configured DNS server (which traverses Root → .com TLD → cisco.com if not cached).",
              ar: "المتصفح يسأل سيرفر الـ DNS على UDP 53: إيه عنوان الـ IP بتاع www.cisco.com؟"
            },
            {
              short: "3. DNS Reply",
              from: 1, to: 0, arrow: "Reply: 198.133.219.25",
              proto: "DNS Response", port: "UDP 53",
              pdu: [{ cls: "l3", title: "Resolved IP", sub: "198.133.219.25", isNew: true }, { cls: "l7", title: "DNS Answer", sub: "A Record for www.cisco.com" }],
              en: "DNS Server replies with the IP address 198.133.219.25. (You can test this manually anytime using the 'nslookup' command!)",
              ar: "سيرفر الـ DNS يرد بالـ IP الرقمي، ودي نفس الخطوة اللي بنختبرها بأمر nslookup."
            },
            {
              short: "4. HTTP GET",
              from: 0, to: 2, arrow: "GET /index.html HTTP/1.1",
              proto: "HTTP (over TCP)", port: "TCP 80",
              pdu: [{ cls: "l4", title: "TCP 80", sub: "Reliable Conn" }, { cls: "l7", title: "HTTP Request", sub: "GET /index.html HTTP/1.1", isNew: true }],
              en: "Browser opens a TCP connection to 198.133.219.25:80 and sends an HTTP GET request asking for index.html. (Note: HTTP is plaintext—use HTTPS for encrypted traffic.)",
              ar: "المتصفح يتصل بالسيرفر على TCP 80 ويبعت طلب GET لجلب صفحة index.html."
            },
            {
              short: "5. 200 OK + Render",
              from: 2, to: 0, arrow: "HTTP/1.1 200 OK + HTML",
              proto: "HTTP Response", port: "TCP 80",
              pdu: [{ cls: "l7", title: "HTTP/1.1 200 OK", sub: "Content-Type: text/html", isNew: true }, { cls: "l3", title: "<html>...</html>", sub: "Browser Deciphers & Renders" }],
              en: "Web Server responds with status '200 OK' and the HTML code. The browser deciphers the HTML and formats the web page on screen.",
              ar: "السيرفر يرد بـ 200 OK وكود الـ HTML، والمتصفح يفسره ويعرض الصفحة للمستخدم."
            }
          ]
        };
      }

      if (scenario === "dhcp") {
        return {
          nodes: [
            { id: "c", label: "New Laptop", sub: "IP: 0.0.0.0 | UDP 68" },
            { id: "s1", label: "DHCP Server 1", sub: "Pool .50–.80 | UDP 67" },
            { id: "s2", label: "DHCP Server 2", sub: "Pool .90–.120 | UDP 67" }
          ],
          steps: [
            {
              short: "1. DISCOVER",
              from: 0, to: 2, arrow: "BROADCAST: DHCPDISCOVER (Who is DHCP?)",
              proto: "DHCPv4", port: "UDP 68 → 67 (Broadcast)",
              pdu: [{ cls: "l3", title: "Broadcast", sub: "0.0.0.0 → 255.255.255.255" }, { cls: "l4", title: "UDP 68→67", sub: "Connectionless" }, { cls: "l7", title: "DHCPDISCOVER", sub: "Seeking IP Lease", isNew: true }],
              en: "Laptop has NO IP address yet, so it broadcasts a DHCPDISCOVER message across the entire LAN to discover any available DHCP servers.",
              ar: "الجهاز لسه معهوش IP فبيبعت DHCPDISCOVER كـ Broadcast للشبكة كلها يدور على أي DHCP Server."
            },
            {
              short: "2. OFFER",
              from: 1, to: 0, arrow: "DHCPOFFER: 192.168.1.50 (S1) & .90 (S2)",
              proto: "DHCPv4", port: "UDP 67 → 68",
              pdu: [{ cls: "l7", title: "Offer from S1", sub: "IP: 192.168.1.50", isNew: true }, { cls: "l4", title: "Offer from S2", sub: "IP: 192.168.1.90" }],
              en: "Both DHCP servers reply with DHCPOFFER messages proposing available IP leases from their configured pools. The client must choose ONE offer (selects Server 1).",
              ar: "السيرفرين بيردوا بعروض DHCPOFFER من الـ Pool بتاعهم، والعميل بيختار عرض واحد بس (سيرفر 1)."
            },
            {
              short: "3. REQUEST",
              from: 0, to: 1, arrow: "DHCPREQUEST: Accepting S1 (192.168.1.50)",
              proto: "DHCPv4", port: "UDP 68 → 67",
              pdu: [{ cls: "l7", title: "DHCPREQUEST", sub: "Selected: Server 1 (.50)", isNew: true }, { cls: "l2", title: "Side Effect", sub: "Server 2 releases .90 back to pool" }],
              en: "Client broadcasts DHCPREQUEST explicitly naming Server 1 and its offered IP (192.168.1.50)—so Server 2 immediately knows its offer was declined and frees .90.",
              ar: "العميل يحدد صراحةً إنه قبل عرض سيرفر 1، فـ سيرفر 2 يفهم فورًا ويرجّع الـ IP بتاعه للـ Pool."
            },
            {
              short: "4. ACK (Lease)",
              from: 1, to: 0, arrow: "DHCPACK: Lease Finalized ✓",
              proto: "DHCPv4", port: "UDP 67 → 68",
              pdu: [{ cls: "l3", title: "IP: 192.168.1.50", sub: "Mask: 255.255.255.0", isNew: true }, { cls: "l7", title: "Gateway & DNS", sub: "GW: .1.1 | DNS: 8.8.8.8" }],
              en: "Server 1 returns DHCPACK finalizing the lease (IP, Subnet Mask, Default Gateway, DNS). If the offer expired, it would send DHCPNAK forcing restart from DISCOVER. (Note: DHCPv6 uses SOLICIT/ADVERTISE/INFO-REQ/REPLY and omits Default Gateway.)",
              ar: "سيرفر 1 يبعت DHCPACK ويخصص الـ IP والـ Mask والـ Gateway. (ولو العرض انتهى يبعت DHCPNAK ونبدأ من الأول)."
            }
          ]
        };
      }

      // Email scenario (SMTP + IMAP/POP3)
      const isImap = emailMode === "IMAP";
      return {
        nodes: [
          { id: "a", label: "Alice (Sender)", sub: "ISP A Client" },
          { id: "m1", label: "ISP A Server", sub: "SMTP :25" },
          { id: "m2", label: "ISP B Server", sub: isImap ? "IMAP Mailbox" : "POP3 :110" },
          { id: "b", label: "Bob (2 Devices)", sub: "Laptop + Phone" }
        ],
        steps: [
          {
            short: "1. SMTP Send",
            from: 0, to: 1, arrow: "SMTP (Port 25): Header + Body",
            proto: "SMTP (Push)", port: "TCP 25",
            pdu: [{ cls: "l4", title: "SMTP Port 25", sub: "Client → ISP A" }, { cls: "l7", title: "Header + Body", sub: "From: alice@a.com → bob@b.com", isNew: true }],
            en: "Alice's email client connects to ISP A's mail server on well-known port 25 and pushes the email (requiring Message Header with sender/recipient addresses + Message Body).",
            ar: "جهاز أليس يتصل بسيرفر ISP A على بورت 25 ويدفع الإيميل (Header + Body) ببروتوكول SMTP."
          },
          {
            short: "2. SMTP Forward",
            from: 1, to: 2, arrow: "SMTP Forward (Spools if ISP B offline)",
            proto: "SMTP Relay", port: "TCP 25",
            pdu: [{ cls: "l7", title: "Not Local User", sub: "Forward to ISP B" }, { cls: "l4", title: "Spooling Ready", sub: "Queues if busy/offline", isNew: true }],
            en: "ISP A sees bob@b.com is not a local account, so it forwards the message via SMTP to ISP B's mail server. If ISP B is offline or busy, SMTP spools the message for later retry.",
            ar: "سيرفر ISP A يلاقي بوب مش محلي فيحوّل الرسالة لـ ISP B بـ SMTP (ولو مشغول يركنها بـ Spooling ويجرب بعدين)."
          },
          {
            short: "3. Store in DB",
            from: 2, to: 2, arrow: "Store-and-Forward Mailbox",
            proto: "Mail Database", port: "ISP B Storage",
            pdu: [{ cls: "l3", title: "Stored on Server", sub: "Bob's Mailbox DB", isNew: true }],
            en: "ISP B stores the message inside Bob's mailbox database—even if Bob's laptop and phone are currently powered off (Store-and-Forward).",
            ar: "سيرفر ISP B يحفظ الإيميل في صندوق بوب لحد ما يفتح أي جهاز ويسحبه."
          },
          {
            short: "4. " + emailMode + " Retrieve",
            from: 2, to: 3, arrow: isImap ? "IMAP: Download COPY (Syncs Laptop + Phone)" : "POP3 (TCP 110): Download & DELETE from Server!",
            proto: isImap ? "IMAP (Pull + Sync)" : "POP3 (Pull + Delete)",
            port: isImap ? "IMAP" : "TCP 110",
            pdu: isImap
              ? [{ cls: "l3", title: "Server Keeps Original ✓", sub: "Centralized Backup", isNew: true }, { cls: "l7", title: "Laptop & Phone Synced", sub: "Manual delete syncs both" }]
              : [{ cls: "l2", title: "Laptop Downloads Mail", sub: "Local Copy Only" }, { cls: "l4", title: "Server DELETED Mail ✕", sub: "Phone sees empty inbox!", isNew: true }],
            en: isImap
              ? "With IMAP, Bob's laptop downloads a COPY while the original stays on ISP B's server—so Bob's phone sees the exact same email, and deleting it syncs everywhere."
              : "With POP3 (TCP 110), once Bob's laptop downloads the email, the server DELETES it! Bob's phone cannot see it, and there is no centralized backup.",
            ar: isImap
              ? "مع IMAP اللاب ينزّل نسخة والأصل يفضل على السيرفر، فالموبايل يشوف نفس الإيميل والحذف بيتزامن على الاتنين."
              : "مع POP3 (بورت 110) أول ما اللاب ينزّل الإيميل السيرفر بيمسحه! فالموبايل مش هيلاقيه ومفيش نسخ احتياطي مركزي."
          }
        ]
      };
    }

    function renderSeqSvg(data, st) {
      const n = data.nodes.length;
      const w = 780;
      const pad = 85;
      const gap = (w - pad * 2) / (n - 1);
      const xs = data.nodes.map(function (_, i) { return pad + i * gap; });
      const fx = xs[st.from];
      const tx = xs[st.to];

      let svg = '<svg viewBox="0 0 780 148" width="760" height="144" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Tahoma, sans-serif">';
      svg += '<defs><marker id="l3arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#0f766e"/></marker></defs>';

      data.nodes.forEach(function (nd, i) {
        const active = i === st.from || i === st.to;
        const x = xs[i];
        svg += '<rect x="' + (x - 68) + '" y="14" width="136" height="54" rx="9" fill="' + (active ? "#f0fdfa" : "#f8fafc") + '" stroke="' + (active ? "#0f766e" : "#cbd5e1") + '" stroke-width="' + (active ? "2.4" : "1.5") + '"/>';
        svg += '<text x="' + x + '" y="36" text-anchor="middle" font-size="12.5" font-weight="800" fill="#0f172a">' + nd.label + "</text>";
        svg += '<text x="' + x + '" y="54" text-anchor="middle" font-size="10.5" fill="#475569">' + nd.sub + "</text>";
        svg += '<line x1="' + x + '" y1="68" x2="' + x + '" y2="136" stroke="#e2e8f0" stroke-width="2" stroke-dasharray="4,4"/>';
      });

      if (st.from === st.to) {
        svg += '<rect x="' + (fx - 95) + '" y="86" width="190" height="30" rx="15" fill="#0f766e"/>';
        svg += '<text x="' + fx + '" y="105" text-anchor="middle" font-size="11.5" font-weight="700" fill="#ffffff">' + st.arrow + "</text>";
      } else {
        const dir = tx > fx ? 1 : -1;
        svg += '<line x1="' + (fx + dir * 8) + '" y1="106" x2="' + (tx - dir * 12) + '" y2="106" stroke="#0f766e" stroke-width="3" marker-end="url(#l3arr)"/>';
        const mid = (fx + tx) / 2;
        const bw = Math.min(400, Math.max(230, st.arrow.length * 6.8 + 24));
        const bx = Math.max(10, Math.min(770 - bw, mid - bw / 2));
        svg += '<rect x="' + bx + '" y="74" width="' + bw + '" height="24" rx="6" fill="#f0fdfa" stroke="#99f6e4"/>';
        svg += '<text x="' + (bx + bw / 2) + '" y="90" text-anchor="middle" font-size="11" font-weight="700" fill="#115e59">' + st.arrow + "</text>";
      }
      svg += "</svg>";
      return svg;
    }

    function render() {
      const data = getScenarioData();
      if (stepIdx >= data.steps.length) stepIdx = 0;
      const st = data.steps[stepIdx];

      // Email sub-toggle visibility
      const subBar = root.querySelector("#lab3-email-mode");
      if (subBar) subBar.style.display = scenario === "email" ? "inline-flex" : "none";

      // Rail
      const rail = root.querySelector(".lab-steps-rail");
      rail.innerHTML = data.steps
        .map(function (s, i) {
          const cls = i === stepIdx ? "current" : i < stepIdx ? "done" : "";
          return '<button type="button" class="lab-step-dot ' + cls + '" data-step="' + i + '">' + s.short + "</button>";
        })
        .join("");
      rail.querySelectorAll("button").forEach(function (b) {
        b.addEventListener("click", function () { stopPlay(); stepIdx = Number(b.dataset.step); render(); });
      });

      root.querySelector(".lab-stage").innerHTML = renderSeqSvg(data, st);

      root.querySelector(".pdu-bar-label").innerHTML =
        "<span>Message / State Inspector</span><span><strong>" + st.proto + "</strong> · " + st.port + "</span>";
      root.querySelector(".pdu-blocks").innerHTML = st.pdu
        .map(function (bl) {
          return '<div class="pdu-seg ' + bl.cls + (bl.isNew ? " is-new" : "") + '">' + bl.title + "<small>" + bl.sub + "</small></div>";
        })
        .join("");

      root.querySelector(".lab-explain-en").textContent = st.en;
      root.querySelector(".lab-explain-ar").textContent = st.ar;

      root.querySelector("[data-act='prev']").disabled = stepIdx === 0;
      root.querySelector("[data-act='next']").disabled = stepIdx === data.steps.length - 1;
    }

    function stopPlay() {
      if (timer) {
        clearInterval(timer);
        timer = null;
        const pBtn = root.querySelector("[data-act='play']");
        if (pBtn) pBtn.textContent = "▶ تشغيل";
      }
    }

    root.querySelectorAll(".lab-tab[data-scene]").forEach(function (t) {
      t.addEventListener("click", function () {
        stopPlay();
        scenario = t.dataset.scene;
        stepIdx = 0;
        root.querySelectorAll(".lab-tab[data-scene]").forEach(function (x) {
          x.classList.toggle("active", x.dataset.scene === scenario);
        });
        render();
      });
    });

    root.querySelectorAll(".lab-tab[data-email]").forEach(function (t) {
      t.addEventListener("click", function () {
        emailMode = t.dataset.email;
        root.querySelectorAll(".lab-tab[data-email]").forEach(function (x) {
          x.classList.toggle("active", x.dataset.email === emailMode);
        });
        render();
      });
    });

    root.querySelector("[data-act='prev']").addEventListener("click", function () {
      stopPlay();
      if (stepIdx > 0) { stepIdx--; render(); }
    });
    root.querySelector("[data-act='next']").addEventListener("click", function () {
      stopPlay();
      if (stepIdx < getScenarioData().steps.length - 1) { stepIdx++; render(); }
    });
    root.querySelector("[data-act='reset']").addEventListener("click", function () {
      stopPlay();
      stepIdx = 0;
      render();
    });
    root.querySelector("[data-act='play']").addEventListener("click", function (e) {
      if (timer) {
        stopPlay();
      } else {
        const len = getScenarioData().steps.length;
        if (stepIdx === len - 1) stepIdx = 0;
        e.target.textContent = "⏸ إيقاف";
        render();
        timer = setInterval(function () {
          if (stepIdx < getScenarioData().steps.length - 1) {
            stepIdx++;
            render();
          } else {
            stopPlay();
          }
        }, 2200);
      }
    });

    render();
  }
})();
