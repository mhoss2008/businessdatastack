// Product catalog. Add a product here (plus an optional demo component) to get a full product page.

export type Product = {
  slug: string; order: number; name: string; short: string;
  headline: string; subhead: string; value: string;
  problem: string[]; solution: string;
  capabilities: string[];
  how: { title: string; text: string }[];
  useCases: { title: string; text: string }[];
  integrations: string[];
  benefits: { title: string; text: string }[];
  audience: string[];
  faq: { q: string; a: string }[];
  preview: { label: string; value: string; tone?: 'flag' | 'fixed' | 'plain' }[];
  /** App view shown in the screenshot and opened first in the embedded app. */
  appView: string;
  /** Screenshot of the app. Required: every product shows one (run scripts/screenshots.py). */
  screenshot: string;
  /** Short looping marketing video (scripts/videos.py). */
  video: string;
  /** Product identity. Rules in site/BRAND.md. */
  brand: { accent: string; deep: string; tint: string; glyph: string };
  /** Optional call-out band shown right after the hero. */
  callout?: { eyebrow: string; title: string; text: string; points: string[]; cta: string; note: string; prefill?: string; href?: string };
};

export const GLYPHS = {
  shield: 'M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3zM9 12l2 2 4-4',
  key: 'M8 11a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM10.8 12.2L20 3M17 6l3 3M14.5 8.5l2 2',
  funnel: 'M3 4h18l-7 8v6l-4 2v-8L3 4z',
  bars: 'M5 20v-5M11 20v-9M17 20V5M3 21h18',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3',
  contract: 'M7 3h7l5 5v13H7zM14 3v5h5M10 12h6M10 15h6M10 18l1.5-1.5 1.5 1.5 1.5-1.5',
  chat: 'M4 5h16v11h-9l-5 4v-4H4zM8 9h8M8 12h5',
};

const commonFaq = [
  { q: 'Is this available today?', a: 'It is in early access. The app on this page works today in your browser, on sample data or on exports from your own systems. The production version connects directly to your systems; we are building it with a small number of pilot customers.' },
  { q: 'What does a pilot involve?', a: 'A scoped engagement on your own systems, with a named contact on our side, agreed success measures and a decision point at the end. Tell us about your environment in the form below.' },
];

export const PRODUCTS: Product[] = [
  {
    slug: 'teams-assistant', appView: 'teams', screenshot: '/screens/teams-assistant.webp', video: '/video/teams-assistant.mp4', brand: { accent: '#7C83FD', deep: '#1E1B4B', tint: '#E0E7FF', glyph: GLYPHS.chat }, order: 0,
    name: 'BDS Assistant for Teams',
    short: 'One Microsoft Teams bot for access requests, contracts, purchasing and the month-end close. Your people are already in Teams.',
    headline: 'Your people are already in Teams. Run the business there.',
    subhead: 'One Teams bot for access requests, contract approvals, purchase orders and the month-end close. Better compliance, faster turnaround and cleaner data, without asking anyone to learn another app.',
    value: 'Every request and approval in the tool people already use, recorded and routed by rule.',
    problem: [
      'Every system wants its own portal, its own login and its own inbox. People don’t move, so requests arrive by email and chat, approvals wait in queues nobody checks, and the audit trail lives in someone’s mailbox.',
      'The result is slow approvals, shadow processes and data that has to be re-keyed, which is exactly where compliance gaps and errors come from.',
    ],
    solution: 'A single Teams bot over your business systems. People ask in plain language; the bot raises a structured request, checks it against your rules, routes it to the right approver as an actionable card, and writes every decision back to the system of record with who, when and why.',
    capabilities: ['Plain-language requests in Teams chat', 'Actionable approval cards routed by rule', 'Access requests checked against roles, with manager and IT security approval', 'Access review and leaver alerts with one-click revoke', 'Contract redlines to legal, clause by clause', 'Contract signature, renewals and license additions', 'PO requests and budget run-out alerts', 'Month-end close steps posted to owners on the right day', 'Close status and sign-off for the controller and CFO', 'Every decision written back to the system of record', 'Complete audit trail across products', 'Works with Entra ID single sign-on'],
    how: [
      { title: 'Ask', text: 'People ask the bot in Teams, in their own words.' },
      { title: 'Check', text: 'The request is structured and checked against roles, budgets, contracts and policy.' },
      { title: 'Route', text: 'The right approver gets an actionable card, in Teams.' },
      { title: 'Record', text: 'Decisions are written back to the system, with a full audit trail.' },
    ],
    useCases: [
      { title: 'Access requests', text: 'Request, approve and provision access without a ticket.' },
      { title: 'Deals and contracts', text: 'Legal reviews redlines and sales sends for signature from the same chat.' },
      { title: 'Finance operations', text: 'POs, budget alerts and the close run from Teams.' },
    ],
    integrations: ['Microsoft Teams', 'Microsoft Entra ID', 'Salesforce', 'NetSuite', 'Acumatica', 'DocuSign', 'Jira'],
    benefits: [
      { title: 'Better compliance', text: 'Every request follows the rules and every decision is recorded.' },
      { title: 'Faster turnaround', text: 'Approvals happen where people already are, not in a queue they never open.' },
      { title: 'Better quality', text: 'Structured cards replace free-text email, so data arrives right the first time.' },
    ],
    audience: ['COOs and CFOs', 'IT and security leaders', 'Legal and finance operations', 'Microsoft 365 organizations'],
    faq: [
      { q: 'Do we need all the products?', a: 'No. The bot works with whichever products you use, and can call your existing systems directly.' },
      { q: 'How is it installed?', a: 'As a Microsoft Teams app your IT team approves and deploys, with Entra ID single sign-on. Cards are Adaptive Cards.' },
      ...commonFaq,
    ],
    preview: [
      { label: 'Access request', value: 'Approved in Teams', tone: 'fixed' },
      { label: 'Pinecrest redlines', value: '3 to legal', tone: 'flag' },
      { label: 'Close', value: 'Day 3', tone: 'plain' },
    ],
    callout: {
      eyebrow: 'Why Teams',
      title: 'Why ask your people to move?',
      text: 'They already live in Microsoft Teams. Put requests, approvals and tasks there, and keep your systems of record exactly where they are. The bot does the routing, checking and record-keeping.',
      points: ['Compliance: every decision recorded with who, when and why', 'Speed: approvals in the chat people already read', 'Quality: structured requests instead of free-text email'],
      cta: 'Try it today',
      note: 'The demo below runs in your browser on sample data.',
      href: '#app',
    },
  },
  {
    slug: 'system-validation', appView: 'review', screenshot: '/screens/system-validation.webp', video: '/video/system-validation.mp4', brand: { accent: '#14B8A6', deep: '#0B3B3A', tint: '#CCFBF1', glyph: GLYPHS.shield }, order: 1,
    name: 'Automated System Validation',
    short: 'Links every SOP to the systems it depends on and revalidates automatically when anything changes.',
    headline: 'Maintain ISO compliance while your systems keep changing.',
    subhead: 'Link each SOP to the flows, workflows, searches, tasks and models it depends on across Arena, Salesforce, NetSuite, Snowflake and dbt. When any of them changes, validation runs again automatically.',
    value: 'Continuous validation instead of periodic documentation exercises.',
    problem: [
      'Quality systems are validated once, but the systems underneath them keep changing: a Salesforce flow gets a new branch, a NetSuite approval threshold moves, a dbt model regroups a field, an Arena workflow renames an approver.',
      'Each change is small and made by a different team. Few of them reach change control, so SOPs, test evidence and reality drift apart until an audit finds it.',
    ],
    solution: 'A validation platform that maps every SOP to the artifacts it calls directly or that act on its data, watches those artifacts for changes in every system, and automatically re-runs the validation workflows that cover them, with evidence, deviations and sign-off in one record.',
    capabilities: ['SOP-to-artifact traceability across systems', 'Links tagged as “calls directly” or “acts on data”', 'Artifact discovery in Arena, Salesforce, NetSuite, Snowflake and dbt', 'Change detection with version history', 'Impact analysis to the SOP section', 'Automatic re-run of linked validation workflows', 'Step-level results with captured evidence', 'Deviations with investigation and fix verification', 'Risk-based revalidation', 'Salesforce Flow version comparison', 'Electronic sign-off by Quality and the system owner', 'Exportable validation records and full audit trail'],
    how: [
      { title: 'Link', text: 'Tag each SOP section with the artifacts it calls directly and the ones that act on its data.' },
      { title: 'Watch', text: 'Every linked artifact is monitored for new versions in its own system.' },
      { title: 'Revalidate', text: 'When one changes, the workflows that cover it run again automatically and capture evidence.' },
      { title: 'Approve', text: 'Deviations are investigated and retested; Quality and the system owner sign off.' },
    ],
    useCases: [
      { title: 'Complaint handling', text: 'A Salesforce flow change triggers the complaint-intake workflow and flags the SOP sections to update.' },
      { title: 'Data you trend on', text: 'A dbt model change that breaks reconciliation to Salesforce is caught before management review uses it.' },
      { title: 'Returns and change orders', text: 'NetSuite RMA approvals and Arena ECO routing are retested whenever their workflows change.' },
    ],
    integrations: ['Arena PLM and QMS', 'Salesforce', 'NetSuite', 'Snowflake', 'dbt', 'Jira', 'Document control systems'],
    benefits: [
      { title: 'Audit-ready all the time', text: 'Every change has its impact, test evidence and approvals in one record.' },
      { title: 'No silent drift', text: 'Changes in any system are seen and traced to the SOPs that depend on them.' },
      { title: 'Revalidation without the busywork', text: 'Workflows run themselves on change; people review results instead of rerunning scripts.' },
    ],
    audience: ['ISO 13485 and ISO 9001 manufacturers', 'Medical device and life sciences companies', 'Quality and regulatory teams', 'Business systems and data teams'],
    faq: [
      { q: 'Does this make us ISO compliant?', a: 'No software does that on its own. It keeps the evidence your quality system needs current: what changed, which SOPs depend on it, how it was retested and who approved it.' },
      { q: 'What counts as an artifact?', a: 'Anything a process calls or that touches its data: Salesforce flows and validation rules, NetSuite workflows and saved searches, Arena change-order workflows and lifecycles, Snowflake tasks, dbt models and tests.' },
      ...commonFaq,
    ],
    preview: [
      { label: 'dbt model fct_complaints', value: 'Changed', tone: 'flag' },
      { label: 'Linked SOPs traced', value: 'QA-014, QA-030', tone: 'plain' },
      { label: 'Revalidation re-ran', value: 'Automatically', tone: 'fixed' },
    ],
  },
  {
    slug: 'access-governance', appView: 'teams', screenshot: '/screens/access-governance.webp', video: '/video/access-governance.mp4', brand: { accent: '#8B5CF6', deep: '#2A1660', tint: '#EDE9FE', glyph: GLYPHS.key }, order: 2,
    name: 'Access Governance',
    short: 'Define a role once, then provision, review and revoke access everywhere.',
    headline: 'Define a role once. Manage access everywhere.',
    subhead: 'Employee onboarding, offboarding and access governance across your whole technology stack.',
    value: 'One control plane for enterprise access management.',
    problem: [
      'Employee access is managed separately in dozens of applications. IT teams create accounts by hand, assign permissions, manage licenses and maintain sandbox access.',
      'Over time permissions drift, people accumulate access they no longer need, and offboarding becomes hard to verify.',
    ],
    solution: 'A central access governance platform that turns business responsibilities into application-specific permissions and manages the full employee access lifecycle.',
    capabilities: ['Employee and application discovery', 'Central user access inventory', 'Plain-language role definitions', 'AI-assisted permission mapping', 'Cross-system role alignment', 'Automated onboarding', 'Automated offboarding', 'License assignment and management', 'Production and sandbox access management', 'SSO configuration monitoring', 'SSO restoration after sandbox refreshes', 'Permission drift detection', 'Excessive access identification', 'Periodic access reviews', 'Approval workflows and audit trails'],
    how: [
      { title: 'Discover', text: 'Inventory people, applications, licenses and current permissions.' },
      { title: 'Define', text: 'Describe each role in plain language. AI proposes the matching permissions in every system.' },
      { title: 'Approve', text: 'Authorized people review and approve. Nothing is provisioned without approval.' },
      { title: 'Provision and monitor', text: 'Access is applied, licenses assigned, and drift is flagged as it appears.' },
    ],
    useCases: [
      { title: 'New hire, day one', text: 'A Quality Manager starts with exactly the access the role needs in Salesforce, the ERP, Jira and the QMS.' },
      { title: 'Role change', text: 'Moving from sales to operations removes the old access as the new access is granted.' },
      { title: 'Departure', text: 'Offboarding removes access and reclaims licenses everywhere, with proof for auditors.' },
    ],
    integrations: ['Microsoft Entra ID', 'Okta', 'Salesforce', 'Acumatica and NetSuite', 'Jira and Confluence', 'Google Workspace', 'Slack'],
    benefits: [
      { title: 'Faster onboarding', text: 'New hires get the right access on day one, not day five.' },
      { title: 'Verified offboarding', text: 'Every system, every license, with a record you can show an auditor.' },
      { title: 'Less excess access', text: 'Drift and over-provisioning are found continuously, not once a year.' },
    ],
    audience: ['CIOs and IT directors', 'Business systems leaders', 'Security and compliance teams', 'Organizations with complex SaaS environments'],
    faq: [
      { q: 'Does AI change permissions on its own?', a: 'No. AI recommends permissions. Authorized people approve them before the provisioning engine makes any change.' },
      ...commonFaq,
    ],
    preview: [
      { label: 'Role: Quality Manager', value: '5 systems', tone: 'plain' },
      { label: 'Excess access found', value: '3 users', tone: 'flag' },
      { label: 'Offboarding: J. Rivera', value: 'Complete', tone: 'fixed' },
    ],
  },
  {
    slug: 'revenue-assurance', appView: 'report', screenshot: '/screens/revenue-assurance.webp', video: '/video/revenue-assurance.mp4', brand: { accent: '#F97316', deep: '#4A1D0A', tint: '#FFEDD5', glyph: GLYPHS.funnel }, order: 3,
    callout: {
      eyebrow: 'Audience check',
      title: 'Are you targeting your audience correctly?',
      text: 'Leads in nurture already know you. It is easy to forget to feed them back into paid campaigns as targeted audiences, so budget goes to cold traffic while warm leads go quiet. We check whether your nurture, MQL and closed-lost segments flow from the CRM into your ad platforms, and how many valuable leads are left out.',
      points: ['Nurture and closed-lost leads synced to Google, LinkedIn and Meta audiences', 'Current customers excluded from prospecting spend', 'Audience lists refreshed automatically, not exported by hand'],
      cta: 'Sign up for a free demo',
      note: 'See if you’re missing valuable leads.',
      prefill: 'Free demo: check whether our nurture leads are being fed back into paid campaigns as targeted audiences.',
    },
    name: 'Revenue Funnel Assurance',
    short: 'Pressure-tests the tracking, routing and attribution behind your revenue numbers.',
    headline: 'Don’t just measure your revenue funnel. Pressure-test it.',
    subhead: 'Independently verify that your lead generation, marketing attribution and revenue reporting actually work.',
    value: 'Independent assurance that your marketing infrastructure works as intended.',
    problem: [
      'Executives rely on marketing dashboards to judge marketing performance. Those dashboards assume the tracking, integrations and attribution logic underneath are working.',
      'Missing UTMs, broken pixels, failed integrations and wrong CRM attribution can distort performance and investment decisions. Most organizations report on their funnel without ever testing it.',
    ],
    solution: 'An independent audit and continuous testing platform that verifies the whole lead generation and revenue attribution chain, from ad click to closed revenue.',
    capabilities: ['Marketing channel discovery', 'UTM coverage and consistency audits', 'Tracking pixel verification', 'Website conversion event testing', 'Synthetic lead generation', 'End-to-end lead tracing', 'Marketing automation integration testing', 'CRM lead routing verification', 'Campaign attribution validation', 'Opportunity attribution verification', 'Lead leakage detection', 'Duplicate record identification', 'Marketing spend reconciliation, with costs pulled from the NetSuite GL by channel segment', 'Audience sync check: nurture leads fed back into paid campaigns', 'Continuous funnel monitoring', 'Executive assurance reports'],
    how: [
      { title: 'Map', text: 'Discover every channel, form, integration and report in the funnel.' },
      { title: 'Test', text: 'Send clearly labeled synthetic leads through each path and trace them end to end.' },
      { title: 'Find', text: 'Report where leads leak, attribution breaks or spend does not reconcile.' },
      { title: 'Monitor', text: 'Keep testing on a schedule so breaks are caught in days, not quarters.' },
    ],
    useCases: [
      { title: 'Before a budget decision', text: 'Know whether the channel you are about to cut was ever tracked properly.' },
      { title: 'After a website or CRM change', text: 'Confirm forms still reach Salesforce and attribution still works.' },
      { title: 'Due diligence', text: 'Give investors and operating partners an independent view of funnel integrity.' },
    ],
    integrations: ['Google Ads and Google Analytics', 'LinkedIn Ads', 'Meta Ads', 'HubSpot and Marketo', 'Salesforce', 'Website form tools', 'NetSuite'],
    benefits: [
      { title: 'Numbers you can defend', text: 'Know which parts of the funnel are measured correctly and which are not.' },
      { title: 'Recovered leads', text: 'Find leads that never reached sales, and fix the path they fell through.' },
      { title: 'Better spend decisions', text: 'Shift budget based on tested attribution, not assumptions.' },
    ],
    audience: ['CFOs', 'CEOs', 'Private equity operating partners', 'Revenue operations leaders', 'Marketing executives'],
    faq: [
      { q: 'Do synthetic leads pollute our CRM?', a: 'Test leads are clearly labeled and removed after each run, or routed to a test record type. You choose how they are handled.' },
      ...commonFaq,
    ],
    preview: [
      { label: 'LinkedIn campaigns', value: 'Missing UTMs', tone: 'flag' },
      { label: 'Website form → Salesforce', value: '1 in 8 lost', tone: 'flag' },
      { label: 'Google Ads attribution', value: 'Verified', tone: 'fixed' },
    ],
  },
  {
    slug: 'workforce-analytics', appView: 'dashboard', screenshot: '/screens/workforce-analytics.webp', video: '/video/workforce-analytics.mp4', brand: { accent: '#84CC16', deep: '#1C2E08', tint: '#ECFCCB', glyph: GLYPHS.bars }, order: 4,
    name: 'Workforce Analytics',
    short: 'Connects payroll hours to the work your teams actually deliver.',
    headline: 'Connect what you pay your workforce to what your workforce delivers.',
    subhead: 'Measure operational performance against role-based expectations, using payroll data and the systems where people actually work.',
    value: 'Connect labor expenditure to measurable operational output.',
    problem: [
      'Payroll systems capture what labor costs. Operational systems capture the work performed. Most organizations never meaningfully connect the two.',
      'Managers compile performance metrics by hand, people report their own activity, and executives struggle to see productivity, capacity and labor cost per unit of work.',
    ],
    solution: 'A configurable measurement engine that discovers employees, roles and systems, defines meaningful metrics with management, and measures actual output against payroll-normalized expectations.',
    capabilities: ['Employee and organizational structure discovery', 'Job title and role identification', 'Operational system discovery', 'AI-assisted role-based KPI recommendations', 'Configurable performance metrics', 'Individual and department targets', 'Automated operational data collection', 'Weekly productivity tracking', 'Completed-record and activity tracking', 'ADP payroll and timecard integration', 'Normalization for hours, PTO and holidays', 'Labor cost per unit of work', 'Capacity and utilization analysis', 'Productivity trends', 'Workforce planning and forecasting', 'Quality and complexity adjustments'],
    how: [
      { title: 'Connect', text: 'Bring in payroll hours and the systems where each role does its work.' },
      { title: 'Define', text: 'Agree role-based metrics with management, including quality measures, not just volume.' },
      { title: 'Normalize', text: 'Targets adjust automatically for working hours, PTO and holidays.' },
      { title: 'Review', text: 'Weekly views of output, capacity and labor cost per unit of work.' },
    ],
    useCases: [
      { title: 'Field service', text: 'Completed service appointments per paid hour, adjusted for travel and job complexity.' },
      { title: 'Customer service', text: 'Resolved cases against capacity, with quality scores alongside volume.' },
      { title: 'Professional services', text: 'Billable utilization by consultant, compared with payroll hours.' },
    ],
    integrations: ['ADP', 'Salesforce and Field Service', 'Jira', 'Acumatica and NetSuite', 'PSA tools', 'QMS platforms'],
    benefits: [
      { title: 'Fair targets', text: 'Expectations adjust for PTO and reduced hours, so people are measured on time actually worked.' },
      { title: 'Real capacity', text: 'See where teams are stretched or underused before hiring or cutting.' },
      { title: 'Cost per unit of work', text: 'Understand what each completed job, case or invoice really costs.' },
    ],
    audience: ['CFOs', 'COOs', 'HR executives', 'Department leaders', 'Private equity operating partners'],
    faq: [
      { q: 'Is this about monitoring individuals?', a: 'It measures completed work in business systems against expectations that management sets and approves, alongside quality measures. It does not track keystrokes or screens.' },
      ...commonFaq,
    ],
    preview: [
      { label: 'Field Service · week 48', value: '96% of target', tone: 'fixed' },
      { label: 'Target adjusted for PTO', value: '−8 hrs', tone: 'plain' },
      { label: 'Cost per appointment', value: '$84', tone: 'plain' },
    ],
  },
  {
    slug: 'three-day-close', appView: 'checklist', screenshot: '/screens/three-day-close.webp', video: '/video/three-day-close.mp4', brand: { accent: '#F43F5E', deep: '#4C0519', tint: '#FFE4E6', glyph: GLYPHS.calendar }, order: 5,
    name: '3-Day Close',
    short: 'Documents every step of your month-end close, then automates the busywork so you close in three days.',
    headline: 'Close the books in three days, not ten.',
    subhead: 'Document every step of your month-end close, see where the days go, then flip the switch to see each step automated, from bank reconciliations to the flux review.',
    value: 'A documented, automated close that finishes on business day 3.',
    problem: [
      'Most month-end closes run on a spreadsheet checklist, email reminders and people waiting for other people. Reconciliations, accruals and intercompany entries are rebuilt by hand every month.',
      'The work isn’t hard; it’s serial. One late subledger or missing accrual pushes every step behind it, and the close stretches to eight or ten business days.',
    ],
    solution: 'A close workspace that documents every step with its owner, system, dependency and effort, then applies proven automation patterns to each one: scheduled reconciliations, rule-based accruals, auto-matched intercompany, generated flux commentary, so steps run in parallel and finish on day three.',
    capabilities: ['Standard close checklist, ready to adapt', 'Owners, systems, dependencies and effort for every step', 'Critical path and day-by-day timeline', 'Manual versus automated view of every step', 'Bank and subledger reconciliation automation', 'Rule-based accruals and prepaids', 'Intercompany matching and eliminations', 'Fixed asset and depreciation runs', 'Flux analysis with drafted commentary', 'Reviewer sign-off on every step', 'Close calendar and reminders', 'Hours and days saved, by step'],
    how: [
      { title: 'Document', text: 'Start from a standard close and adjust each step to how your team works today.' },
      { title: 'Measure', text: 'See the timeline, critical path and hours each step takes.' },
      { title: 'Automate', text: 'Turn on the automation pattern for each step: scheduled, rule-based or matched.' },
      { title: 'Review', text: 'People review exceptions and sign off; the close finishes on day three.' },
    ],
    useCases: [
      { title: 'Growing finance teams', text: 'Close faster without adding headcount as transaction volume grows.' },
      { title: 'Multi-entity companies', text: 'Intercompany and consolidation steps run in parallel instead of in sequence.' },
      { title: 'ERP migrations', text: 'Document the close before moving to NetSuite or Acumatica, and rebuild it automated.' },
    ],
    integrations: ['NetSuite', 'Acumatica', 'Bank feeds', 'Bill.com and AP tools', 'Payroll (ADP)', 'Excel and Google Sheets', 'Snowflake'],
    benefits: [
      { title: 'Days back every month', text: 'Parallel, automated steps compress the close to three business days.' },
      { title: 'Fewer late adjustments', text: 'Reconciliations run daily, so surprises show up before month-end.' },
      { title: 'A close anyone can run', text: 'Every step is documented with its owner, system and evidence.' },
    ],
    audience: ['CFOs and controllers', 'Accounting managers', 'Private equity operating partners', 'Finance systems teams'],
    faq: [
      { q: 'Do we need a new ERP?', a: 'No. Most close steps can be automated around NetSuite, Acumatica and the tools you already use.' },
      ...commonFaq,
    ],
    preview: [
      { label: 'Close today', value: 'Day 9', tone: 'flag' },
      { label: 'Steps automated', value: '27 of 30', tone: 'plain' },
      { label: 'Close with automation', value: 'Day 3', tone: 'fixed' },
    ],
  },
  {
    slug: 'modern-ap', appView: 'teams', screenshot: '/screens/modern-ap.webp', video: '/video/modern-ap.mp4', brand: { accent: '#38BDF8', deep: '#0C2D48', tint: '#E0F2FE', glyph: GLYPHS.receipt }, order: 6,
    name: 'Modern AP',
    short: 'Ask for a PO in plain language. Budgets that are about to run out renew themselves and route to the right reviewer.',
    headline: 'Purchase orders that write, renew and route themselves.',
    subhead: 'Ask for a PO in plain language. See which budgets will run out before the work is done. Follow-on POs are drafted automatically and routed to the right person to review.',
    value: 'Simple POs, no surprise budget overruns, and AP that isn’t a bottleneck.',
    problem: [
      'AP is slow because the process is slow, not because people are. Requesters don’t know how to raise a PO, so they email AP. POs run out mid-project, invoices bounce, and vendors wait.',
      'Approvers get the wrong requests, or the right ones too late, and the AP team spends its days chasing people instead of paying invoices.',
    ],
    solution: 'An AP workspace with a purchasing agent anyone can talk to, budget burn projections on every open PO, automatically drafted follow-on POs before money runs out, and routing rules that send each request to the right reviewer with everything they need to decide.',
    capabilities: ['Plain-language PO requests through an agent', 'Vendor, cost center and GL coding suggested from history', 'Budget burn rate and projected run-out date per PO', 'Alerts before budgets are exhausted', 'Automatically drafted follow-on POs', 'Routing by amount, cost center, category and vendor risk', 'Approvals inbox with context and one-click decisions', 'Escalation when approvals stall', 'Invoice to PO matching', 'Vendor bank detail change controls', 'Complete activity history', 'Works with NetSuite and Acumatica purchasing'],
    how: [
      { title: 'Ask', text: 'Requesters describe what they need. The agent drafts a coded PO for them to confirm.' },
      { title: 'Project', text: 'Spend on every open PO is tracked against its budget, with a projected run-out date.' },
      { title: 'Renew', text: 'Before a budget runs out, a follow-on PO is drafted with the projected amount.' },
      { title: 'Route', text: 'Rules send each PO to the right reviewer; AP only handles exceptions.' },
    ],
    useCases: [
      { title: 'Professional services', text: 'Consulting and contractor POs renew before invoices start bouncing.' },
      { title: 'Recurring spend', text: 'Software, facilities and maintenance POs are extended on schedule.' },
      { title: 'Project purchasing', text: 'Project managers raise POs without learning the ERP.' },
    ],
    integrations: ['NetSuite', 'Acumatica', 'Slack and Microsoft Teams', 'Email', 'Bill.com', 'Ramp and card platforms'],
    benefits: [
      { title: 'POs in a minute', text: 'Anyone can request a correctly coded PO without knowing the ERP.' },
      { title: 'No surprise overruns', text: 'Budgets are renewed or reviewed before they run out, not after.' },
      { title: 'AP that isn’t a bottleneck', text: 'Routine work is automated; people review only what needs judgment.' },
    ],
    audience: ['Controllers and AP managers', 'Procurement teams', 'Project and operations managers', 'CFOs'],
    faq: [
      { q: 'Does the agent approve spending?', a: 'No. It drafts POs and follow-ons. Approval stays with the people your rules name, every time.' },
      ...commonFaq,
    ],
    preview: [
      { label: 'PO-1042 Contract engineering', value: 'Runs out in 12 days', tone: 'flag' },
      { label: 'Follow-on PO drafted', value: '$38,800', tone: 'plain' },
      { label: 'Routed to', value: 'Engineering director', tone: 'fixed' },
    ],
  },
  {
    slug: 'automated-contracts', appView: 'legal', screenshot: '/screens/automated-contracts.webp', video: '/video/automated-contracts.mp4', brand: { accent: '#D946EF', deep: '#3B0A45', tint: '#FAE8FF', glyph: GLYPHS.contract }, order: 7,
    name: 'Automated Contracts',
    short: 'Contract requests, a counterparty portal with redlining, legal routing, renewals and a license ledger extracted from the signed paper.',
    headline: 'Contracts that collect, negotiate and renew themselves.',
    subhead: 'Create a contract request in minutes. Customers and vendors fill in what you need and redline in a portal. Changes route to legal, renewals draft themselves, and every license and price is extracted from the signed contract.',
    value: 'Faster signatures, no missed renewals, and license costs that match the paper.',
    problem: [
      'Contracts live in email threads and shared drives. Sales and procurement chase counterparties for signer details and PO numbers, redlines arrive as Word attachments, and legal reviews them without context.',
      'Once signed, the terms disappear into a PDF. Notice deadlines pass, renewals happen at whatever price the other side sends, and nobody knows how many licenses you pay for versus use.',
    ],
    solution: 'A contract workspace that drafts from your templates, sends a secure portal to the customer or vendor to collect information and suggested changes, routes every redline to legal with finance copied on commercial terms, and extracts terms, dates and license lines from the signed contract into a ledger that drives renewals and license additions.',
    capabilities: ['Contract requests from standard templates', 'Counterparty portal to collect signer, billing, PO and tax details', 'Clause-by-clause redlining in the portal', 'Redlines routed to legal, finance copied on fees and payment', 'Accept, reject or counter each change, with rounds tracked', 'Term, renewal, notice, price cap and payment terms extracted from the contract', 'License ledger with quantity, unit price, annual cost and usage', 'License additions at contracted pricing, prorated to the term end', 'Renewal monitor drafts renewals before notice deadlines', 'True-ups for customers, right-sizing for vendors', 'E-signature and CRM/ERP sync in production', 'Complete activity history'],
    how: [
      { title: 'Request', text: 'Describe the deal once. The contract is drafted from your template.' },
      { title: 'Collect', text: 'The counterparty fills in what you asked for and redlines in a portal.' },
      { title: 'Review', text: 'Legal accepts, rejects or counters each change; finance sees commercial terms.' },
      { title: 'Manage', text: 'Signed terms and licenses are extracted, and renewals and add-ons run from them.' },
    ],
    useCases: [
      { title: 'SaaS sales contracts', text: 'Order forms with seat counts, true-ups and capped renewal pricing.' },
      { title: 'Software vendor management', text: 'See every license you pay for, what is used, and right-size at renewal.' },
      { title: 'Procurement and legal', text: 'One queue for every redline, with history and routing rules.' },
    ],
    integrations: ['Salesforce', 'NetSuite', 'Acumatica', 'DocuSign and Adobe Sign', 'Microsoft Word and PDF', 'Okta and Entra ID (seat usage)', 'Slack and Microsoft Teams'],
    benefits: [
      { title: 'Days off every signature', text: 'Counterparties give you everything you need in one pass, in a portal.' },
      { title: 'No missed renewals', text: 'Notice deadlines are tracked from the contract, and renewals are drafted in time.' },
      { title: 'License costs you can trust', text: 'Quantities and prices come from the signed paper, next to actual usage.' },
    ],
    audience: ['General counsel and legal operations', 'Sales operations', 'Procurement and IT asset managers', 'CFOs and controllers'],
    faq: [
      { q: 'Does it replace our e-signature tool?', a: 'No. Contracts go to DocuSign or Adobe Sign for signature; this manages everything before and after.' },
      { q: 'How are terms extracted?', a: 'The early-access app reads standard contract wording with pattern rules. The production version uses an AI model on PDF and Word contracts and asks a person to confirm each value.' },
      ...commonFaq,
    ],
    preview: [
      { label: 'Pinecrest Health redlines', value: '3 to legal', tone: 'flag' },
      { label: 'Contoso renewal drafted', value: 'Saves $7,560/yr', tone: 'plain' },
      { label: 'Licenses extracted', value: '5 lines', tone: 'fixed' },
    ],
  },
];

export const productBySlug = (slug: string) => PRODUCTS.find((p) => p.slug === slug);
