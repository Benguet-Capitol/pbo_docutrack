// Holiday Season look (Christmas + New Year, App\Support\Season; as on pbo-registryV2): the lines shown under saved toasts, in empty
// lists, after hours, on the sign-in page and on signing out. Edit the wording here.
import { usePage } from '@inertiajs/vue3';
import { computed, ref } from 'vue';

export const LINES = {
    // Under a Success / Updated toast: the module's own lines (savedKind: by the page, else by the message) mixed with the
    // general ones, never the same line twice in a row.
    savedDocument: [
        'Document saved. Its next stop: your Noche Buena table.',
        'Logged in DocuTrack. Unlike Christmas traffic, this one moves.',
        'Document recorded. May your gifts arrive as tracked as this.',
        'Saved. Received, forwarded, released; next, you, at 5:00 PM.',
        'Document in. The only thing still pending: your Christmas shopping.',
        'Forwarded! If only the lechon could be routed to your office this fast.',
        'Saved. Even Santa keeps a transaction history of who was nice.',
        'Document tracked. Your holiday spirit: received, no return slip needed.',
        'Checklist complete. Now check your list of who gets aguinaldo.',
        'Document released. You are next, right after the office party.',
    ],
    savedRecord: [
        'Record saved. Filed, like your Christmas wish list.',
        'Recorded. Neatly kept, like Lola keeps the queso de bola.',
        'Saved. One less record to dig for in January.',
        'Record in. Archived safely; your holiday memories next.',
        'Record kept. Some things are worth keeping, like the family recipe for leche flan.',
        'Filed away. Unlike the fruitcake, this one will actually be opened again.',
    ],
    savedLocator: [
        'Locator updated. Everyone knows where you are, except Santa, who already knew.',
        'Whereabouts saved. Your next location: home, beside the parol.',
        'Locator chart in. Out of office? Hopefully at a Christmas party.',
        'Saved. Now the office knows where to find you; your family knows where you should be.',
        'Meeting noted. The best meeting this season: Noche Buena at 12:00 AM.',
    ],
    savedLeave: [
        'Leave saved. The best kind of document this season.',
        'Leave filed. Your Noche Buena has been officially approved.',
        'Leave recorded. Vacation credits: finally spent on what matters.',
        'Leave in. Lola has been notified (probably).',
        'Leave saved. May your inclusive dates include lots of rest.',
        'Leave recorded. Out of office, into the family photo.',
        'Leave filed. Commutation: requested. Holiday spirit: granted.',
        'Leave saved. Your forced leave never felt so voluntary.',
    ],
    savedTravel: [
        'Travel order saved. Safe travels; balikbayan boxes not included.',
        'TO recorded. May the Halsema be kind this season.',
        'Travel order in. Destination after this: home for the holidays.',
        'TO saved. Remember the pasalubong for the office.',
        'Travel order recorded. Purpose: official. Next trip: Noche Buena.',
        'Travel order saved. Mode of transport: sleigh, pending approval.',
    ],
    savedPassSlip: [
        'Pass slip saved. Be back soon; the parol needs you.',
        'Pass slip recorded. Back before the bibingka runs out.',
        'Pass slip in. Out for official business, not for Christmas shopping. Probably.',
        'Saved. Time out: noted. Time back: before the puto bumbong is gone.',
        'Pass slip recorded. Destination: official. Detour: the nearest bibingkahan.',
    ],
    savedTimeSlip: [
        'Time slip saved. Every minute counted; spend the holidays uncounted.',
        'Time slip recorded. Time in at work, time out with family.',
        'Saved. Your time is accounted for; your Christmas break is not up for audit.',
        'Time slip in. The only clock that matters now: the countdown to Media Noche.',
        'Recorded. May your holiday time be as long as the queue at the mall.',
    ],
    savedTardiness: [
        'Recorded. Late to the office, never late to the Noche Buena.',
        'Tardiness saved. Holiday traffic is a valid excuse... this once.',
        'Undertime recorded. Overtime at the handaan does not count, sadly.',
        'Saved. Be on time in January; Santa is watching the logbook.',
        'Recorded. The only acceptable lateness this season: a late-night Simbang Gabi.',
    ],
    savedCertificate: [
        'Certificate saved. Certified: you appeared, and so did the holiday spirit.',
        'Appearance recorded. Next appearance: the family reunion photo.',
        'Certificate in. Proof you were there; the lechon is proof you will be home.',
        'Saved. Appeared in person, like Ninong on Christmas morning.',
        'Certificate recorded. Signed, sealed, and merry.',
    ],
    savedEmployee: [
        'Employee saved. One more name on the office Monito Monita list.',
        'Employee record in. Welcome to the team, and to the Christmas party.',
        'Saved. Every name counted; every one deserves a merry Christmas.',
        'Employee updated. Position title: unchanged. Holiday cheer: promoted.',
        'Recorded. Sync from HRIS, sync with the holiday spirit.',
    ],
    savedOffice: [
        'Office saved. May every office have a parol at its door.',
        'Office recorded. The best office this season: the one you go home from early.',
        'Saved. Office details updated; office party details still pending.',
        'Office in. Each one with its own Christmas decorating contest entry.',
    ],
    savedMunicipality: [
        'Municipality saved. From La Trinidad to Mankayan, merry Christmas!',
        'Municipality recorded. Thirteen towns, one province, many lechons.',
        'Saved. May every barangay have its own Simbang Gabi.',
        'Municipality in. Next stop: the town plaza Christmas tree.',
    ],
    savedUser: [
        'User saved. One more name on the nice list.',
        'Account ready. Their first task: enjoy the holidays.',
        'User updated. Access granted, to DocuTrack and to the Christmas party.',
        'Saved. Username: set. Password: not "merrychristmas", hopefully.',
    ],
    savedRole: [
        'Role saved. Santa has roles too: Maker, Checker and Gift Giver.',
        'Permissions updated. Everyone has permission to rest this season.',
        'Role saved. The most important role this month: family.',
        'Saved. With great permissions comes great holiday responsibility.',
    ],
    savedRestore: [
        'Restored! Like Lola rescuing last year\'s Christmas decorations.',
        'Back from the Trash, just in time for Christmas.',
        'Restored. Not everything thrown away is gone; ask any parol from 2019.',
        'Recovered. A Christmas miracle, of the record-keeping kind.',
    ],
    savedGeneral: [
        'Saved. One less thing to carry over to next year.',
        'Done! Treat yourself to one (1) bibingka. No travel order needed.',
        "Recorded. That's one entry closer to Media Noche.",
        'All set. Even Santa checks his list twice.',
        'Saved. The parol is lit; so is your progress.',
        'Done. Simbang Gabi tomorrow? Rest is part of the job, too.',
        'Saved. Your leave credits called; they miss you.',
        'All set. Tidy records, merry hearts.',
        'Done. Keep calm and carry on... but not over to next year.',
        "Saved. DocuTrack can wait; Lola's kare-kare cannot.",
        'Recorded. Work hard, rest harder; both are on the checklist.',
        'Saved. Your joy has been received and acknowledged.',
    ],
    // A strip under the top bar after 5:00 PM on weekdays and all day on weekends, once a day.
    afterHours: [
        "It's past 5:00 PM. This overtime has no travel order.",
        'DocuTrack will still be here tomorrow. The lechon might not.',
        'Working late? Your documents have gone home. Maybe you should, too.',
        'Out of office hours. Even the pending documents are resting.',
        'Overtime is not in the checklist. Please forward yourself home.',
        'Working on a holiday? File a pass slip to the couch.',
    ],
    // Under "No records found" and other empty lists.
    empty: [
        'Nothing here. Take it as a sign to go home.',
        'Empty, just like the office on December 26.',
        'Nothing pending. Even the bell is on leave.',
        'No records yet. Santa is still writing his.',
    ],
    // On the sign-in page right after signing out.
    signedOut: [
        'Signed out. Your stress has been forwarded to next year, then archived.',
        'Goodbye! May your joy be received, acknowledged and never returned.',
        'Merry Christmas from the PBO! Time with family has no deadline.',
        'Signed out. Go home; the Noche Buena will not prepare itself.',
        'See you next year! Pending stress will not be carried over.',
        'Logged out. Your out-of-office reply is now in force. Probably.',
        'Bye for now! May your parol shine brighter than your screen.',
        "Signed out. Your excuse to skip the family reunion has expired, too.",
        "Logged out. Today's documents have been released. Go enjoy the rest.",
        'Signed out. Your session has ended; your holiday spirit has not.',
        'Goodbye! Unused patience has been archived, and restored for tomorrow.',
        'Logged out. DocuTrack is closed; the kitchen at home is open.',
        'Signed out. May your Noche Buena be complete and your Media Noche overflowing.',
        'See you soon! Your rest has been approved in full, no pass slip needed.',
        'Logged out. Nothing pending, except time with your family.',
        'Signed out. Please forward the rest of the day to the people you love.',
        'Goodbye! May your bonus be bigger than your Christmas shopping list.',
        'Logged out. Time to switch: from control numbers to spaghetti.',
        'Signed out. Your office chair has been granted a well-deserved leave.',
        "Bye! Remember, unused leave credits can't attend the Christmas party for you.",
        'Logged out. May your parol shine longer than this workday did.',
        'Signed out. Your time slip says time out; your family says welcome home.',
        'Signed out. Salamat sa serbisyo! Maligayang Pasko at Manigong Bagong Taon.',
        'Logged out. Wishing you a year with more received blessings than pending tasks.',
    ],
    // The welcome toast on the first page after signing in.
    signedIn: [
        "Welcome back! Documents in the morning, family in the evening. That's the work-life balance route.",
        "You're in! Forward the documents by 5:00 PM, then forward yourself home for Noche Buena.",
        "Signed in. Your Leaves are filed for the holidays; your heart already filed one in December.",
        "Welcome! Today's Travel Order: Office to Desk. Next one: Desk to Lola's house, for the handaan.",
        "Logged in. A Pass Slip for a quick coffee is fine; a Pass Slip for the whole Christmas rush is not.",
        "You're in! Time Slips count your hours at work; nobody counts the hours at the Christmas party.",
        "Welcome back! Be on time today, so Tardiness stays empty and your holidays stay full.",
        "Signed in. The Locator Chart knows where you are now. By 5:00 PM it should say 'home'.",
        "You're in! Certificate of Appearance: present at work today, present at Simbang Gabi tomorrow.",
        "Welcome! Records are archived neatly; please archive your stress before the New Year, too.",
        "Logged in. Today's checklist: receive, forward, release. Tonight's checklist: rest, eat, repeat.",
        "You're in! Pending documents can wait in the inbox; your family should not wait at the door.",
        "Welcome back! May your documents move fast today, so you can move slowly through the holidays.",
        "Signed in. Work hard until 5:00 PM; after that, the only thing to track is the parol lights.",
        "You're in! Balance is key: one control number for every serving of leche flan.",
        "Welcome! The bell will tell you what is waiting on you. Your family will tell you, too, after 5:00 PM.",
        "Logged in. Finish your Time Slip, then clock in for the holiday handaan. No undertime allowed there.",
        "You're in! Your leave credits are not decorations. Use them before the Christmas tree comes down.",
        "Welcome back! Close today's documents, open tonight's Noche Buena. That's the holiday workflow.",
        "Signed in. Maligayang Pasko! May your inbox be light and your holidays be long.",
        "Welcome! Employees are synced from HRIS; please sync yourself with the Christmas spirit, too.",
        "You're in! The Trash keeps deleted records for a while. Keep your worries there for good.",
        "Signed in. Track every document today, then lose track of time with family tonight.",
        "Welcome back! A Travel Order for the Halsema? Pack a jacket, and pasalubong for the office.",
        "Logged in. Today's forward: Budget Office to your desk. Tonight's forward: your desk to your bed.",
        "You're in! Your Leave balance is a gift. Unwrap it before the year ends.",
        "Welcome! Pass Slips are for official business. Christmas shopping is for after 5:00 PM.",
        "Signed in. Tardiness has a record of minutes late; Noche Buena keeps no such record. Come early anyway.",
        "You're in! Notices of Meeting today; family reunions this weekend. Both need your attendance.",
        "Welcome back! Search finds any document in seconds. Finding time to rest takes a little planning.",
        "Logged in. A Record kept today saves a search in January. A rest taken today saves you in January, too.",
        "You're in! Every document has a control number; every holiday should have a do-not-disturb number.",
        "Welcome! Today's Time Slip: in at 8:00 AM, out at 5:00 PM, home in time for the bibingka.",
        "Signed in. Favorite the pages you use most; favorite the people you go home to even more.",
        "You're in! Locator Chart says: in the office. Your heart says: already at the Christmas party.",
        "Welcome back! Certificates of Appearance prove you were there. Family photos prove you were home.",
        "Logged in. Ctrl+S saves the form; only a long holiday break saves your energy.",
        "You're in! Released documents leave the office on time. You should, too.",
        "Welcome! Overtime has no checklist item; quality time has plenty.",
        "Signed in. Manigong Bagong Taon soon! Let's leave nothing pending but good wishes.",
    ],
    // The sign-in page's holiday card, one per visit.
    greeting: [
        'Your leave credits are waiting. Please file before year-end.',
        'Holiday reminder: rest is not pending; it is due.',
        'Your holiday checklist: 1 Noche Buena, 1 Media Noche, unlimited hugs. All complete.',
        'New year, new control numbers. Last year’s worries are archived.',
        'Round fruits for prosperity, tidy records for peace of mind.',
        'Simbang Gabi: 9 of 9 attended. Transaction complete.',
        'Ninong and Ninang season: please check your balance before approving aguinaldo requests.',
        'Christmas rush? Only the shopping. Your documents can wait for a calm cup of salabat.',
        'The best forward this season: from your desk to your family.',
        'Bagong Taon, bagong simula. May your blessings be received in full.',
        'Q4 report: You made it. Supporting document: this login.',
        'Your holiday spirit has been received at the PBO. No return slip needed.',
    ],
} as const;
export type LineKind = keyof typeof LINES;

/** Whether this page shows the holiday season look (inside its dates and not turned off by the user) */
export function seasonOn(): boolean {
    try {
        return !!(usePage().props as any).season?.active;
    } catch {
        return false;
    }
}

export function pick(kind: LineKind): string {
    const list = LINES[kind] ?? [];
    return list.length ? list[Math.floor(Math.random() * list.length)] : '';
}

/** pick(), but never the line shown last time (per kind) */
const lastPicked: Partial<Record<LineKind, string>> = {};
export function pickFresh(kind: LineKind): string {
    const list = LINES[kind] ?? [];
    if (list.length < 2) return pick(kind);
    let line: string;
    do line = pick(kind);
    while (line === lastPicked[kind]);
    lastPicked[kind] = line;
    return line;
}

/** Each module's page (Inertia component, by its first part) and its saving lines */
const PAGE_KINDS: Record<string, LineKind> = {
    Documents: 'savedDocument',
    Records: 'savedRecord',
    LocatorChart: 'savedLocator',
    Leaves: 'savedLeave',
    TravelOrders: 'savedTravel',
    PassSlips: 'savedPassSlip',
    TimeSlips: 'savedTimeSlip',
    Tardiness: 'savedTardiness',
    CertificateOfAppearance: 'savedCertificate',
    Employees: 'savedEmployee',
    Offices: 'savedOffice',
    Municipalities: 'savedMunicipality',
    Users: 'savedUser',
    RolesPermissions: 'savedRole',
    Trash: 'savedRestore',
};

/** By the message, where the page doesn't say (Dashboard, Profile filings): the more specific forms first */
const MESSAGE_KINDS: [RegExp, LineKind][] = [
    [/restor/i, 'savedRestore'],
    [/travel order|\bTO[-#]/i, 'savedTravel'],
    [/pass slip/i, 'savedPassSlip'],
    [/time slip/i, 'savedTimeSlip'],
    [/tardiness|undertime/i, 'savedTardiness'],
    [/certificate/i, 'savedCertificate'],
    [/\bleave\b/i, 'savedLeave'],
    [/locator|notice.{0,4}of meeting|meeting/i, 'savedLocator'],
    [/employee|HRIS/i, 'savedEmployee'],
    [/municipalit/i, 'savedMunicipality'],
    [/\boffice\b/i, 'savedOffice'],
    [/\brole|permission/i, 'savedRole'],
    [/\buser\b/i, 'savedUser'],
    [/document|forward|receiv|checklist|releas/i, 'savedDocument'],
    [/\brecord\b/i, 'savedRecord'],
];

/** Which saving lines fit a toast: a restore anywhere, else the module's page, else the message's wording, else general */
export function savedKind(message: string, component = ''): LineKind {
    const text = String(message ?? '').replace(/<[^>]*>/g, ' ');
    if (/restor/i.test(text)) return 'savedRestore';
    const byPage = PAGE_KINDS[component.split('/')[0]];
    if (byPage) return byPage;
    return MESSAGE_KINDS.find(([test]) => test.test(text))?.[1] ?? 'savedGeneral';
}

/** A saving line for a toast: half the time the module's own (if it has them), otherwise a random general one */
export function savedLine(message: string, component = ''): string {
    const kind = savedKind(message, component);
    return kind !== 'savedGeneral' && Math.random() < 0.5 ? pickFresh(kind) : pickFresh('savedGeneral');
}

export const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Set on signing out (not on an expired session), so the sign-in page shows a sign-off line once */
export function markSignedOut(): void {
    try {
        if (seasonOn()) sessionStorage.setItem('season:signedOut', '1');
    } catch {
        // Storage blocked: no sign-off line
    }
}

// The tab icon with a red and gold bow on its lower right while the season is on (as on pbo-registryV2); drawn once from the
// Benguet logo. Until it is drawn, or if drawing fails, the usual icon stays.
const ribbonIcon = ref<string | null>(null);
let drawing = false;
function drawRibbonedLogo(src: string): Promise<string> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            const c = document.createElement('canvas');
            c.width = c.height = 64;
            const g = c.getContext('2d');
            if (!g) return reject(new Error('no canvas'));
            g.drawImage(img, 0, 0, 64, 64);
            g.lineJoin = 'round';
            const shape = (draw: () => void, fill: string) => {
                g.beginPath();
                draw();
                g.closePath();
                g.lineWidth = 4;
                g.strokeStyle = '#ffffff';
                g.stroke();
                g.lineWidth = 1.5;
                g.strokeStyle = '#a5762f';
                g.stroke();
                g.fillStyle = fill;
                g.fill();
            };
            // Tails, then the two loops, then the knot
            shape(() => { g.moveTo(46, 49); g.lineTo(39, 63); g.lineTo(44, 61); g.lineTo(47, 64); g.lineTo(50, 50); }, '#991b1b');
            shape(() => { g.moveTo(50, 49); g.lineTo(57, 63); g.lineTo(52, 61); g.lineTo(49, 64); g.lineTo(46, 50); }, '#991b1b');
            shape(() => { g.moveTo(48, 47); g.quadraticCurveTo(30, 32, 33, 47); g.quadraticCurveTo(36, 58, 48, 49); }, '#dc2626');
            shape(() => { g.moveTo(48, 47); g.quadraticCurveTo(66, 32, 63, 47); g.quadraticCurveTo(60, 58, 48, 49); }, '#dc2626');
            shape(() => { g.arc(48, 48, 4, 0, Math.PI * 2); }, '#c9a24d');
            resolve(c.toDataURL('image/png'));
        };
        img.onerror = reject;
        img.src = src;
    });
}

/** The favicon for this page: the ribboned logo while the season is on (PageHead) */
export function useHolidayFavicon(usual = '/benguetlogo.ico') {
    const page = usePage();
    const active = computed(() => !!(page.props as any).season?.active);
    if (active.value && !ribbonIcon.value && !drawing && typeof document !== 'undefined') {
        drawing = true;
        // The PNG of the same logo draws more cleanly than the .ico
        drawRibbonedLogo(usual.replace(/\.ico$/, '.png'))
            .then((url) => (ribbonIcon.value = url), () => {})
            .finally(() => (drawing = false));
    }
    return computed(() =>
        active.value && ribbonIcon.value ? { href: ribbonIcon.value, type: 'image/png' } : { href: usual, type: 'image/x-icon' },
    );
}
