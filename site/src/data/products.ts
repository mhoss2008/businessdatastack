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
};

const commonFaq = [
  { q: 'Is this available today?', a: 'It is in early access. The app on this page works today in your browser, on sample data or on exports from your own systems. The production version connects directly to your systems; we are building it with a small number of pilot customers.' },
  { q: 'What does a pilot involve?', a: 'A scoped engagement on your own systems, with a named contact on our side, agreed success measures and a decision point at the end. Tell us about your environment in the form below.' },
];

export const PRODUCTS: Product[] = [
  {
    slug: 'salesforce-validation', appView: 'detail', screenshot: '/screens/salesforce-validation.webp', order: 1,
    name: 'Salesforce Continuous Validation',
    short: 'Keeps SOPs and validation evidence in step with every Salesforce change.',
    headline: 'Your Salesforce workflows change. Does your compliance documentation?',
    subhead: 'Continuously align Salesforce workflows, system configuration, controlled documentation and software validation evidence.',
    value: 'Continuous validation instead of periodic documentation exercises.',
    problem: [
      'Organizations invest heavily in software validation and compliance documentation. But Salesforce workflows, configuration and business processes keep changing after the initial validation.',
      'Documentation drifts out of date, changes go unnoticed, and earlier validation evidence may no longer reflect how the system actually works.',
    ],
    solution: 'A change control and continuous validation platform that monitors Salesforce, detects changes and drafts the documentation and validation updates for formal review.',
    capabilities: ['Salesforce Flow and configuration discovery', 'Automated workflow documentation', 'Configuration baseline management', 'Detection of workflow and configuration changes', 'Comparison against approved SOPs', 'AI-drafted controlled document revisions', 'Risk and impact assessments', 'Automated end-to-end validation testing', 'Screen recordings and supporting test evidence', 'Change control review and approval', 'Document version history and audit trails', 'Risk-based revalidation'],
    how: [
      { title: 'Baseline', text: 'Read-only discovery of flows, objects, fields and permissions, linked to your approved SOPs.' },
      { title: 'Detect', text: 'Every change in Salesforce is compared with the baseline and the SOPs that describe it.' },
      { title: 'Draft', text: 'Proposed SOP redlines, a risk assessment and a revalidation test plan are drafted for review.' },
      { title: 'Approve', text: 'Your quality team reviews, edits and approves. Tests run and evidence is filed with the change record.' },
    ],
    useCases: [
      { title: 'Complaint handling', text: 'A change to complaint intake triggers a review of the complaint-handling SOP before the next audit, not after it.' },
      { title: 'Service and field service', text: 'Changes to work orders and service appointments are documented and tested as they happen.' },
      { title: 'Release management', text: 'Each Salesforce release ships with its documentation updates and validation evidence attached.' },
    ],
    integrations: ['Salesforce Sales, Service and Field Service Cloud', 'Document control systems', 'Jira', 'SharePoint and Google Drive', 'Electronic signature tools'],
    benefits: [
      { title: 'Audit-ready all the time', text: 'Documentation and evidence stay current, so audits stop being a scramble.' },
      { title: 'Fewer undetected changes', text: 'Every configuration change is seen, assessed and recorded.' },
      { title: 'Less manual documentation', text: 'Your team reviews drafts instead of writing from scratch.' },
    ],
    audience: ['Medical device manufacturers', 'Life sciences companies', 'Quality assurance leaders', 'Regulatory affairs teams', 'Salesforce administrators', 'Business systems leaders'],
    faq: [
      { q: 'Does the AI approve changes?', a: 'No. It drafts revisions and test plans. Every change to a controlled document is reviewed and approved by your authorized people.' },
      ...commonFaq,
    ],
    preview: [
      { label: 'Complaint intake flow', value: 'Changed', tone: 'flag' },
      { label: 'SOP QA-014 §4.2', value: 'Revision drafted', tone: 'plain' },
      { label: 'Revalidation tests', value: '6 of 6 passed', tone: 'fixed' },
    ],
  },
  {
    slug: 'access-governance', appView: 'overview', screenshot: '/screens/access-governance.webp', order: 2,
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
    slug: 'revenue-assurance', appView: 'report', screenshot: '/screens/revenue-assurance.webp', order: 3,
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
    capabilities: ['Marketing channel discovery', 'UTM coverage and consistency audits', 'Tracking pixel verification', 'Website conversion event testing', 'Synthetic lead generation', 'End-to-end lead tracing', 'Marketing automation integration testing', 'CRM lead routing verification', 'Campaign attribution validation', 'Opportunity attribution verification', 'Lead leakage detection', 'Duplicate record identification', 'Marketing spend reconciliation', 'Continuous funnel monitoring', 'Executive assurance reports'],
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
    integrations: ['Google Ads and Google Analytics', 'LinkedIn Ads', 'Meta Ads', 'HubSpot and Marketo', 'Salesforce', 'Website form tools'],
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
    slug: 'workforce-analytics', appView: 'dashboard', screenshot: '/screens/workforce-analytics.webp', order: 4,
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
];

export const productBySlug = (slug: string) => PRODUCTS.find((p) => p.slug === slug);
