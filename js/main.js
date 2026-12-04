(() => {
  const W = window.WEDDING || {};
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const motion = hasGsap && !reduce;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fill = (s) => String(s).replace(/\{bride\}/g, W.BRIDE_NAME || "").replace(/\{groom\}/g, W.GROOM_NAME || "");
  const tz = W.TIMEZONE || undefined;
  const fmt = (d, o) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, ...o }).format(d);
  const rand = (a, b) => a + Math.random() * (b - a);

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  scrollTo(0, 0);
  if (hasGsap) {
    document.documentElement.classList.remove("no-gsap");
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.clearScrollMemory("manual"); // every visit starts at the top
  }

  /* ════════ 1. Settings from .env ════════ */
  $$("[data-bind]").forEach((el) => W[el.dataset.bind] && (el.textContent = W[el.dataset.bind]));
  // anything bound to an empty setting (hashtag, music credit…) is hidden
  $$("[data-hide-empty]").forEach((el) => !W[el.dataset.hideEmpty] && el.remove());
  $$("[data-initial]").forEach((el) => (el.textContent = ((el.dataset.initial === "bride" ? W.BRIDE_NAME : W.GROOM_NAME) || "?")[0]));
  document.title = `${W.BRIDE_NAME} & ${W.GROOM_NAME} · Wedding`;
  // the M&D mark turns cream while it sits over a dark section (its & stays red)
  const markEl = $(".mark"), darks = $$(".savedate, .footer");
  const markTone = () => markEl.classList.toggle("on-dark", darks.some((d) => { const r = d.getBoundingClientRect(); return r.top <= 34 && r.bottom >= 34; }));
  addEventListener("scroll", markTone, { passive: true }); markTone();
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  // a map link is used only when one is given, and only an ordinary web address
  const mapUrl = (u) => (/^https:\/\//i.test(u || "") ? u : "");
  if (mapUrl(W.VENUE_MAP_URL)) $("#mapLink").href = mapUrl(W.VENUE_MAP_URL);
  else $("#mapLink").remove();
  const wedding = new Date(W.WEDDING_DATE);
  if (!isNaN(wedding)) {
    const dd = fmt(wedding, { day: "2-digit" }), mm = fmt(wedding, { month: "2-digit" }), yy = fmt(wedding, { year: "2-digit" });
    $("#coverDate").textContent = `${dd}.${mm}.${yy}`;
    $("#factDate").textContent = fmt(wedding, { day: "numeric", month: "long", year: "numeric" });
    $("#bigDate").innerHTML = `${dd}<em>.</em>${mm}<em>.</em>${yy}`;
    $("#bigDay").textContent = `${fmt(wedding, { weekday: "long" })}, ${fmt(wedding, { hour: "numeric", minute: "2-digit", hour12: true })} · ${W.VENUE_NAME || ""}`;
  }

  /* ════════ 2. Paintings (assets/art) ════════
     Each painting is assets/art/<name>.webp (or .png / .jpg). Phones get the
     smaller copy in assets/art/phone/ when there is one. A missing painting
     simply leaves its place empty.
     Only the four opening paintings load up front; the rest load when the
     guest scrolls within a screen of them. */
  const PHONE = matchMedia("(max-width: 760px)").matches;
  // touch screens get the swipeable baraat; keep in step with the same query in style.css
  const SWIPE = "(pointer: coarse)";
  // width × height of each painting, so its space is kept before it loads
  // (update these if a painting is replaced with one of another shape)
  const SIZE = {
    "palace-far": [1913, 822], "palace-near": [1914, 822], "couple-1": [1122, 1402], "couple-2": [1122, 1402],
    "baraat-city": [3600, 600], lamps: [1536, 1024], musicians: [1774, 887], dancers: [1784, 882],
    elephant: [1536, 1024], "groom-horse": [1312, 1199], doli: [1774, 887], gate: [1122, 1402],
  };
  const urls = (name) => [...(PHONE ? [`assets/art/phone/${name}.webp`] : []), ...["webp", "png", "jpg"].map((e) => `assets/art/${name}.${e}`)];
  // points an <img> at a painting: a dropped request is retried once, a missing file
  // moves on to the next format, and gone() runs when there is no such painting at all
  const setSrc = (img, name, gone) => {
    const list = urls(name); let i = 0, retried = false;
    img.onerror = () => {
      if (!retried) { retried = true; return setTimeout(() => (img.src = list[i]), 400); }
      retried = false;
      if (++i < list.length) img.src = list[i]; else gone && gone();
    };
    img.src = list[0];
  };

  const HERO = ["palace-far", "palace-near", "couple-1", "couple-2"];
  const art = {};
  const loadArt = (name) => new Promise((res) => { const img = new Image(); img.onload = () => res(img); setSrc(img, name, () => res(null)); });
  const artReady = Promise.all(HERO.map((n) => loadArt(n).then((img) => (art[n] = img))));
  const pic = (name, alt = "", cls = "") => {
    if (!art[name]) return null;
    const i = art[name].cloneNode(); i.alt = alt; i.decoding = "sync"; if (cls) i.className = cls; return i;
  };

  // runs fn once the section holding el comes within a screen of the view
  const waiting = new Map();
  const io = "IntersectionObserver" in window && new IntersectionObserver((seen) => seen.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target); waiting.get(e.target).forEach((fn) => fn()); waiting.delete(e.target);
  }), { rootMargin: "100% 0px" });
  const whenNear = (el, fn) => {
    if (!io) return fn();
    const host = el.closest("section, footer") || el;
    if (!waiting.has(host)) { waiting.set(host, []); io.observe(host); }
    waiting.get(host).push(fn);
  };
  // a painting that loads later; call arm() once it is on the page
  const later = (name, alt = "", gone) => {
    const i = new Image(); i.alt = alt; i.decoding = "async";
    if (SIZE[name]) [i.width, i.height] = SIZE[name];
    i.arm = () => whenNear(i, () => setSrc(i, name, () => { gone ? gone() : i.remove(); window.ScrollTrigger && ScrollTrigger.refresh(); }));
    return i;
  };

  /* ════════ The Saptarishi, with Vasishtha and Arundhati ════════
     At the wedding the couple is shown Arundhati, the faint companion of
     Vasishtha in the Saptarishi (Alcor beside Mizar in the Big Dipper),
     as the ideal of a devoted marriage. Painted softly into the sky: no
     lines or names, just the seven stars a little brighter than the rest,
     and Arundhati glowing warm beside Vasishtha. */
  function drawSky() {
    const R = [ // [x, y, size] in a 400×500 frame, roughly true to the real asterism
      [100, 70, 1.05], [106, 104, .95], [154, 113, .9], [160, 80, .75], [207, 74, 1.05], [250, 66, 1.15], [297, 96, 1],
    ];
    const AR = [259, 55];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // scattered stars, denser along a faint Milky Way running corner to corner
    let bg = "";
    for (let i = 0; i < 230; i++) {
      let x, y;
      if (i < 120) { const t = rnd(); x = t * 460 - 30; y = 330 - t * 300 + (rnd() - 0.5) * 90 * (1 - Math.abs(t - 0.5)); }
      else { x = rnd() * 400; y = rnd() * 340; }
      const r = 0.25 + Math.pow(rnd(), 3) * 1.1;
      bg += `<circle class="bg${i % 4 ? "" : " tw"}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" opacity="${(0.3 + rnd() * 0.6).toFixed(2)}" style="animation-delay:${(-rnd() * 3).toFixed(1)}s"/>`;
    }
    const star = (x, y, s) => `<g class="rishi" transform="translate(${x} ${y}) scale(${s})">
        <circle r="11" fill="url(#halo)"/>
        <ellipse rx="13" ry=".45" fill="url(#flare)"/><ellipse rx=".45" ry="13" fill="url(#flare)"/>
        <circle r="1.7" fill="#fffaf0"/></g>`;
    $("#stars").innerHTML = `
      <defs>
        <radialGradient id="halo"><stop offset="0" stop-color="#fff6e0" stop-opacity=".75"/><stop offset=".25" stop-color="#cfd8ff" stop-opacity=".25"/><stop offset="1" stop-color="#cfd8ff" stop-opacity="0"/></radialGradient>
        <radialGradient id="flare"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
        <radialGradient id="arGlow"><stop offset="0" stop-color="#ffe9b8" stop-opacity=".95"/><stop offset=".3" stop-color="#f2b26a" stop-opacity=".4"/><stop offset="1" stop-color="#c2361f" stop-opacity="0"/></radialGradient>
        <filter id="haze" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
      </defs>
      <g filter="url(#haze)" opacity=".55">
        <ellipse cx="200" cy="180" rx="260" ry="34" fill="#8f86c9" transform="rotate(-34 200 180)" opacity=".5"/>
        <ellipse cx="150" cy="225" rx="120" ry="22" fill="#c48aa6" transform="rotate(-34 150 225)" opacity=".45"/>
        <ellipse cx="270" cy="120" rx="90" ry="18" fill="#a9b4f0" transform="rotate(-34 270 120)" opacity=".4"/>
      </g>
      <g class="field">${bg}</g>
      <g class="chart">
        ${R.map(([x, y, s]) => star(x, y, s)).join("")}
        <circle class="ar-glow" cx="${AR[0]}" cy="${AR[1]}" r="10" fill="url(#arGlow)"/>
        <circle cx="${AR[0]}" cy="${AR[1]}" r="1.2" fill="#fff3d6"/>
      </g>`;
  }

  /* ════════ Festive trimmings: marigold torans, string lights, diyas ════════
     All drawn as SVG, painted with the shared gradients in index.html. */
  const f1 = (n) => n.toFixed(1);
  const PAINT = ["mgo", "mgy", "mgo", "mgo", "mgy", "mgo", "mgy", "mgo", "mgr"];
  // one marigold: a soft gradient ball with a ring of ruffled petals and a dark heart
  const bloom = (x, y, r, k, cls = "") => `<g transform="translate(${f1(x)} ${f1(y)})"><g class="b${cls}" transform="rotate(${(k * 53) % 360})">
      <circle r="${r}" fill="url(#${PAINT[k % PAINT.length]})"/>
      <circle r="${f1(r * .66)}" fill="none" stroke="rgba(140,50,0,.32)" stroke-width="${f1(r * .14)}" stroke-dasharray="${f1(r * .22)} ${f1(r * .2)}"/>
      <circle r="${f1(r * .26)}" fill="#9b3d0b" opacity=".55"/></g></g>`;
  const leaf = (x, y, rot, s = 1) =>
    `<path transform="translate(${f1(x)} ${f1(y)}) rotate(${rot}) scale(${s})" d="M0 0C7 9 7 25 0 36C-7 25-7 9 0 0Z" fill="url(#leafG)"/><path transform="translate(${f1(x)} ${f1(y)}) rotate(${rot}) scale(${s})" d="M0 2V33" stroke="rgba(230,240,200,.35)" stroke-width=".8"/>`;
  // a hanging string of blooms ending in a red rose and a little bell
  const strand = (x, y, n, r, k0) => {
    let s = "";
    for (let i = 0; i < n; i++) s += bloom(x, y + i * r * 1.7, r, k0 + i * 2);
    const ey = y + n * r * 1.7;
    return s + `<circle cx="${f1(x)}" cy="${f1(ey - r * .3)}" r="${f1(r * .75)}" fill="url(#mgr)"/><path d="M${f1(x - r * .55)} ${f1(ey + r * .6)}q${f1(r * .55)} ${f1(-r * 1.3)} ${f1(r * 1.1)} 0z" fill="#d6a640"/>`;
  };

  function toran(el) {
    const w = Math.max(320, el.clientWidth), phone = w < 700;
    const n = Math.max(2, Math.round(w / (phone ? 170 : 280))), sw = w / n, sag = phone ? 26 : 46, r = phone ? 7.5 : 11;
    let leaves = "", swag = "", hang = "", k = 0;
    for (let i = 0; i < n; i++) {
      const steps = Math.round(sw / (r * 1.35));
      for (let j = 0; j <= steps; j++) { const t = j / steps; swag += bloom(i * sw + t * sw, 6 + Math.sin(Math.PI * t) * sag, r, k++); }
    }
    for (let i = 0; i <= n; i++) {
      const x = i * sw;
      const ls = phone ? 1 : 1.5;
      leaves += leaf(x - 5, 2, 34, ls) + leaf(x + 5, 2, -34, ls) + leaf(x - 2, 4, 12, ls * 1.1) + leaf(x + 2, 4, -12, ls * 1.1);
      hang += `<g class="sway" style="transform-origin:${f1(x)}px 8px;animation-delay:${f1(-i * 1.3)}s">${strand(x, 14, phone ? 4 : 5, r * .9, i * 3)}</g>`;
    }
    const h = 14 + (phone ? 4 : 5) * r * .9 * 1.7 + r * 2.5;
    el.style.height = h + "px";
    el.innerHTML = `<svg viewBox="0 -2 ${w} ${f1(h + 2)}" width="${w}" height="${f1(h)}"><path d="M0 6H${w}" stroke="#7a4a2a" stroke-width="1" opacity=".5"/>${leaves}${swag}${hang}</svg>`;
  }

  // a sagging wire of warm bulbs that twinkle
  function lights(el) {
    const w = Math.max(320, el.clientWidth), n = Math.max(2, Math.round(w / 260)), sw = w / n, sag = 26;
    let wire = "", bulbs = "", k = 0;
    for (let i = 0; i < n; i++) {
      const x0 = i * sw;
      wire += `M${f1(x0)} 4Q${f1(x0 + sw / 2)} ${f1(4 + sag * 2)} ${f1(x0 + sw)} 4`;
      const m = Math.round(sw / 34);
      for (let j = 1; j < m; j++) {
        const t = j / m, x = x0 + t * sw, y = 4 + 4 * t * (1 - t) * sag;
        bulbs += `<g transform="translate(${f1(x)} ${f1(y + 5)})"><circle class="glow" r="11" fill="url(#bulbG)" style="animation-delay:${f1(-(k * 0.37) % 3)}s"/><circle r="2.2" fill="#fff4cf"/></g>`;
        k++;
      }
    }
    el.innerHTML = `<svg viewBox="0 0 ${w} 70" width="${w}" height="70"><path d="${wire}" fill="none" stroke="rgba(30,18,12,.55)" stroke-width="1"/>${bulbs}</svg>`;
  }

  const diya = (i) => `<svg viewBox="0 0 80 80" class="diya"><ellipse cx="40" cy="62" rx="30" ry="5" fill="rgba(0,0,0,.25)"/>
      <circle class="halo" cx="40" cy="30" r="30" fill="url(#bulbG)" style="animation-delay:${-i * .4}s"/>
      <path d="M8 46Q40 74 72 46Q58 52 40 52Q22 52 8 46Z" fill="url(#clayG)"/><path d="M8 46Q22 50 40 50Q58 50 72 46" fill="none" stroke="#e6a24a" stroke-width="1.4"/>
      <path class="flame" style="animation-delay:${-i * .27}s" d="M40 18C46 30 47 38 40 47C33 38 34 30 40 18Z" fill="url(#flameG)"/></svg>`;

  const lotus = `<svg viewBox="0 0 120 40"><g fill="none" stroke="currentColor" stroke-width="1.1">
      <path d="M60 34C52 26 52 14 60 4C68 14 68 26 60 34Z"/><path d="M60 34C50 32 42 24 40 12C50 14 58 22 60 34Z"/><path d="M60 34C70 32 78 24 80 12C70 14 62 22 60 34Z"/>
      <path d="M60 34C46 36 34 32 28 24C40 22 52 26 60 34Z"/><path d="M60 34C74 36 86 32 92 24C80 22 68 26 60 34Z"/></g>
      <circle cx="60" cy="38" r="1.6" fill="currentColor"/></svg>`;

  // the garland draped over the hero's arch: the arch top is a half circle, centre (200,200), r 200
  function archGarland() {
    let s = "", k = 0;
    const N = 46;
    for (let i = 0; i <= N; i++) {
      const a = Math.PI + (i / N) * Math.PI, rr = 201 + Math.sin(i * 1.7) * 1.5;
      s += bloom(200 + Math.cos(a) * rr, 200 + Math.sin(a) * rr, 8.5, k++, " g");
    }
    const knot = (x, y, flip) => `<g class="g-hang">${leaf(x, y - 2, flip * 40, 1.2)}${leaf(x, y - 2, flip * 10, 1.3)}<g class="sway" style="transform-origin:${x}px ${y}px">${strand(x, y + 6, 5, 7.5, flip > 0 ? 3 : 7)}</g></g>`;
    $("#archGarland").innerHTML = `${knot(0, 200, 1)}${knot(400, 200, -1)}
      <g class="g-hang">${leaf(192, -4, 30, 1.3)}${leaf(208, -4, -30, 1.3)}${leaf(200, -6, 0, 1.4)}</g>${s}
      ${bloom(200, -1, 11, 6, " g")}`;
  }

  function trim() {
    $$("[data-toran]").forEach(toran);
    $$("[data-lights]").forEach(lights);
    $$(".ornament").forEach((el) => (el.innerHTML = lotus));
    $("#diyas").innerHTML = [0, 1, 2, 3, 4].map(diya).join("");
    archGarland();
    // soft fairy-light bokeh behind the hero, and petals drifting on the cover
    $("#bokeh").innerHTML = Array.from({ length: 16 }, (_, i) =>
      `<i style="left:${f1(rand(2, 98))}%;top:${f1(rand(4, 92))}%;--s:${f1(rand(6, 22))}px;animation-delay:${f1(-rand(0, 14))}s;animation-duration:${f1(rand(10, 18))}s"></i>`).join("");
    $("#coverPetals") && ($("#coverPetals").innerHTML = Array.from({ length: 22 }, (_, i) =>
      `<i style="left:${f1(rand(0, 100))}%;--d:${f1(rand(-80, 80))}px;--r:${f1(rand(200, 720))}deg;background:${["#e8a93a", "#f29521", "#c2361f", "#f7c533", "#e7708a"][i % 5]};animation-duration:${f1(rand(9, 16))}s;animation-delay:${f1(-rand(0, 16))}s"></i>`).join(""));
  }
  trim();

  /* painted flowers as faint watermarks: large, soft, bleeding off the edge of a section */
  const WATERMARKS = [
    [".hero", "hibiscus", "wm-hero"],
    [".events", "marigold-side", "wm-events"],
    [".savedate", "chameli", "wm-date"],
    [".rsvp-sec", "hibiscus-side", "wm-venue"],
    [".footer", "chameli-angled", "wm-foot"],
  ];
  WATERMARKS.forEach(([sec, flower, cls]) => {
    const host = $(sec); if (!host) return;
    host.classList.add("has-wm");
    host.insertAdjacentHTML("afterbegin", `<div class="wm ${cls}" aria-hidden="true"><img src="assets/art/flowers/${flower}.webp" alt="" loading="lazy" decoding="async"></div>`);
  });

  let lastW = innerWidth;
  addEventListener("resize", () => {
    if (Math.abs(innerWidth - lastW) < 40) return;
    lastW = innerWidth;
    $$("[data-toran]").forEach(toran); $$("[data-lights]").forEach(lights);
  });

  function paint() {
    drawSky();
    // the town behind the couple: far hillside first, the near courtyard in front
    const far = pic("palace-far", "", "far"), near = pic("palace-near", "", "near");
    far && $(".arch-ghat").append(far);
    near && $(".arch-ghat").append(near);
    const c1 = pic("couple-1", "The bride raises the varmala to place it on the groom", "c1");
    const c2 = pic("couple-2", "The garland rests on the groom", "c2");
    if (c1) $("#couple").append(c1);
    if (c2) $("#couple").append(c2);
    const town = $("#town");
    whenNear(town, () => { const t = new Image(); t.onload = () => (town.style.backgroundImage = `url("${t.src}")`); setSrc(t, "baraat-city"); });
    const gate = later("gate", "A welcome gate decorated with marigolds"); $("#gateArt").append(gate); gate.arm();

    const stops = [
      ["lamps", "The baraat sets out", "बारात · જાન", "As dusk turns to gold, the groom's family sets out with lamps lit and drums ready.", "Lamp bearers carrying roshni lamps"],
      ["musicians", "Dhol and shehnai", "ढोल · शहनाई", "The dhol keeps the beat while the shehnai sings the high, sweet song that has opened Indian weddings for centuries.", "Dhol and shehnai players"],
      ["dancers", "Garba in the streets", "ગરબા", "Cousins, aunties and friends twirl and clap. Nobody walks when they can dance.", "Garba dancers with dandiya sticks"],
      ["elephant", "The royal elephant", "गजराज", "Dressed in velvet and mirror-work, the elephant brings strength and good fortune.", "A decorated royal elephant"],
      ["groom-horse", "The groom arrives", "घोड़ी · ઘોડી", "With a sehra over his face and a sword at his side, the groom rides a white mare to his bride's door.", "The groom on a white mare under a royal parasol"],
      ["doli", "The doli", "डोली", "Carried on the shoulders of her brothers, the bride arrives in a palanquin hung with marigolds.", "The bride's doli carried by four bearers"],
    ];
    const num = ["i", "ii", "iii", "iv", "v", "vi", "vii"];
    const note = (n, title, local, text) =>
      `<div class="note"><p class="num">${n}</p><h3>${fill(title)}</h3><p class="local deva">${local}</p><p>${fill(text)}</p></div>`;
    const proc = $("#procession");
    stops.forEach(([slot, title, local, text, alt], k) => {
      const s = document.createElement("div");
      const img = later(slot, alt, () => s.remove());
      s.className = "stop";
      s.innerHTML = note(num[k], title, local, text) + `<div class="fig ${slot}"></div>`;
      $(".fig", s).append(img);
      proc.append(s); img.arm();
    });
    const fin = document.createElement("div");
    fin.className = "stop finale";
    fin.innerHTML = `<div class="note"><p class="num">${num[6]}</p><h3>Swagatam</h3><p class="local deva">स्वागतम्</p><p>And so, two families become one, beneath one mandap.</p></div>`;
    const f = document.createElement("div"); f.className = "fig gate";
    const g2 = later("gate", "A welcome gate decorated with marigolds", () => f.remove());
    f.append(g2); fin.append(f);
    proc.append(fin); g2.arm();
  }

  /* ════════ 3. Content: celebrations, countdown ════════ */
  // The celebrations come from the EVENT_<n>_… lines in .env.
  // side: bride | groom (coloured, and labelled with BRIDE_HOME / GROOM_HOME)
  const label = { bride: W.BRIDE_HOME || "", groom: W.GROOM_HOME || "" };
  $(".legend").innerHTML = ["bride", "groom"].filter((s) => label[s]).map((s) => `<span class="tag ${s}">${esc(label[s])}</span>`).join("");
  const offset = (String(W.WEDDING_DATE || "").match(/[+-]\d\d:\d\d$/) || ["+05:30"])[0];
  const script = (t) => (/[઀-૿]/.test(t) && !/[ऀ-ॿ]/.test(t) ? "guj" : "deva");
  // an event's painting: "art" names assets/art/events/<art>.webp (1200 px, shown large) and
  // assets/art/phone/events/<art>.webp (640 px, for phones and the small one in its row)
  const artOk = (a) => /^[a-z0-9-]+$/.test(a || "");
  const evArt = (a) => artOk(a)
    ? `<div class="ev-art"><img src="assets/art/phone/events/${a}.webp" alt="" loading="lazy" decoding="async" onerror="this.parentNode.remove()"></div>`
    : "";
  $("#eventGrid").innerHTML = (W.EVENTS || []).map((e) => {
    const hasTime = /^\d{1,2}:\d\d$/.test(e.time || "");
    const d = new Date(`${e.date}T${hasTime ? e.time.padStart(5, "0") : "12:00"}:00${offset}`);
    if (isNaN(d)) return "";
    const time = hasTime ? fmt(d, { hour: "numeric", minute: "2-digit", hour12: true }) : "Time to follow";
    const side = e.side === "groom" ? "groom" : "bride";
    const place = mapUrl(e.map)
      ? `<a class="place-link" href="${esc(mapUrl(e.map))}" target="_blank" rel="noopener">${esc(e.place)} <span aria-hidden="true">↗</span></a>`
      : esc(e.place);
    return `<li class="ev ${side}" data-reveal${artOk(e.art) ? ` data-art="${e.art}"` : ""}>
      <div class="ev-date"><b>${fmt(d, { day: "2-digit" })}</b><span>${fmt(d, { month: "short" })} · ${fmt(d, { weekday: "short" })}</span></div>
      <div class="ev-main">${e.local ? `<p class="ev-local ${script(e.local)}">${esc(e.local)}</p>` : ""}<h3>${esc(fill(e.name))}</h3>${e.text ? `<p>${esc(fill(e.text))}</p>` : ""}</div>
      <div class="ev-meta"><p>${time}</p><p>${place}</p>${label[side] ? `<p class="tag ${side}">${esc(label[side])}</p>` : ""}</div>
      ${evArt(e.art)}
    </li>`;
  }).join("");

  /* the stage: the painting of the event being read, shown large beside the list
     (pinned above it on phones). The event nearest the middle of what is visible wins. */
  const stage = $("#evStage"), evRows = $$("#eventGrid .ev");
  if (evRows.some((r) => r.dataset.art)) {
    stage.innerHTML = evRows.map((r, i) => r.dataset.art
      ? `<img data-i="${i}" src="assets/art/events/${r.dataset.art}.webp" srcset="assets/art/phone/events/${r.dataset.art}.webp 640w, assets/art/events/${r.dataset.art}.webp 1200w" sizes="(max-width: 899px) 90vw, 46vw" alt="" loading="lazy" decoding="async">`
      : "").join("");
    let onStage = -1;
    const pickStage = () => {
      const top = innerWidth < 900 ? Math.max(0, stage.getBoundingClientRect().bottom) : 0;
      const mid = top + (innerHeight - top) / 2;
      let best = 0, bd = Infinity;
      evRows.forEach((r, i) => {
        const b = r.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - mid);
        if (d < bd) { bd = d; best = i; }
      });
      evRows.forEach((r, i) => r.classList.toggle("is-on", i === best));
      if (best === onStage || !evRows[best].dataset.art) return; // otherwise the last painting stays up
      onStage = best;
      $$("img", stage).forEach((im) => im.classList.toggle("on", +im.dataset.i === best));
    };
    addEventListener("scroll", pickStage, { passive: true });
    addEventListener("resize", pickStage);
    pickStage();
  } else stage.remove();

  const cd = Object.fromEntries($$("[data-cd]").map((el) => [el.dataset.cd, el]));
  const pad = (n) => String(n).padStart(2, "0");
  const tick = () => {
    let ms = wedding - Date.now();
    if (isNaN(ms)) return;
    if (ms <= 0) { $("#countdown").innerHTML = `<p class="just-married">Just married.</p>`; return clearInterval(timer); }
    const d = Math.floor(ms / 864e5); ms %= 864e5;
    const h = Math.floor(ms / 36e5); ms %= 36e5;
    cd.d.textContent = d; cd.h.textContent = pad(h); cd.m.textContent = pad(Math.floor(ms / 6e4)); cd.s.textContent = pad(Math.floor((ms % 6e4) / 1e3));
  };
  const timer = setInterval(tick, 1000); tick();

  /* Add to calendar: Google and Outlook open their own "new event" page;
     Apple Calendar and other apps get an .ics file (on iPhone and Mac it opens Calendar) */
  const cal = {
    title: `${W.BRIDE_NAME} & ${W.GROOM_NAME} Wedding`,
    place: [W.VENUE_NAME, W.VENUE_ADDRESS].filter(Boolean).join(", "),
    start: wedding, end: new Date(+wedding + 4 * 36e5),
    note: `Wedding of ${W.BRIDE_NAME} & ${W.GROOM_NAME}. ${location.href.split("#")[0]}`,
  };
  const stamp = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const q = (o) => new URLSearchParams(o).toString();
  const calLinks = {
    google: "https://calendar.google.com/calendar/render?" + q({ action: "TEMPLATE", text: cal.title, dates: `${stamp(cal.start)}/${stamp(cal.end)}`, location: cal.place, details: cal.note }),
    outlook: "https://outlook.live.com/calendar/0/action/compose?" + q({ rru: "addevent", subject: cal.title, startdt: cal.start.toISOString(), enddt: cal.end.toISOString(), location: cal.place, body: cal.note }),
  };
  const icsText = (s) => String(s).replace(/[\\,;]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  const downloadIcs = () => {
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//wedding//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
      `UID:${stamp(cal.start)}-wedding@${location.hostname || "invite"}`, `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(cal.start)}`, `DTEND:${stamp(cal.end)}`, `SUMMARY:${icsText(cal.title)}`,
      `LOCATION:${icsText(cal.place)}`, `DESCRIPTION:${icsText(cal.note)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([ics], { type: "text/calendar" })), download: `${W.BRIDE_NAME}-${W.GROOM_NAME}-wedding.ics` });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const calBtn = $("#calBtn"), calMenu = $("#calMenu");
  $$("[data-cal]", calMenu).forEach((a) => {
    const link = calLinks[a.dataset.cal];
    if (link) a.href = link;
    else a.addEventListener("click", (e) => { e.preventDefault(); downloadIcs(); });
    a.addEventListener("click", () => setCal(false));
  });
  const setCal = (open) => { calMenu.hidden = !open; calBtn.setAttribute("aria-expanded", String(open)); };
  calBtn.addEventListener("click", () => setCal(calMenu.hidden));
  document.addEventListener("click", (e) => !e.target.closest(".cal") && setCal(false));
  document.addEventListener("keydown", (e) => e.key === "Escape" && !calMenu.hidden && (setCal(false), calBtn.focus()));

  /* ════════ 4. Music ════════ */
  const musicBtn = $("#music");
  const setMusic = (on) => {
    musicBtn.setAttribute("aria-pressed", String(on));
    musicBtn.setAttribute("aria-label", on ? "Pause shehnai music" : "Play shehnai music");
  };
  musicBtn.addEventListener("click", () => window.Shehnai && setMusic(Shehnai.toggle()));
  document.addEventListener("shehnai:blocked", () => setMusic(false));

  /* ════════ 5. The varmala: garland lands, petals fall ════════ */
  const PETAL = ["#d9902a", "#e8a93a", "#c2361f", "#e7708a", "#f3d58a"];
  function petals() {
    const arch = $("#heroArch"), r = arch.getBoundingClientRect();
    for (let i = 0; i < 26; i++) {
      const p = document.createElement("span");
      p.className = "petal";
      p.style.background = PETAL[i % PETAL.length];
      p.style.left = "50%"; p.style.top = "38%";
      arch.append(p);
      gsap.fromTo(p, { x: 0, y: 0, rotation: rand(0, 180), opacity: 1 }, {
        x: rand(-0.4, 0.4) * r.width, y: rand(0.15, 0.55) * r.height, rotation: rand(180, 720), opacity: 0,
        duration: rand(2.2, 3.4), ease: "power2.out", onComplete: () => p.remove(),
      });
    }
  }
  let varmalaTl;
  function varmala(delay = 0) {
    const c1 = $(".couple .c1"), c2 = $(".couple .c2");
    if (!c1 || !c2) return;
    if (!motion) { c1.style.opacity = 0; c2.style.opacity = 1; return; }
    varmalaTl && varmalaTl.kill();
    gsap.set(c1, { opacity: 1 }); gsap.set(c2, { opacity: 0 });
    varmalaTl = gsap.timeline({ delay })
      .add(petals, 0.15)
      .to(c2, { opacity: 1, duration: 1.4, ease: "power2.inOut" }, 0)
      .to(c1, { opacity: 0, duration: 1.4, ease: "power2.inOut" }, 0.1)
      // as the garland lands, Arundhati brightens
      .fromTo(".ar-glow", { scale: 1, opacity: 0.8 }, { scale: 2.2, opacity: 1, duration: 1.2, ease: "sine.out", transformOrigin: "50% 50%" }, 0.2)
      .to(".ar-glow", { scale: 1.3, opacity: 0.9, duration: 2.4, ease: "sine.inOut", transformOrigin: "50% 50%" }, 1.4);
  }
  $("#heroArch").addEventListener("click", () => varmala());

  /* ════════ 6. Motion ════════ */
  let lenis = null;
  if (motion && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
      const t = $(a.getAttribute("href")); if (!t) return;
      e.preventDefault(); lenis.scrollTo(t, { duration: 1.6 });
    }));
  }

  function heroIn(delay = 0) {
    if (!motion) return varmala();
    gsap.timeline({ delay, defaults: { ease: "expo.out" } })
      .from(".names .mask > *", { yPercent: 110, duration: 1.6, stagger: 0.12 }, 0)
      .from(".hero .eyebrow, .lede, .facts > div", { y: 24, opacity: 0, duration: 1.2, stagger: 0.08 }, 0.35)
      .from(".arch", { clipPath: "inset(100% 0% 0% 0% round 0px)", duration: 1.8, ease: "expo.inOut" }, 0.1)
      .from(".arch-sky", { scale: 1.25, duration: 2.6 }, 0.3)
      // the seven rishis light up one by one, then Arundhati
      .from(".chart .rishi", { opacity: 0, duration: 1.2, stagger: 0.14, ease: "sine.out" }, 0.9)
      .from(".ar-glow", { opacity: 0, duration: 1.6, ease: "sine.out" }, 1.9)
      // the marigold garland strings itself over the arch from the top down
      .from("#archGarland .b.g", { scale: 0, transformOrigin: "50% 50%", duration: 0.7, ease: "back.out(2.5)", stagger: { each: 0.02, from: "center" } }, 1.1)
      .from("#archGarland .g-hang", { opacity: 0, y: -14, duration: 1.2, ease: "power2.out" }, 1.7)
      .from(".hero-art figcaption, .scroll-cue", { opacity: 0, duration: 1 }, 1.2);
    // the garland lands once the arch is actually on screen (below the fold on phones)
    gsap.delayedCall(delay + 2.2, () => ScrollTrigger.create({ trigger: "#heroArch", start: "top 75%", once: true, onEnter: () => varmala(0.2) }));
  }

  /* the big names fly into the M&D mark in the corner as the guest scrolls:
     the rest of each name fades, and M, & and D shrink into the mark's letters.
     The letters in flight are copies laid over the page; every frame they are
     placed between where the names' letters are now and where the mark's are. */
  function namesToMark() {
    const mark = $(".mark");
    const heads = [$(".names [data-bind='BRIDE_NAME']"), $(".names [data-bind='GROOM_NAME']")];
    if (!mark || heads.some((h) => !h || !h.textContent)) return;
    heads.forEach((h) => { const t = h.textContent; h.innerHTML = `<span class="ini">${esc(t[0])}</span><span class="rest">${esc(t.slice(1))}</span>`; });
    const from = [$(".ini", heads[0]), $(".names em"), $(".ini", heads[1])];
    const to = [...mark.children];
    const rests = $$(".names .rest");
    const fly = document.createElement("div");
    fly.className = "fly"; fly.setAttribute("aria-hidden", "true");
    const glyphs = from.map((f) => {
      const g = document.createElement("span"), inner = document.createElement("span");
      g.className = f.tagName === "EM" ? "amp" : ""; inner.textContent = f.textContent; g.append(inner); fly.append(g);
      return { g, inner, ox: 0, oy: 0 };
    });
    document.body.append(fly);
    let size = 0;
    // the copies are set at the names' size; note where the letter sits inside each copy
    const measure = () => {
      size = parseFloat(getComputedStyle($(".names")).fontSize);
      fly.style.color = getComputedStyle($(".names")).color;
      glyphs.forEach((o) => {
        o.g.style.fontSize = size + "px"; o.g.style.transform = "none";
        const a = o.g.getBoundingClientRect(), b = o.inner.getBoundingClientRect();
        o.ox = b.left - a.left; o.oy = b.top - a.top;
      });
    };
    const ease = gsap.parseEase("power2.inOut");
    const clamp = gsap.utils.clamp(0, 1);
    const place = (raw) => {
      const p = ease(raw), flying = raw > 0 && raw < 1;
      fly.style.visibility = flying ? "visible" : "hidden";
      from.forEach((f) => (f.style.opacity = raw > 0 ? 0 : ""));
      rests.forEach((r) => (r.style.opacity = 1 - clamp(raw / 0.35)));
      // the copies hand over to the real mark as they land
      const hand = clamp((raw - 0.85) / 0.15);
      fly.style.opacity = 1 - hand;
      mark.style.opacity = raw >= 1 ? "" : hand;
      if (!flying) return;
      glyphs.forEach((o, i) => {
        const a = from[i].getBoundingClientRect(), b = to[i].getBoundingClientRect();
        const s1 = parseFloat(getComputedStyle(to[i]).fontSize) / size;
        const s = 1 + (s1 - 1) * p;
        const x = a.left + (b.left - a.left) * p - o.ox * s;
        const y = a.top + (b.top - a.top) * p - o.oy * s;
        o.g.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
      });
    };
    ScrollTrigger.create({
      trigger: ".hero", start: "top top", end: () => "+=" + Math.round(innerHeight * 0.55),
      onRefresh: (self) => { measure(); place(self.progress); },
      onUpdate: (self) => place(self.progress),
    });
    measure(); place(0);
  }

  function scenes() {
    if (!motion) return;
    namesToMark();
    // hero: the sky drifts inside its frame as you leave
    gsap.to(".arch-stars", { yPercent: 6, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".arch-sky", { yPercent: 10, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero-text", { yPercent: -12, opacity: 0.2, ease: "none", scrollTrigger: { trigger: ".hero", start: "40% top", end: "bottom top", scrub: true } });

    // baraat. With a mouse or trackpad: a pinned sideways journey driven by scrolling.
    // On touch screens a swipe keeps gliding after the finger lifts, which would carry a
    // pinned ride through several scenes at once; there the procession is a strip the
    // guest swipes sideways (see the CSS), while the page scrolls up and down as normal.
    const track = $("#track");
    const mm = gsap.matchMedia();
    mm.add(SWIPE, () => {
      const fill = $("#hudFill"), town = $("#town");
      const onSwipe = () => {
        const max = track.scrollWidth - track.clientWidth;
        const p = max > 0 ? track.scrollLeft / max : 0;
        fill.style.transform = `scaleX(${p})`;
        town.style.transform = `translateX(${-track.scrollLeft * 0.3}px)`;
      };
      track.addEventListener("scroll", onSwipe, { passive: true });
      onSwipe();
      $$(".note").forEach((n) => {
        gsap.from(n.children, {
          y: 30, opacity: 0, stagger: 0.06, duration: 0.9, ease: "power2.out",
          scrollTrigger: { trigger: n, scroller: track, horizontal: true, start: "left 92%" },
        });
      });
      return () => { track.removeEventListener("scroll", onSwipe); fill.style.transform = town.style.transform = ""; };
    });
    mm.add(`not all and ${SWIPE}`, () => {
      const dist = () => track.scrollWidth - innerWidth;
      const ride = gsap.to(track, {
        x: () => -dist(), ease: "none",
        scrollTrigger: {
          trigger: ".baraat", pin: true, scrub: 0.8, end: () => "+=" + dist(), invalidateOnRefresh: true,
          onUpdate: (s) => gsap.set("#hudFill", { scaleX: s.progress }),
        },
      });
      gsap.to("#town", { x: () => -dist() * 0.3, ease: "none", scrollTrigger: { trigger: ".baraat", start: "top top", end: () => "+=" + dist(), scrub: 0.8, invalidateOnRefresh: true } });
      $$(".note").forEach((n) => {
        gsap.from(n.children, {
          y: 30, opacity: 0, stagger: 0.06, ease: "power2.out",
          scrollTrigger: { trigger: n, containerAnimation: ride, start: "left 88%", end: "left 60%", scrub: true },
        });
      });
    });

    // gentle reveals
    $$("[data-reveal]").forEach((el) => {
      gsap.from(el, { y: 50, opacity: 0, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%" } });
    });
    // the small paintings in the rows are brushed in from the left a moment after their row
    // arrives, and settle into place
    $$(".ev-art").forEach((a) => {
      const row = a.closest(".ev"), img = $("img", a);
      const st = { trigger: row, start: "top 85%" };
      gsap.fromTo(a, { "--wipe": "-45%" }, {
        "--wipe": "100%", duration: 1.9, delay: 0.35, ease: "power2.inOut", scrollTrigger: st,
        onComplete: () => a.classList.add("painted"), // drop the mask so the hover shadow can show
      });
      gsap.from(img, { y: 22, scale: 0.93, rotate: -2, duration: 2, delay: 0.35, ease: "expo.out", scrollTrigger: { ...st }, clearProps: "transform" });
    });
    $$(".sec-head h2, .huge-date, .venue h2").forEach((h) => {
      gsap.from(h, { yPercent: 30, duration: 1.6, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 92%" } });
    });

    // watermark flowers drift slowly against the scroll
    $$(".wm").forEach((w) => gsap.fromTo(w, { yPercent: 8 }, { yPercent: -8, ease: "none", scrollTrigger: { trigger: w.parentElement, start: "top bottom", end: "bottom top", scrub: true } }));

    // gate drifts up inside its arch
    gsap.from("#gateArt img", { yPercent: 12, ease: "none", scrollTrigger: { trigger: ".rsvp-sec", start: "top bottom", end: "bottom top", scrub: true } });

    addEventListener("load", () => ScrollTrigger.refresh());
    document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  /* ════════ 7. Cover: one tap opens the invitation ════════ */
  const cover = $("#cover");
  // a slow connection never keeps guests waiting: after a few seconds the page
  // opens anyway, and any painting still on its way simply fills in later
  const ready = Promise.race([artReady, new Promise((r) => setTimeout(r, 5000))]);
  let opened = false;
  function open() {
    // the tap itself must start the music (browsers require a gesture)
    try { if (window.Shehnai && !Shehnai.playing) musicBtn.click(); } catch (e) {}
    $("#openInvite").textContent = "Opening…";
    ready.then(reveal);
  }
  function reveal() {
    if (opened) return;
    opened = true;
    const done = () => { cover.remove(); document.body.classList.remove("locked"); lenis && lenis.start(); };
    if (!motion) { done(); return varmala(); }
    gsap.timeline()
      .to(".cover-names .mask > *", { yPercent: -110, duration: 0.9, stagger: 0.06, ease: "expo.in" }, 0)
      .to(".cover-row", { opacity: 0, duration: 0.5 }, 0)
      .to(cover, { yPercent: -100, duration: 1.2, ease: "expo.inOut" }, 0.55)
      .add(done);
    heroIn(1.1);
  }

  document.body.classList.add("locked");
  lenis && lenis.stop();
  if (motion) gsap.from(".cover-names .mask > *", { yPercent: 110, duration: 1.6, stagger: 0.12, ease: "expo.out", delay: 0.2 });

  ready.then(() => {
    scrollTo(0, 0);
    try { paint(); scenes(); } catch (e) { console.error(e); }
  });
  // the cover greets every visit, and its tap starts the music
  $("#openInvite").addEventListener("click", open, { once: true });
  window.__inviteStarted = true; // tells the fallback in index.html the cover is wired up
})();
