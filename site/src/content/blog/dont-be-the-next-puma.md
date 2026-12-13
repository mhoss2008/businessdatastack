---
title: "Don't be the next Puma: an ERP go-live is not a controls sign-off"
description: "Puma Biotechnology's new ERP went live on January 1, 2026. By September, management had found a material weakness in the controls around it. What happened, why it is common, and how to go live without it."
date: 2026-11-16
tags: ["ERP", "Compliance", "Security"]
product: "training-assurance"
image:
  src: "https://images.unsplash.com/photo-1762427354051-a9bdb181ae3b?auto=format&fit=crop&w=1600&q=70"
  alt: "A desk with a calculator, printed charts and binders"
  credit: "Cht Gsml"
  creditUrl: "https://unsplash.com/photos/desk-with-calculator-charts-and-binders-FVwy7PBiSUo"
  source: "Unsplash"
---

An ERP project is usually judged by one question: does the software work? Orders flow, invoices post, the close runs. Puma Biotechnology's experience this year is a reminder that a second question matters just as much: do the controls around the software still work?

## What Puma disclosed

Puma Biotechnology, a Los Angeles biopharmaceutical company, put a new enterprise resource planning (ERP) system live on January 1, 2026. In its quarterly report for the period ended September 30, 2026, management reported a material weakness in internal control over financial reporting tied to that system. The filing does not name the ERP vendor.

According to the filing, the weakness sat in the IT general controls (ITGCs) around the new ERP:

- **User and privileged access.** Some staff had broad or administrative access that was not reviewed. That created segregation-of-duties conflicts, including users who could both create and approve their own journal entries. The filing says the extra access was granted to stabilize the system after go-live.
- **Access management.** Controls over requesting, approving, changing and monitoring production access were not consistently performed or documented.
- **Change management.** Controls over authorizing, testing, approving and moving configuration changes and custom code into production were not consistently performed or documented.

The company named two root causes: no complete risk assessment of privileged access, user monitoring and segregation of duties during the implementation, and inadequate training of personnel on the new system.

Two points matter for fairness. Management said its review found no unauthorized or unusual activity and no misstatements, and that no restatement was needed. And a look back showed the weakness already existed at June 30, 2026, but had not been caught that quarter.

## Why this happens on so many projects

Nothing in that list is exotic. Anyone who has worked on an ERP go-live will recognize the pattern:

1. **Hypercare access never gets taken back.** In the first weeks, consultants and power users get broad rights to fix problems fast. Months later, nobody has removed them.
2. **Roles are built for the demo, not for segregation of duties.** Roles get designed around screens and tasks. Nobody maps them against conflicts such as create-and-approve until an auditor does.
3. **Change control lives outside the system.** Configuration changes and customizations go straight to production because the project is still "in implementation."
4. **Training is tracked, not proven.** People attended a session. Nobody checked that the right people were trained on the right process, for the version that actually went live.

## How to go live without it

An ERP go-live should not be approved just because the software works. Before cutover, and again 30 and 90 days after, we look for evidence that these questions have clear answers:

- **Which financial controls changed?** List every control the old system performed or supported, and show where each one lives now.
- **Who has access, and is any of it in conflict?** Run a segregation-of-duties review against the real role assignments, not the design document. Elevated access gets an owner, a reason and an expiry date.
- **How do changes reach production?** Every configuration change and customization needs a ticket, a tester who is not the builder, an approval and a record of what moved.
- **Who was trained on what?** Pull training records from the system that recorded them. Tie each person to the process and version they use. A missing record is an exception to resolve before go-live, not after.

None of this guarantees a clean audit. It does turn a surprise in the third-quarter filing into a list of items you already closed.

**Don't just track training. Prove it happened.**

## Sources

- Puma Biotechnology, [Form 10-Q for the quarter ended September 30, 2026](https://www.sec.gov/Archives/edgar/data/0001401667/000143774926035912/pbyi20260930_10q.htm), Item 4, Controls and Procedures.
