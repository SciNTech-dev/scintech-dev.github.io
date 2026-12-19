/* SciNTech language switcher persistence + bare-root detection (spec s2).
   Pure helpers are exported for the Node gate harness; browser code runs
   only when window/document exist. SHIPPED is the Stage-0 published set. */
(function () {
  var SHIPPED = ["en-US"];
  var REG = ["en-US","ar","bn-BD","de-DE","es-419","fa","fil","fr-FR","hi-IN","id","it-IT","iw-IL","ja-JP","ko-KR","ms","pl-PL","pt-BR","ro","ru-RU","sw","th","tr-TR","uk","ur","vi","zh-TW"];
  var HOME = {"en-US":"/","ar":"/ar/","bn-BD":"/bn-BD/","de-DE":"/de-DE/","es-419":"/es-419/","fa":"/fa/","fil":"/fil/","fr-FR":"/fr-FR/","hi-IN":"/hi-IN/","id":"/id/","it-IT":"/it-IT/","iw-IL":"/iw-IL/","ja-JP":"/ja-JP/","ko-KR":"/ko-KR/","ms":"/ms/","pl-PL":"/pl-PL/","pt-BR":"/pt-BR/","ro":"/ro/","ru-RU":"/ru-RU/","sw":"/sw/","th":"/th/","tr-TR":"/tr-TR/","uk":"/uk/","ur":"/ur/","vi":"/vi/","zh-TW":"/zh-TW/"};
  var ENDO = {"en-US":"English (United States)","pt-BR":"Português (Brasil)","es-419":"Español (Latinoamérica)","iw-IL":"עברית","id":"Bahasa Indonesia","hi-IN":"हिन्दी (भारत)"};
  var BOT = /bot|crawler|spider|headless|lighthouse|prerender|webdriver/i;
  function canon(tag) {
    try { var c = Intl.getCanonicalLocales(String(tag).replace(/_/g, "-")); return c && c[0] ? c[0] : null; }
    catch (e) { return null; }
  }
  function parts(tag) { var c = canon(tag); return c ? c.split("-") : null; }
  // Recognize one preference against a candidate locale list; returns listing ID or null.
  function recognizeOne(tag, list) {
    var p = parts(tag); if (!p) return null;
    var primary = p[0].toLowerCase();
    if (primary === "iw") primary = "he";
    if (primary === "in") primary = "id";
    if (primary === "tl") {
      if (list.indexOf("fil") >= 0) return "fil";
      return null;
    }
    var script = null, region = null;
    for (var i = 1; i < p.length; i++) {
      if (/^[A-Z][a-z]{3}$/.test(p[i])) script = p[i];
      else if (/^[A-Z]{2}$|^[0-9]{3}$/.test(p[i])) region = p[i];
    }
    var exact = null, primaryMatch = null;
    for (var j = 0; j < list.length; j++) {
      var lid = list[j], lp = lid.split("-"), lprim = lp[0].toLowerCase();
      if (lprim === "iw") lprim = "he";
      if (lid.toLowerCase() === String(tag).toLowerCase() || (primary === lprim && region && lp[1] && region === lp[1].toUpperCase())) exact = exact || lid;
      if (primary === lprim && !primaryMatch) primaryMatch = lid;
    }
    if (primary === "zh") {
      var trad = script === "Hant" || ["TW","HK","MO"].indexOf(region || "") >= 0;
      if (trad && list.indexOf("zh-TW") >= 0) return "zh-TW";
      if (!region && !script) return null;          // bare Chinese: unmatched
      if (script === "Hans" || ["CN","SG","MY"].indexOf(region || "") >= 0) return null; // simplified: unmatched
      return null;
    }
    if (exact) return exact;
    if (script && script !== "Latn" && primaryMatch) {
      // incompatible explicit script for a Latin-script locale
      var latinOnly = ["es","pt","de","fr","it","pl","ro","tr","vi","id","ms","sw","fil","en"];
      if (latinOnly.indexOf(primary) >= 0) return null;
    }
    if (primaryMatch) return primaryMatch; // regional es->es-419, pt->pt-BR via sole registry entries
    return null;
  }
  function recognize(languages, list) {
    list = list || REG;
    for (var i = 0; i < (languages || []).length; i++) {
      var r = recognizeOne(languages[i], list);
      if (r) return r; // stop at first recognized language
    }
    return null;
  }
  // Returns recognized listing ID if it equals a shipped non-English locale, else the
  // recognized ID itself for English/unshipped (caller stays), or null when unmatched.
  function matchLanguage(languages, shipped) {
    var r = recognize(languages, REG);
    if (!r) return null;
    if (r === "en-US") return "en-US";
    return r; // recognized (shipped or not); navigation only if shipped contains r
  }
  function shouldDetect(env) {
    if (!env || env.pathname !== "/" || env.search || env.hash) return false;
    if (!env.top) return false;
    if (env.navType && env.navType !== "navigate") return false;
    if (env.webdriver) return false;
    if (env.ua && BOT.test(env.ua)) return false;
    if (env.referrer && env.referrer.indexOf("https://scintech-dev.github.io") === 0) return false;
    return true;
  }
  var api = { recognize: recognize, matchLanguage: matchLanguage, shouldDetect: shouldDetect, SHIPPED: SHIPPED, REG: REG };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  if (typeof window === "undefined" || typeof document === "undefined") return;
  var KEY = "scintech.language.v1", GUARD = "scintech.autonav.v1";
  function store(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  // Persistence + fragment preservation on switcher links.
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("[data-lang-link]") : null;
    if (!a) return;
    store(a.getAttribute("data-lang-link"));
    var hash = window.location.hash;
    if (hash && hash.length > 1) {
      e.preventDefault();
      var url = a.getAttribute("href");
      fetch(url).then(function (r) { return r.text(); }).then(function (t) {
        window.location.href = t.indexOf('id="' + hash.slice(1) + '"') >= 0 ? url + hash : url;
      }).catch(function () { window.location.href = url; });
    }
  });
  // Detection: hub root page only (marker set by assembly).
  if (!document.documentElement.hasAttribute("data-i18n-detect")) return;
  var navType = "navigate";
  try { var nav = performance.getEntriesByType("navigation")[0]; if (nav) navType = nav.type; } catch (e) {}
  var env = { pathname: location.pathname, search: location.search, hash: location.hash,
    top: window.top === window, navType: navType, referrer: document.referrer || "",
    webdriver: !!navigator.webdriver, ua: navigator.userAgent || "" };
  if (!shouldDetect(env)) return;
  var saved = read();
  var notice = document.querySelector("[data-lang-notice]");
  function showLink(lid, label) {
    if (!notice || !HOME[lid]) return;
    var p = document.createElement("p"); p.className = "lang-notice";
    var a = document.createElement("a"); a.href = HOME[lid]; a.setAttribute("data-lang-link", lid);
    a.textContent = label + (ENDO[lid] || lid); p.appendChild(a); notice.appendChild(p);
  }
  if (saved) { // any stored choice suppresses automatic navigation
    if (saved !== "en-US" && SHIPPED.indexOf(saved) >= 0) showLink(saved, "Continue in ");
    return;
  }
  var langs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language];
  var cand = matchLanguage(langs, SHIPPED);
  if (!cand || cand === "en-US" || SHIPPED.indexOf(cand) < 0) return; // English/unshipped: stay
  showLink(cand, "Continue in "); // immediate normal link for keyboard users
  var done = false;
  document.addEventListener("pointerdown", function (e) {
    if (done || !e.isTrusted) return;
    var t = e.target;
    if (t.closest && t.closest("a,button,input,select,textarea,label,summary,details,[contenteditable]")) { done = true; return; }
    if (window.getSelection && String(window.getSelection())) return;
    done = true;
    try { if (sessionStorage.getItem(GUARD)) return; sessionStorage.setItem(GUARD, "1"); }
    catch (err) { return; } // storage unavailable: suppress automatic navigation
    location.replace(HOME[cand]);
  });
})();
