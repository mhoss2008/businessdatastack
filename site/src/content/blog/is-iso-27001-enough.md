---
title: "In today's world, is ISO 27001 enough?"
description: "A breach at payment provider APEXX exposed data from Ryanair, Jet2 and Virgin Atlantic customers. APEXX advertises ISO 27001. What a certificate tells you about a vendor, and what it doesn't."
date: 2026-12-12
product: "vendor-assurance"
tags: ["Security", "Compliance"]
image:
  src: "https://images.unsplash.com/photo-1490430657723-4d607c1503fc?auto=format&fit=crop&w=1600&q=70"
  alt: "Looking up at an airport arrivals and departures board"
  credit: "JESHOOTS.COM"
  creditUrl: "https://unsplash.com/photos/a-low-angle-shot-of-a-departure-board-at-an-airport-9qQTUYm4ss4"
  source: "Unsplash"
---

When a vendor will touch your customers' data, the security review often comes down to one question: are they certified? This month's breach at payment provider APEXX shows why that question is a starting point, not an answer.

## What happened

APEXX is a London payment orchestration company. It sits between merchants and the banks that process their card payments. In early December 2026, several of its airline customers disclosed that their customers' data had been exposed in a breach at APEXX:

- **Ryanair** said about 500,000 passengers were affected: names, contact details and booking references, but no payment details. In its notices to customers, it said an unauthorized party accessed APEXX's database on or around December 3. It suspended payment processing through APEXX and said its own systems were not affected.
- **Jet2** said about 75,000 customers were affected, and that 23 of them had payment details accessed.
- **Virgin Atlantic** said about 100 customers of its holiday business were affected, with no payment details taken. It said it had only started using APEXX for that business this year, and that APEXX handles less than 1% of its transactions.
- **TUI** said it was still assessing whether its customers were affected.

APEXX's website displays an ISO 27001 badge. How the attacker got in, and what the certificate covered, have not been made public.

## What ISO 27001 does and doesn't tell you

ISO 27001 certifies a company's information security management system: that it has assessed its risks, chosen controls, and runs a process an auditor has checked. That is real and valuable. But a certificate:

- **Has a scope.** It may cover one product, site or part of the business, not the service you buy.
- **Is a point in time.** Surveillance audits are periodic. A system can drift a long way between them.
- **Shows the process exists, not that nothing will go wrong.** Certified companies still get breached.

The standard itself expects you to manage your suppliers actively. ISO 27001:2022 Annex A controls 5.19 to 5.23 cover security in supplier relationships, supplier agreements, the ICT supply chain, monitoring and reviewing supplier services, and the use of cloud services.

## Better questions for any vendor that touches your data

Price and features are only part of the decision. Before signing, and at least yearly after:

1. **What data will they actually hold?** Map the data flow. A payment provider may store more than card data: names, emails and order or booking references often travel with each payment request.
2. **Do they need all of it?** Ask what they keep, for how long, and whether you can send less.
3. **What does the certificate cover?** Ask for the certificate and its scope statement, plus a SOC 2 report or PCI DSS attestation where relevant. Check the dates.
4. **What will they tell you, and how fast?** Put breach notification times, audit rights and evidence requests in the contract.
5. **What changed since last year?** New sub-processors, new hosting, new products. Your review should follow their changes, not the calendar.
6. **Can you switch them off?** Know how to suspend the vendor without stopping your business, as Ryanair had to.

**Your business changes every day. Why rely on an annual security audit?**

## Sources

- BleepingComputer, [Ryanair data breach at payment provider impacts 500,000 passengers](https://www.bleepingcomputer.com/news/security/ryanair-data-breach-at-payment-provider-impacts-500-000-passengers/), December 11, 2026.
- The Intelligent, [Airlines disclose customer data exposure in Apexx payment processor breach](https://theintelligent.co.uk/technology/2026/airlines-disclose-customer-data-exposure-apexx-payment-processor-breach), December 12, 2026.
- World Today News, citing the Financial Times, [Virgin Atlantic confirmed data breach at Apexx exposed 100 customers](https://www.world-today-news.com/virgin-atlantic-confirmed-data-breach-at-apexx-exposed-100-customers/), December 12, 2026.
- APEXX, [apexx.global](https://www.apexx.global/) (ISO 27001 badge, viewed December 12, 2026).
