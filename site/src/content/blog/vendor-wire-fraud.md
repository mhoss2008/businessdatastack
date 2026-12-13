---
title: "$87,550 wired to a fake supplier"
description: "Case study: how a construction business wired $87,550 to a scammer posing as its supplier, what to do in the first 72 hours, and the controls that stop vendor payment fraud."
date: 2026-12-12
tags: ["Security", "ERP"]
featured: true
image:
  src: "https://images.unsplash.com/photo-1634672652995-ee7525bce595?auto=format&fit=crop&w=1600&q=70"
  alt: "Stacked lumber at a building supply yard"
  credit: "Patrick Robert Doyle"
  creditUrl: "https://unsplash.com/photos/a-pile-of-wood-sitting-next-to-each-other-yVRn-d6JGzo"
  source: "Unsplash"
---

A construction business owner paid a real invoice to a criminal. Here is how it happened, what to do in the first 72 hours if it happens to you, and the controls that stop it.

## What happened

A construction business owner shared this story publicly on Reddit in December 2026. We have summarized it in our own words because it follows the textbook pattern of vendor payment fraud, and every step is one a busy owner could take.

The owner buys most of his building materials from one main supplier. He mailed a check for an $87,550 invoice. It never arrived. A couple of weeks later he mailed a second check.

About a week after that, the supplier began chasing payment hard and warned that shipments would be held until past invoices were paid. Another order was due to ship, so he cancelled the check and decided to wire the money instead.

Wire instructions then arrived by email from what looked like the supplier. Same signature. Same back-and-forth he had been having for weeks. Bank details on the supplier's letterhead. The only difference was the sender's address, which ended in **.net** instead of **.com**.

He found out when the real supplier asked for payment again. His bank is trying to reverse the wire but told him not to count on it. His saving grace is a cyber insurance policy he bought because an earlier job required it. It may cover the loss, minus the deductible.

## Why it worked

### A lookalike domain, inside a real conversation

Most email apps show the sender's name, not the full address. A reply from "supplier.net" looks the same as one from "supplier.com" unless you go looking.

The fake instructions landed at exactly the right moment: just as the owner switched from check to wire. When a fraudulent message fits a real conversation that closely, it usually means someone could read that conversation, through a compromised mailbox on one side or the other. Both companies should treat their email as possibly compromised until checked.

### Pressure plus a change of payment method

Two lost checks, a supplier pushing for money, and a threat to hold shipments all push toward acting fast. New bank details arriving at the same time as a new payment method is the single riskiest moment in accounts payable. It is the moment to slow down.

### Wires are hard to pull back

Unlike a check, a wire usually settles within hours and is quickly moved on. That is why these scams almost always ask for a wire. Business email compromise cost U.S. victims about $3 billion in 2025 across roughly 24,800 complaints, according to the FBI's Internet Crime Complaint Center. It was the second-costliest type of cybercrime reported.

## If it just happened to you: the first 72 hours

Speed matters more than anything else. Federal recovery efforts work best when the wire is reported within 72 hours.

1. **Call your bank's fraud line now.** Ask for a wire recall and say it is fraud. Ask them to contact the receiving bank and freeze the account. For an international wire, ask for a SWIFT recall.
2. **File with the FBI at [ic3.gov](https://www.ic3.gov/).** File the same day, with the receiving bank's name and account details. IC3's Recovery Asset Team works with banks to freeze stolen funds. For large losses, also call your local FBI field office.
3. **Notify your insurer.** Many policies require prompt notice. Ask whether you are covered for social engineering or funds transfer fraud, and use their incident response team if they offer one.
4. **Lock down email.** Reset passwords and turn on multi-factor sign-in. Sign out all sessions and remove unknown forwarding or inbox rules. Tell the supplier: their mailbox may be the one compromised.
5. **Keep the evidence.** Do not delete the fake emails. Save them with full headers, plus the wire confirmation. Write down a timeline while it is fresh.
6. **Warn your team and vendors.** Expect follow-up attempts from the same scammer. Pause any pending changes to vendor bank details and confirm every open payment by phone.

## Controls that stop it

No single control is enough. Together, these make this scam very hard to pull off.

**Process**

- Call back on a known number before paying any new or changed bank details
- Two-person approval for wires and vendor bank changes
- A short hold on the first payment to any new bank account
- A standing rule: urgency plus new payment details means stop and call

**Accounting and ERP**

- Limit who can edit vendor payment details
- Require approval for those changes and keep an audit log
- Pay vendors only from bank details stored in the system, never from an email
- Review vendor bank changes in your month-end close

**Email**

- Multi-factor sign-in on every mailbox
- An "external sender" banner, and alerts for lookalike domains
- SPF, DKIM and DMARC set up on your own domain
- Regular checks for unexpected forwarding rules

**Bank and insurance**

- Positive Pay for checks, and ACH debit blocks
- Dual approval for wires above a set amount
- Cyber insurance that names social engineering or funds transfer fraud
- Know your limit, your deductible and your reporting deadline

## The takeaway

This owner was not careless. He was doing ordinary business with a supplier he trusted, under real pressure, in an email thread that looked exactly like the last fifty. That is the point of the scam.

The fix is not to be more suspicious of every email. It is to make sure no single email can move money. A phone call to a known number would have caught this one. Cyber insurance is what turned a business-threatening loss into a deductible.

## Sources

- FBI Internet Crime Complaint Center, [ic3.gov](https://www.ic3.gov/): 2025 Internet Crime Report, and guidance on reporting fraudulent wires and the Financial Fraud Kill Chain.
- FinCEN, [fincen.gov](https://www.fincen.gov/): Rapid Response Program fact sheet on recovering fraudulently induced wire transfers.
- The original story was posted publicly on Reddit by the business owner. Details are as he described them; we have not independently verified them.
