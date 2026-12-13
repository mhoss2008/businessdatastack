// Sample environment for Continuous Controls Monitoring (system validation track): SOPs, the artifacts they depend on in five systems,
// automated validation workflows, and change history.

export type System = 'Arena' | 'Salesforce' | 'NetSuite' | 'Snowflake' | 'dbt';
export const SYSTEMS: System[] = ['Arena', 'Salesforce', 'NetSuite', 'Snowflake', 'dbt'];

export type Artifact = { id: string; system: System; type: string; name: string; version: number; changedAt: string; owner: string };
export type LinkKind = 'Calls directly' | 'Acts on data';
export type Link = { sop: string; section: string; artifact: string; kind: LinkKind };
export type Sop = { id: string; title: string; version: string; effective: string; sections: { num: string; title: string; text: string }[] };
export type Step = { id: string; text: string; expect: string };
export type Workflow = { id: string; name: string; system: string; artifacts: string[]; steps: Step[]; auto: boolean };

export const ARTIFACTS: Artifact[] = [
  { id: 'SF-FLOW-001', system: 'Salesforce', type: 'Flow', name: 'Complaint Intake', version: 7, changedAt: '2026-06-02T17:00:00Z', owner: 'Quinn Hart' },
  { id: 'SF-VR-014', system: 'Salesforce', type: 'Validation rule', name: 'Complaint_Severity_Required', version: 2, changedAt: '2026-03-11T17:00:00Z', owner: 'Quinn Hart' },
  { id: 'AR-WF-005', system: 'Arena', type: 'Change order workflow', name: 'ECO Approval Routing', version: 5, changedAt: '2026-05-20T17:00:00Z', owner: 'Dana Ortiz' },
  { id: 'AR-LC-003', system: 'Arena', type: 'Item lifecycle', name: 'Released / Obsolete', version: 3, changedAt: '2026-02-04T17:00:00Z', owner: 'Dana Ortiz' },
  { id: 'NS-WF-021', system: 'NetSuite', type: 'Workflow', name: 'RMA Approval', version: 4, changedAt: '2026-08-14T17:00:00Z', owner: 'Lee Chen' },
  { id: 'NS-SS-102', system: 'NetSuite', type: 'Saved search', name: 'Open RMAs by Lot', version: 2, changedAt: '2026-04-30T17:00:00Z', owner: 'Lee Chen' },
  { id: 'SN-TK-007', system: 'Snowflake', type: 'Task', name: 'LOAD_COMPLAINTS_HOURLY', version: 6, changedAt: '2026-09-09T17:00:00Z', owner: 'Data team' },
  { id: 'DBT-M-031', system: 'dbt', type: 'Model', name: 'fct_complaints', version: 12, changedAt: '2026-10-01T17:00:00Z', owner: 'Data team' },
  { id: 'DBT-T-044', system: 'dbt', type: 'Test', name: 'complaints_reconcile_to_salesforce', version: 4, changedAt: '2026-10-01T17:00:00Z', owner: 'Data team' },
];

export const SOPS: Sop[] = [
  { id: 'QA-014', title: 'Complaint Handling', version: '3.1', effective: '2026-03-02', sections: [
    { num: '4.1', title: 'Intake', text: 'Complaints are recorded in Salesforce within 1 business day, with product, description and severity.' },
    { num: '4.2', title: 'Escalation', text: 'All complaints classified as potentially reportable are escalated to Quality Assurance for review within 2 business days.' },
    { num: '4.5', title: 'Trending', text: 'Complaint counts by product and severity are reviewed monthly from the complaint data mart.' },
  ] },
  { id: 'WI-031', title: 'Complaint Triage Work Instruction', version: '1.4', effective: '2026-01-15', sections: [
    { num: '2', title: 'Severity', text: 'Assign severity High, Medium or Low. Severity does not change the escalation path for potentially reportable complaints.' },
    { num: '3', title: 'Routing', text: 'Complaints are worked from the Quality Assurance queue.' },
  ] },
  { id: 'QA-021', title: 'Returns and RMA', version: '2.2', effective: '2026-05-10', sections: [
    { num: '3', title: 'RMA approval', text: 'RMAs are approved by Customer Service and, for field failures, by Quality before credit is issued.' },
    { num: '5', title: 'Lot traceability', text: 'Every returned unit is traced to its lot and reviewed for related complaints.' },
  ] },
  { id: 'QA-030', title: 'Complaint Trending and Management Review', version: '1.0', effective: '2026-09-01', sections: [
    { num: '2', title: 'Data source', text: 'Trending uses the complaint data mart, loaded hourly from Salesforce and reconciled daily.' },
    { num: '4', title: 'Thresholds', text: 'A product exceeding 3 Medium-or-higher complaints in 30 days is raised at management review.' },
  ] },
  { id: 'DC-002', title: 'Document and Change Control', version: '4.0', effective: '2025-11-20', sections: [
    { num: '5', title: 'Engineering change orders', text: 'ECOs are approved by Engineering, Quality and Regulatory before release.' },
    { num: '6', title: 'Released items', text: 'Only items in Released state may be purchased, built or shipped.' },
  ] },
];

export const LINKS: Link[] = [
  { sop: 'QA-014', section: '4.1', artifact: 'SF-FLOW-001', kind: 'Calls directly' },
  { sop: 'QA-014', section: '4.2', artifact: 'SF-FLOW-001', kind: 'Calls directly' },
  { sop: 'QA-014', section: '4.1', artifact: 'SF-VR-014', kind: 'Acts on data' },
  { sop: 'WI-031', section: '3', artifact: 'SF-FLOW-001', kind: 'Calls directly' },
  { sop: 'WI-031', section: '2', artifact: 'SF-VR-014', kind: 'Acts on data' },
  { sop: 'QA-014', section: '4.5', artifact: 'DBT-M-031', kind: 'Acts on data' },
  { sop: 'QA-030', section: '2', artifact: 'SN-TK-007', kind: 'Acts on data' },
  { sop: 'QA-030', section: '2', artifact: 'DBT-T-044', kind: 'Calls directly' },
  { sop: 'QA-030', section: '4', artifact: 'DBT-M-031', kind: 'Acts on data' },
  { sop: 'QA-021', section: '3', artifact: 'NS-WF-021', kind: 'Calls directly' },
  { sop: 'QA-021', section: '5', artifact: 'NS-SS-102', kind: 'Acts on data' },
  { sop: 'DC-002', section: '5', artifact: 'AR-WF-005', kind: 'Calls directly' },
  { sop: 'DC-002', section: '6', artifact: 'AR-LC-003', kind: 'Acts on data' },
];

export const WORKFLOWS: Workflow[] = [
  { id: 'VW-01', name: 'Complaint intake end to end', system: 'Salesforce', artifacts: ['SF-FLOW-001', 'SF-VR-014'], auto: true, steps: [
    { id: '1', text: 'Create a Low-severity complaint that is not reportable', expect: 'Routed to Customer Support queue' },
    { id: '2', text: 'Create a Low-severity complaint marked potentially reportable', expect: 'Escalated to QA review' },
    { id: '3', text: 'Create a High-severity complaint', expect: 'Escalated to QA review' },
    { id: '4', text: 'Save a complaint without severity', expect: 'Blocked by validation rule' },
    { id: '5', text: 'Check investigation record and acknowledgement', expect: 'Both created within the run' },
  ] },
  { id: 'VW-02', name: 'RMA approval and lot trace', system: 'NetSuite', artifacts: ['NS-WF-021', 'NS-SS-102'], auto: true, steps: [
    { id: '1', text: 'Create an RMA for a field failure', expect: 'Routed to Customer Service, then Quality' },
    { id: '2', text: 'Attempt credit before Quality approval', expect: 'Credit blocked' },
    { id: '3', text: 'Run Open RMAs by Lot for the test lot', expect: 'Test RMA listed under its lot' },
  ] },
  { id: 'VW-03', name: 'Complaint data reconciliation', system: 'Snowflake + dbt', artifacts: ['SN-TK-007', 'DBT-M-031', 'DBT-T-044'], auto: true, steps: [
    { id: '1', text: 'Compare complaint row counts, Salesforce vs Snowflake', expect: 'Counts match' },
    { id: '2', text: 'Compare counts by severity, Salesforce vs fct_complaints', expect: 'Counts match for every severity' },
    { id: '3', text: 'Recompute 30-day trending thresholds', expect: 'Same products flagged as source data' },
  ] },
  { id: 'VW-04', name: 'ECO approval routing', system: 'Arena', artifacts: ['AR-WF-005', 'AR-LC-003'], auto: true, steps: [
    { id: '1', text: 'Submit a test ECO', expect: 'Routed to Engineering, Quality and Regulatory' },
    { id: '2', text: 'Try to release before all approvals', expect: 'Release blocked' },
    { id: '3', text: 'Check purchasing on an Obsolete item', expect: 'Blocked' },
  ] },
];

// What each simulated change does, and which workflow step it breaks (if any) until a fix is deployed.
export const CHANGE_LIBRARY: Record<string, { summary: string[]; breaks?: { wf: string; step: string; actual: string } }> = {
  'SF-FLOW-001': { summary: ['Added decision “Severity is Low?”', 'Added update “Auto-route to support queue”', 'Create complaint now goes to Severity_Check first'] },
  'DBT-M-031': { summary: ['Severity mapping changed: “Medium” now grouped into “Low”', 'Column severity_group added'], breaks: { wf: 'VW-03', step: '2', actual: 'Medium: Salesforce 14, fct_complaints 0' } },
  'NS-WF-021': { summary: ['Approval threshold for Quality raised from $0 to $500'], breaks: { wf: 'VW-02', step: '1', actual: 'Field failure RMA under $500 skipped Quality approval' } },
  'AR-WF-005': { summary: ['Regulatory approver group renamed'] },
  'SN-TK-007': { summary: ['Schedule changed from hourly to every 4 hours'], breaks: { wf: 'VW-03', step: '1', actual: 'Snowflake 3 rows behind Salesforce at test time' } },
  'SF-VR-014': { summary: ['Error message reworded'] },
  'NS-SS-102': { summary: ['Added Serial Number column'] },
  'AR-LC-003': { summary: ['Added “Pending Obsolete” state'] },
  'DBT-T-044': { summary: ['Tolerance changed from 0 to 0 rows (no change in behavior)'] },
};
