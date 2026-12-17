// Every page's (?) how-to guide, in one place (as on pbo-registryV2); <GuideButton page="…"> shows it.
// The page keys are the Feature Map's module keys. A section shows to users holding any of its `perms` (or to everyone
// without them) and hides from users holding any of its `unless`; when none is left, the guide's `viewOnly` section
// (or a plain one) shows instead. Permissions only, never role names. Steps write the on-screen labels as **Label**.
// The personnel forms and Document Tracking reuse the Create / Edit / Print steps of their Feature Map (featureMapSpecs.ts).
import { moduleByKey } from '@/Pages/FeatureMap/featureMapSpecs';

export type GuideTone = 'emerald' | 'blue' | 'violet' | 'amber' | 'cyan' | 'rose';

export interface GuideSection {
    title: string;
    icon: string;
    tone: GuideTone;
    perms?: string[];
    unless?: string[];
    steps: string[];
    note?: string;
}

export interface PageGuideSpec {
    title: string;
    sections: GuideSection[];
    viewOnly?: GuideSection;
    note?: string;
}

const VIEW_ONLY = (what: string): GuideSection => ({
    title: 'View only',
    icon: 'fas fa-eye',
    tone: 'blue',
    steps: [`Use the search, the year and the filters to find ${what}.`, 'You can read and print; ask the administrator if you need to encode.'],
});

const DELETE = (perm: string, noun: string): GuideSection => ({
    title: 'Delete',
    icon: 'fas fa-trash',
    tone: 'rose',
    perms: [perm],
    steps: [
        `Click the red trash (**Delete**) on the ${noun}'s row and confirm.`,
        'It goes to the **Trash**, where it can be restored; its number stays reserved until it is deleted permanently.',
    ],
});

// A Document Tracking or personnel-form page: its Feature Map's Create / Edit / Print steps, each shown to those allowed
const FORM = (key: string, perm: string, noun: string, extra: GuideSection[] = []): PageGuideSpec => {
    const spec = moduleByKey(key)!;
    const guide = spec.guide!;
    return {
        title: `How to use ${spec.title}`,
        sections: [
            { title: `Create ${noun}`, icon: 'fas fa-plus', tone: 'emerald', perms: [`${perm}.create`], steps: guide.create },
            ...extra,
            { title: 'Edit', icon: 'fas fa-pen', tone: 'blue', perms: [`${perm}.edit`], steps: guide.edit },
            { title: 'Print', icon: 'fas fa-print', tone: 'violet', perms: [`${perm}.view`], steps: guide.print },
            DELETE(`${perm}.delete`, noun.replace(/^an? /, '')),
        ],
        viewOnly: VIEW_ONLY(noun),
        note: guide.tips?.[0]?.replace(/\*\*/g, ''),
    };
};

// An auxiliary list: the same create / edit / delete moves, with what the list feeds
const AUX = (perm: string, noun: string, button: string, fields: string, usedBy: string, extra: string[] = []): PageGuideSpec => ({
    title: `How to keep the ${noun} list`,
    sections: [
        {
            title: `Add ${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun.replace(/ies$/, 'y').replace(/s$/, '').toLowerCase()}`,
            icon: 'fas fa-plus',
            tone: 'emerald',
            perms: [`${perm}.create`],
            steps: [`Click **${button}** above the list.`, `Fill in ${fields}, then click **Save**.`, ...extra],
        },
        {
            title: 'Edit',
            icon: 'fas fa-pen',
            tone: 'blue',
            perms: [`${perm}.edit`],
            steps: ['Find it with the search, then click the blue pencil (**Edit**) on its row.', 'Change what is needed and click **Update**. A rename carries over to the records that use it.'],
        },
        DELETE(`${perm}.delete`, noun.replace(/ies$/, 'y').replace(/s$/, '').toLowerCase()),
        { title: 'Where it is used', icon: 'fas fa-link', tone: 'cyan', perms: [`${perm}.view`], steps: [usedBy] },
    ],
    viewOnly: VIEW_ONLY(`an entry`),
});

export const GUIDES: Record<string, PageGuideSpec> = {
    // ------------------------------------------------------------------ Document Tracking
    documents: FORM('documents', 'documents', 'a document', [
        {
            title: 'Route it',
            icon: 'fas fa-route',
            tone: 'amber',
            perms: ['documents.forward', 'documents.receive', 'documents.finalize', 'documents.finalize_budget_proposals'],
            steps: [
                'Click **Forward** on the document\'s row and choose who it goes to: a person, an office or a municipality.',
                'Whoever it is forwarded to clicks **Receive** when it reaches them; it is then Pending with them.',
                'When the work is done, forward it on, or click **End Transaction** to close it.',
                'Click the row itself to see its **Transactions**: who had it, when, and how long it stayed.',
            ],
            note: 'A Budget Proposal can also be ended by whoever created it, even before it is forwarded.',
        },
    ]),
    records: FORM('records', 'records', 'a record'),

    // ------------------------------------------------------------------ Personnel Forms
    leaves: FORM('leaves', 'leaves', 'a leave'),
    'travel-orders': FORM('travel-orders', 'travel_orders', 'a travel order'),
    'pass-slips': FORM('pass-slips', 'pass_slips', 'a pass slip'),
    'time-slips': FORM('time-slips', 'time_slips', 'a time slip'),
    tardiness: FORM('tardiness', 'tardiness', 'a tardiness / undertime'),
    'certificates-of-appearance': FORM('certificates-of-appearance', 'certificate_of_appearances', 'a certificate'),

    // ------------------------------------------------------------------ Monitoring
    'locator-chart': {
        title: 'How to read the Locator Chart',
        sections: [
            {
                title: 'Where everyone is',
                icon: 'fas fa-map-location-dot',
                tone: 'blue',
                perms: ['locator_chart.view'],
                steps: [
                    '**Daily** groups the PBO staff by status for the date picked: Present, Present with Meetings, On Official Business, On Leave, Undertime, Off Day.',
                    '**Monthly** shows one row per person and one column per day.',
                    'Pick another **Date** (or **Month**) to look back or ahead; **Reset to Today** comes back.',
                ],
                note: 'The statuses come from the leaves, pass slips, travel orders and tardiness / undertime: fix them there, not here.',
            },
            {
                title: 'Add meetings',
                icon: 'fas fa-users',
                tone: 'emerald',
                perms: ['notice_of_meetings.manage'],
                steps: [
                    'Click **Bulk Create** above the chart.',
                    'Choose the employees (or **Select all**), add the dates, and fill in the **Time** and **Particulars**.',
                    'Click **Create All**: those employees show as Present with Meetings on those dates. Use **Edit** or **Delete** on a meeting to change it.',
                ],
            },
            {
                title: 'On the office screen',
                icon: 'fas fa-display',
                tone: 'violet',
                perms: ['locator_chart.view'],
                steps: [
                    '**Full Screen** for a wall display; the auto-refresh button pauses or resumes the updates.',
                    '**Print** prints the day\'s chart.',
                ],
            },
        ],
    },
    dashboard: {
        title: 'How to read the Dashboard',
        sections: [
            {
                title: 'Documents at a glance',
                icon: 'fas fa-chart-pie',
                tone: 'emerald',
                perms: ['documents.view'],
                steps: [
                    'Choose the **year**, **semester** and **document type** in the Document Tracking Summary; the statistics panels follow them.',
                    'See the documents by status and how long they take against each type\'s limit.',
                    'Click **Documents Summary Report**, choose the period, and click **Generate** to print it.',
                ],
            },
            {
                title: 'HR summary',
                icon: 'fas fa-users',
                tone: 'blue',
                perms: ['hr_summary.view'],
                steps: ['The leaves, travel orders, pass slips and tardiness / undertime of each employee for the year chosen.', 'Click a form type (Leaves, Travel Orders, Pass Slips…) to open its list.'],
            },
            {
                title: 'My Summary',
                icon: 'fas fa-user',
                tone: 'violet',
                steps: ['Your own leaves (with the yearly limits), travel orders, pass slips and tardiness / undertime for the year.'],
                note: 'Nothing is entered on the Dashboard: every number is read from the modules.',
            },
        ],
    },
    profile: {
        title: 'How to use your Profile',
        sections: [
            {
                title: 'Your account',
                icon: 'fas fa-user-pen',
                tone: 'blue',
                steps: [
                    'Under **Profile Information**, change your name or username and click **Save**.',
                    'Under **Update Password**, type your current password, then the new one twice, and click **Save**.',
                ],
            },
            {
                title: 'File your own forms',
                icon: 'fas fa-folder-open',
                tone: 'emerald',
                steps: [
                    'Under **My Leaves and Filings**, choose the tab: Leaves, Pass Slips, Time Slips or Tardiness/Undertime.',
                    'Click **File Leave** (or the tab\'s form), fill it in with your signatories, and click **File**.',
                    'To change one, click its pencil (**Edit**), then **Update**; click **View/Print** to print it.',
                ],
                note: 'For PBO staff only, and only your own records. A pass slip naming other employees too is changed on the Pass Slips page.',
            },
        ],
    },

    // ------------------------------------------------------------------ Auxiliary
    employees: AUX('employees', 'Employees', 'Create Employee',
        'the **Employee ID**, **Name**, **Office**, **Position Title** and **Status**, or use **Fill from HRIS** to search the person',
        'The employee on every personnel form, the signatories, and the Locator Chart are picked from here.',
        ['**Sync from HRIS** brings the whole list up to date: it adds new HRIS employees and updates the existing ones.']),
    offices: AUX('offices', 'Offices', 'Create Office',
        'the **Office Name**, **Abbreviation**, **Fund**, **Branch**, **FPP Code** and **Responsibility Code**',
        'Documents are forwarded to an office; users and employees belong to one.'),
    municipalities: AUX('municipalities', 'Municipalities', 'Create Municipality',
        'the **Municipality Name**, **Code**, **Municipality Class**, **Municipal Budget Officer** and **Representative**',
        'Documents are forwarded to a municipality, and its budget officer is named on them.'),
    users: {
        title: 'How to manage users',
        sections: [
            {
                title: 'Add a user',
                icon: 'fas fa-user-plus',
                tone: 'emerald',
                perms: ['users.manage'],
                steps: ['Click **Create User**.', 'Fill in the **Name**, **Username**, **Password**, **Office** and **Role**, and link the **Employee** if they have one.', 'Click **Save**. They sign in with that username and password.'],
            },
            {
                title: 'Edit or reset',
                icon: 'fas fa-pen',
                tone: 'blue',
                perms: ['users.manage'],
                steps: ['Click the blue pencil (**Edit**) on the user\'s row.', 'Change the details and click **Update**, or use **Reset Password** to give a new one.'],
            },
            DELETE('users.manage', 'user'),
        ],
        note: 'What a user can open and do comes from their role: see Roles & Permissions.',
    },
    'roles-permissions': {
        title: 'How to manage roles',
        sections: [
            {
                title: 'Create a role',
                icon: 'fas fa-plus',
                tone: 'emerald',
                perms: ['roles.manage'],
                steps: ['Click **Create Role**.', 'Type the **Role Name** and a **Description**, and tick its **Permissions** (use the filter to find one).', 'Click **Create**, then give the role to users on the Users page.'],
            },
            {
                title: 'Change a role',
                icon: 'fas fa-pen',
                tone: 'blue',
                perms: ['roles.manage'],
                steps: ['Click **Edit** on the role, tick or untick permissions, and click **Update**.', 'Its users get the change on their next page.', 'Click **View** to read a role without changing it.'],
                note: 'System roles cannot be changed or deleted.',
            },
            DELETE('roles.manage', 'role'),
        ],
    },

    // ------------------------------------------------------------------ System
    'feature-map': {
        title: 'How to use the Feature Map',
        sections: [
            {
                title: 'Find a module',
                icon: 'fas fa-diagram-project',
                tone: 'emerald',
                perms: ['feature_map.view'],
                steps: [
                    '**Overview** shows the general process, the modules by group, and how they feed one another.',
                    'Under **Feature Map pages**, click a module in its group to open its own map. Only the modules you can open are listed.',
                    'From any module page, the **(i)** button beside its title opens that module\'s Feature Map.',
                ],
            },
            {
                title: 'Read a module\'s map',
                icon: 'fas fa-book-open',
                tone: 'blue',
                perms: ['feature_map.view'],
                steps: [
                    'The figures run in order: **How To** (create, edit and print), the process flow, the statuses, the rules, and who can do what.',
                    '**Prints & Connected Modules** lists what it prints and the modules it reads from or feeds; click one to open its map.',
                    'The **Open** button with the module\'s name, at the top, takes you to the module itself.',
                ],
            },
            {
                title: 'Print a figure',
                icon: 'fas fa-print',
                tone: 'violet',
                perms: ['feature_map.view'],
                steps: ['Click **Print figure** on the figure\'s card: it prints that figure alone, in light colours.', 'Pick the printer, or **Save as PDF**, in the print window.'],
            },
        ],
        note: 'The figures are read from the system itself (record counts and role permissions are live), so they stay current.',
    },
    'activity-logs': {
        title: 'How to read the Activity Logs',
        sections: [
            {
                title: 'Find an action',
                icon: 'fas fa-magnifying-glass',
                tone: 'blue',
                perms: ['activity_logs.view'],
                steps: [
                    'Narrow the list with **All modules**, **All actions** and **All users**, or search the description, record or user.',
                    'Click **View Details** on a row to see each changed **Field** with its **Old Value** and **New Value**.',
                    '**Clear filters** shows everything again; **Refresh** loads the newest.',
                ],
                note: 'Every create, update, delete and restore is logged with who did it and when; the log cannot be edited.',
            },
        ],
    },
    trash: {
        title: 'How to use the Trash',
        sections: [
            {
                title: 'Restore',
                icon: 'fas fa-trash-arrow-up',
                tone: 'emerald',
                perms: ['trash.manage'],
                steps: ['Find the record with the module filter or the search.', 'Click **Restore** on its row, or tick several and click **Restore Selected**.', 'It goes back to its module with its number.'],
            },
            {
                title: 'Delete permanently',
                icon: 'fas fa-trash',
                tone: 'rose',
                perms: ['trash.manage'],
                steps: ['Click **Delete Permanently** on its row, or tick several and use **Delete Permanently** above.', 'The window warns of what goes with it. This cannot be undone, and frees its number.'],
            },
        ],
    },
    connections: {
        title: 'How to check the connections',
        sections: [
            {
                title: 'Check',
                icon: 'fas fa-plug',
                tone: 'blue',
                perms: ['connections.view'],
                steps: [
                    '**Outside systems** lists the systems DocuTrack connects to (HRIS) and the APIs pbo-registryV2 reads, each tested from this server.',
                    '**This server** shows its own setup.',
                    'Click **Check again** after a fix to test them now.',
                ],
                note: 'Keys are never shown. A failing check names its settings so the administrator can fix them.',
            },
        ],
    },
};

/** The guide for a page with only the sections this user may act on; null for an unknown page */
export function guideFor(page: string, can: (permission: string) => boolean): PageGuideSpec | null {
    const guide = GUIDES[page];
    if (!guide) return null;
    const any = (keys?: string[]) => !!keys?.some((k) => can(k));
    const sections = guide.sections.filter((s) => (!s.perms || any(s.perms)) && !(s.unless && any(s.unless)));
    return { ...guide, sections: sections.length ? sections : [guide.viewOnly ?? VIEW_ONLY('a record')] };
}
