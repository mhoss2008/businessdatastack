// Product catalog. Add a product here (plus an optional demo component) to get a full product page.

export type Family = 'assurance' | 'operations';
export const FAMILIES: { id: Family; name: string; intro: string; href?: string }[] = [
  { id: 'assurance', name: 'Assurance suite', href: '/assurance/', intro: 'One platform for audit, compliance and resilience, built on your job roles. Each hiring role sets the access people get and the training that unlocks it, the work is checked against the workflow, and decisions reach people in Teams. Every module keeps one evidence log mapped to one control library.' },
  { id: 'operations', name: 'Operations', intro: 'Products that take the manual work out of finance, revenue and day-to-day operations.' },
];

export type Product = {
  slug: string; order: number; family: Family; name: string; short: string;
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
  cap: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6',
  vendor: 'M4 21V8l7-4 7 4v13M9 21v-5h4v5M8 11h6M15 3l5 3',
  buoy: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6',
};

const commonFaq = [
  { q: 'Is this available today?', a: 'It is in early access. The app on this page works today in your browser, on sample data or on exports from your own systems. The production version connects directly to your systems; we are building it with a small number of pilot customers.' },
  { q: 'What does a pilot involve?', a: 'A scoped engagement on your own systems, with a named contact on our side, agreed success measures and a decision point at the end. Tell us about your environment in the form below.' },
];

export const PRODUCTS: Product[] = [
  {
    slug: 'teams-assistant', appView: 'teams', screenshot: '/screens/teams-assistant.webp', video: '/video/teams-assistant.mp4', brand: { accent: '#7C83FD', deep: '#1E1B4B', tint: '#E0E7FF', glyph: GLYPHS.chat }, order: 1, family: 'assurance',
    name: 'BDS Assistant for Teams',
    short: 'Where the assurance suite meets your people: exceptions, access decisions and training gates arrive as Teams cards, and every answer is written back as evidence.',
    headline: 'Your people are already in Teams. Run the business there.',
    subhead: 'The front door to the assurance suite. Exceptions, access requests, training reminders and approvals from every module reach the right person as one Teams card, and every decision is written back as evidence. The same bot runs contract approvals, purchase orders and the month-end close.',
    value: 'Every request and approval in the tool people already use, recorded and routed by rule.',
    problem: [
      'Every system wants its own portal, its own login and its own inbox. People don’t move, so requests arrive by email and chat, approvals wait in queues nobody checks, and the audit trail lives in someone’s mailbox.',
      'The result is slow approvals, shadow processes and data that has to be re-keyed, which is exactly where compliance gaps and errors come from.',
    ],
    solution: 'A single Teams bot over your business systems. People ask in plain language; the bot raises a structured request, checks it against your rules, routes it to the right approver as an actionable card, and writes every decision back to the system of record with who, when and why.',
    capabilities: ['Exceptions from every assurance module as Teams cards', 'Training-gate notices: what is locked and how to unlock it', 'Plain-language requests in Teams chat', 'Actionable approval cards routed by rule', 'Access requests checked against roles, with manager and IT security approval', 'Access review and leaver alerts with one-click revoke', 'Contract redlines to legal, clause by clause', 'Contract signature, renewals and license additions', 'PO requests and budget run-out alerts', 'Month-end close steps posted to owners on the right day', 'Close status and sign-off for the controller and CFO', 'Every decision written back to the system of record', 'Complete audit trail across products', 'Works with Entra ID single sign-on'],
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
    slug: 'continuous-controls-monitoring', appView: 'controls', screenshot: '/screens/continuous-controls-monitoring.webp', video: '/video/continuous-controls-monitoring.mp4', brand: { accent: '#14B8A6', deep: '#0B3B3A', tint: '#CCFBF1', glyph: GLYPHS.shield }, order: 0, family: 'assurance',
    name: 'Continuous Controls Monitoring',
    short: 'Tests your SOX and ISO controls continuously on full populations, revalidates systems when they change, and grades deficiencies before the audit does.',
    headline: 'Every control tested. Every change caught. SOX- and ISO-ready all year.',
    subhead: 'One control library mapped to SOX, ISO 27001, ISO 9001 and ISO 13485. Every journal entry, vendor bank change and invoice is tested, not a sample, and every change to Salesforce, NetSuite, Acumatica, Arena, Snowflake or dbt re-runs the validation that covers it.',
    value: 'Continuous, full-population control testing instead of quarterly samples and annual documentation exercises.',
    problem: [
      'Controls are tested a few times a year, on samples, by people pulling screenshots. In between, systems change every week: a flow gets a new branch, an approval threshold moves, a role picks up a permission it shouldn’t have.',
      'Each gap is small and owned by a different team. Most never reach change control, so the first time anyone sees them is in the audit, or in a material weakness disclosure after an ERP go-live.',
    ],
    solution: 'A controls platform with two tracks on one engine. For SOX, it tests financial reporting and IT general controls against their full populations, proposes a deficiency grade for every failure, and builds the quarterly testing pack. For ISO, it links every SOP to the system artifacts it depends on, detects changes, and re-runs validation automatically. Both feed one control library and one evidence trail.',
    capabilities: ['Control library mapped to SOX, ISO 27001, ISO 9001 and ISO 13485', 'Full-population tests, not samples', 'Journal entry approval and segregation-of-duties tests', 'Vendor master and bank change verification', 'Three-way match and payment controls', 'IT general controls: change management, access, operations', 'Access results from Access Governance', 'Proposed deficiency grading against materiality', 'Quarterly SOX and ISO testing packs', 'SOP-to-artifact traceability across systems', 'Change detection and automatic revalidation', 'Deviations, electronic sign-off and full audit trail'],
    how: [
      { title: 'Map', text: 'Load your controls once and map each one to SOX and the ISO clauses it supports.' },
      { title: 'Test', text: 'Every transaction, change and account in each control’s population is tested continuously.' },
      { title: 'Grade', text: 'Failures become exceptions with owners and a proposed deficiency grade.' },
      { title: 'Prove', text: 'Fixes are re-tested, and the testing pack and audit trail build themselves.' },
    ],
    useCases: [
      { title: 'SOX after an ERP go-live', text: 'Change management, access and journal entry controls are tested from day one, not discovered in the third-quarter filing.' },
      { title: 'Pre-IPO and acquisition readiness', text: 'Private companies build SOX-grade evidence before they are required to.' },
      { title: 'ISO quality systems', text: 'A Salesforce flow or dbt model change triggers the validation workflows and flags the SOP sections to update.' },
    ],
    integrations: ['Acumatica', 'NetSuite', 'Salesforce', 'Arena PLM and QMS', 'Snowflake', 'dbt', 'Microsoft Entra ID', 'Jira'],
    benefits: [
      { title: 'No surprises at year end', text: 'Deficiencies surface the day they happen, with a proposed grade and an owner.' },
      { title: 'Less testing labor', text: 'Full-population tests replace sampling and screenshot collection.' },
      { title: 'One library, two audits', text: 'The same controls and evidence serve your SOX auditor and your ISO registrar.' },
    ],
    audience: ['Controllers, CFOs and internal audit', 'Public and pre-IPO companies', 'ISO 13485 and ISO 9001 manufacturers', 'Quality, IT and business systems teams'],
    faq: [
      { q: 'Does this make us SOX or ISO compliant?', a: 'No software does that on its own. It tests your controls continuously and keeps the evidence current. Management and your auditor still evaluate the results, and the deficiency grades it proposes are prompts for that judgment.' },
      { q: 'Is this the product that used to be Automated System Validation?', a: 'Yes. System validation is now the ISO track of Continuous Controls Monitoring, alongside SOX control testing, on the same engine.' },
      { q: 'How does it work with Access Governance?', a: 'Access Governance owns the access and segregation-of-duties checks. Continuous Controls Monitoring uses its results for the SOX and ISO access controls, so nothing is tested twice.' },
      ...commonFaq,
    ],
    preview: [
      { label: 'JE-21140 · $112,500', value: 'No approval', tone: 'flag' },
      { label: 'dbt model changed', value: 'Revalidated', tone: 'plain' },
      { label: 'FR-JE-01', value: 'Remediated', tone: 'fixed' },
    ],
  },
  {
    slug: 'access-governance', appView: 'teams', screenshot: '/screens/access-governance.webp', video: '/video/access-governance.mp4', brand: { accent: '#8B5CF6', deep: '#2A1660', tint: '#EDE9FE', glyph: GLYPHS.key }, order: 2, family: 'assurance',
    name: 'Access Governance',
    short: 'Turns each hiring role into an access bundle and the matching role in every system, then provisions, reviews and revokes it.',
    headline: 'Define a role once. Manage access everywhere.',
    subhead: 'Start from the hiring role in Greenhouse, or add roles by hand. Each one becomes an access bundle, checked for conflicts, and the matching role in every system. Onboarding, role changes and offboarding follow the role, with access gated by training.',
    value: 'One control plane for enterprise access management.',
    problem: [
      'Employee access is managed separately in dozens of applications. IT teams create accounts by hand, assign permissions, manage licenses and maintain sandbox access.',
      'Over time permissions drift, people accumulate access they no longer need, and offboarding becomes hard to verify.',
    ],
    solution: 'A central access governance platform keyed to your hiring roles. Each role’s definition of the work becomes a bundle of access roles, and each bundle assigns the right role in every application. Access to sensitive workflows stays locked until Training Assurance confirms the training, and the full lifecycle is recorded.',
    capabilities: ['Hiring roles from Greenhouse or added by hand', 'Access bundles grouped by hiring role', 'Access locked until required training is passed', 'Employee and application discovery', 'Central user access inventory', 'Plain-language role definitions', 'AI-assisted permission mapping', 'Cross-system role alignment', 'Automated onboarding', 'Automated offboarding', 'License assignment and management', 'Production and sandbox access management', 'SSO configuration monitoring', 'SSO restoration after sandbox refreshes', 'Permission drift detection', 'Excessive access identification', 'Periodic access reviews', 'Approval workflows and audit trails'],
    how: [
      { title: 'Discover', text: 'Inventory people, applications, licenses and current permissions.' },
      { title: 'Define', text: 'Start from the hiring role and what the job does. AI proposes the access bundle and the matching role in every system.' },
      { title: 'Approve', text: 'Authorized people review and approve. Nothing is provisioned without approval.' },
      { title: 'Provision and monitor', text: 'Access is applied, licenses assigned, and drift is flagged as it appears.' },
    ],
    useCases: [
      { title: 'New hire, day one', text: 'A Quality Manager starts with exactly the access the role needs in Salesforce, the ERP, Jira and the QMS.' },
      { title: 'Role change', text: 'Moving from sales to operations removes the old access as the new access is granted.' },
      { title: 'Departure', text: 'Offboarding removes access and reclaims licenses everywhere, with proof for auditors.' },
    ],
    integrations: ['Greenhouse', 'Microsoft Entra ID', 'Okta', 'Salesforce', 'Acumatica and NetSuite', 'Jira and Confluence', 'Google Workspace', 'Slack'],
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
    slug: 'revenue-assurance', appView: 'report', screenshot: '/screens/revenue-assurance.webp', video: '/video/revenue-assurance.mp4', brand: { accent: '#F97316', deep: '#4A1D0A', tint: '#FFEDD5', glyph: GLYPHS.funnel }, order: 9, family: 'operations',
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
    slug: 'workforce-analytics', appView: 'dashboard', screenshot: '/screens/workforce-analytics.webp', video: '/video/workforce-analytics.mp4', brand: { accent: '#84CC16', deep: '#1C2E08', tint: '#ECFCCB', glyph: GLYPHS.bars }, order: 10, family: 'operations',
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
    slug: 'three-day-close', appView: 'checklist', screenshot: '/screens/three-day-close.webp', video: '/video/three-day-close.mp4', brand: { accent: '#F43F5E', deep: '#4C0519', tint: '#FFE4E6', glyph: GLYPHS.calendar }, order: 6, family: 'operations',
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
    slug: 'modern-ap', appView: 'teams', screenshot: '/screens/modern-ap.webp', video: '/video/modern-ap.mp4', brand: { accent: '#38BDF8', deep: '#0C2D48', tint: '#E0F2FE', glyph: GLYPHS.receipt }, order: 7, family: 'operations',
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
    slug: 'automated-contracts', appView: 'legal', screenshot: '/screens/automated-contracts.webp', video: '/video/automated-contracts.mp4', brand: { accent: '#D946EF', deep: '#3B0A45', tint: '#FAE8FF', glyph: GLYPHS.contract }, order: 8, family: 'operations',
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
  {
    slug: 'training-assurance', appView: 'matrix', screenshot: '/screens/training-assurance.webp', video: '/video/training-assurance.mp4', brand: { accent: '#F59E0B', deep: '#451A03', tint: '#FEF3C7', glyph: GLYPHS.cap }, order: 3, family: 'assurance',
    name: 'Continuous Training Assurance',
    short: 'Assigns training from each role’s workflows, locks system access until it is passed, and proves it from system records instead of sign-in sheets.',
    headline: 'Don’t just track training. Prove it happened.',
    subhead: 'Each hiring role’s duties map to the workflows and SOPs behind them, so training is assigned from the job itself. Access to a workflow stays locked until its training is passed on the revision in effect, and locks again if it lapses. Every gap becomes an exception until a re-check clears it.',
    value: 'System-generated training evidence that follows the job, the access and the current revision.',
    problem: [
      'Training is usually tracked, not proven. A spreadsheet says someone attended; nobody checks it was the right course, on the current revision, for the access they actually hold.',
      'Then an SOP is revised, a permission is granted, or a new system goes live, and the gap opens quietly. It surfaces in an audit, or in a material weakness disclosure that names inadequate training.',
    ],
    solution: 'A continuous check of training against the job. Requirements come from roles and from the system permissions people hold. Evidence comes straight from the LMS and assessment records, with identity, revision, date and score. Every gap is an exception with an owner, and only a re-check of the records closes it.',
    capabilities: ['Training assigned from hiring-role duties and workflows', 'Training gates: no training, no system access', 'Automatic lockout when training lapses or an SOP is revised', 'Role-based training requirements', 'Permission-based requirements from ERP, CRM and other systems', 'SOP revision tracking', 'Completion verified against LMS records', 'Assessment scores against a pass mark', 'Self-attestation flagged as insufficient evidence', 'Annual refresher tracking', 'Retraining triggered by new SOP revisions', 'Training matrix by person and SOP', 'Exceptions with owners and risk acceptance', 'Fixes confirmed by re-check', 'Timestamped evidence log for auditors'],
    how: [
      { title: 'Map', text: 'Link each role and each system permission to the SOPs it requires.' },
      { title: 'Collect', text: 'Read completions, revisions and scores from the LMS and assessment records.' },
      { title: 'Check', text: 'Every person is checked against what they need, on the revision in effect.' },
      { title: 'Prove', text: 'Gaps are assigned and closed, and a re-check records the evidence.' },
    ],
    useCases: [
      { title: 'ERP go-lives', text: 'Everyone who can post entries or change vendor bank details is trained before cutover, not after the audit.' },
      { title: 'SOP revisions', text: 'A new revision of a controlled procedure flags everyone still trained on the old one.' },
      { title: 'Regulated quality systems', text: 'Competence evidence for ISO 9001, ISO 13485 and FDA-regulated processes stays current between audits.' },
    ],
    integrations: ['Greenhouse', 'Your LMS (export or API)', 'Document control system', 'Microsoft Entra ID', 'Acumatica', 'NetSuite', 'Salesforce', 'HR system'],
    benefits: [
      { title: 'Evidence, not attestation', text: 'Completion comes from the system that recorded it, with revision and score.' },
      { title: 'Training follows access', text: 'Granting a permission creates the training requirement that goes with it.' },
      { title: 'No silent drift', text: 'Revisions, new hires and role changes are caught on the next check.' },
    ],
    audience: ['Quality and regulatory teams', 'Controllers and internal audit', 'HR and training coordinators', 'Companies going through an ERP implementation'],
    faq: [
      { q: 'Does completion prove competence?', a: 'No, and the product does not claim it does. It proves who completed which training, on which revision, with what result, and flags anything weaker. Competence also depends on supervision and practice.' },
      { q: 'Which LMS does it work with?', a: 'Any LMS that can export completion records with person, course, revision, date and score. The app on this page loads a CSV export today.' },
      ...commonFaq,
    ],
    preview: [
      { label: 'QA-014 rev E published', value: '4 people to retrain', tone: 'flag' },
      { label: 'Vendor bank access', value: 'Training missing', tone: 'flag' },
      { label: 'Re-check', value: 'Verified', tone: 'fixed' },
    ],
  },
  {
    slug: 'vendor-assurance', appView: 'vendors', screenshot: '/screens/vendor-assurance.webp', video: '/video/vendor-assurance.mp4', brand: { accent: '#EF4444', deep: '#450A0A', tint: '#FEE2E2', glyph: GLYPHS.vendor }, order: 4, family: 'assurance',
    name: 'Vendor Data Exposure Assurance',
    short: 'Shows what every vendor holds, whether it needs it, and whether their certificates, scope and contract terms are still current.',
    headline: 'Your vendors change every day. Why review them once a year?',
    subhead: 'Map what personal and payment data each vendor receives, flag what they don’t need, and keep certificates, scope, retention and contract terms under continuous check instead of an annual questionnaire.',
    value: 'Less data in fewer places, and vendor evidence that is current every day, not just on review day.',
    problem: [
      'Vendor reviews happen at signing and then once a year, if that. In between, vendors add sub-processors, certificates lapse, and forms quietly start sending fields the vendor never needed.',
      'A certificate on a website is not proof the service you use is covered. When a vendor is breached, what matters is what they held about your customers, and why.',
    ],
    solution: 'A vendor register built around data, not paperwork. Each vendor lists the data categories it receives against the ones the service actually needs, how long it keeps them, and the evidence behind the relationship. Checks run continuously, and each gap becomes an exception with an owner until a re-check confirms the fix.',
    capabilities: ['Vendor and data flow inventory', 'Data categories received versus needed', 'Exposure ranking by sensitivity and volume', 'Certificate and audit report expiry tracking', 'Certificate scope against the service used', 'Retention against contract terms', 'Data processing agreement and breach notice checks', 'Sub-processor change tracking', 'Review cadence monitoring', 'Data map by category', 'Exceptions with owners and risk acceptance', 'Fixes confirmed by re-check, with an evidence log'],
    how: [
      { title: 'Inventory', text: 'List each vendor, the service it provides, and the data it receives.' },
      { title: 'Minimize', text: 'Compare what each vendor gets with what the service needs, and cut the rest.' },
      { title: 'Verify', text: 'Track certificates, scope, retention and contract terms against the dates that matter.' },
      { title: 'Monitor', text: 'Changes on either side reopen the check, not next year’s questionnaire.' },
    ],
    useCases: [
      { title: 'Payment and booking providers', text: 'Know exactly which customer fields travel with every payment request.' },
      { title: 'Payroll and HR vendors', text: 'Government IDs and bank details stay with vendors whose evidence is current.' },
      { title: 'Marketing tools', text: 'Stop sending dates of birth and order history to tools that only need an email address.' },
    ],
    integrations: ['Procurement and contract records', 'Accounts payable vendor master', 'Acumatica', 'NetSuite', 'Salesforce', 'Your vendor questionnaires'],
    benefits: [
      { title: 'Smaller blast radius', text: 'Data a vendor doesn’t hold can’t be exposed in their breach.' },
      { title: 'Current evidence', text: 'Expired or out-of-scope certificates are flagged before they matter.' },
      { title: 'Ready for regulators', text: 'Processor contracts, retention and reviews are documented when GDPR or CCPA questions come.' },
    ],
    audience: ['IT security and privacy leads', 'Procurement and finance', 'Companies handling payment or personal data', 'Mid-size companies with many SaaS vendors'],
    faq: [
      { q: 'Can you check controls inside the vendor?', a: 'Only as far as your contract and their evidence allow: certificates, audit reports, questionnaires and the data you send them. The product tracks that evidence and what you share, and flags gaps.' },
      { q: 'Is ISO 27001 or SOC 2 enough?', a: 'They are valuable, but each covers a defined scope and period. The checks confirm the scope covers the service you use and that the report is current.' },
      ...commonFaq,
    ],
    preview: [
      { label: 'Marketing tool', value: 'Holds DOB it doesn’t need', tone: 'flag' },
      { label: 'ISO 27001 scope', value: 'Doesn’t cover service', tone: 'flag' },
      { label: 'Extra fields stopped', value: 'Verified', tone: 'fixed' },
    ],
  },
  {
    slug: 'continuity-assurance', appView: 'map', screenshot: '/screens/continuity-assurance.webp', video: '/video/continuity-assurance.mp4', brand: { accent: '#64748B', deep: '#0F172A', tint: '#E2E8F0', glyph: GLYPHS.buoy }, order: 5, family: 'assurance',
    name: 'Business Continuity Assurance',
    short: 'Maps which systems your revenue depends on, models revenue at risk, and keeps backups, restores and workarounds tested as systems change.',
    headline: 'Know what an outage costs before it happens.',
    subhead: 'Map the systems behind order intake, production, shipping and invoicing. Model revenue at risk for any outage, and keep backups, restore tests and manual workarounds tested every time those systems change.',
    value: 'Recovery you have proven, priced in revenue, kept current as the business changes.',
    problem: [
      'Most continuity plans are written once and filed. Systems change, integrations are added and backups drift, and the first real test of recovery is the incident itself.',
      'When it comes, the cost is rarely the ransom. It is days of orders not taken, products not built, shipments not sent and invoices not issued.',
    ],
    solution: 'A living map of which systems each revenue process depends on, with recovery targets, backup age, restore test results and contingency procedures for each. Revenue-at-risk modeling shows where to invest first, and continuous checks flag anything that drifts, such as a system that changed after its last restore test.',
    capabilities: ['Process-to-system dependency mapping', 'Shared system and single point of failure analysis', 'Revenue at risk by system and outage length', 'Recovery time and recovery point targets', 'Backup age against the recovery point', 'Restore test tracking and measured restore time', 'Immutable and offline backup checks', 'Contingency procedures and tabletop exercises', 'Change detection that triggers retesting', 'Exceptions with owners and risk acceptance', 'Fixes confirmed by re-check', 'Evidence log for auditors and insurers'],
    how: [
      { title: 'Map', text: 'Link each revenue process to the systems it cannot run without.' },
      { title: 'Price', text: 'Model what an outage of each system costs, net of workarounds.' },
      { title: 'Test', text: 'Track backups, restore tests and tabletop exercises against targets.' },
      { title: 'Keep current', text: 'Changes to systems and integrations reopen the tests that cover them.' },
    ],
    useCases: [
      { title: 'Manufacturers', text: 'See how long the plant can run on paper if the MES or ERP goes down, and what it costs.' },
      { title: 'Distribution and e-commerce', text: 'Know which shared systems would stop orders and shipments at once.' },
      { title: 'Cyber insurance renewals', text: 'Show tested backups, restore times and practiced workarounds with dates.' },
    ],
    integrations: ['Backup and recovery tools', 'Acumatica', 'NetSuite', 'Warehouse and manufacturing systems', 'Microsoft Entra ID', 'IT service management'],
    benefits: [
      { title: 'Spend where it matters', text: 'Revenue at risk ranks which recovery gaps to close first.' },
      { title: 'Proven recovery', text: 'Measured restore times replace assumptions in the plan.' },
      { title: 'Plans that keep up', text: 'Upgrades and new integrations trigger retesting automatically.' },
    ],
    audience: ['COOs and CFOs', 'IT and operations leaders', 'Manufacturers and distributors', 'Companies renewing cyber insurance'],
    faq: [
      { q: 'Does this replace a business continuity plan?', a: 'No. It keeps the plan honest: the dependencies, tests and workarounds it relies on are checked continuously, and gaps are visible with their cost.' },
      { q: 'Where do the revenue figures come from?', a: 'From your own sales by process, entered or loaded from the ERP. The app on this page uses sample figures.' },
      ...commonFaq,
    ],
    preview: [
      { label: 'ERP down 3 days', value: 'Revenue at risk shown', tone: 'flag' },
      { label: 'WMS restore', value: 'Not tested in 300 days', tone: 'flag' },
      { label: 'Restore test', value: 'Within target', tone: 'fixed' },
    ],
  },
];
export const productBySlug = (slug: string) => PRODUCTS.find((p) => p.slug === slug);
