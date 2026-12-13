---
title: "What we look at in a half-day architecture review"
description: "The four hours, hour by hour: how we map a company's systems, trace the workflows that matter, find the manual work and risk, and agree a modernization roadmap."
date: 2026-10-06
tags: ["Architecture review", "ERP", "Salesforce"]
image:
  src: "https://images.unsplash.com/photo-1676276374803-36e48196d5ac?auto=format&fit=crop&w=1600&q=70"
  alt: "A whiteboard covered in sticky notes from a planning session"
  credit: "Walls.io"
  creditUrl: "https://unsplash.com/photos/a-white-board-with-a-bunch-of-stickers-on-it-C5GeaRZp2D4"
  source: "Unsplash"
---

Most companies we meet can name their systems. Far fewer can draw how those systems connect, who owns each hand-off, and where people quietly fill the gaps with exports and spreadsheets. That drawing is the starting point for every sensible modernization decision, and it is what our free half-day architecture review produces.

Here is how the four hours run.

## Hour 1: inventory

We list every application the business depends on, who owns it, what it costs, and which data it is the source of truth for. ERP, CRM, payroll, identity, marketing tools, reporting, and the shared drives and spreadsheets that hold the rest.

Then we draw the connections. For each one we ask three questions:

- Is it automated, or does someone move the data by hand?
- How often does it run, and who notices when it fails?
- If it stopped tomorrow, which report or process would break first?

## Hour 2: workflows

Systems only matter because of the work that runs through them, so we walk through the workflows that make and spend money:

- **Order to cash:** quote, order, fulfilment, invoice, collection
- **Procure to pay:** request, purchase order, receipt, bill, payment
- **Lead to revenue:** campaign, lead, opportunity, closed deal, reported revenue
- **Hire to retire:** onboarding, access, payroll, role changes, offboarding

We follow one real example through each workflow on a screen-share. This is where the useful findings appear: the step that is done twice, the approval that happens in someone's inbox, the report that is rebuilt by hand every month.

## Hour 3: findings

We sort what we found into three groups:

1. **Risk:** things that can cost money or fail an audit. Unreviewed access, undocumented changes in validated systems, vendor bank details anyone can edit.
2. **Rework:** manual effort that adds no value. Re-keying, exports, reconciliations, chasing approvals.
3. **Blind spots:** questions the business cannot answer today. Which channel produced this customer? What does a completed service call really cost?

Each finding gets a rough size, so the roadmap can start with what matters most rather than what is loudest.

## Hour 4: roadmap

We finish by agreeing the first three moves, with the effort and the payoff for each. Sometimes the answer is a configuration change your team can make next week. Sometimes it is a project, and sometimes it is software. Often the right move is to leave a system alone.

You keep the map, the findings and the roadmap, whether or not we work together afterwards.

## Who should be in the room

Two to five people is typical: whoever owns finance and operations, the person who runs your core systems day to day, and someone who can speak for sales or service. We don't need credentials or system access. Everything happens through conversation and screen-sharing.

If that sounds useful, [request a review](/review/) and we'll reply within one business day to set a date.
