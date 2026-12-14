// Shared content: the example systems map, problem→fix table, and consulting services.

export type SystemNode = {
  key: string; name: string; tool: string; flag: string; detail: string; after: string;
  fix: string; fixHref: string; kind: 'Product' | 'Consulting';
};

export const SYSTEMS: Record<string, SystemNode> = {
  mkt: { key: 'mkt', name: 'Marketing', tool: 'Ads, forms, automation', flag: 'Missing UTMs', after: 'Every campaign is tagged and tested, so each lead is credited to the channel that produced it.',
    detail: 'Paid LinkedIn traffic arrives without campaign tags, so it is reported as organic.',
    fix: 'Revenue Funnel Assurance', fixHref: '/products/revenue-assurance/', kind: 'Product' },
  crm: { key: 'crm', name: 'CRM', tool: 'Salesforce', flag: 'Undocumented flow changes', after: 'Each flow change is detected, the SOP revision is drafted and revalidation runs before release.',
    detail: 'The complaint intake flow changed after validation. The SOP that describes it no longer matches.',
    fix: 'Continuous Controls Monitoring', fixHref: '/products/continuous-controls-monitoring/', kind: 'Product' },
  erp: { key: 'erp', name: 'ERP', tool: 'Acumatica or NetSuite', flag: 'Upgrade-blocking customizations', after: 'Old customizations are replaced with standard features, so upgrades are routine again.',
    detail: 'Custom screens built years ago turn every upgrade into a project.',
    fix: 'ERP modernization', fixHref: '/consulting/#erp', kind: 'Consulting' },
  idn: { key: 'idn', name: 'Identity', tool: 'Microsoft Entra · SSO', flag: 'Access drift', after: 'Access follows the role. Leavers and role changes are cleaned up everywhere, with a record.',
    detail: 'Two former project leads still hold admin rights in Salesforce and the ERP.',
    fix: 'Access Governance', fixHref: '/products/access-governance/', kind: 'Product' },
  rpt: { key: 'rpt', name: 'Reporting', tool: 'Spreadsheets, BI', flag: 'Conflicting numbers', after: 'One set of metric definitions feeds every report, so finance and sales see the same revenue.',
    detail: 'Finance and sales report different revenue from separate spreadsheets.',
    fix: 'Data and analytics', fixHref: '/consulting/#data', kind: 'Consulting' },
  pay: { key: 'pay', name: 'Payroll', tool: 'ADP', flag: 'Hours not tied to output', after: 'Payroll hours are matched to completed work each week, adjusted for PTO and holidays.',
    detail: 'Payroll hours are never compared with the work completed in Salesforce or the ERP.',
    fix: 'Workforce Analytics', fixHref: '/products/workforce-analytics/', kind: 'Product' },
};

export const FIXES: { finding: string; fix: string; href: string; kind: 'Product' | 'Consulting' }[] = [
  { finding: 'Requests and approvals live in email and nobody uses the portals', fix: 'BDS Assistant for Teams', href: '/products/teams-assistant/', kind: 'Product' },
  { finding: 'System changes are not reflected in SOPs or validation evidence', fix: 'Continuous Controls Monitoring', href: '/products/continuous-controls-monitoring/', kind: 'Product' },
  { finding: 'People keep access after they change roles or leave', fix: 'Access Governance', href: '/products/access-governance/', kind: 'Product' },
  { finding: 'Marketing numbers cannot be traced to real leads and revenue', fix: 'Revenue Funnel Assurance', href: '/products/revenue-assurance/', kind: 'Product' },
  { finding: 'Labor cost is not connected to work delivered', fix: 'Workforce Analytics', href: '/products/workforce-analytics/', kind: 'Product' },
  { finding: 'Month-end close takes a week or more', fix: '3-Day Close', href: '/products/three-day-close/', kind: 'Product' },
  { finding: 'POs run out mid-project and invoices go on hold', fix: 'Modern AP', href: '/products/modern-ap/', kind: 'Product' },
  { finding: 'Renewals and license counts are buried in signed PDFs', fix: 'Automated Contracts', href: '/products/automated-contracts/', kind: 'Product' },
  { finding: 'Training records can’t show who was trained on which revision', fix: 'Continuous Training Assurance', href: '/products/training-assurance/', kind: 'Product' },
  { finding: 'Nobody knows exactly what data each vendor holds', fix: 'Vendor Data Exposure Assurance', href: '/products/vendor-assurance/', kind: 'Product' },
  { finding: 'Backups and recovery plans have never been tested', fix: 'Business Continuity Assurance', href: '/products/continuity-assurance/', kind: 'Product' },
  { finding: 'The ERP no longer fits how the business runs', fix: 'ERP modernization', href: '/consulting/#erp', kind: 'Consulting' },
  { finding: 'Salesforce is cluttered, slow to change or poorly integrated', fix: 'Salesforce and CRM', href: '/consulting/#salesforce', kind: 'Consulting' },
  { finding: 'Teams disagree on the numbers', fix: 'Data and analytics', href: '/consulting/#data', kind: 'Consulting' },
  { finding: 'Staff re-key data between systems', fix: 'AI and workflow automation', href: '/consulting/#automation', kind: 'Consulting' },
];

export const SERVICES: { id: string; name: string; short: string; intro: string; work: string[]; signs: string[]; page?: string; badge?: string }[] = [
  { id: 'ai-enablement', name: 'AI Enablement', badge: 'Full day · On site', page: '/consulting/ai-enablement/',
    short: 'One day on site with one team: map how they work, then build two working AI solutions with them.',
    intro: 'A full day at your office with one team. In the morning we map how they work today and where it hurts, then decide what to fix with the tools you already pay for. In the afternoon we build two working solutions with them.',
    work: ['Morning: map one group’s current process and pain points', 'Brainstorm solutions with the tools you already have', 'Afternoon: two build sessions, side by side with your team', 'Two working solutions by the end of the day', 'A write-up of the process map, the solutions and what to build next'],
    signs: ['People are curious about AI but don’t know where to start', 'You pay for Copilot or ChatGPT licenses that few people use well', 'Teams lose hours to copy-paste, summaries and status updates'] },
  { id: 'erp', name: 'ERP modernization',
    short: 'Selection, migration and process redesign on Acumatica and NetSuite.',
    intro: 'When the ERP no longer matches how the business runs, every month-end, upgrade and new hire costs more than it should.',
    work: ['ERP selection and fit-gap analysis', 'Migration planning and data conversion', 'Replacing old customizations with standard features', 'Process redesign for order to cash, procure to pay and project accounting', 'Upgrade planning and testing'],
    signs: ['Upgrades are postponed because of customizations', 'Month-end depends on spreadsheets', 'Nobody is sure which reports are right'] },
  { id: 'salesforce', name: 'Salesforce and CRM',
    short: 'Architecture, automation, cleanup and integrations.',
    intro: 'Salesforce orgs grow by accretion. We untangle them so changes are safe again.',
    work: ['Org health review and cleanup', 'Flow and automation redesign', 'Service Cloud and Field Service processes', 'Integrations with ERP, marketing and data platforms', 'Documentation and change control'],
    signs: ['Admins are afraid to change flows', 'Duplicate and stale records everywhere', 'Data does not reach the ERP without manual work'] },
  { id: 'data', name: 'Data and analytics',
    short: 'Warehouse, dbt models, reporting and shared metric definitions.',
    intro: 'Finance, sales and operations should be able to agree on a number without a meeting.',
    work: ['Warehouse design (BigQuery, Snowflake, Postgres)', 'dbt models with tests and documentation', 'One shared set of metric definitions', 'Dashboards people actually use', 'Data quality monitoring'],
    signs: ['Teams report different revenue', 'Reports are rebuilt by hand every month', 'Nobody trusts the dashboard'] },
  { id: 'automation', name: 'AI and workflow automation',
    short: 'Remove the manual steps between your systems.',
    intro: 'Most re-keying, exporting and copy-pasting between systems can be automated, safely and with an audit trail.',
    work: ['Integrations between ERP, CRM, payroll and banking', 'Document intake: invoices, orders, forms', 'AI-assisted review with human approval', 'Alerts for exceptions instead of manual checks', 'Runbooks and monitoring for every automation'],
    signs: ['Weekly exports between systems', 'The same data typed into two places', 'Approvals by email with no record'] },
];
