/* =========================================================================
   Business Data Stack — SITE-WIDE COPY

   The words that appear on every page: the name, the header, the navigation
   labels, the footer, the disclaimers, and the standard button labels.
   Page-by-page copy lives in content/pages.js.

   This site reuses the MiKai Bio / 626 Therapeutics shell (app.js,
   styles.css). After ANY edit here, bump BUILD_VERSION in version.js or
   returning visitors keep the old text.
   ========================================================================= */
(function () {
  "use strict";

  self.SITE = {

    /* ------------------------------------------------------------ identity */
    name: "Business Data&nbsp;Stack",
    namePlain: "Business Data Stack",
    expandedName: "",
    tagline: "A San Diego company and the parent company of MiKai Bio.",
    email: "tucker@businessdatastack.com",
    /* Booking link (e.g. a Google Calendar appointment schedule). Empty = the
       header button goes to #/contact instead. */
    booking: "",
    /* Google Analytics 4 measurement ID ("G-XXXXXXXXXX"). Empty = analytics off. */
    analyticsId: "",
    /* Google tag container ("GTM-XXXXXXX"). Empty = off. */
    googleTagId: "",
    address: "San Diego, California",
    web: "businessdatastack.com",

    /* ---------------------------------------------------------- disclaimers */
    statusLine: "Business Data Stack LLC is a California limited liability company.",

    disclaimer:
      "Business Data Stack LLC does business as MiKai Bio. Research consulting and lab services " +
      "are offered to organizations through MiKai Bio. Content on this site is informational.",

    copyright: "&copy; Business Data Stack LLC 2026",

    /* ------------------------------------------------------------ the shell */
    skipLinkLabel: "Skip to main content",
    homeLinkLabel: "Business Data Stack — home",

    /* No announcement bar on this site. An empty `text` hides it. */
    announcement: {
      tag: "",
      text: "",
      linkLabel: "",
      linkHref: "#/contact",
      dismissLabel: "Dismiss announcement"
    },

    buttons: {
      give: "Contact us",            /* header button; opens SITE.booking (falls back to #/contact) */
      menu: "Menu",
      closeMenu: "Close",
      closeMenuLabel: "Close menu",
      refresh: "Refresh"
    },

    updateNotice: "A new version of this site is available.",

    /* ------------------------------------------------------------ the menu */
    nav: [
      { href: "#/",        num: "01", label: "Home",    footerGroup: 1 },
      { href: "#/contact", num: "02", label: "Contact", footerGroup: 1 }
    ],

    navLandmarkLabel: "Main",
    overlayLandmarkLabel: "Main menu",
    overlayDialogLabel: "Site menu",

    footer: {
      groupHeadings: ["Site"],
      contactHeading: "Contact",
      landmarkLabels: ["Footer"]
    },

    /* ------------------------------------------------- mailto handoff copy */
    mailto: {
      newsletterSubject: "Business Data Stack — updates",
      newsletterIntro: "Please add me to the Business Data Stack updates list.",
      newsletterFields: { name: "Name", email: "Email", role: "I am a" },
      contactSubjectPrefix: "Business Data Stack — ",
      contactFields: { name: "Name", email: "Email" },
      sentNotice:
        "Opening your email app with a pre-filled message. Nothing is sent until you send it."
    }
  };
})();
