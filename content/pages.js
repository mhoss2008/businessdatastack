/* =========================================================================
   Business Data Stack — PAGE COPY, ONE ENTRY PER ROUTE

   Every sentence a visitor reads on a specific page is in this file. app.js
   decides how a section looks; this file decides what it says. The shape and
   the section `kind`s are the same as the MiKai Bio and 626 Therapeutics
   sites (cards, columns, prose, focus, cta, paths, contact). Do not invent a
   new `kind`.

   Voice: plain and direct, short sentences, "we" and "you". One plain title
   per page and per section, then text. No trailing periods on titles.

   Honesty rules:
     - State only what is true of the company today. No invented clients,
       figures, or history.
     - Research services are sold as MiKai Bio. Describe them the way
       mikaibio.com does and link there; do not restate its rates here.
   ========================================================================= */
(function () {
  "use strict";

  self.PAGES = {

    /* ==================================================================== */
    /* HOME                                                                 */
    /* ==================================================================== */
    "#/": {
      title: "Business Data Stack LLC",
      description:
        "Business Data Stack LLC is a San Diego company and the parent company of MiKai Bio, " +
        "a rare disease research consulting practice.",

      headline: { lead: "Business Data Stack" },
      intro:
        "Business Data Stack LLC is a small, owner-run company in San Diego. It is the parent " +
        "company of MiKai Bio.",
      actions: [
        { label: "Visit MiKai Bio", href: "https://mikaibio.com/", style: "solid" },
        { label: "Contact us",      href: "#/contact",             style: "ghost" }
      ],

      sections: [
        {
          kind: "prose", band: "plain",
          head: { title: { lead: "About the company" } },
          blocks: [ { paragraphs: [
            "Business Data Stack LLC is a California limited liability company, formed in 2023 " +
            "and based in San Diego.",
            "The company operates under its own name and as MiKai Bio. Contracts, invoices, and " +
            "payments for MiKai Bio work are made out to Business Data Stack LLC."
          ] } ]
        },

        {
          kind: "focus", band: "ink",
          title: { lead: "MiKai Bio" },
          paragraphs: [
            "MiKai Bio is a rare disease research consulting practice led by Dr. Michelle " +
            "Mattson-Hoss. It provides scientific guidance and laboratory support to biotech " +
            "companies, academic labs, and rare disease foundations.",
            "Its work runs from study design and contract research organization (CRO) selection " +
            "to assay development and lab work in San Diego."
          ],
          action: { label: "Visit mikaibio.com", href: "https://mikaibio.com/", style: "ghost" },
          aside: [
            "What MiKai Bio does:",
            "Study design and assay strategy.",
            "CRO selection, oversight, and independent review of data.",
            "Assay development, protein and RNA measurement, and cell-based work.",
            "Scientific advisory and diligence for foundations and investors."
          ]
        },

        {
          kind: "cta", band: "tint",
          head: {
            title: { lead: "Get in touch" },
            intro: "For vendor, billing, or company questions, email us. For research projects, " +
                   "contact MiKai Bio directly."
          },
          actions: [
            { label: "Contact us",      href: "#/contact",             style: "solid" },
            { label: "Visit MiKai Bio", href: "https://mikaibio.com/", style: "ghost" }
          ]
        }
      ]
    },

    /* ==================================================================== */
    /* CONTACT                                                              */
    /* ==================================================================== */
    "#/contact": {
      title: "Contact — Business Data Stack LLC",
      description:
        "Reach Business Data Stack LLC at {email}.",

      headline: { lead: "Contact" },
      intro:
        "Email us with vendor, billing, or company questions. Research inquiries are best sent " +
        "to MiKai Bio at michelle@mikaibio.com.",
      actions: [
        { label: "Email {email}",   href: "mailto:{email}",        style: "solid" },
        { label: "Visit MiKai Bio", href: "https://mikaibio.com/", style: "ghost" }
      ],

      sections: [
        {
          kind: "contact", band: "plain",
          details: {
            rows: [
              { label: "Email",    value: "{email}", link: "mailto" },
              { label: "Location", value: "{address}" },
              { label: "Web",      value: "{web}" }
            ],
            note: {
              heading: "Research projects.",
              text: "Consulting and lab work are offered through MiKai Bio. See mikaibio.com " +
                    "for services and rates."
            }
          },
          form: {
            head: {
              intro: "There is no server behind this form. Submitting composes a pre-filled email " +
                     "in your own mail client, which you review and send."
            },
            id: "contactForm",
            statusId: "cStatus",
            submitLabel: "Compose email",
            incompleteMessage: "Please complete your name, email, and message first.",
            fields: [
              { id: "cName",    name: "name",    label: "Your name",     type: "text",
                autocomplete: "name", required: true },
              { id: "cEmail",   name: "email",   label: "Email address", type: "email",
                autocomplete: "email", required: true },
              { id: "cSubject", name: "subject", label: "Subject",       type: "select",
                options: [
                  "General question",
                  "Vendor or billing",
                  "MiKai Bio",
                  "Partnership"
                ] },
              { id: "cMessage", name: "message", label: "Message",       type: "textarea",
                required: true }
            ]
          }
        }
      ]
    }
  };
})();
