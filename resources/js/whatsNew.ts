/**
 * "What's new": the notes shown once after each update (WhatsNew.vue), newest first. Add a release at the top with a
 * new id (its date, YYYY-MM-DD, plus a letter for a second one that day); every user sees it once on their next page.
 * A note: area (a key of AREAS, the sidebar's sections), icon, text (**bold** allowed), permission? (one key, or a list:
 * any of them), guide? (a Feature Map module whose page explains the change; shown only to those who can open it).
 */
export interface ReleaseNote {
    area?: AreaKey;
    text: string;
    icon: string;
    guide?: string;
    /** Only for users with this permission (or any of these) */
    permission?: string | string[];
}

export interface Release {
    id: string;
    title: string;
    notes: ReleaseNote[];
}

/** The headings the notes are grouped under (as in the sidebar), in this order */
export const AREAS = {
    general: { label: 'General', icon: 'fa-star', look: 'bg-amber-50 text-amber-800 border-amber-500 dark:bg-amber-900/30 dark:text-amber-200 dark:border-amber-400' },
    docutrack: { label: 'DocuTrack', icon: 'fa-file-signature', look: 'bg-emerald-50 text-emerald-800 border-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-200 dark:border-emerald-400' },
    admin: { label: 'Admin', icon: 'fa-briefcase', look: 'bg-blue-50 text-blue-800 border-blue-600 dark:bg-blue-900/30 dark:text-blue-200 dark:border-blue-400' },
    auxiliary: { label: 'Auxiliary', icon: 'fa-database', look: 'bg-teal-50 text-teal-800 border-teal-600 dark:bg-teal-900/30 dark:text-teal-200 dark:border-teal-400' },
    system: { label: 'System', icon: 'fa-gears', look: 'bg-violet-50 text-violet-800 border-violet-600 dark:bg-violet-900/30 dark:text-violet-200 dark:border-violet-400' },
} as const;
export type AreaKey = keyof typeof AREAS;

const PERSONNEL_FORMS = ['leaves.view', 'travel_orders.view', 'pass_slips.view', 'time_slips.view', 'tardiness.view', 'certificate_of_appearances.view'];

export const RELEASES: Release[] = [
    {
        id: '2026-12-23',
        title: 'Maligayang Pasko at Manigong Bagong Taon!',
        notes: [
            { area: 'general', icon: 'fa-star', text: 'A **holiday season look** until January 6: Christmas and New Year lights across the top bar, a holiday season scene in each page header, a countdown to Christmas and the New Year, light snowfall behind the pages, a greeting on the sign-in page and in the footer, and a few light messages along the way. Records, warnings and printouts are unchanged. If you prefer the usual look, turn it off under **Profile → Holiday Season look**.' },
        ],
    },
    {
        id: '2026-12-21',
        title: 'Favorites, Ctrl+S and Stay signed in',
        notes: [
            { area: 'general', icon: 'fa-star', text: '**Favorites** (the star, top right): **Add this page** (with its search), or click the star beside a search result. Rename or remove them there.' },
            { area: 'general', icon: 'fa-keyboard', text: '**Ctrl+S** (or **Ctrl+Enter**) saves the open form, and **N** opens a page\'s Create form. Press **?** for all the shortcuts.' },
            { area: 'general', icon: 'fa-hourglass-half', text: 'Two minutes before you would be signed out for no activity, a warning counts down: click **Stay signed in** to keep working.' },
        ],
    },
    {
        id: '2026-12-18',
        title: 'Notifications, Excel export, shortcuts and more',
        notes: [
            { area: 'general', icon: 'fa-bell', text: '**Notifications** (the bell, top right): a form filed for you, and a document you created that was ended.' },
            { area: 'general', icon: 'fa-keyboard', text: '**Keyboard shortcuts**: **N** opens a page\'s Create form, **G** then a letter goes to a module, and **?** lists them all (also under your name, top right).' },
            { area: 'general', icon: 'fa-floppy-disk', text: 'Create forms keep a **draft**: if the window closes or the connection drops, **Restore** it the next time.' },
            { area: 'general', icon: 'fa-sliders', text: 'Each list now **remembers** your page size, year, sorting and filters.' },
            { area: 'general', icon: 'fa-circle-question', text: 'Every page has a **(?)** guide and an **(i)** link to its Feature Map.', permission: 'feature_map.view' },
            { area: 'docutrack', icon: 'fa-inbox', text: 'The bell also lists the documents **waiting on you** (to receive, pending or to forward), most urgent first, with how long each has waited and the time left; overdue ones turn it red.', permission: 'documents.view', guide: 'documents' },
            { area: 'docutrack', icon: 'fa-file-excel', text: 'Documents: **Export** the list, with its current filters, as an Excel file.', permission: 'documents.view' },
            { area: 'admin', icon: 'fa-file-excel', text: 'Leaves, Travel Orders, Pass Slips, Time Slips, Tardiness and Certificates of Appearance: **Export** the list, with its current filters, as an Excel file.', permission: PERSONNEL_FORMS },
            { area: 'system', icon: 'fa-list-check', text: 'Activity Logs: an **IP Address** column, **50** entries a page by default, and **Export** of the entries the filters show.', permission: 'activity_logs.view' },
            { area: 'system', icon: 'fa-sitemap', text: 'Feature Map: the modules are grouped in cards by section.', permission: 'feature_map.view' },
        ],
    },
];

/** The newest update (by date, wherever it sits in the list) */
export const LATEST = RELEASES.reduce((latest, r) => (r.id > latest ? r.id : latest), '');

/** A note's permission: none (everyone), one key, or a list (any of them) */
export const allowed = (note: ReleaseNote, can: (permission: string) => boolean) =>
    !note.permission || [note.permission].flat().some((p) => can(p));

/** A release's notes this user can use, grouped by area in AREAS order */
export function groupedNotes(release: Release | undefined, can: (permission: string) => boolean) {
    const notes = (release?.notes ?? []).filter((n) => allowed(n, can));
    return (Object.keys(AREAS) as AreaKey[])
        .map((key) => ({ key, ...AREAS[key], notes: notes.filter((n) => (n.area ?? 'general') === key) }))
        .filter((g) => g.notes.length);
}
