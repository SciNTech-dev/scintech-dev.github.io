/* Watermark Remover examples gallery: upgrades the tiered static cards (data-case, data-route) with the before/after widget from /assets/ex/gallery.json. */
(function () {
  if (!window.fetch || !document.querySelector("article[data-case]")) return;
  var A = "/assets/ex/", G, meth = "file";
  var M = {}; try { M = JSON.parse(document.querySelector("[data-i18n-messages]").textContent); } catch (e) {}
  var NAME = { file: M["shared.ex.route.file"] || "watermark file", saved: M["shared.ex.route.saved"] || "saved mark (learned from 8 photos)", two: M["shared.ex.route.two"] || "two photos" };
  var PH = ["train", "hiking"];
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function sg(x) { return (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x).toFixed(2); }
  function pic(s, alt, cls, small) {
    var b = A + s, ss = small ? b + "-512.avif" : b + "-512.avif 512w," + b + "-1024.avif 1024w";
    return '<picture' + (cls ? ' class="' + cls + '"' : "") + '><source type="image/avif" srcset="' + ss +
      '"><img src="' + b + '-512.webp" width="1024" height="1024" alt="' + esc(alt) + '" loading="lazy" decoding="async"></picture>';
  }
  function declined(c) { return c.r[meth].some(function (p) { return p[0] !== "ok"; }); }
  function badge(r) {
    var ok = r.filter(function (p) { return p[0] === "ok"; }), n = r.length;
    var mean = (r[0][1] + r[1][1]) / 2, better = ok.filter(function (p) { return p[1] > 0; }).length;
    if (!ok.length) return '<p class="ex-badge declined">' + (M["shared.ex.declined_badge"] || "Declined — both pictures left unchanged.") + "</p>";
    var cls = better === n ? "better" : (better === 0 && ok.length === n ? "worse" : "mixed");
    var t = cls === "better" ? (M["shared.ex.closer"] || "Closer to the true pictures") : cls === "worse" ? (M["shared.ex.further"] || "Further from the true pictures") :
      "Closer on " + better + " of " + n + (ok.length < n ? ", declined on " + (n - ok.length) : "");
    return '<p class="ex-badge ' + cls + '">' + t + " (mean " + sg(mean) + " dB).</p>";
  }
  function card(c) {
    var r = c.r[meth], id = c.id, all = r.every(function (p) { return p[0] !== "ok"; });
    var before = "", after = "", rows = "";
    r.forEach(function (p, j) {
      var w = PH[j], ok = p[0] === "ok";
      before += '<div class="p' + (j + 1) + '">' + pic(c.id + (j + 1) + "i", (M["shared.ex.marked_picture"] || "Marked {which} picture").replace("{which}", w)) + "</div>";
      after += '<div class="p' + (j + 1) + '">' + pic(p[4], (ok ? "Restored " : "Unchanged ") + w + " picture", "l-output") +
        pic("k" + (j + 1), "Clean " + w + " picture", "l-clean") + pic(p[5], "Heat map, " + w + " picture", "l-heat", 1) + "</div>";
      rows += '<tr><th scope="row">Picture ' + (j + 1) + " (" + w + ")</th><td>" + p[2].toFixed(2) + "</td><td>" +
        (ok ? p[3].toFixed(2) : "declined") + "</td><td>" + sg(p[1]) + "</td></tr>";
    });
    var radio = function (n, v, l, on) { return '<label><input type="radio" name="' + n + id + '" value="' + v + '"' + (on ? " checked" : "") + "> " + l + "</label>"; };
    var sets = '<div class="cmp-sets"><fieldset class="cmp-layer" aria-describedby="heat-legend"><legend>Show</legend>' +
      radio("l", "output", all ? "Input" : "Output", 1) + radio("l", "clean", "Clean") + radio("l", "heat", "Heat map") +
      '</fieldset><fieldset class="cmp-layer"><legend>Picture</legend>' + radio("p", "p1", "1", 1) + radio("p", "p2", "2") + "</fieldset></div>";
    var table = '<table class="ex-mini"><thead><tr><th scope="col">dB</th><th scope="col">Input</th><th scope="col">Output</th><th scope="col">Change</th></tr></thead><tbody>' + rows + "</tbody></table>";
    var cap = '<figcaption>' + table + '<p class="fine">Synthetic. Method: ' + NAME[meth] + ".</p></figcaption>";
    var fig = all ? '<figure class="cmp"><div class="cmp-frame">' + after + "</div>" + cap + "</figure>" :
      '<figure class="cmp" data-cmp><div class="cmp-frame"><div class="cmp-stage"><div class="cmp-before"><span class="cmp-tag">Input</span>' +
      before + '</div><div class="cmp-after"><span class="cmp-tag">Restored</span>' + after + "</div></div></div>" + cap + "</figure>";
    var wm = c.wm;
    return '<article class="ex-card" id="ex-' + id + '"><h3>' + esc(c.cap) + '</h3><p class="ex-kind">' + (c.rep ? (M["shared.ex.repeating_mark"] || "Repeating mark") : (M["shared.ex.single_mark"] || "Single mark")) +
      "</p>" + badge(r) + '<figure class="ex-file"><img class="ex-wm" src="' + A + wm.s + '-512.webp" width="' + wm.w + '" height="' + wm.h +
      '" alt=(M["shared.ex.watermark_file_alt"] || "The watermark file, shown over a checkerboard") loading="lazy" decoding="async"><figcaption class="fine">Watermark file: ' +
      wm.px[0] + " × " + wm.px[1] + " px, drawn at full strength here; in the file its strongest point is " + Math.round(wm.peak * 100) + " % opaque." +
      (meth === "file" ? "" : " Not used by this method; shown for reference.") + "</figcaption></figure>" +
      '<div class="cmp-wrap">' + sets + fig + "</div></article>";
  }
  function enhance(g) {
    G = g;
    [].forEach.call(document.querySelectorAll("article[data-case]"), function (el) {
      var id = el.getAttribute("data-case"), route = el.getAttribute("data-route");
      var c = G.cases.filter(function (x) { return x.id === id; })[0];
      if (!c || !c.r[route]) return;
      meth = route;
      var tmp = document.createElement("div");
      tmp.innerHTML = card(c);
      var rich = tmp.firstChild;
      rich.setAttribute("data-case", id);
      var kind = el.getAttribute("data-kind");
      rich.querySelector(".ex-kind").textContent = kind + " · route: " + NAME[route];
      el.parentNode.replaceChild(rich, el);
    });
    if (window.scnCmp) [].forEach.call(document.querySelectorAll("[data-cmp]"), window.scnCmp);
  }
  fetch(A + "gallery.json").then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(enhance)
    .catch(function () { /* keep the static cards */ });
})();
