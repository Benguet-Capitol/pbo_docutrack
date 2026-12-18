import { computed, ref, watch, type Ref } from 'vue';
import { usePage } from '@inertiajs/vue3';

/**
 * useDraft: autosave of a Create form, so closing the window or a dropped connection does not lose the work.
 * While the form is open its fields are kept in this browser (per user) a moment after each change; the next time
 * the form opens, a bar offers to Restore or Discard the draft. Saving the record clears it (clearDraft).
 * Never kept: the control / tracking number (made again from the date) and attached files.
 */
export interface Draft {
    /** When the draft that can be restored was saved; null when there is none */
    available: Ref<Date | null>;
    /** When the open form was last saved as a draft */
    savedAt: Ref<Date | null>;
    restore: () => void;
    discard: () => void;
}

const DAYS_KEPT = 7;
const EXCLUDED = ['control_no', 'tracking_no', 'file', 'files', 'attachment', 'selectedFile', 'selectedFileName'];
const listeners = new Map<string, () => void>();

const storageKey = (key: string) => {
    let userId: number | string = 'guest';
    try {
        userId = (usePage().props.auth as any)?.user?.id ?? 'guest';
    } catch {
        // Outside a page
    }
    return `docutrack_draft_${userId}_${key}`;
};

// Files and other non-plain values are dropped (they cannot be kept, and are re-attached by hand)
const serialize = (form: Record<string, unknown>) =>
    JSON.stringify(
        Object.fromEntries(Object.entries(form).filter(([name]) => !EXCLUDED.includes(name))),
        (_name, value) => (typeof File !== 'undefined' && (value instanceof File || value instanceof Blob) ? undefined : value),
    );

/** After a record is saved: its form's draft is no longer needed */
export function clearDraft(key: string) {
    const clear = listeners.get(key);
    if (clear) clear();
    else {
        try {
            localStorage.removeItem(storageKey(key));
        } catch {
            // Nothing kept
        }
    }
}

export function useDraft(key: string, form: Ref<Record<string, any>>, open: Ref<boolean>): Draft {
    const storeKey = storageKey(key);
    const available = ref<Date | null>(null);
    const savedAt = ref<Date | null>(null);
    let opened = ''; // the form as it opened: a draft is written only once something is changed
    let timer: ReturnType<typeof setTimeout> | undefined;

    const read = (): { at: string; data: string } | null => {
        try {
            const saved = JSON.parse(localStorage.getItem(storeKey) ?? 'null');
            if (!saved?.at || !saved?.data) return null;
            if (Date.now() - new Date(saved.at).getTime() > DAYS_KEPT * 86_400_000) {
                localStorage.removeItem(storeKey);
                return null;
            }
            return saved;
        } catch {
            return null;
        }
    };

    const remove = () => {
        clearTimeout(timer);
        available.value = null;
        savedAt.value = null;
        try {
            localStorage.removeItem(storeKey);
        } catch {
            // Nothing kept
        }
    };
    listeners.set(key, remove);

    // On open: offer the draft (unless it is what the form already holds); on close: stop saving
    watch(open, (isOpen) => {
        clearTimeout(timer);
        savedAt.value = null;
        if (!isOpen) {
            available.value = null;
            return;
        }
        // After the page has filled the new form (number, date, defaults, or a copied record)
        setTimeout(() => {
            opened = serialize(form.value);
            const saved = read();
            available.value = saved && saved.data !== opened ? new Date(saved.at) : null;
        });
    });

    watch(
        form,
        () => {
            if (!open.value || available.value) return; // not while the bar still asks to restore or discard
            clearTimeout(timer);
            timer = setTimeout(() => {
                const data = serialize(form.value);
                if (!open.value || data === opened) return;
                try {
                    localStorage.setItem(storeKey, JSON.stringify({ at: new Date().toISOString(), data }));
                    savedAt.value = new Date();
                } catch {
                    // Storage full or blocked: no draft this time
                }
            }, 800);
        },
        { deep: true },
    );

    const restore = () => {
        const saved = read();
        available.value = null;
        if (!saved) return;
        try {
            Object.assign(form.value, JSON.parse(saved.data));
        } catch {
            // A broken draft is simply dropped
            remove();
        }
    };

    const discard = () => remove();

    return { available, savedAt: computed(() => savedAt.value) as Ref<Date | null>, restore, discard };
}
