---
title: "Security and compliance acronyms you should know"
description: "GDPR, CCPA, PCI DSS, SOC 2, ISO 27001, CDP, ITGC, DMARC and more: a plain-English glossary for owners, finance leaders and anyone who signs off on systems."
date: 2026-10-21
tags: ["Compliance", "Security"]
image:
  src: "https://images.unsplash.com/photo-1583521214690-73421a1829a9?auto=format&fit=crop&w=1600&q=70"
  alt: "Stacks of paper documents and file folders"
  credit: "Wesley Tingey"
  creditUrl: "https://unsplash.com/photos/stacks-of-paper-documents-and-file-folders-snNHKZ-mGfE"
  source: "Unsplash"
---

Security and compliance conversations are full of acronyms, and everyone assumes everyone else knows them. Here are the ones that come up most with mid-size companies, what each one means, and whether it is likely to apply to you.

## Privacy laws

**GDPR — General Data Protection Regulation.** The European Union's privacy law. It applies if you offer goods or services to people in the EU or monitor their behavior, even with no office there. It requires a legal basis for using personal data, gives people rights over their data, and generally requires notifying the regulator within 72 hours of a qualifying breach. Fines can reach €20 million or 4% of worldwide annual turnover, whichever is higher. The UK has its own near-identical version.

**CCPA / CPRA — California Consumer Privacy Act / California Privacy Rights Act.** California's privacy law. The CPRA amended and expanded the CCPA, so people often say "CCPA" for both. It covers employees and business contacts as well as customers. See our [guide to California data protection](/blog/california-data-protection/).

**CPPA / CalPrivacy — California Privacy Protection Agency.** The state agency that writes the CCPA regulations and enforces them, alongside the Attorney General.

**HIPAA — Health Insurance Portability and Accountability Act.** U.S. law protecting health information held by healthcare providers, health plans and their business associates. If you are a vendor to a healthcare company and touch patient data, expect a business associate agreement (BAA).

**GLBA — Gramm-Leach-Bliley Act.** U.S. law requiring financial institutions, including many lenders and finance companies, to protect customer financial information.

## Payments and financial reporting

**PCI DSS — Payment Card Industry Data Security Standard.** The security rules for anyone who stores, processes or transmits card data. The current version is 4.0.1. It is enforced by the card brands and your acquiring bank, not by law. Using a hosted payment page can shrink how much of it applies to you.

**SOX — Sarbanes-Oxley Act.** U.S. law requiring public companies to maintain, and in many cases have audited, internal controls over financial reporting. Private companies planning to go public or be acquired often adopt the same discipline early.

**ICFR — Internal control over financial reporting.** The controls that make sure the financial statements are right. When a public company reports a "material weakness," this is where it is.

**ITGC — IT general controls.** The IT controls that ICFR depends on: who has access to financial systems, how changes reach production, how jobs and backups run. A new ERP that goes live without them is a classic audit finding.

**SoD — Segregation of duties.** No single person should be able to complete a sensitive transaction end to end, such as creating a vendor and paying it, or posting and approving their own journal entry.

## Security reports and frameworks

**SOC 1 and SOC 2 — System and Organization Controls reports.** Independent auditor reports on a service provider, defined by the AICPA. SOC 1 covers controls relevant to your financial reporting. SOC 2 covers security and, optionally, availability, processing integrity, confidentiality and privacy. A **Type II** report tested the controls over a period of time; a Type I looked at a single date. Ask vendors for Type II.

**ISO 27001.** The international standard for an information security management system. Certification means an accredited auditor checked the system within a defined scope. Always ask what the scope covers.

**NIST CSF — National Institute of Standards and Technology Cybersecurity Framework.** A free, widely used U.S. framework for organizing a security program. Version 2.0 groups the work into six functions: Govern, Identify, Protect, Detect, Respond and Recover.

**CMMC — Cybersecurity Maturity Model Certification.** The U.S. Department of Defense's security requirement for its contractors and their supply chain. If you bid on defense work, even as a subcontractor, ask whether it applies.

## Identity and access

**MFA — Multi-factor authentication.** A second proof of identity beyond a password, such as an authenticator app or security key. The single most effective control against stolen passwords.

**SSO — Single sign-on.** One company login for many applications. Easier for staff, and one place to switch off access when someone leaves.

**RBAC — Role-based access control.** Giving access by job role instead of person by person. It makes access reviews and segregation of duties manageable.

**OAuth.** The standard that lets one application act in another on your behalf, such as a chat tool writing into your CRM. The tokens it issues are powerful and long-lived. See [what happened with Salesforce integrations](/blog/secure-everything-connected-to-salesforce/).

## Email and fraud

**BEC — Business email compromise.** Fraud using real or lookalike business email, usually to redirect a payment. See our [vendor wire fraud case study](/blog/vendor-wire-fraud/).

**SPF, DKIM and DMARC.** Three email authentication records you publish for your domain. SPF lists the servers allowed to send your mail. DKIM signs each message. DMARC tells receiving servers what to do with mail that fails, and sends you reports. Together they make it much harder to spoof your exact domain. They don't stop lookalike domains.

## Business systems

**ERP — Enterprise resource planning.** The system that runs finance, purchasing, inventory and often projects and payroll. Acumatica, NetSuite and Microsoft Dynamics are examples.

**CRM — Customer relationship management.** The system for accounts, contacts, opportunities and cases. Salesforce and HubSpot are examples.

**CDP — Customer data platform.** Software that pulls customer data from your website, apps, CRM and marketing tools into one profile per person, usually for marketing. Because it concentrates personal data, it sits at the center of GDPR and CCPA work: consent, opt-outs and deletion requests all have to flow through it. (In sustainability reporting, CDP also refers to the environmental disclosure system formerly called the Carbon Disclosure Project.)

**ETL — Extract, transform, load.** The pipelines that copy data between systems and into a data warehouse. Every pipeline is another copy of the data to secure and to include in deletion requests.

## Continuity

**BCP / DR — Business continuity plan / disaster recovery.** How the business keeps running, and how systems come back, after an outage or attack.

**RPO and RTO — Recovery point objective and recovery time objective.** RPO is how much data you can afford to lose, measured in time since the last good backup. RTO is how long you can afford to be down. If you have never restored from backup and timed it, you don't know your real numbers.

**Not sure which of these apply to you?** That question is a standard part of our free architecture review.
