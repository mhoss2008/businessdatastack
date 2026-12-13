---
title: "Your Salesforce flows changed. Did your SOPs?"
description: "Why validated Salesforce processes drift away from their SOPs and validation evidence, how to spot it, and how to keep documentation in step with every change."
date: 2026-10-28
tags: ["Salesforce", "Compliance"]
product: "continuous-controls-monitoring"
image:
  src: "https://images.unsplash.com/photo-1754548930574-6a995e5eb5a7?auto=format&fit=crop&w=1600&q=70"
  alt: "A hand ticking off items on a printed checklist"
  credit: "Jakub Żerdzicki"
  creditUrl: "https://unsplash.com/photos/a-hand-marks-off-items-on-a-checklist-yKnIbJV0RbY"
  source: "Unsplash"
---

In regulated companies, Salesforce often runs processes that an auditor cares about: complaint intake, service records, field corrections, returns. Those processes were validated once, and the SOPs that describe them were approved once. Salesforce, however, keeps changing.

## How drift happens

None of these changes is unusual, and each one is reasonable on its own:

- An admin adds a decision to a flow so urgent complaints skip a queue.
- A new picklist value is added for a product line.
- A validation rule is relaxed because it blocked a legitimate case.
- A managed package update changes how a screen behaves.
- A permission set is cloned for a new team and slightly altered.

Each change is small. Few of them go through formal change control, because nobody thinks of a picklist value as a validated-system change. After a year, the SOP describes a process that no longer exists, and the validation evidence tests a configuration that was replaced.

## Why it matters

Drift turns up at the worst time: during an audit, an investigation or a complaint trend review. Questions like "when did this step change, who approved it and how was it tested?" become hard to answer, and the fix is a scramble of retrospective documentation.

There is a quieter cost too. When people stop trusting the SOPs, they work from memory, and the documented process and the real one move further apart.

## How to spot it today

You can get a rough picture without any new tools:

1. Export the list of active flows, with their last-modified dates.
2. Compare those dates with the effective dates of the SOPs that describe each process.
3. Check the Setup Audit Trail for configuration changes since your last validation.
4. Pick one process and walk through it in the system while reading the SOP. Note every difference.

If step 4 turns up more than one or two differences, assume the others have drifted as well.

## Keeping them in step

The durable fix is to treat documentation and validation as part of every change, not a periodic exercise:

- **Baseline** the configuration and link each part of it to the SOP sections that describe it.
- **Detect** changes as they happen, by comparing the live configuration with the baseline.
- **Assess** each change: which SOPs and tests does it touch, and how risky is it?
- **Revise and revalidate** in the same change record, with review and approval by the right people.

That is the workflow behind the system validation track of [Continuous Controls Monitoring](/products/continuous-controls-monitoring/). It links each SOP to the artifacts it depends on in Salesforce and your other systems, detects changes, re-runs the linked validation workflows automatically, and leaves every approval with your quality team. You can try the app on the product page, with sample flows or your own Flow metadata files.
