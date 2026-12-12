/* =========================================================================
   Business Data Stack — PAGE COPY, ONE ENTRY PER ROUTE

   Every sentence a visitor reads on a specific page is in this file. app.js
   decides how a section looks; this file decides what it says. The section
   `kind`s are the shell's own (cards, columns, prose, focus, cta, paths,
   contact). Do not invent a new `kind`.

   Voice: plain and direct, short sentences, "we" and "you". One plain title
   per page and per section, then text. No trailing periods on titles.

   Honesty rule: state only what is true of the company today. No invented
   clients, figures, or history.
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
        "Business Data Stack LLC is a California limited liability company based in San Diego.",

      headline: { lead: "Business Data Stack" },
      intro:
        "Business Data Stack LLC is a small, owner-run company in San Diego.",
      actions: [
        { label: "Contact us", href: "#/contact", style: "solid" }
      ],

      sections: [
        {
          kind: "prose", band: "plain",
          head: { title: { lead: "About the company" } },
          blocks: [ { paragraphs: [
            "Business Data Stack LLC is a California limited liability company based in San Diego."
          ] } ]
        },

        {
          kind: "cta", band: "tint",
          head: {
            title: { lead: "Get in touch" },
            intro: "For vendor, billing, or company questions, email us."
          },
          actions: [
            { label: "Contact us", href: "#/contact", style: "solid" }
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
        "Email us with vendor, billing, or company questions.",
      actions: [
        { label: "Email {email}", href: "mailto:{email}", style: "solid" }
      ],

      sections: [
        {
          kind: "contact", band: "plain",
          details: {
            rows: [
              { label: "Email",    value: "{email}", link: "mailto" },
              { label: "Location", value: "{address}" },
              { label: "Web",      value: "{web}" }
            ]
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
