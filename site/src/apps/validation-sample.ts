// Sample Salesforce Flow metadata (Complaint Intake, versions 7 and 8) and SOPs for the Validation app.

const head = `<?xml version="1.0" encoding="UTF-8"?>\n<Flow xmlns="http://soap.sforce.com/2006/04/metadata">\n    <apiVersion>62.0</apiVersion>\n    <label>Complaint Intake</label>\n    <processType>Flow</processType>\n    <status>Active</status>`;

const screen = `
    <screens>
        <name>Capture_Complaint</name>
        <label>Capture complaint</label>
        <fields><name>Product</name><fieldText>Product</fieldText></fields>
        <fields><name>Description</name><fieldText>Description</fieldText></fields>
        <fields><name>Severity</name><fieldText>Severity</fieldText></fields>
        <connector><targetReference>Create_Complaint</targetReference></connector>
    </screens>`;

const create = (next: string) => `
    <recordCreates>
        <name>Create_Complaint</name>
        <label>Create complaint record</label>
        <object>Complaint__c</object>
        <inputAssignments><field>Severity__c</field><value><elementReference>Severity</elementReference></value></inputAssignments>
        <inputAssignments><field>Status__c</field><value><stringValue>New</stringValue></value></inputAssignments>
        <connector><targetReference>${next}</targetReference></connector>
    </recordCreates>`;

const reportable = `
    <decisions>
        <name>Is_Reportable</name>
        <label>Potentially reportable?</label>
        <defaultConnector><targetReference>Create_Investigation</targetReference></defaultConnector>
        <rules>
            <name>Reportable</name>
            <label>Potentially reportable</label>
            <conditions><leftValueReference>Create_Complaint.Potentially_Reportable__c</leftValueReference><operator>EqualTo</operator><rightValue><booleanValue>true</booleanValue></rightValue></conditions>
            <connector><targetReference>Escalate_to_QA</targetReference></connector>
        </rules>
    </decisions>`;

const escalate = `
    <recordUpdates>
        <name>Escalate_to_QA</name>
        <label>Escalate to QA review</label>
        <object>Complaint__c</object>
        <inputAssignments><field>Status__c</field><value><stringValue>QA Review</stringValue></value></inputAssignments>
        <inputAssignments><field>Queue__c</field><value><stringValue>Quality Assurance</stringValue></value></inputAssignments>
        <connector><targetReference>Create_Investigation</targetReference></connector>
    </recordUpdates>`;

const investigation = `
    <recordCreates>
        <name>Create_Investigation</name>
        <label>Create investigation record</label>
        <object>Investigation__c</object>
        <inputAssignments><field>Complaint__c</field><value><elementReference>Create_Complaint</elementReference></value></inputAssignments>
        <connector><targetReference>Send_Acknowledgement</targetReference></connector>
    </recordCreates>`;

const ack = (tpl: string) => `
    <actionCalls>
        <name>Send_Acknowledgement</name>
        <label>Acknowledge to customer</label>
        <actionName>emailAlert</actionName>
        <actionType>emailAlert</actionType>
        <inputParameters><name>template</name><value><stringValue>${tpl}</stringValue></value></inputParameters>
    </actionCalls>`;

const severity = `
    <decisions>
        <name>Severity_Check</name>
        <label>Severity is Low?</label>
        <defaultConnector><targetReference>Is_Reportable</targetReference></defaultConnector>
        <rules>
            <name>Low_Severity</name>
            <label>Low severity</label>
            <conditions><leftValueReference>Create_Complaint.Severity__c</leftValueReference><operator>EqualTo</operator><rightValue><stringValue>Low</stringValue></rightValue></conditions>
            <connector><targetReference>Route_to_Support</targetReference></connector>
        </rules>
    </decisions>`;

const route = `
    <recordUpdates>
        <name>Route_to_Support</name>
        <label>Auto-route to support queue</label>
        <object>Complaint__c</object>
        <inputAssignments><field>Queue__c</field><value><stringValue>Customer Support</stringValue></value></inputAssignments>
        <connector><targetReference>Create_Investigation</targetReference></connector>
    </recordUpdates>`;

export const FLOW_V7 = `${head}${screen}${create('Is_Reportable')}${reportable}${escalate}${investigation}${ack('Complaint_Ack_v2')}\n    <start><connector><targetReference>Capture_Complaint</targetReference></connector></start>\n</Flow>`;
export const FLOW_V8 = `${head}${screen}${create('Severity_Check')}${severity}${route}${reportable}${escalate}${investigation}${ack('Complaint_Ack_v3')}\n    <start><connector><targetReference>Capture_Complaint</targetReference></connector></start>\n</Flow>`;

export const SAMPLE_SOPS = [
  {
    id: 'QA-014', title: 'Complaint Handling', version: '3.1', effective: '2026-03-02',
    text: `4.1 Intake
Complaints are received by web form, email or phone and recorded in Salesforce within 1 business day. The intake record captures product, description and severity.

4.2 Escalation
All complaints classified as potentially reportable are escalated to Quality Assurance for review within 2 business days. QA determines whether a regulatory report is required.

4.3 Investigation
An investigation record is opened for every complaint and closed only after QA approval.

4.4 Customer acknowledgement
The customer receives a written acknowledgement within 1 business day using the approved acknowledgement template.`,
  },
  {
    id: 'WI-031', title: 'Complaint Triage Work Instruction', version: '1.4', effective: '2026-01-15',
    text: `1 Purpose
Describes how support staff triage new complaints in Salesforce.

2 Severity
Assign severity High, Medium or Low based on patient or user impact. Severity does not change the escalation path for potentially reportable complaints.

3 Routing
Complaints are worked from the Quality Assurance queue. Support staff do not close complaints.`,
  },
  {
    id: 'IT-007', title: 'Salesforce Change Control', version: '2.0', effective: '2025-11-20',
    text: `5 Change requests
Every change to a validated Salesforce process, including flows, validation rules and permission sets, requires a change record with impact assessment, testing evidence and approval by QA and the system owner before release.`,
  },
];
