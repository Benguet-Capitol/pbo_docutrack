/**
 * The Feature Map's colours, one per actor or kind of step. Full class names (not built from parts) so Tailwind keeps them.
 * band: a box's header in the SVG figures; border: its outline; chip: the same colour as an HTML tag (legends, tables).
 */
export type Tone = 'emerald' | 'sky' | 'amber' | 'violet' | 'rose' | 'indigo' | 'teal' | 'gray';

export const TONES: Record<Tone, { band: string; border: string; soft: string; chip: string; dot: string }> = {
    emerald: { band: 'fill-emerald-600 dark:fill-emerald-600', border: 'stroke-emerald-300 dark:stroke-emerald-700', soft: 'fill-emerald-50 dark:fill-emerald-900/40', chip: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200', dot: 'bg-emerald-600' },
    sky: { band: 'fill-sky-600 dark:fill-sky-600', border: 'stroke-sky-300 dark:stroke-sky-700', soft: 'fill-sky-50 dark:fill-sky-900/40', chip: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200', dot: 'bg-sky-600' },
    amber: { band: 'fill-amber-600 dark:fill-amber-600', border: 'stroke-amber-300 dark:stroke-amber-700', soft: 'fill-amber-50 dark:fill-amber-900/40', chip: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200', dot: 'bg-amber-600' },
    violet: { band: 'fill-violet-600 dark:fill-violet-600', border: 'stroke-violet-300 dark:stroke-violet-700', soft: 'fill-violet-50 dark:fill-violet-900/40', chip: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200', dot: 'bg-violet-600' },
    rose: { band: 'fill-rose-600 dark:fill-rose-600', border: 'stroke-rose-300 dark:stroke-rose-700', soft: 'fill-rose-50 dark:fill-rose-900/40', chip: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200', dot: 'bg-rose-600' },
    indigo: { band: 'fill-indigo-600 dark:fill-indigo-600', border: 'stroke-indigo-300 dark:stroke-indigo-700', soft: 'fill-indigo-50 dark:fill-indigo-900/40', chip: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200', dot: 'bg-indigo-600' },
    teal: { band: 'fill-teal-600 dark:fill-teal-600', border: 'stroke-teal-300 dark:stroke-teal-700', soft: 'fill-teal-50 dark:fill-teal-900/40', chip: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-200', dot: 'bg-teal-600' },
    gray: { band: 'fill-gray-500 dark:fill-gray-500', border: 'stroke-gray-300 dark:stroke-gray-600', soft: 'fill-gray-50 dark:fill-gray-700/60', chip: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200', dot: 'bg-gray-500' },
};

/** Splits text into lines of at most `max` characters, at spaces (a longer word gets its own line) */
export const wrap = (text: string, max: number): string[] => {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(/\s+/).filter(Boolean)) {
        if (line && (line + ' ' + word).length > max) {
            lines.push(line);
            line = word;
        } else {
            line = line ? `${line} ${word}` : word;
        }
    }
    if (line) lines.push(line);
    return lines;
};
