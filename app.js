/* =========================================================================
   Business Data Stack (adapted from the MiKai Bio / 626 Therapeutics "Open Door" shell) — application logic

   THIS FILE CONTAINS NO PROSE. Every user-visible string lives in content/:

     content/site.js          the shell — name, nav labels, footer, buttons
     content/pages.js         per-route copy and metadata, all eight routes
     content/people.js        the founder and the advisor placeholders
     content/capabilities.js  the 18 capabilities and their delivery tags
     content/naa15.js         the clinical table, its footnote, the glossary
     content/roadmap.js       the four research stages and their statuses

   If you are looking for a sentence, grep content/, not this file.

   What lives here instead: the hash router, the collapsing mobile nav, the
   section renderers, the scroll reveal, the mailto form handoff, and the
   service-worker registration. No external requests, no dependencies.
   ========================================================================= */
(function () {
  "use strict";

  var $  = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var SITE  = self.SITE  || {};
  var PAGES = self.PAGES || {};

  var prefersReduced = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------- primitives */

  /* Content files may write {email}, {address} or {web} instead of repeating
     a value that is recorded once in content/site.js. */
  function fill(str) {
    if (typeof str !== "string") return "";
    return str
      .replace(/\{email\}/g,   SITE.email   || "")
      .replace(/\{address\}/g, SITE.address || "")
      .replace(/\{web\}/g,     SITE.web     || "")
      .replace(/\{name\}/g,    SITE.namePlain || "")
      .replace(/\{booking\}/g, SITE.booking || "");
  }

  function attr(str) {
    /* Strip markup and decode the two entities used in labels, for use in an
       attribute such as title= or aria-label=. */
    return fill(str).replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ").replace(/&mdash;/g, "—")
      .replace(/&amp;/g, "&").replace(/&hellip;/g, "…")
      .replace(/&rsquo;/g, "’");
  }

  function paragraphs(list) {
    if (!list || !list.length) return "";
    return list.map(function (p) { return "<p>" + fill(p) + "</p>"; }).join("");
  }

  function headline(h, tag, cls) {
    if (!h) return "";
    return "<" + tag + ' class="' + cls + '">' + fill(h.lead) +
           (h.emphasis ? ' <span class="heavy">' + fill(h.emphasis) + "</span>" : "") +
           "</" + tag + ">";
  }

  function sectionHead(head) {
    if (!head) return "";
    return '<div class="section-head"><hr class="rule">' +
      headline(head.title, "h2", "section-head__title") +
      (head.intro ? "<p>" + fill(head.intro) + "</p>" : "") +
    "</div>";
  }

  function pill(a) {
    if (!a) return "";
    var cls = "pill pill--" + (a.style || "solid");
    var href = fill(a.href);
    var ext = /^https?:/.test(href) ? ' target="_blank" rel="noopener"' : "";
    return '<a class="' + cls + '" href="' + href + '"' + ext + '>' + fill(a.label) + "</a>";
  }

  function actions(list, extraClass) {
    if (!list || !list.length) return "";
    return '<div class="actions' + (extraClass ? " " + extraClass : "") + '">' +
      list.map(pill).join("") + "</div>";
  }

  function note(n) {
    if (!n) return "";
    return '<div class="note">' +
      (n.heading ? "<strong>" + fill(n.heading) + "</strong> " : "") +
      fill(n.text) + "</div>";
  }

  function ticks(list) {
    if (!list || !list.items) return "";
    return '<ul class="ticks' + (list.style === "no" ? " ticks--no" : "") + '">' +
      list.items.map(function (i) { return "<li>" + fill(i) + "</li>"; }).join("") + "</ul>";
  }

  function statline(stats, cls) {
    if (!stats || !stats.length) return "";
    return '<dl class="statline' + (cls ? " " + cls : "") + '">' +
      stats.map(function (s) {
        return "<div><dt>" + fill(s.label) + "</dt><dd" +
               (s.lead ? ' class="is-lead"' : "") + ">" + fill(s.value) + "</dd></div>";
      }).join("") + "</dl>";
  }

  /* ---------------------------------------------------------- marginalia --
     Grafted from concept 09, rendered in Open Door's own materials. The note is
     emitted immediately AFTER its own block in the DOM, so a screen reader
     reads block-then-note. Its position in the right gutter at >=1000px is
     purely visual (CSS grid). Below that it reflows to an indented, ruled
     block in place. It is never hidden at any width.
     Definitions come from content/naa15.js. */

  function annotate(bodyHtml, keys) {
    var gloss = (self.NAA15 && self.NAA15.glossary) || {};
    var entries = (keys || []).map(function (k) { return gloss[k]; })
                              .filter(function (g) { return !!g; });
    if (!entries.length) return bodyHtml;

    var notes = entries.map(function (g) {
      /* The dash lives inside the <b> so it can never be orphaned onto the
         start of the next line when a long term wraps. */
      return "<p><b>" + fill(g.term) + " &mdash;</b> " + fill(g.definition) + "</p>";
    }).join("");

    return '<div class="anno">' +
             '<div class="anno__body">' + bodyHtml + "</div>" +
             '<div class="anno__marg">' +
               '<p class="anno__label">' +
                 fill((self.NAA15 && self.NAA15.glossaryLabel) || "") +
               "</p>" + notes +
             "</div>" +
           "</div>";
  }

  /* ---------------------------------------------------- section renderers */

  var SECTIONS = {};

  SECTIONS.cards = function (s) {
    var cards = (s.cards || []).map(function (c) {
      return '<article class="card' + (s.variant === "flat" ? " card--flat" : "") + '">' +
        (s.topline || c.topline ? '<span class="card__topline"></span>' : "") +
        (c.num ? '<span class="card__num">' + fill(c.num) + "</span>" : "") +
        (c.title ? '<h3 class="card__title">' + fill(c.title) + "</h3>" : "") +
        paragraphs(c.paragraphs) +
        ticks(c.list) +
        statline(c.stats) +
        (c.muted ? '<p class="muted card__muted">' + fill(c.muted) + "</p>" : "") +
      "</article>";
    }).join("");

    var grid = '<div class="grid grid--' + (s.layout || 3) + '">' + cards + "</div>";
    return sectionHead(s.head) + annotate(grid, s.glossary) + note(s.note);
  };

  SECTIONS.columns = function (s) {
    var cols = (s.columns || []).map(function (col) {
      var blocks = (col.blocks || []).map(function (b) {
        return (b.heading ? "<h3>" + fill(b.heading) + "</h3>" : "") + paragraphs(b.paragraphs);
      }).join("");
      return '<div class="prose">' + blocks + note(col.note) + "</div>";
    }).join("");
    return sectionHead(s.head) + '<div class="grid grid--2">' + cols + "</div>" + note(s.note);
  };

  SECTIONS.prose = function (s) {
    return sectionHead(s.head) + (s.blocks || []).map(function (b) {
      var body = '<div class="prose">' +
        (b.heading ? "<h3>" + fill(b.heading) + "</h3>" : "") +
        paragraphs(b.paragraphs) +
        (b.clinicalTable ? clinicalTable() : "") +
      "</div>";
      return annotate(body, b.glossary);
    }).join("");
  };

  SECTIONS.focus = function (s) {
    return '<div class="focus-band">' +
      "<div>" +
        (s.kicker ? '<p class="kicker">' + fill(s.kicker) + "</p>" : "") +
        headline(s.title, "h2", "section-head__title") +
        paragraphs(s.paragraphs) +
        actions(s.action ? [s.action] : null) +
      "</div>" +
      "<div>" + paragraphs(s.aside) + "</div>" +
    "</div>";
  };

  SECTIONS.cta = function (s) {
    return sectionHead(s.head) + actions(s.actions);
  };

  SECTIONS.stages = function (s) {
    var stages = ((self.ROADMAP && self.ROADMAP.stages) || []).map(function (st) {
      var tone = String(st.status || "").toLowerCase();
      if (tone !== "active" && tone !== "next") tone = "planned";
      return '<article class="stage"><p class="stage__num">' + fill(st.num) + "</p><div>" +
        '<h3 class="stage__title">' + fill(st.name) +
          ' <span class="status status--' + tone + '">' + fill(st.status) + "</span></h3>" +
        "<p>" + fill(st.description) + "</p>" +
      "</div></article>";
    }).join("");
    return sectionHead(s.head) +
           annotate('<div class="stages">' + stages + "</div>", s.glossary);
  };

  SECTIONS.capabilities = function (s) {
    var C = self.CAPABILITIES;
    if (!C) return missingData("capabilities");

    var pipeline = '<p class="pipeline-key">' +
      (C.pipeline || []).map(function (p, i) {
        return (i ? "<i></i>" : "") + '<span class="on">' + fill(p) + "</span>";
      }).join("") + "</p>";

    var key = '<dl class="capkey">' +
      Object.keys(C.key || {}).map(function (k) {
        return "<div>" + capTag(k, C) +
          "<dd>" + fill(C.key[k].description) + "</dd></div>";
      }).join("") + "</dl>";

    var groups = (C.groups || []).map(function (g) {
      var items = (C.items || []).filter(function (it) { return it.group === g.id; });
      var rows = items.map(function (it) {
        return "<li>" +
          '<span class="capitem"><b>' + fill(it.name) + "</b>" +
          "<span>" + fill(it.description) + "</span></span>" +
          capTag(it.delivery, C, true) +
        "</li>";
      }).join("");

      var card = '<section class="capgroup">' +
        '<span class="capgroup__bar" style="background:' + g.accent + '"></span>' +
        '<div class="capgroup__head">' +
          (g.index ? '<span class="capgroup__idx">' + fill(g.index) + "</span>" : "") +
          '<h2 class="capgroup__title">' + fill(g.name) + "</h2>" +
          '<span class="capgroup__count">' + items.length + " " +
            fill(C.countLabel) + "</span>" +
        "</div>" +
        '<ul class="caplist">' + rows + "</ul>" +
      "</section>";

      return annotate(card, g.glossary);
    }).join("");

    return sectionHead(s && s.head) + pipeline + key + groups +
      note({ heading: C.honestyNoteHeading, text: C.honestyNote });
  };

  function capTag(delivery, C, plain) {
    var entry = (C.key || {})[delivery];
    if (!entry) return "";
    var cls = "captag captag--" + (delivery === "in-house" ? "in" : "coord");
    var tag = plain ? "span" : "dt";
    return "<" + tag + ' class="' + cls + '">' + fill(entry.label) + "</" + tag + ">";
  }

  function clinicalTable() {
    var N = self.NAA15;
    if (!N || !N.table) return missingData("clinical features");
    var t = N.table;
    return '<div class="table-wrap"><table class="data">' +
      "<caption>" + fill(t.caption) + "</caption>" +
      "<thead><tr>" + t.columns.map(function (c) {
        return '<th scope="col">' + fill(c) + "</th>";
      }).join("") + "</tr></thead><tbody>" +
      t.rows.map(function (r) {
        return '<tr><th scope="row">' + fill(r[0]) + "</th><td>" + fill(r[1]) + "</td></tr>";
      }).join("") +
      "</tbody></table></div>" +
      '<p class="footnote">' + fill(N.footnote) + "</p>";
  }

  /* ------------------------------------------------- people (from data) --
     content/people.js is the single edit surface for anything about a real
     person. Nothing here hard-codes a name, title, figure or sentence. */

  /* The one deliberate exception to "no prose in app.js": the message shown
     when a content file fails to load. It cannot live in a content file,
     because the case it exists for is a content file not being there. */
  function missingData(what) {
    return '<div class="note"><strong>Content unavailable.</strong> ' +
      "The data file for " + what + " did not load. Reload the page; if it persists this is " +
      "a deployment problem rather than a content one.</div>";
  }

  SECTIONS.founder = function () {
    var data = self.SITE_PEOPLE;
    if (!data || !data.founder) return missingData("the founder profile");
    var p = data.founder;

    return '<article class="founder">' +
      '<div class="founder__portrait" role="img" aria-label="' + attr(p.portraitAlt) + '">' +
        fill(p.monogram) +
      "</div>" +
      "<div>" +
        '<h2 class="founder__name">' + fill(p.name) + "</h2>" +
        '<p class="founder__role">' + fill(p.role) + "</p>" +
        statline(p.stats, "statline--lead") +
        '<blockquote class="pullquote">' + fill(p.framing) + "</blockquote>" +
        '<div class="prose">' + paragraphs(p.bio) + "</div>" +
        '<h3 class="founder__subhead">' + fill(p.fundingHeading) + "</h3>" +
        ticks({ items: p.funding }) +
        '<ul class="chips">' + (p.credentials || []).map(function (c) {
          return "<li>" + fill(c) + "</li>";
        }).join("") + "</ul>" +
        note({ text: p.note }) +
      "</div>" +
    "</article>";
  };

  SECTIONS.advisors = function (s) {
    var data = self.SITE_PEOPLE;
    if (!data || !data.advisors) return missingData("the advisory panel");

    var cards = data.advisors.map(function (a) {
      /* A name only ever renders when written consent is recorded against it. */
      var named = a.name && a.consentOnFile === true;
      return '<article class="card advisor">' +
        '<div class="advisor__avatar" aria-hidden="true">' +
          '<svg viewBox="0 0 48 48" width="30" height="30" focusable="false">' +
            '<circle cx="24" cy="17" r="9" fill="#60A5FA" opacity="0.75"/>' +
            '<path d="M6 46c0-9.4 8.1-17 18-17s18 7.6 18 17z" fill="#93C5FD" opacity="0.6"/>' +
          "</svg>" +
        "</div>" +
        '<h3 class="advisor__name">' +
          fill(named ? a.name : data.advisorPlaceholderName) + "</h3>" +
        '<p class="advisor__role">' + fill(a.role) + "</p>" +
        '<p class="muted">' + fill(a.note) + "</p>" +
      "</article>";
    }).join("");

    var head = s.head ? { title: s.head.title, intro: data.advisorsIntro }
                      : { intro: data.advisorsIntro };

    return sectionHead(head) +
      '<div class="grid grid--4">' + cards + "</div>" +
      '<div class="note">' + fill(data.boardNote) + "</div>";
  };

  SECTIONS.paths = function (s) {
    var cards = (s.paths || []).map(function (p) {
      return '<article class="path">' +
        (p.label ? '<p class="path__label">' + fill(p.label) + "</p>" : "") +
        '<h3 class="card__title">' + fill(p.title) + "</h3>" +
        paragraphs(p.paragraphs) +
        (p.muted ? '<p class="muted">' + fill(p.muted) + "</p>" : "") +
        statline(p.stats) +
        actions(p.action ? [p.action] : null) +
      "</article>";
    }).join("");
    return sectionHead(s.head) + '<div class="grid grid--3">' + cards + "</div>";
  };

  SECTIONS.donate = function (s) {
    var d = s.donate, n = s.newsletter;
    var donate = '<div class="donate-box">' +
      '<span class="donate-box__flag">' + fill(d.flag) + "</span>" +
      '<h2 class="card__title donate-box__title">' + fill(d.title) + "</h2>" +
      paragraphs(d.paragraphs) +
      '<div class="actions">' +
        /* Giving is not open. This link is deliberately inert and says so. */
        '<a class="pill pill--dead" href="#" aria-disabled="true" title="' +
          attr(d.buttonTitle) + '">' + fill(d.buttonLabel) + "</a>" +
      "</div>" +
      '<p class="muted donate-box__after">' +
        fill(d.afterHtml).replace(SITE.email, '<a href="mailto:' + SITE.email + '">' +
          SITE.email + "</a>") + "</p>" +
    "</div>";

    var news = "<div>" +
      '<h2 class="section-head__title newsletter__title">' + fill(n.title) + "</h2>" +
      "<p>" + fill(n.intro) + "</p>" +
      form(n.form) +
    "</div>";

    return '<div class="grid grid--2">' + donate + news + "</div>";
  };

  SECTIONS.contact = function (s) {
    var d = s.details;
    var rows = (d.rows || []).map(function (r) {
      var value = fill(r.value);
      if (r.link === "mailto") value = '<a href="mailto:' + value + '">' + value + "</a>";
      return "<dt>" + fill(r.label) + "</dt><dd" +
        (r.muted ? ' class="muted"' : "") + ">" + value + "</dd>";
    }).join("");

    return '<div class="grid grid--2">' +
      "<div>" + sectionHead(d.head) + '<dl class="kv">' + rows + "</dl>" + note(d.note) + "</div>" +
      "<div>" + sectionHead(s.form.head) + form(s.form) + "</div>" +
    "</div>";
  };

  function form(f) {
    var fields = (f.fields || []).map(function (fl) {
      var label = '<label for="' + fl.id + '">' + fill(fl.label) + "</label>";
      var hintId = fl.id + "Hint";
      var control;
      if (fl.type === "select") {
        control = '<select id="' + fl.id + '" name="' + fl.name + '">' +
          (fl.options || []).map(function (o) {
            return "<option>" + fill(o) + "</option>";
          }).join("") + "</select>";
      } else if (fl.type === "textarea") {
        control = '<textarea id="' + fl.id + '" name="' + fl.name + '"' +
          (fl.required ? " required" : "") +
          (fl.hint ? ' aria-describedby="' + hintId + '"' : "") + "></textarea>";
      } else {
        control = '<input id="' + fl.id + '" name="' + fl.name + '" type="' + fl.type + '"' +
          (fl.autocomplete ? ' autocomplete="' + fl.autocomplete + '"' : "") +
          (fl.required ? " required" : "") +
          (fl.hint ? ' aria-describedby="' + hintId + '"' : "") + ">";
      }
      return '<div class="field">' + label + control +
        (fl.hint ? '<span class="hint" id="' + hintId + '">' + fill(fl.hint) + "</span>" : "") +
      "</div>";
    }).join("");

    return '<form class="form" id="' + f.id + '" novalidate>' + fields +
      '<div class="actions actions--form">' +
        '<button class="pill pill--solid" type="submit">' + fill(f.submitLabel) + "</button>" +
      "</div>" +
      '<p class="form__status" id="' + f.statusId + '" role="status" aria-live="polite"></p>' +
    "</form>";
  }

  /* ------------------------------------------------------------ page body */

  function renderSections(page) {
    return (page.sections || []).map(function (s) {
      var render = SECTIONS[s.kind];
      if (!render) return "";
      var band = s.band === "tint" ? " band--tint" : (s.band === "ink" ? " band--ink" : "");
      return '<section class="band' + band + '"><div class="wrap">' +
               render(s) +
             "</div></section>";
    }).join("");
  }

  function renderHero(page) {
    return (page.eyebrow ? '<p class="eyebrow">' + fill(page.eyebrow) + "</p>" : "") +
           headline(page.headline, "h1", "display") +
           (page.intro ? '<p class="lede">' + fill(page.intro) + "</p>" : "") +
           actions(page.actions);
  }

  /* ------------------------------------------------------------ the shell */

  function renderChrome() {
    var nav = SITE.nav || [];

    $("#skipLink").textContent      = attr(SITE.skipLinkLabel);
    $("#brandWord").innerHTML       = fill(SITE.name);
    $("#brandSub").innerHTML        = fill(SITE.expandedName);
    $("#brandSub").hidden           = !SITE.expandedName;
    $("#brandLink").setAttribute("aria-label", attr(SITE.homeLinkLabel));
    $("#giveBtn").innerHTML         = fill(SITE.buttons.give);
    if (SITE.booking) {
      $("#giveBtn").setAttribute("href", SITE.booking);
      $("#giveBtn").setAttribute("target", "_blank");
      $("#giveBtn").setAttribute("rel", "noopener");
    }
    $("#menuBtnLabel").innerHTML    = fill(SITE.buttons.menu);
    $("#topnav").setAttribute("aria-label", attr(SITE.navLandmarkLabel));
    $("#updateText").textContent    = attr(SITE.updateNotice);
    $("#updateBtn").innerHTML       = fill(SITE.buttons.refresh);

    /* announcement bar */
    var a = SITE.announcement;
    $("#announceText").innerHTML =
      '<span class="announce__tag">' + fill(a.tag) + "</span> " + fill(a.text) + " " +
      '<a href="' + a.linkHref + '" class="announce__link">' + fill(a.linkLabel) + "</a>";
    $("#announceClose").setAttribute("aria-label", attr(a.dismissLabel));

    /* the one navigation list: a visible bar on wide screens, a collapsing
       list under the menu button on narrow ones. Same markup either way. */
    $("#topnavList").innerHTML = nav.map(function (n) {
      return '<li><a class="nav-link" href="' + n.href + '" data-route="' + n.href + '">' +
        fill(n.label) + "</a></li>";
    }).join("");

    /* footer */
    var groups = (SITE.footer.groupHeadings || []).map(function (heading, i) {
      var links = nav.filter(function (n) { return n.footerGroup === i + 1; }).map(function (n) {
        return '<li><a href="' + n.href + '" data-route="' + n.href + '">' +
          fill(n.footerLabel || n.label) + "</a></li>";
      }).join("");
      return '<nav class="footer-nav" aria-label="' +
          attr(SITE.footer.landmarkLabels[i]) + '">' +
        '<p class="footer-h">' + fill(heading) + "</p>" +
        "<ul>" + links + "</ul></nav>";
    }).join("");

    $("#footInner").innerHTML =
      '<div class="footer-brand">' +
        '<p class="footer-name">' + fill(SITE.name) + "</p>" +
        (SITE.expandedName ? '<p class="footer-expand">' + fill(SITE.expandedName) + "</p>" : "") +
        '<p class="footer-mission">' + fill(SITE.tagline) + "</p>" +
      "</div>" + groups +
      '<div class="footer-contact">' +
        '<p class="footer-h">' + fill(SITE.footer.contactHeading) + "</p>" +
        '<p><a href="mailto:' + SITE.email + '">' + SITE.email + "</a></p>" +
        '<p class="muted">' + fill(SITE.address) + "</p>" +
        '<p class="muted">' + fill(SITE.statusLine) + "</p>" +
      "</div>";

    $("#footDisclaimer").innerHTML = fill(SITE.disclaimer);
    $("#footCopyright").innerHTML  = fill(SITE.copyright);
  }

  /* ------------------------------------------------------- scroll reveal --
     Cards and feature blocks fade up as they enter the viewport. Purely
     decorative: with reduced motion, or without IntersectionObserver, the
     stylesheet keeps everything fully visible. */

  var revealObserver = null;
  if (!prefersReduced && "IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  }

  function setupReveal() {
    if (!revealObserver) return;
    $$("#view .card, #view .stage, #view .path, #view .capgroup, #view .founder, #view .focus-band")
      .forEach(function (el) {
        el.classList.add("reveal");
        revealObserver.observe(el);
      });
  }

  /* ------------------------------------------------------------ the router */

  var heroCopy = document.getElementById("heroCopy");
  var view = document.getElementById("view");
  var main = document.getElementById("main");
  var booted = false;

  function normalize(hash) {
    if (!hash || hash === "#" || hash === "#/") return "#/";
    var h = hash.split("?")[0];
    return PAGES[h] ? h : "#/";
  }

  function setActive(route) {
    $$("a[data-route]").forEach(function (a) {
      if (a.getAttribute("data-route") === route) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  /* Per-route metadata. Hash routing limits what a crawler does with this, but
     the title, description, canonical URL and the JSON-LD Organization block
     in index.html cost nothing and are what a link preview reads. */
  var ORIGIN = "https://businessdatastack.com";

  function headEl(selector, make) {
    var el = document.querySelector(selector);
    if (!el) { el = make(); document.head.appendChild(el); }
    return el;
  }

  function setMeta(route, page) {
    var desc = headEl('meta[name="description"]', function () {
      var m = document.createElement("meta");
      m.setAttribute("name", "description");
      return m;
    });
    if (page.description) desc.setAttribute("content", attr(page.description));

    var canonical = headEl('link[rel="canonical"]', function () {
      var l = document.createElement("link");
      l.setAttribute("rel", "canonical");
      return l;
    });
    canonical.setAttribute("href", ORIGIN + "/" + (route === "#/" ? "" : route));
  }

  /* ------------------------------------------------------------ analytics --
     Google Analytics 4, loaded only when SITE.analyticsId is set. Routes are
     hash-based, so automatic page views are off and one is sent per render,
     with the route as the page path (/#/services shows as /services). */
  var gaReady = false;
  var gtReady = false;
  function initGoogleTag() {
    var id = SITE.googleTagId;
    if (!id || gtReady) return;
    gtReady = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(id);
    document.head.appendChild(s);
  }
  function initAnalytics() {
    initGoogleTag();
    var id = SITE.analyticsId;
    if (!id || gaReady) return;
    gaReady = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", id, { send_page_view: false });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
    document.head.appendChild(s);
    /* count "Schedule a meeting" clicks as a key event */
    document.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest("a[href]") : null;
      if (a && SITE.booking && a.href === SITE.booking) {
        window.gtag("event", "schedule_meeting_click", { link_url: a.href });
      }
    }, true);
  }
  function trackPage(route, page) {
    if (!gaReady) return;
    var path = route === "#/" ? "/" : route.replace(/^#/, "");
    window.gtag("event", "page_view", {
      page_title: attr(page.title),
      page_path: path,
      page_location: window.location.origin + path
    });
  }

  function render() {
    var route = normalize(window.location.hash);
    var page = PAGES[route];

    document.title = attr(page.title);
    setMeta(route, page);
    heroCopy.innerHTML = renderHero(page);
    view.innerHTML = renderSections(page);
    setActive(route);
    setupReveal();
    initAnalytics();
    trackPage(route, page);

    /* skip the entrance animation when motion is unwanted, or when the tab is
       hidden and frames are throttled (it would otherwise sit half-faded) */
    if (!prefersReduced && !document.hidden) {
      heroCopy.classList.remove("route-in");
      void heroCopy.offsetWidth;              /* force reflow so it restarts */
      heroCopy.classList.add("route-in");
    }

    wireForms(page);

    if (booted) {
      window.scrollTo(0, 0);
      main.focus({ preventScroll: true });
    }
    booted = true;
  }

  window.addEventListener("hashchange", function () {
    closeMenu(true);
    render();
  });

  /* The skip link moves focus to <main> directly rather than navigating to
     "#main" — the hash is the route on this site, so letting the browser
     follow the link would rewrite the address and re-render the page. */
  $("#skipLink").addEventListener("click", function (e) {
    e.preventDefault();
    main.focus();
    main.scrollIntoView({ block: "start" });
  });

  /* ------------------------------------------------------------ menu logic --
     Narrow widths only: the menu button opens the nav list beneath the bar.
     On wide screens the list is always visible and the button is hidden. */

  var navEl   = document.getElementById("topnav");
  var menuBtn = document.getElementById("menuBtn");

  function closeMenu() {
    navEl.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
  }

  menuBtn.addEventListener("click", function () {
    var open = navEl.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeMenu();
  });

  /* clicking a link that points at the current route still closes the menu */
  navEl.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[href^='#/']") : null;
    if (!a) return;
    if (normalize(a.getAttribute("href")) === normalize(window.location.hash)) closeMenu();
  });

  /* ------------------------------------------------------- announcement bar */

  var announce = document.getElementById("announce");
  var announceClose = document.getElementById("announceClose");
  var ANN_KEY = "bds-announce-dismissed";

  /* An empty announcement text in content/site.js means "no bar at all". */
  var annOn = !!(SITE.announcement && SITE.announcement.text);
  try {
    if (annOn && window.localStorage.getItem(ANN_KEY) !== "1") announce.hidden = false;
  } catch (err) {
    announce.hidden = !annOn;  /* storage blocked — show it, just don't persist */
  }

  announceClose.addEventListener("click", function () {
    announce.hidden = true;
    try { window.localStorage.setItem(ANN_KEY, "1"); } catch (err) { /* no-op */ }
    /* the menu button is hidden on wide screens, so hand focus to the brand */
    $("#brandLink").focus();
  });

  /* ------------------------------------------------------------ mailto forms
     No backend, by design. Submitting builds a mailto: URL and hands it to the
     reader's own mail client. Nothing is transmitted by this site. */

  function val(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : "";
  }

  function openMailto(subject, body, statusId) {
    window.location.href = "mailto:" + SITE.email +
      "?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(body);
    var s = document.getElementById(statusId);
    if (s) s.textContent = attr(SITE.mailto.sentNotice);
  }

  function findSection(page, kind) {
    var found = null;
    (page.sections || []).forEach(function (s) { if (s.kind === kind) found = s; });
    return found;
  }

  function wireForms(page) {
    var M = SITE.mailto;

    var donateSection = findSection(page, "donate");
    if (donateSection) {
      var nf = donateSection.newsletter.form;
      var el = document.getElementById(nf.id);
      if (el) {
        el.addEventListener("submit", function (e) {
          e.preventDefault();
          var status = document.getElementById(nf.statusId);
          var name = val("nlName"), email = val("nlEmail"), role = val("nlRole");
          if (!name || !email) { status.textContent = attr(nf.incompleteMessage); return; }
          openMailto(attr(M.newsletterSubject),
            attr(M.newsletterIntro) + "\n\n" +
            attr(M.newsletterFields.name) + ": " + name + "\n" +
            attr(M.newsletterFields.email) + ": " + email + "\n" +
            attr(M.newsletterFields.role) + ": " + role + "\n",
            nf.statusId);
        });
      }
    }

    var contactSection = findSection(page, "contact");
    if (contactSection) {
      var cf = contactSection.form;
      var cel = document.getElementById(cf.id);
      if (cel) {
        cel.addEventListener("submit", function (e) {
          e.preventDefault();
          var status = document.getElementById(cf.statusId);
          var name = val("cName"), email = val("cEmail"),
              subject = val("cSubject"), message = val("cMessage");
          if (!name || !email || !message) {
            status.textContent = attr(cf.incompleteMessage); return;
          }
          openMailto(attr(M.contactSubjectPrefix) + subject,
            message + "\n\n—\n" +
            attr(M.contactFields.name) + ": " + name + "\n" +
            attr(M.contactFields.email) + ": " + email + "\n",
            cf.statusId);
        });
      }
    }
  }

  /* ------------------------------------------------------------------ boot */

  renderChrome();

  if (!window.location.hash) window.history.replaceState(null, "", "#/");
  render();

  /* ------------------------------------------------------------------- PWA

     The service worker is registered from a VERSIONED URL. That is the whole
     staleness fix: bumping BUILD_VERSION in version.js changes this script
     URL, so the browser is guaranteed to treat it as a new worker, and sw.js
     reads the same version back off its own URL for its cache name and its
     precache list. One constant, one edit, no way for the two to drift. */

  var VERSION = self.BUILD_VERSION || "0";

  function showUpdateBar(reg) {
    var bar = document.getElementById("updateBar");
    var btn = document.getElementById("updateBtn");
    if (!bar || !btn || !bar.hidden) return;
    bar.hidden = false;
    btn.addEventListener("click", function () {
      btn.disabled = true;
      if (reg.waiting) reg.waiting.postMessage({ type: "SKIP_WAITING" });
    });
  }

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js?v=" + VERSION, { updateViaCache: "none" })
        .then(function (reg) {
          /* a worker already waiting from a previous visit */
          if (reg.waiting && navigator.serviceWorker.controller) showUpdateBar(reg);

          reg.addEventListener("updatefound", function () {
            var incoming = reg.installing;
            if (!incoming) return;
            incoming.addEventListener("statechange", function () {
              /* "installed" with an existing controller means this is an
                 update, not a first install. Never activate it under an open
                 page without asking. */
              if (incoming.state === "installed" && navigator.serviceWorker.controller) {
                showUpdateBar(reg);
              }
            });
          });
        })
        .catch(function (err) {
          console.warn("Service worker registration failed:", err);
        });

      var reloading = false;
      navigator.serviceWorker.addEventListener("controllerchange", function () {
        if (reloading) return;
        reloading = true;
        window.location.reload();
      });
    });
  }
})();
