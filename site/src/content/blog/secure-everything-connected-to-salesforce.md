---
title: "You secured Salesforce. Did you secure everything connected to it?"
description: "In 2025, attackers reached hundreds of Salesforce orgs without breaking Salesforce at all. They used tokens from trusted connected apps. What happened, and a checklist for your own integrations."
date: 2026-11-04
tags: ["Salesforce", "Security"]
product: "access-governance"
image:
  src: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1600&q=70"
  alt: "Network cables plugged into a rack of switches"
  credit: "Taylor Vick"
  creditUrl: "https://unsplash.com/photos/cable-network-M5tzZtFCOfs"
  source: "Unsplash"
---

Most Salesforce security work focuses on the org itself: profiles, permission sets, multi-factor sign-in, sharing rules. The biggest Salesforce data thefts of the last year and a half didn't need to get past any of that. They came in through apps the customers had already approved.

## What happened

**Salesloft Drift, August 2025.** Drift is an AI chat tool that syncs conversations and leads into Salesforce through a connected app. Between August 8 and 18, 2025, a threat group Google tracks as UNC6395 used OAuth and refresh tokens stolen from that integration to query and export data from customers' Salesforce orgs. Research from the Cloud Security Alliance puts the number of affected organizations at more than 700. Salesforce and Salesloft revoked the tokens and Salesforce removed the app from AppExchange while they investigated.

**Gainsight, November 2025.** Salesforce reported unusual activity involving Gainsight-published apps connected to customer orgs. It said the activity may have allowed unauthorized access to some customers' Salesforce data through the apps' connections. It revoked their tokens and pulled the apps from AppExchange while it investigated. A criminal group publicly claimed it reached roughly 285 more Salesforce instances this way. That number is the attackers' own claim, not a confirmed count.

In both cases Salesforce itself was not breached. The attackers used legitimate tokens. Those tokens carried the permissions customers had granted, so multi-factor sign-in never came into play.

## Why it works

When an admin authorizes a connected app, Salesforce issues tokens that give that app ongoing API access. The app works with the permissions of the user who connected it and the scopes the app requested. Three things tend to go wrong:

- **Broad access.** Integrations are often connected by a system administrator, with full access, "to get it working."
- **No owner.** The person who installed the app has moved on. Nobody knows what the app needs or whether it is still used.
- **No baseline.** Nobody knows what normal API activity from that app looks like, so a bulk export at 3 a.m. raises no alarm.

## Checklist for your own org

- **Inventory every connected app and integration user.** Include managed packages, middleware and anything using a stored token. Record an owner and a business purpose for each.
- **Review integrations with broad data access.** Look for apps running as a system administrator, with "View All Data" or "Modify All Data", or with full and refresh-token scopes they don't need.
- **Require least privilege.** Give each integration its own dedicated user with only the objects and fields it needs. Restrict by IP where the vendor supports it.
- **Set token policies.** Limit refresh-token lifetime and revoke tokens for apps nobody uses.
- **Watch for unusual activity.** Where you have Event Monitoring, alert on large or unusual queries from integration users and on access from unexpected locations.
- **Have a revocation plan.** Know how to revoke one app's tokens fast, and who decides.
- **Verify the fix.** After a cleanup, check the org's actual state, not the ticket that says it was done.

**Don't just secure your systems. Continuously verify everything connected to them.**

## Sources

- Google Threat Intelligence Group, [Widespread data theft targets Salesforce instances via Salesloft Drift](https://cloud.google.com/blog/topics/threat-intelligence/data-theft-salesforce-instances-via-salesloft-drift).
- Cloud Security Alliance, [ShinyHunters' OAuth pivot: a year of SaaS supply-chain breaches](https://labs.cloudsecurityalliance.org/research/csa-research-note-shinyhunters-oauth-saas-abuse-20260716-csa/).
- BleepingComputer, [Salesforce investigates customer data theft via Gainsight breach](https://www.bleepingcomputer.com/news/security/salesforce-investigates-customer-data-theft-via-gainsight-breach/).
