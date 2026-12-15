import type { FlowStep } from './Partials/FlowFigure.vue';
import type { LifecycleLoop, LifecycleState } from './Partials/LifecycleFigure.vue';
import type { Tone } from './Partials/tones';

/**
 * The Feature Map's content: what each module does, its process, statuses, rules and outputs. Hand-written from the
 * code (the files named in `source`), so keep it in step when a module changes. The live parts (record counts, and
 * which role holds which permission) are read by FeatureMapController, so they can't drift.
 */
export interface ModuleSpec {
    key: string;
    title: string;
    icon: string;
    group: GroupKey;
    /** Named route of the module's own page, for "Open module" (none for modules without a page of their own) */
    route?: string;
    /** Permission needed to open the module's page */
    opens?: string;
    summary: string;
    intro: string;
    facts: Array<{ label: string; value: string }>;
    flow: { title: string; caption: string; steps: FlowStep[]; perRow?: number };
    lifecycle?: { title: string; caption: string; states: LifecycleState[]; loops?: LifecycleLoop[] };
    rules: { caption: string; boxes: Array<{ title: string; icon: string; points: string[] }> };
    outputs?: Array<{ title: string; icon: string; text: string }>;
    related: Array<{ key: string; why: string }>;
    source: string[];
    /** How to create, edit and print, step by step with the buttons as named on the page (Document Tracking and Personnel Forms) */
    guide?: Guide;
}

export interface Guide {
    create: string[];
    edit: string[];
    print: string[];
    /** Good to know, under the three columns */
    tips?: string[];
}

/**
 * The steps shared by the personnel forms, which work the same way: Create … → Preview & Continue → Confirm & Save; the
 * pencil to edit; the eye to view and print. **Bold** marks a button or label as it reads on the page.
 */
const formGuide = (o: { create: string; noun: string; fill: string[]; view?: string; printExtra?: string[]; tips?: string[] }): Guide => ({
    create: [
        `Click **${o.create}** above the list.`,
        ...o.fill,
        'Fill in every field with a red asterisk (*): until then the button stays disabled, and the hint under it names what is missing.',
        'Click **Preview & Continue** to see the form exactly as it will print.',
        `Check it, then click **Confirm & Save**. The control number is given from the date, so you never type it.`,
    ],
    edit: [
        `Find the ${o.noun}: use the search, the year, or the top-bar search (**/** or **Ctrl K**).`,
        'Click the blue pencil (**Edit**) on its row, or on its card on a phone.',
        'Change what is needed. **Preview & Continue** stays disabled until something is actually changed.',
        'Check the preview, then click **Confirm & Save**. The change is recorded in the Activity Log.',
    ],
    print: [
        `Click the eye (**${o.view ?? 'View'}**) on the ${o.noun}'s row.`,
        'Choose the paper: **8.5 x 11 (Short)** or **8.5 x 13 (Long)**.',
        ...(o.printExtra ?? []),
        'Click **Print**, then pick the printer, or **Save as PDF**, in the print window.',
    ],
    tips: o.tips,
});

export type GroupKey = 'tracking' | 'forms' | 'monitoring' | 'auxiliary' | 'system';

export const GROUPS: Record<GroupKey, { title: string; icon: string; tone: Tone; text: string }> = {
    tracking: { title: 'Document Tracking', icon: 'fa-route', tone: 'emerald', text: 'Documents received by the office, routed from desk to desk until their transaction ends, and the records kept on file.' },
    forms: { title: 'Personnel Forms', icon: 'fa-id-card', tone: 'sky', text: "The office's own forms for its staff: leaves, travel orders, pass slips, time slips, tardiness and undertime, and certificates of appearance." },
    monitoring: { title: 'Monitoring', icon: 'fa-chart-line', tone: 'amber', text: 'Where the forms and documents come together: the Locator Chart, the Dashboard and each employee\'s own Profile.' },
    auxiliary: { title: 'Auxiliary', icon: 'fa-toolbox', tone: 'violet', text: 'The lists the rest is built on: employees (from HRIS), offices, municipalities, users and their roles.' },
    system: { title: 'System', icon: 'fa-gears', tone: 'gray', text: 'Keeping the system accountable and healthy: the activity log, the trash, connections and the search.' },
};

// Shared wording
const PBO_APPROVES = 'Approved by the Provincial Budget Officer, or an OIC or Acting PBO chosen on the form';
const CONTROL_NO = (prefix: string) => `${prefix}-YYYY-MM-NNNN: the series continues through the year and restarts each January`;
const TRASH_RESERVES = 'Deleted records go to the Trash; their numbers stay reserved until permanently deleted';

export const MODULES: ModuleSpec[] = [
    // ------------------------------------------------------------------ Document Tracking
    {
        key: 'documents',
        title: 'Documents',
        icon: 'fa-file-alt',
        group: 'tracking',
        route: 'documents.index',
        opens: 'documents.view',
        summary: 'Receives every document that comes to the office and tracks it from desk to desk until its transaction ends.',
        intro: 'A document is created when it is received, then forwarded to a person, an office or a municipality. Whoever it is forwarded to receives it, works on it (Pending), and forwards it on or ends its transaction. Every step is a transaction with who did it, when, and how long the document stayed with them; the remaining duration counts down against the limit for its type.',
        facts: [
            { label: 'Tracking no.', value: 'YYYY-MM-NNNN, one series per year' },
            { label: 'Types', value: 'Annual Budget, Supplemental Budget, Budget Proposals, Referrals (Simple, Complex, Highly Technical) and others' },
            { label: 'Checklist', value: 'Annual Budget, Supplemental Budget and Budget Proposals' },
        ],
        flow: {
            title: 'Routing a document',
            caption: 'Each step is saved as a transaction (Documents → Transactions). A document can go round steps 2 to 4 as many times as it needs before its transaction ends.',
            steps: [
                { actor: 'Receiving', tone: 'emerald', title: 'Create / receive the document', points: ['Tracking no., date, type, particulars, source (an office, a municipality or others) and SB No.', 'Budget documents get their checklist of requirements', 'Status: Created, held by its creator'] },
                { actor: 'Current holder', tone: 'sky', title: 'Forward it', points: ['To a user, an office or a municipality, with remarks', 'Only whoever holds it, while Created or Pending', 'Status: Forwarded (To Be Received for its recipient)'] },
                { actor: 'Recipient', tone: 'amber', title: 'Receive it', points: ['Forwarded to a user: that user receives it', 'To an office or municipality: users who may receive for offices, or whoever forwarded it', 'Status: Pending; the time with each holder is recorded'] },
                { actor: 'Supervisor / Receiving', tone: 'violet', title: 'End the transaction', points: ['When nothing more is to be done; remarks optional', 'Budget Proposals: also Reviewer, or whoever created it, even while Created', 'Status: Transaction Ended; its time stops'] },
            ],
        },
        lifecycle: {
            title: 'Statuses',
            caption: 'The tabs on the Documents page follow these statuses; "To Be Received" is a Forwarded document seen by its recipient. The remaining duration turns Overdue past the limit for its type.',
            states: [
                { label: 'Created', tone: 'sky', note: 'Just received, with its creator' },
                { label: 'Forwarded', tone: 'teal', via: 'Forward', note: 'To Be Received by the recipient' },
                { label: 'Pending', tone: 'amber', via: 'Receive', note: 'Being worked on' },
                { label: 'Transaction Ended', tone: 'emerald', via: 'End', note: 'Finished; time frozen' },
            ],
            loops: [
                { from: 2, to: 1, label: 'Forward again' },
                { from: 0, to: 3, label: 'End (Budget Proposals only)' },
            ],
        },
        rules: {
            caption: 'Documents → DocumentController, RoleService::canFinalizeDocument, documentDisplay.ts (processing limits).',
            boxes: [
                { title: 'Processing limits', icon: 'fa-hourglass-half', points: ['Annual Budget: 25 days', 'Supplemental Budget and Budget Proposals: 12 days', 'Referral: Simple 3, Complex 7, Highly Technical 20 days', 'Every other type: 30 days'] },
                { title: 'Who may act', icon: 'fa-user-lock', points: ['Forward: only the current holder', 'Receive: the user it was sent to; for an office or municipality, users with that permission', 'End: "End document transactions"; a Budget Proposal also "End Budget Proposal transactions" or its creator'] },
                { title: 'Checklist', icon: 'fa-list-check', points: ['Annual Budget, Supplemental Budget and Budget Proposals carry a checklist of documentary and signature requirements', 'Kept with the document and printed from it'] },
                { title: 'Changes', icon: 'fa-pen', points: ['Editing needs "Edit documents"; changing the date its own permission', 'Every change is in the Activity Log', TRASH_RESERVES] },
            ],
        },
        outputs: [
            { title: 'Checklist print', icon: 'fa-print', text: 'The checklist on documentary and signature requirements, for budget documents.' },
            { title: 'Transactions', icon: 'fa-clock-rotate-left', text: 'Each document\'s full routing history, with the time it spent with each holder.' },
            { title: 'Dashboard reports', icon: 'fa-chart-pie', text: 'Document statistics and processing time on the Dashboard.' },
        ],
        related: [
            { key: 'offices', why: 'Sources and recipients inside the Capitol' },
            { key: 'municipalities', why: 'Sources and recipients outside it' },
            { key: 'users', why: 'Who documents are forwarded to' },
            { key: 'dashboard', why: 'Document statistics and processing time' },
        ],
        source: ['DocumentController', 'RoleService', 'Pages/Documents'],
        guide: {
            create: [
                'Click **Create Document** above the list.',
                'Choose the **Document Type**, then the source: **Internal (Offices)**, **External (Municipalities)** or **Others**, and the office or municipality.',
                'Fill in the particulars, the SB No. if any, and remarks. The tracking no. is given automatically.',
                'Annual Budget, Supplemental Budget or Budget Proposals: click **Continue to Checklisting**, tick what was submitted, then **Save & Create Document**.',
                'Any other type: click **Save**. The document is **Created** and held by you.',
            ],
            edit: [
                'Find the document: the status tabs, the type, the year, or the search.',
                'Click the blue pencil (**Edit**) on its row.',
                'Change what is needed, then click **Update** (it stays disabled until something changes).',
                'Budget documents: **View / Edit Checklist**, tick or untick, then **Save Checklist**.',
                'To move it along instead: **Forward**, **Receive** or **End Transaction** on its row.',
            ],
            print: [
                'Budget documents: click **View Checklist** (the list icon) on the row.',
                'Click **Print Checklist**, then pick the printer, or **Save as PDF**, in the print window.',
                'For the routing history, click anywhere on the document\'s row to open its **Transactions**.',
            ],
            tips: [
                'Only whoever holds a document can forward it; the recipient must **Receive** it before working on it.',
                'Changing a document\'s date needs its own permission.',
            ],
        },
    },
    {
        key: 'records',
        title: 'Records',
        icon: 'fa-archive',
        group: 'tracking',
        route: 'records.index',
        opens: 'records.view',
        summary: 'The office\'s files on record: budgets, municipal budgets, issuances and administrative papers, each with its scanned file.',
        intro: 'A record is a document kept on file with its attachment. Each record type has its own numbering. Files are stored privately: they are served only to signed-in users who may see that record, never from a public link. Administrative records are kept from anyone without their own permission.',
        facts: [
            { label: 'Record no.', value: 'Type code-YYYY-MM-NNN (PB, MB, ISO, ADM)' },
            { label: 'Types', value: 'Provincial Budget, Municipal Budget, Issuances / Circulars / Other References, Administrative' },
        ],
        flow: {
            title: 'Keeping a record',
            caption: 'The number is generated for the type chosen; Administrative records are refused to anyone without "View Administrative records", on every action.',
            steps: [
                { actor: 'Staff', tone: 'emerald', title: 'Choose the record type', points: ['The next number for that type and year is generated', 'Administrative only with its own permission'] },
                { actor: 'Staff', tone: 'sky', title: 'Fill in and attach the file', points: ['Particulars and details of the record', 'The file is stored privately, outside the public folder'] },
                { actor: 'Users with access', tone: 'amber', title: 'Find and open it', points: ['Search and filter by type and year', 'The file opens only for signed-in users allowed to see the record'] },
            ],
        },
        rules: {
            caption: 'RecordController (numbering, Administrative checks); files on the private disk.',
            boxes: [
                { title: 'Numbering', icon: 'fa-hashtag', points: ['PB: Provincial Budget, MB: Municipal Budget', 'ISO: Issuances / Circulars / Other References', 'ADM: Administrative', 'The series restarts each year; deleted numbers stay reserved'] },
                { title: 'Administrative records', icon: 'fa-user-shield', points: ['Hidden from lists, searches and files without "View Administrative records"', 'Creating, editing or deleting one needs it too'] },
                { title: 'Files', icon: 'fa-file-shield', points: ['Kept on the private disk; no public link', 'Included in the weekly backup'] },
            ],
        },
        related: [
            { key: 'dashboard', why: 'Records summary' },
            { key: 'trash', why: 'Deleted records and their files' },
        ],
        source: ['RecordController', 'Pages/Records'],
        guide: {
            create: [
                'Click **Create Record** above the list.',
                'Choose the record type: the record no. for that type and year is given automatically.',
                'Fill in the particulars and details, and attach the scanned file.',
                'Click **Create**.',
            ],
            edit: [
                'Find the record: the record type, the year, or the search.',
                'Click the blue pencil (**Edit**) on its row.',
                'Change the details or replace the file, then click **Update** (disabled until something changes).',
            ],
            print: [
                'Click **View** on the row to open the file in the browser, and print it from there.',
                'Or click **Download** to save the file and print it from your computer.',
            ],
            tips: ['Administrative records and their files open only for users allowed to see them.'],
        },
    },

    // ------------------------------------------------------------------ Personnel Forms
    {
        key: 'leaves',
        title: 'Leaves',
        icon: 'fa-calendar-alt',
        group: 'forms',
        route: 'leaves.index',
        opens: 'leaves.view',
        summary: 'Applications for leave on CS Form No. 6, with their signatories, the yearly limits and each employee\'s leave summary.',
        intro: 'One application can hold several leave types, each with its own dates, off days and half days. The form prints as CS Form No. 6 with its three signatories. Leaves are personal: without "View all leaves" a user sees only their own. PBO staff can also file from their Profile, or from pbo-registryV2.',
        facts: [
            { label: 'Control no.', value: CONTROL_NO('L') },
            { label: 'Form', value: 'CS Form No. 6 (Revised 2020)' },
            { label: 'Yearly limits', value: 'Mandatory/Forced 5, Special Privilege 3, Wellness 5 days' },
        ],
        flow: {
            title: 'Filing a leave',
            caption: 'Filed in Leaves, from the Profile, or from pbo-registryV2 (the shared filing API); the same rules apply to all three.',
            steps: [
                { actor: 'Employee / HR', tone: 'sky', title: 'Fill in the application', points: ['One or more leave types, each with inclusive dates, off days and half days', 'Days are counted on working days only'] },
                { actor: 'System', tone: 'gray', title: 'Check the yearly limits', points: ['By the year of the inclusive dates, not the filing date', 'Days already used that year are counted; a limit reached is refused'] },
                { actor: 'HR', tone: 'emerald', title: 'Set the signatories', points: ['7.A Certified by: the HRMO (PHRMDO)', '7.B Recommendation: the PBO, or the Governor for a department head', 'Approved by: PA / APA, or the Governor for a department head'] },
                { actor: 'Signatories', tone: 'amber', title: 'Print and sign CS Form No. 6', points: ['7.B: For approval, or For disapproval with the reason', 'OIC / Acting signatories chosen on the form'] },
            ],
        },
        rules: {
            caption: 'LeaveController, Leave::signatoryOfficers, Leave::daysByYear; useLeaveSignatories.ts on the page.',
            boxes: [
                { title: 'Signatories', icon: 'fa-signature', points: ['Defaults follow the applicant; any can be an OIC or Acting officer', 'Department heads: the Governor recommends and approves', '"OIC / Acting department head" box sets the Governor for both'] },
                { title: 'Yearly limits', icon: 'fa-calendar-check', points: ['Mandatory/Forced Leave 5, Special Privilege Leave 3, Wellness Leave 5 days', 'Counted by the year of the dates; a leave over New Year splits between both years'] },
                { title: 'Privacy', icon: 'fa-user-lock', points: ['Without "View all leaves" a user sees only their own', 'Profile and pbo-registryV2 show the employee\'s own only'] },
                { title: 'Changes', icon: 'fa-pen', points: ['Editing replaces the application\'s entries', 'Every change is in the Activity Log', TRASH_RESERVES] },
            ],
        },
        outputs: [
            { title: 'CS Form No. 6', icon: 'fa-print', text: 'The application with its signatories, printed or saved.' },
            { title: 'Leave summary', icon: 'fa-table', text: 'Days used per type and year, on the Dashboard\'s HR summary and the Profile.' },
        ],
        related: [
            { key: 'employees', why: 'Applicants and signatories' },
            { key: 'locator-chart', why: 'Shows the days On Leave' },
            { key: 'profile', why: 'PBO staff file their own' },
            { key: 'dashboard', why: 'HR summary' },
        ],
        source: ['LeaveController', 'Leave', 'Pages/Leaves'],
        guide: formGuide({
            create: 'Create Leave',
            noun: 'leave',
            view: 'View / Print',
            fill: [
                'Choose the employee and the date of filing.',
                'Add each leave type with its inclusive dates; mark off days and half days. More than one type can go on one application.',
                'Check the signatories under **Signatories**. For an OIC or Acting department head, tick the box and the Governor is set for 7.B and the approval.',
                'Set 7.B to **For approval**, or **For disapproval** with the reason.',
            ],
            tips: [
                'A leave type over its yearly limit is refused before saving: the limit counts by the year of the dates.',
                'PBO staff can also file their own from their Profile, or from pbo-registryV2.',
            ],
        }),
    },
    {
        key: 'travel-orders',
        title: 'Travel Orders',
        icon: 'fa-bus',
        group: 'forms',
        route: 'travel-orders.index',
        opens: 'travel_orders.view',
        summary: 'Travel orders for official travel, with the Driver\'s Trip Ticket when an RP vehicle is used.',
        intro: 'A travel order names the employees travelling, where to, when and why, and the vehicle. It is approved by an approving officer, or an acting approver typed on the form. A travel order with an RP vehicle and a driver gets a Driver\'s Trip Ticket, numbered the first time it is printed.',
        facts: [
            { label: 'Control no.', value: CONTROL_NO('TO') },
            { label: 'Trip ticket no.', value: 'YYYY-MM-NNNN, issued once per travel order' },
            { label: 'Vehicle', value: 'RP Vehicle (with plate no. and driver) or PUJ' },
        ],
        flow: {
            title: 'Issuing a travel order',
            caption: 'The travel days show on the Locator Chart as On Official Business.',
            steps: [
                { actor: 'Staff', tone: 'sky', title: 'Fill in the travel order', points: ['Employees, destination, inclusive dates and purposes', 'Vehicle: RP Vehicle with plate no. and driver, or PUJ'] },
                { actor: 'Staff', tone: 'emerald', title: 'Set the signatories', points: ['Supervisor, and the approving officer', 'Or an acting approver: name and designation typed in'] },
                { actor: 'System', tone: 'gray', title: 'Issue the trip ticket', points: ['Only with an RP vehicle and a driver', 'Numbered once; printing again keeps the number'] },
                { actor: 'Signatories', tone: 'amber', title: 'Print and sign', points: ['The travel order, and the Driver\'s Trip Ticket'] },
            ],
        },
        rules: {
            caption: 'TravelOrderController, TripTicket::issueFor.',
            boxes: [
                { title: 'Required', icon: 'fa-asterisk', points: ['At least one employee and one purpose', 'An approver, or an acting approver\'s name and designation'] },
                { title: 'Trip ticket', icon: 'fa-ticket', points: ['Refused without an RP vehicle and a driver', 'Its date is the travel order\'s date'] },
                { title: 'Changes', icon: 'fa-pen', points: ['Every change is in the Activity Log', TRASH_RESERVES] },
            ],
        },
        outputs: [
            { title: 'Travel order', icon: 'fa-print', text: 'Printed with its signatories.' },
            { title: 'Driver\'s Trip Ticket', icon: 'fa-ticket', text: 'For RP vehicle travel with a driver.' },
        ],
        related: [
            { key: 'employees', why: 'Travellers and signatories' },
            { key: 'locator-chart', why: 'On Official Business days' },
            { key: 'profile', why: 'Employees preview their own' },
        ],
        source: ['TravelOrderController', 'TripTicket', 'Pages/TravelOrders'],
        guide: formGuide({
            create: 'Create Travel Order',
            noun: 'travel order',
            fill: [
                'Add the employees travelling, the destination and the inclusive dates.',
                'Add one or more purposes.',
                'Choose the vehicle: **RP Vehicle** with its plate no. and driver, or **PUJ**.',
                'Choose the supervisor and the approving officer (**Approved By**), or tick **Acting Personnel** and type the acting name and designation.',
            ],
            printExtra: ['For the Driver\'s Trip Ticket, click **Trip Ticket** on the row instead (RP vehicle with a driver only).'],
            tips: ['The trip ticket is numbered the first time it is printed; printing it again keeps the same number.'],
        }),
    },
    {
        key: 'pass-slips',
        title: 'Pass Slips',
        icon: 'fa-file-contract',
        group: 'forms',
        route: 'pass-slips.index',
        opens: 'pass_slips.view',
        summary: 'Permission to leave the office during work hours on official business, for one or more employees.',
        intro: 'A pass slip names the employees going out, when, where and why, and when they expect to return. It is recommended by their immediate supervisors (several when the employees are under different supervisors) and approved by the Provincial Budget Officer. The PBO\'s own pass slip goes to the Provincial Governor.',
        facts: [
            { label: 'Control no.', value: CONTROL_NO('PS') },
            { label: 'Return', value: 'A time, ASAP, NWD, NOM, Memo or Time Slip' },
            { label: 'Vehicle', value: 'RP Vehicle or PUJ' },
        ],
        flow: {
            title: 'Filing a pass slip',
            caption: 'Filed in Pass Slips, or by PBO staff from their Profile or pbo-registryV2 (their own slip only; a group slip is changed in DocuTrack).',
            steps: [
                { actor: 'Employee / Staff', tone: 'sky', title: 'Fill in the pass slip', points: ['Requesting employees, dates, time out, purpose and place', 'Expected return: a time or ASAP, NWD, NOM, Memo, Time Slip'] },
                { actor: 'Immediate supervisors', tone: 'amber', title: 'Recommend approval', points: ['One supervisor, or several when the employees are under different ones', 'Each signs the slip'] },
                { actor: 'PBO', tone: 'emerald', title: 'Approve', points: [PBO_APPROVES, 'The PBO\'s own slip: the Provincial Governor'] },
                { actor: 'Staff', tone: 'gray', title: 'Print', points: ['Two copies on one landscape page'] },
            ],
        },
        rules: {
            caption: 'PassSlipController, PassSlip::syncRecommendingApprovals, SharedFilingController (Profile / pbo-registryV2).',
            boxes: [
                { title: 'Supervisors', icon: 'fa-user-check', points: ['Chosen from the office\'s staff', 'The same supervisor cannot be named twice', 'The first one is kept on the slip for the shared API'] },
                { title: 'Approver', icon: 'fa-stamp', points: [PBO_APPROVES, 'Requesting PBO: the Governor recommends'] },
                { title: 'Changes', icon: 'fa-pen', points: ['Every change is in the Activity Log, the supervisors by name', TRASH_RESERVES] },
            ],
        },
        outputs: [{ title: 'Pass slip', icon: 'fa-print', text: 'Two copies with the requesting employees, supervisors and approver.' }],
        related: [
            { key: 'employees', why: 'Requesting employees and signatories' },
            { key: 'locator-chart', why: 'On Official Business on those days' },
            { key: 'profile', why: 'PBO staff file their own' },
        ],
        source: ['PassSlipController', 'PassSlip', 'Pages/PassSlips'],
        guide: formGuide({
            create: 'Create Pass Slip',
            noun: 'pass slip',
            fill: [
                'Add the requesting employees, the date (and more inclusive dates if needed) and **Requested to Leave At**.',
                'Fill in the purpose and place, and the expected return: a time, or **ASAP**, **NWD**, **NOM** or **Memo**.',
                'Choose the vehicle, then the immediate supervisor; click **Add another supervisor** when the employees are under different ones.',
                'Check the approving officer (the PBO, or an OIC or Acting PBO).',
            ],
            tips: ['The slip prints two copies on one page.', 'The Provincial Budget Officer\'s own slip goes to the Governor automatically.'],
        }),
    },
    {
        key: 'time-slips',
        title: 'Time Slips',
        icon: 'fa-clock',
        group: 'forms',
        route: 'time-slips.index',
        opens: 'time_slips.view',
        summary: 'Corrections for a missed or wrong time in or time out on a day.',
        intro: 'A time slip states the times the employee actually came in and went out, morning and afternoon, with the reason. It is certified by the supervisor and approved by the Provincial Budget Officer.',
        facts: [
            { label: 'Control no.', value: CONTROL_NO('TS') },
            { label: 'Times', value: 'AM in / out, PM in / out: at least one' },
        ],
        flow: {
            title: 'Filing a time slip',
            caption: 'Filed in Time Slips, or by PBO staff from their Profile or pbo-registryV2.',
            steps: [
                { actor: 'Employee / Staff', tone: 'sky', title: 'Fill in the time slip', points: ['The date and the times to record', 'The reason'] },
                { actor: 'Supervisor', tone: 'amber', title: 'Certify', points: ['The employee\'s supervisor'] },
                { actor: 'PBO', tone: 'emerald', title: 'Approve', points: [PBO_APPROVES] },
            ],
        },
        rules: {
            caption: 'TimeSlipController.',
            boxes: [
                { title: 'Required', icon: 'fa-asterisk', points: ['The requesting employee, the date and the reason', 'At least one of the four times'] },
                { title: 'Changes', icon: 'fa-pen', points: ['Every change is in the Activity Log', TRASH_RESERVES] },
            ],
        },
        outputs: [{ title: 'Time slip', icon: 'fa-print', text: 'Printed with its certifier and approver.' }],
        related: [
            { key: 'employees', why: 'Requesting employee and signatories' },
            { key: 'profile', why: 'PBO staff file their own' },
            { key: 'dashboard', why: 'HR summary' },
        ],
        source: ['TimeSlipController', 'Pages/TimeSlips'],
        guide: formGuide({
            create: 'Create Time Slip',
            noun: 'time slip',
            fill: [
                'Choose the requesting employee and the date.',
                'Enter the times to record: AM in / out and PM in / out (at least one).',
                'Write the reason, then choose who certifies and the approving officer.',
            ],
        }),
    },
    {
        key: 'tardiness',
        title: 'Tardiness / Undertime',
        icon: 'fa-hourglass-half',
        group: 'forms',
        route: 'tardiness.index',
        opens: 'tardiness.view',
        summary: 'Requests to come in late (tardiness) or leave early (undertime), with the reason.',
        intro: 'A tardiness or undertime request names the employee, the day, the time and the reason, and for undertime when they will be back (or NWD). It is noted by the supervisor and approved by the Provincial Budget Officer; the PBO\'s own goes to the Provincial Governor. Undertime shows on the Locator Chart.',
        facts: [
            { label: 'Control no.', value: CONTROL_NO('TU') },
            { label: 'Types', value: 'Tardiness, Undertime' },
        ],
        flow: {
            title: 'Filing tardiness or undertime',
            caption: 'Filed in Tardiness/Undertime, or by PBO staff from their Profile or pbo-registryV2; the control no. and filing date are kept when it is changed.',
            steps: [
                { actor: 'Employee / Staff', tone: 'sky', title: 'Fill in the request', points: ['Tardiness or Undertime, the day and time', 'Return time or NWD, and the reason'] },
                { actor: 'Supervisor', tone: 'amber', title: 'Note it', points: ['The employee\'s supervisor'] },
                { actor: 'PBO', tone: 'emerald', title: 'Approve', points: [PBO_APPROVES, 'The PBO\'s own: the Provincial Governor'] },
            ],
        },
        rules: {
            caption: 'TardinessController.',
            boxes: [
                { title: 'Required', icon: 'fa-asterisk', points: ['Type, date filed, the day, the time, the employee and the reason'] },
                { title: 'Locator Chart', icon: 'fa-map-location-dot', points: ['Undertime shows with its times, before any leave or pass slip that day'] },
                { title: 'Changes', icon: 'fa-pen', points: ['Every change is in the Activity Log', TRASH_RESERVES] },
            ],
        },
        outputs: [{ title: 'Tardiness / undertime slip', icon: 'fa-print', text: 'Printed with the supervisor and approver.' }],
        related: [
            { key: 'locator-chart', why: 'Undertime on the day' },
            { key: 'profile', why: 'PBO staff file their own' },
            { key: 'dashboard', why: 'HR summary' },
        ],
        source: ['TardinessController', 'Pages/Tardiness'],
        guide: formGuide({
            create: 'Create Tardiness/Undertime',
            noun: 'tardiness / undertime',
            fill: [
                'Choose **Tardiness** or **Undertime**, the employee, the day and the time.',
                'For undertime, the return time, or **NWD** if not returning.',
                'Write the reason, then choose the supervisor and the approving officer.',
            ],
            tips: ['Undertime shows on the Locator Chart for that day.'],
        }),
    },
    {
        key: 'certificates-of-appearance',
        title: 'Certificates of Appearance',
        icon: 'fa-location-dot',
        group: 'forms',
        route: 'certificates-of-appearance.index',
        opens: 'certificate_of_appearances.view',
        summary: 'Certifies that a person from another office appeared at the Provincial Budget Office, and why.',
        intro: 'Issued to visitors on official business: their name, office, purpose and date. It is signed by the Provincial Budget Officer, or an OIC or Acting PBO.',
        facts: [
            { label: 'Control no.', value: CONTROL_NO('CA') },
            { label: 'Signed by', value: 'The PBO, OIC or Acting PBO' },
        ],
        flow: {
            title: 'Issuing a certificate',
            caption: 'The person appearing need not be an employee in DocuTrack: their name and office are typed in.',
            steps: [
                { actor: 'Staff', tone: 'sky', title: 'Fill in the certificate', points: ['Name and office of the person', 'Purpose and date, remarks'] },
                { actor: 'PBO', tone: 'emerald', title: 'Sign', points: [PBO_APPROVES] },
                { actor: 'Staff', tone: 'gray', title: 'Print and hand it over', points: ['Printed with the signatory'] },
            ],
        },
        rules: {
            caption: 'CertificateOfAppearanceController.',
            boxes: [
                { title: 'Required', icon: 'fa-asterisk', points: ['Name, office, purpose (up to 500 characters) and date'] },
                { title: 'Changes', icon: 'fa-pen', points: ['Every change is in the Activity Log', TRASH_RESERVES] },
            ],
        },
        outputs: [{ title: 'Certificate of Appearance', icon: 'fa-print', text: 'Printed with its signatory.' }],
        related: [{ key: 'employees', why: 'The signatory' }],
        source: ['CertificateOfAppearanceController', 'Pages/CertificateOfAppearance'],
        guide: formGuide({
            create: 'Create Certificate of Appearance',
            noun: 'certificate',
            view: 'Preview',
            fill: [
                'Type the name and office of the person who appeared.',
                'Fill in the purpose and the date, and remarks if any.',
                'Check the signatory (the PBO, or an OIC or Acting PBO).',
            ],
        }),
    },

    // ------------------------------------------------------------------ Monitoring
    {
        key: 'locator-chart',
        title: 'Locator Chart',
        icon: 'fa-map-location-dot',
        group: 'monitoring',
        route: 'locator-chart.index',
        opens: 'locator_chart.view',
        summary: 'Where each PBO employee is, day by day: present, on leave, on official business, with meetings or undertime.',
        intro: 'The chart is built from the other modules, not entered by hand: leaves, pass slips, travel orders, undertime and notices of meeting. One status shows per employee per day, in a fixed order. The same chart is shared with pbo-registryV2 through the Shared Locator API.',
        facts: [
            { label: 'Statuses', value: 'Off Day, Undertime, On Leave, On Official Business, Present with Meetings, Present' },
            { label: 'Entered here', value: 'Notices of meeting only (one or many employees and dates at once)' },
        ],
        flow: {
            title: 'How a day\'s status is decided',
            caption: 'The first that applies wins. A leave counts only on its working days: a day it marks as off is an Off Day if nothing else is on it.',
            perRow: 4,
            steps: [
                { actor: 'Weekend', tone: 'gray', title: 'Off Day', points: ['Saturdays and Sundays'] },
                { actor: 'Tardiness / Undertime', tone: 'rose', title: 'Undertime', points: ['With its time out and return'] },
                { actor: 'Leaves', tone: 'sky', title: 'On Leave', points: ['The leave type; half day AM or PM'] },
                { actor: 'Pass Slips', tone: 'amber', title: 'On Official Business', points: ['The purpose and place'] },
                { actor: 'Travel Orders', tone: 'violet', title: 'On Official Business', points: ['The purposes and destination'] },
                { actor: 'Notices of Meeting', tone: 'teal', title: 'Present with Meetings', points: ['Each meeting\'s time and particulars'] },
                { actor: 'Otherwise', tone: 'emerald', title: 'Present', points: ['Nothing filed for the day'] },
            ],
        },
        rules: {
            caption: 'LocatorChart service and Pages/LocatorChart/Index.vue: keep the two in step.',
            boxes: [
                { title: 'Shared with pbo-registryV2', icon: 'fa-plug', points: ['Through the Shared Locator API with its own key', 'A leave shows only its type; undertime only its times, not the reason'] },
                { title: 'Notices of meeting', icon: 'fa-users', points: ['Need "Manage notices of meeting"', 'One notice per employee per date'] },
            ],
        },
        related: [
            { key: 'leaves', why: 'On Leave' },
            { key: 'pass-slips', why: 'On Official Business' },
            { key: 'travel-orders', why: 'On Official Business' },
            { key: 'tardiness', why: 'Undertime' },
            { key: 'connections', why: 'The shared API' },
        ],
        source: ['LocatorChart', 'NoticeOfMeetingController', 'Pages/LocatorChart'],
    },
    {
        key: 'dashboard',
        title: 'Dashboard',
        icon: 'fa-tachometer-alt',
        group: 'monitoring',
        route: 'dashboard',
        summary: 'The home page: documents at a glance, processing time, records and the HR summary.',
        intro: 'Everyone lands here after signing in. The panels follow the user\'s permissions: document and user statistics, the records summary, and the HR summary of leaves and slips for those with "View the HR summary". Each user also sees their own HR summary.',
        facts: [{ label: 'Panels', value: 'Documents, processing time, user statistics, records, HR summary, my HR summary' }],
        flow: {
            title: 'Where its numbers come from',
            caption: 'Nothing is entered on the Dashboard: every panel reads the modules\' records for the year chosen.',
            steps: [
                { actor: 'Documents', tone: 'emerald', title: 'Document statistics', points: ['By status and type', 'Processing time against each type\'s limit'] },
                { actor: 'Records', tone: 'sky', title: 'Records summary', points: ['By record type'] },
                { actor: 'Personnel forms', tone: 'amber', title: 'HR summary', points: ['Leaves, pass slips, time slips and tardiness per employee', 'Needs "View the HR summary"'] },
                { actor: 'The user', tone: 'violet', title: 'My HR summary', points: ['The signed-in employee\'s own'] },
            ],
        },
        rules: {
            caption: 'Pages/Dashboard and its composables.',
            boxes: [{ title: 'What shows', icon: 'fa-eye', points: ['Each panel only with its module\'s permission', 'The HR summary of others only with "View the HR summary"'] }],
        },
        outputs: [{ title: 'Reports', icon: 'fa-file-export', text: 'Report views of the panels, for printing.' }],
        related: [
            { key: 'documents', why: 'Document statistics' },
            { key: 'records', why: 'Records summary' },
            { key: 'leaves', why: 'HR summary' },
        ],
        source: ['Pages/Dashboard'],
    },
    {
        key: 'profile',
        title: 'Profile',
        icon: 'fa-user',
        group: 'monitoring',
        route: 'profile.edit',
        summary: 'Each user\'s own page: their name, username and password, and for PBO staff, filing their own leaves and slips.',
        intro: 'PBO staff file and follow their own leaves, pass slips, time slips and tardiness here, as they can from pbo-registryV2, with the same rules as the modules. My Records lists them by year, as cards on a phone, with their prints.',
        facts: [{ label: 'Files', value: 'Leaves, pass slips, time slips, tardiness / undertime (own only)' }],
        flow: {
            title: 'Filing from the Profile',
            caption: 'The Profile and pbo-registryV2 use the same filing rules (SharedFilingController): what is refused in one is refused in both.',
            steps: [
                { actor: 'PBO staff', tone: 'sky', title: 'Choose what to file', points: ['A leave, pass slip, time slip or tardiness / undertime'] },
                { actor: 'PBO staff', tone: 'emerald', title: 'Fill in and choose signatories', points: ['Supervisor from the office\'s staff', 'OIC / Acting signatories when needed'] },
                { actor: 'System', tone: 'gray', title: 'Check and save', points: ['Leave yearly limits by the dates\' year', 'The next control number'] },
                { actor: 'PBO staff', tone: 'amber', title: 'Print and follow', points: ['My Records, by year', 'A group pass slip is changed in DocuTrack'] },
            ],
        },
        rules: {
            caption: 'ProfileController, SharedFilingController.',
            boxes: [
                { title: 'Who can file', icon: 'fa-user-check', points: ['PBO staff still with the province', 'Only their own records'] },
                { title: 'Account', icon: 'fa-key', points: ['Name and username can be changed; the password with the current one'] },
            ],
        },
        related: [
            { key: 'leaves', why: 'Own leaves' },
            { key: 'pass-slips', why: 'Own pass slips' },
            { key: 'time-slips', why: 'Own time slips' },
            { key: 'tardiness', why: 'Own tardiness / undertime' },
        ],
        source: ['ProfileController', 'SharedFilingController', 'Pages/Profile'],
    },

    // ------------------------------------------------------------------ Auxiliary
    {
        key: 'employees',
        title: 'Employees',
        icon: 'fa-users',
        group: 'auxiliary',
        route: 'employees.index',
        opens: 'employees.view',
        summary: 'The employees every form names, kept in step with HRIS.',
        intro: 'Employees come from HRIS: synced every Monday at 2:00 AM, or at once with "Sync from HRIS". A duplicate found by the sync is merged into the original, and every record pointing to it is moved over. An employee still named on a record cannot be deleted.',
        facts: [
            { label: 'Source', value: 'HRIS, every Monday 2:00 AM and on demand' },
            { label: 'Used by', value: 'Every personnel form, as requester or signatory' },
        ],
        flow: {
            title: 'Keeping employees in step',
            caption: 'The weekly sync runs from the scheduler; its last run shows on Connections.',
            steps: [
                { actor: 'Scheduler / Admin', tone: 'gray', title: 'Sync from HRIS', points: ['Every Monday 2:00 AM, or "Sync from HRIS"'] },
                { actor: 'System', tone: 'emerald', title: 'Add and update', points: ['New employees added; names, designations and offices updated'] },
                { actor: 'System', tone: 'amber', title: 'Merge duplicates', points: ['Records pointing to the duplicate move to the original'] },
                { actor: 'Forms', tone: 'sky', title: 'Use them', points: ['Requesters and signatories on every form'] },
            ],
        },
        rules: {
            caption: 'SyncHrisEmployees, EmployeeReferences.',
            boxes: [
                { title: 'Deleting', icon: 'fa-trash', points: ['Refused while any record names the employee', 'The message lists those records'] },
                { title: 'Office staff', icon: 'fa-building', points: ['Most lists show the PBO\'s own staff', 'Signatories like the Governor come from the whole list'] },
            ],
        },
        related: [
            { key: 'connections', why: 'HRIS and the sync\'s last run' },
            { key: 'offices', why: 'Each employee\'s office' },
            { key: 'users', why: 'An account is linked to an employee' },
        ],
        source: ['EmployeeController', 'SyncHrisEmployees', 'EmployeeReferences'],
    },
    {
        key: 'offices',
        title: 'Offices',
        icon: 'fa-building',
        group: 'auxiliary',
        route: 'offices.index',
        opens: 'offices.view',
        summary: 'The Capitol\'s offices: document sources and recipients, and employees\' offices.',
        intro: 'Offices are what a document comes from (Internal) or is forwarded to, and where employees belong.',
        facts: [{ label: 'Used by', value: 'Documents, Employees' }],
        flow: {
            title: 'Using an office',
            caption: 'An office is a reference list entry; changing it changes how it reads everywhere.',
            steps: [
                { actor: 'Admin', tone: 'violet', title: 'Add or edit the office', points: ['Name and abbreviation'] },
                { actor: 'Documents', tone: 'emerald', title: 'Source or recipient', points: ['Internal documents come from an office', 'Documents can be forwarded to an office'] },
            ],
        },
        rules: { caption: 'OfficeController.', boxes: [{ title: 'Changes', icon: 'fa-pen', points: ['Every change is in the Activity Log', 'Deleted offices go to the Trash'] }] },
        related: [{ key: 'documents', why: 'Sources and recipients' }, { key: 'employees', why: 'Employees\' offices' }],
        source: ['OfficeController'],
    },
    {
        key: 'municipalities',
        title: 'Municipalities',
        icon: 'fa-city',
        group: 'auxiliary',
        route: 'municipalities.index',
        opens: 'municipalities.view',
        summary: 'Benguet\'s municipalities: sources and recipients of external documents.',
        intro: 'Municipalities are what an external document comes from, or is forwarded to.',
        facts: [{ label: 'Used by', value: 'Documents' }],
        flow: {
            title: 'Using a municipality',
            caption: 'A municipality is a reference list entry.',
            steps: [
                { actor: 'Admin', tone: 'violet', title: 'Add or edit the municipality', points: ['Name, code and city class'] },
                { actor: 'Documents', tone: 'emerald', title: 'Source or recipient', points: ['External documents come from a municipality', 'Documents can be forwarded to one'] },
            ],
        },
        rules: { caption: 'MunicipalityController.', boxes: [{ title: 'Changes', icon: 'fa-pen', points: ['Every change is in the Activity Log', 'Deleted municipalities go to the Trash'] }] },
        related: [{ key: 'documents', why: 'Sources and recipients' }],
        source: ['MunicipalityController'],
    },
    {
        key: 'users',
        title: 'Users',
        icon: 'fa-user-shield',
        group: 'auxiliary',
        route: 'users.index',
        opens: 'users.manage',
        summary: 'Who can sign in: their username, role and linked employee.',
        intro: 'Each user has a username, a password and one role, which decides what they can open and do. A user is linked to an employee, which makes them PBO staff for filing from the Profile. Accounts and password resets are done here by the System Administrator.',
        facts: [{ label: 'Sign in with', value: 'Username and password' }],
        flow: {
            title: 'Giving someone access',
            caption: 'What a user can do comes only from their role (Roles & Permissions).',
            steps: [
                { actor: 'Admin', tone: 'violet', title: 'Create the account', points: ['Name, username, password', 'Link the employee'] },
                { actor: 'Admin', tone: 'emerald', title: 'Choose the role', points: ['Its permissions apply at once'] },
                { actor: 'User', tone: 'sky', title: 'Sign in', points: ['Can change their name, username and password on the Profile'] },
            ],
        },
        rules: { caption: 'UserController.', boxes: [{ title: 'Changes', icon: 'fa-pen', points: ['Every change is in the Activity Log, without passwords', 'Deleted users go to the Trash'] }] },
        related: [{ key: 'roles-permissions', why: 'The user\'s role' }, { key: 'employees', why: 'The linked employee' }],
        source: ['UserController'],
    },
    {
        key: 'roles-permissions',
        title: 'Roles & Permissions',
        icon: 'fa-user-lock',
        group: 'auxiliary',
        route: 'roles-permissions.index',
        opens: 'roles.manage',
        summary: 'The roles and what each one can open and do, permission by permission.',
        intro: 'Every page and action checks a permission; a role is a set of ticked permissions. The Developer role always has every permission. Changes apply at once, to every user with the role. The Roles & Permissions figure on each Feature Map page reads these same ticks.',
        facts: [{ label: 'Roles', value: 'Developer, Administrator, Receiving, Reviewer, Supervisor, Administrative and any added' }],
        flow: {
            title: 'Changing what a role can do',
            caption: 'The side menu hides what a role cannot open; the server refuses it too.',
            steps: [
                { actor: 'Admin', tone: 'violet', title: 'Tick the permissions', points: ['Grouped by module'] },
                { actor: 'System', tone: 'gray', title: 'Apply at once', points: ['The cached permissions are refreshed'] },
                { actor: 'Users', tone: 'sky', title: 'See the change', points: ['Menus and buttons follow their role'] },
            ],
        },
        rules: { caption: 'RoleController, RoleService, EnsurePermission.', boxes: [{ title: 'Developer', icon: 'fa-code', points: ['A system role: always has every permission, whatever is ticked'] }] },
        related: [{ key: 'users', why: 'Who has each role' }],
        source: ['RoleController', 'RoleService'],
    },

    // ------------------------------------------------------------------ System
    {
        key: 'activity-logs',
        title: 'Activity Logs',
        icon: 'fa-history',
        group: 'system',
        route: 'activity-logs.index',
        opens: 'activity_logs.view',
        summary: 'Who did what and when: every record created, changed, deleted or restored.',
        intro: 'Each module logs its own changes with the values before and after. Timestamps, passwords and other hidden values are left out.',
        facts: [{ label: 'Actions', value: 'Created, updated, deleted, restored, permanently deleted' }],
        flow: {
            title: 'What gets logged',
            caption: 'Logged by the models themselves (LogsActivity), so nothing is missed by a page.',
            steps: [
                { actor: 'Any user', tone: 'sky', title: 'Changes a record', points: ['In any module, the Profile or pbo-registryV2'] },
                { actor: 'System', tone: 'gray', title: 'Logs it', points: ['Who, when, the module and record', 'Values before and after'] },
                { actor: 'Admin', tone: 'violet', title: 'Reviews it', points: ['Filter and open the details'] },
            ],
        },
        rules: { caption: 'LogsActivity, ActivityLogService.', boxes: [{ title: 'Left out', icon: 'fa-eye-slash', points: ['Timestamps, passwords and hidden values'] }] },
        related: [{ key: 'trash', why: 'Restores and permanent deletes are logged' }],
        source: ['LogsActivity', 'ActivityLogService'],
    },
    {
        key: 'trash',
        title: 'Trash',
        icon: 'fa-trash-alt',
        group: 'system',
        route: 'trash.index',
        opens: 'trash.manage',
        summary: 'Deleted records, to restore or delete for good.',
        intro: 'Deleting a record moves it to the Trash. From here it can be restored, or deleted permanently; that warns first of what the database would remove with it. Control numbers of trashed records stay reserved so they are never reused.',
        facts: [{ label: 'Holds', value: 'Documents, records, leaves, travel orders, pass slips, time slips, tardiness, certificates, notices, users, employees, offices, municipalities' }],
        flow: {
            title: 'Restoring or deleting for good',
            caption: 'Both are in the Activity Log.',
            steps: [
                { actor: 'Any module', tone: 'sky', title: 'Delete', points: ['The record moves to the Trash'] },
                { actor: 'Admin', tone: 'emerald', title: 'Restore', points: ['Back as it was'] },
                { actor: 'Admin', tone: 'rose', title: 'Delete permanently', points: ['Warns of records removed with it', 'An employee still used is refused'] },
            ],
        },
        rules: { caption: 'TrashController.', boxes: [{ title: 'Numbers', icon: 'fa-hashtag', points: ['Trashed control numbers stay reserved until permanently deleted'] }] },
        related: [{ key: 'activity-logs', why: 'Logged' }],
        source: ['TrashController'],
    },
    {
        key: 'connections',
        title: 'Connections',
        icon: 'fa-plug',
        group: 'system',
        route: 'connections.index',
        opens: 'connections.view',
        summary: 'The systems DocuTrack connects to and this server\'s health, checked live.',
        intro: 'Tests HRIS and the shared APIs used by pbo-registryV2, shows whether the scheduler runs, the last weekly backup and HRIS sync, and the server\'s setup. Keys are never shown.',
        facts: [
            { label: 'Scheduled', value: 'Backup Mondays 1:00 AM; HRIS sync Mondays 2:00 AM; heartbeat every minute' },
            { label: 'Shared APIs', value: 'Filing, leaves and locator, for pbo-registryV2' },
        ],
        flow: {
            title: 'What runs on its own',
            caption: 'The scheduler needs `php artisan schedule:run` every minute on the server.',
            steps: [
                { actor: 'Scheduler', tone: 'gray', title: 'Heartbeat', points: ['Every minute, so Connections can tell it runs'] },
                { actor: 'Scheduler', tone: 'emerald', title: 'Weekly backup', points: ['Mondays 1:00 AM: database and private files'] },
                { actor: 'Scheduler', tone: 'sky', title: 'HRIS sync', points: ['Mondays 2:00 AM: employees'] },
                { actor: 'pbo-registryV2', tone: 'amber', title: 'Shared APIs', points: ['Filing, leaves and the locator chart, each with its own key'] },
            ],
        },
        rules: { caption: 'ConnectionController, ServerChecks.', boxes: [{ title: 'Keys', icon: 'fa-key', points: ['API and HRIS keys are never shown or logged'] }] },
        related: [{ key: 'employees', why: 'HRIS sync' }, { key: 'locator-chart', why: 'Shared Locator API' }, { key: 'profile', why: 'Shared filing API' }],
        source: ['ConnectionController', 'routes/console.php'],
    },
    {
        key: 'search',
        title: 'Search',
        icon: 'fa-magnifying-glass',
        group: 'system',
        summary: 'The search in the top bar: control numbers, employees, places and particulars across the modules.',
        intro: 'Press / or Ctrl K anywhere. Results are grouped by module, and a group shows only when the user may view that module; opening a result opens its module on that record.',
        facts: [{ label: 'Shortcut', value: '/ or Ctrl K' }],
        flow: {
            title: 'Finding a record',
            caption: 'GlobalSearch checks each module\'s View permission before searching it.',
            steps: [
                { actor: 'User', tone: 'sky', title: 'Type in the search', points: ['A control no., a name, a place or particulars'] },
                { actor: 'System', tone: 'gray', title: 'Search the modules', points: ['Only those the user may view'] },
                { actor: 'User', tone: 'emerald', title: 'Open a result', points: ['The module opens on that record and year'] },
            ],
        },
        rules: { caption: 'SearchController, GlobalSearch.', boxes: [{ title: 'Privacy', icon: 'fa-user-lock', points: ['Leaves follow "View all leaves"; Administrative records their own permission'] }] },
        related: [{ key: 'documents', why: 'Searched' }, { key: 'leaves', why: 'Searched' }],
        source: ['GlobalSearch'],
    },
];

export const moduleByKey = (key: string): ModuleSpec | undefined => MODULES.find((m) => m.key === key);

/** Overview Fig. 1: the general process, from receiving to reporting */
export const GENERAL_FLOW: FlowStep[] = [
    { actor: 'Receiving', tone: 'emerald', title: 'Documents come in', points: ['Created with a tracking no., type and source', 'Budget documents get their checklist'] },
    { actor: 'Staff', tone: 'sky', title: 'Routed desk to desk', points: ['Forwarded, received, worked on', 'Each step timed against the type\'s limit'] },
    { actor: 'Supervisor / Receiving', tone: 'violet', title: 'Transaction ends', points: ['Or filed as a record with its file'] },
    { actor: 'Employees (HRIS)', tone: 'gray', title: 'Staff kept in step', points: ['Synced from HRIS every Monday'] },
    { actor: 'Staff / HR', tone: 'amber', title: 'Personnel forms filed', points: ['Leaves, travel orders, pass slips, time slips, tardiness', 'In DocuTrack, the Profile or pbo-registryV2'] },
    { actor: 'Signatories', tone: 'rose', title: 'Printed and signed', points: ['Supervisors, the PBO (OIC / Acting), the Governor where the form says'] },
    { actor: 'System', tone: 'teal', title: 'Located and summarised', points: ['Locator Chart day by day', 'Dashboard and HR summary'] },
    { actor: 'System', tone: 'indigo', title: 'Kept accountable', points: ['Activity Log, Trash, weekly backup'] },
];

/** Overview Fig. 3: how the modules feed one another */
export const CONNECTIONS: Array<{ from: string; to: string; how: string }> = [
    { from: 'Employees (from HRIS)', to: 'Every personnel form', how: 'Requesting employees and signatories are picked from the employee list' },
    { from: 'Offices, Municipalities', to: 'Documents', how: 'A document\'s source, and where it is forwarded' },
    { from: 'Leaves, Pass Slips, Travel Orders, Undertime, Notices of Meeting', to: 'Locator Chart', how: 'Each day\'s status per employee, in a fixed order' },
    { from: 'Leaves, Pass Slips, Time Slips, Tardiness', to: 'Dashboard (HR summary)', how: 'Counts per employee and year' },
    { from: 'Documents, Records', to: 'Dashboard', how: 'Statistics, processing time and the records summary' },
    { from: 'Travel Orders', to: 'Driver\'s Trip Ticket', how: 'Issued once for an RP vehicle with a driver' },
    { from: 'Profile, pbo-registryV2', to: 'Leaves, Pass Slips, Time Slips, Tardiness', how: 'PBO staff file their own through the shared filing rules' },
    { from: 'Locator Chart', to: 'pbo-registryV2', how: 'Shared Locator API, with its own key' },
    { from: 'Users', to: 'Roles & Permissions', how: 'A user\'s one role decides every page and action' },
    { from: 'Every module', to: 'Activity Logs, Trash', how: 'Changes are logged; deletions go to the Trash' },
];
