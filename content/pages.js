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
            title: { lead: "Security notes" },
            intro: "Case studies and plain-language checklists on the scams that hit small and mid-size " +
                   "businesses. Latest: how a contractor wired $87,550 to a fake supplier."
          },
          actions: [
            { label: "Read the case study", href: "#/security/vendor-wire-fraud", style: "solid" },
            { label: "All security notes", href: "#/security", style: "ghost" }
          ]
        },

        {
          kind: "cta", band: "plain",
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
    /* SECURITY — hub for cybersecurity notes and case studies              */
    /* ==================================================================== */
    "#/security": {
      title: "Cybersecurity — Business Data Stack LLC",
      description:
        "Plain-language cybersecurity notes for small and mid-size businesses: real scams, how they worked, and the controls that stop them.",

      eyebrow: "Cybersecurity",
      headline: { lead: "Security notes for", emphasis: "working businesses" },
      intro:
        "Plain-language write-ups of the scams and security gaps that hit small and mid-size " +
        "businesses: what happened, why it worked, and the controls that stop it.",
      actions: [
        { label: "Read the latest case study", href: "#/security/vendor-wire-fraud", style: "solid" }
      ],

      sections: [
        {
          kind: "paths", band: "plain",
          head: { title: { lead: "Case studies" } },
          paths: [
            {
              label: "Case study &middot; December 2026",
              title: "$87,550 wired to a fake supplier",
              paragraphs: [
                "A construction business owner paid a real invoice to a criminal who had slipped " +
                "into an email thread with his main supplier. One letter in the domain gave it away, " +
                "after the money was gone."
              ],
              muted: "Vendor payment fraud &middot; business email compromise",
              action: { label: "Read the case study", href: "#/security/vendor-wire-fraud", style: "solid" }
            }
          ]
        },

        {
          kind: "cards", band: "tint", layout: 3,
          head: {
            title: { lead: "Five checks to run this week" },
            intro: "None of these need new software. Most take an afternoon."
          },
          cards: [
            { num: "01", title: "Call-back rule",
              paragraphs: [ "Any new or changed bank details get confirmed by phone, using a number " +
                            "you already had on file. Never the number in the email." ] },
            { num: "02", title: "Two people on every wire",
              paragraphs: [ "One person sets up a wire or vendor bank change. A second person approves it. " +
                            "Your bank can enforce this." ] },
            { num: "03", title: "Lock vendor bank details",
              paragraphs: [ "In your accounting or ERP system, limit who can edit vendor payment details, " +
                            "require approval, and keep a change log." ] },
            { num: "04", title: "MFA on every mailbox",
              paragraphs: [ "Turn on multi-factor sign-in for email, and look for forwarding or inbox rules " +
                            "nobody remembers creating." ] },
            { num: "05", title: "Read your insurance policy",
              paragraphs: [ "Check whether it covers social engineering or funds transfer fraud, the limit, " +
                            "and how fast you must report a loss." ] }
          ]
        },

        {
          kind: "cta", band: "plain",
          head: {
            title: { lead: "Questions about your payment controls?" },
            intro: "We work on accounting and ERP systems. If you want a second look at how vendor " +
                   "payments are approved in yours, email us."
          },
          actions: [
            { label: "Contact us", href: "#/contact", style: "solid" }
          ]
        }
      ]
    },

    /* ==================================================================== */
    /* SECURITY ARTICLE — vendor wire fraud case study (Dec 2026)           */
    /* Source: a business owner's public Reddit post, summarized in our own  */
    /* words. Figures from the FBI IC3 2025 Internet Crime Report.          */
    /* ==================================================================== */
    "#/security/vendor-wire-fraud": {
      title: "$87,550 wired to a fake supplier — Business Data Stack LLC",
      description:
        "Case study: how a construction business wired $87,550 to a scammer posing as its supplier, " +
        "what to do in the first 72 hours, and the controls that stop vendor payment fraud.",

      eyebrow: "Cybersecurity &middot; Case study &middot; December 2026",
      headline: { lead: "$87,550 wired to", emphasis: "a fake supplier" },
      intro:
        "A construction business owner paid a real invoice to a criminal. Here is how it happened, " +
        "what to do in the first 72 hours if it happens to you, and the controls that stop it.",
      actions: [
        { label: "All security notes", href: "#/security", style: "ghost" }
      ],

      sections: [
        {
          kind: "prose", band: "plain",
          head: { title: { lead: "What happened" } },
          blocks: [
            { paragraphs: [
              "A construction business owner shared this story publicly on Reddit in December 2026. " +
              "We have summarized it in our own words because it follows the textbook pattern of " +
              "vendor payment fraud, and every step is one a busy owner could take.",
              "The owner buys most of his building materials from one main supplier. He mailed a check " +
              "for an $87,550 invoice. It never arrived. A couple of weeks later he mailed a second check.",
              "About a week after that, the supplier began chasing payment hard and warned that shipments " +
              "would be held until past invoices were paid. Another order was due to ship, so he cancelled " +
              "the check and decided to wire the money instead.",
              "Wire instructions then arrived by email from what looked like the supplier. Same signature. " +
              "Same back-and-forth he had been having for weeks. Bank details on the supplier's letterhead. " +
              "The only difference was the sender's address, which ended in <strong>.net</strong> instead " +
              "of <strong>.com</strong>.",
              "He found out when the real supplier asked for payment again. His bank is trying to reverse " +
              "the wire but told him not to count on it. His saving grace is a cyber insurance policy he " +
              "bought because an earlier job required it. It may cover the loss, minus the deductible."
            ] }
          ]
        },

        {
          kind: "prose", band: "tint",
          head: { title: { lead: "Why it worked" } },
          blocks: [
            { heading: "A lookalike domain, inside a real conversation",
              paragraphs: [
                "Most email apps show the sender's name, not the full address. A reply from " +
                "\u201csupplier.net\u201d looks the same as one from \u201csupplier.com\u201d unless you go looking.",
                "The fake instructions landed at exactly the right moment: just as the owner switched from " +
                "check to wire. When a fraudulent message fits a real conversation that closely, it usually " +
                "means someone could read that conversation, through a compromised mailbox on one side or " +
                "the other. Both companies should treat their email as possibly compromised until checked."
              ] },
            { heading: "Pressure plus a change of payment method",
              paragraphs: [
                "Two lost checks, a supplier pushing for money, and a threat to hold shipments all push " +
                "toward acting fast. New bank details arriving at the same time as a new payment method is " +
                "the single riskiest moment in accounts payable. It is the moment to slow down."
              ] },
            { heading: "Wires are hard to pull back",
              paragraphs: [
                "Unlike a check, a wire usually settles within hours and is quickly moved on. That is why " +
                "these scams almost always ask for a wire. Business email compromise cost U.S. victims about " +
                "$3 billion in 2025 across roughly 24,800 complaints, according to the FBI's Internet Crime " +
                "Complaint Center. It was the second-costliest type of cybercrime reported."
              ] }
          ]
        },

        {
          kind: "cards", band: "plain", layout: 3, topline: true,
          head: {
            title: { lead: "If it just happened to you: the first 72 hours" },
            intro: "Speed matters more than anything else. Federal recovery efforts work best when the " +
                   "wire is reported within 72 hours."
          },
          cards: [
            { num: "01", title: "Call your bank's fraud line now",
              list: { items: [
                "Ask for a wire recall and say it is fraud",
                "Ask them to contact the receiving bank and freeze the account",
                "For an international wire, ask for a SWIFT recall"
              ] } },
            { num: "02", title: "File with the FBI at ic3.gov",
              list: { items: [
                "File the same day, with the receiving bank's name and account details",
                "IC3's Recovery Asset Team works with banks to freeze stolen funds",
                "Call your local FBI field office for large losses"
              ] } },
            { num: "03", title: "Notify your insurer",
              list: { items: [
                "Many policies require prompt notice",
                "Ask whether you are covered for social engineering or funds transfer fraud",
                "Use their incident response team if they offer one"
              ] } },
            { num: "04", title: "Lock down email",
              list: { items: [
                "Reset passwords and turn on multi-factor sign-in",
                "Sign out all sessions and remove unknown forwarding or inbox rules",
                "Tell the supplier: their mailbox may be the one compromised"
              ] } },
            { num: "05", title: "Keep the evidence",
              list: { items: [
                "Do not delete the fake emails",
                "Save them with full headers, plus the wire confirmation",
                "Write down a timeline while it is fresh"
              ] } },
            { num: "06", title: "Warn your team and vendors",
              list: { items: [
                "Expect follow-up attempts from the same scammer",
                "Pause any pending changes to vendor bank details",
                "Confirm every open payment by phone"
              ] } }
          ]
        },

        {
          kind: "cards", band: "tint", layout: 2,
          head: {
            title: { lead: "Controls that stop it" },
            intro: "No single control is enough. Together, these make this scam very hard to pull off."
          },
          cards: [
            { title: "Process",
              list: { items: [
                "Call back on a known number before paying any new or changed bank details",
                "Two-person approval for wires and vendor bank changes",
                "A short hold on the first payment to any new bank account",
                "A standing rule: urgency plus new payment details means stop and call"
              ] } },
            { title: "Accounting and ERP",
              list: { items: [
                "Limit who can edit vendor payment details",
                "Require approval for those changes and keep an audit log",
                "Pay vendors only from bank details stored in the system, never from an email",
                "Review vendor bank changes in your month-end close"
              ] } },
            { title: "Email",
              list: { items: [
                "Multi-factor sign-in on every mailbox",
                "An \u201cexternal sender\u201d banner, and alerts for lookalike domains",
                "SPF, DKIM and DMARC set up on your own domain",
                "Regular checks for unexpected forwarding rules"
              ] } },
            { title: "Bank and insurance",
              list: { items: [
                "Positive Pay for checks, and ACH debit blocks",
                "Dual approval for wires above a set amount",
                "Cyber insurance that names social engineering or funds transfer fraud",
                "Know your limit, your deductible and your reporting deadline"
              ] } }
          ]
        },

        {
          kind: "prose", band: "plain",
          head: { title: { lead: "The takeaway" } },
          blocks: [
            { paragraphs: [
              "This owner was not careless. He was doing ordinary business with a supplier he trusted, " +
              "under real pressure, in an email thread that looked exactly like the last fifty. That is " +
              "the point of the scam.",
              "The fix is not to be more suspicious of every email. It is to make sure no single email can " +
              "move money. A phone call to a known number would have caught this one. Cyber insurance is " +
              "what turned a business-threatening loss into a deductible."
            ] },
            { heading: "Sources",
              paragraphs: [
                "FBI Internet Crime Complaint Center, <a href=\"https://www.ic3.gov/\" target=\"_blank\" rel=\"noopener\">ic3.gov</a>: " +
                "2025 Internet Crime Report, and guidance on reporting fraudulent wires and the Financial Fraud Kill Chain.",
                "FinCEN, <a href=\"https://www.fincen.gov/\" target=\"_blank\" rel=\"noopener\">fincen.gov</a>: " +
                "Rapid Response Program fact sheet on recovering fraudulently induced wire transfers.",
                "The original story was posted publicly on Reddit by the business owner. Details are as he " +
                "described them; we have not independently verified them."
              ] }
          ]
        },

        {
          kind: "cta", band: "tint",
          head: {
            title: { lead: "Want a second look at your payment controls?" },
            intro: "We work on accounting and ERP systems, including how vendor bank details are stored, " +
                   "changed and approved. Email us."
          },
          actions: [
            { label: "Contact us", href: "#/contact", style: "solid" },
            { label: "All security notes", href: "#/security", style: "ghost" }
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
