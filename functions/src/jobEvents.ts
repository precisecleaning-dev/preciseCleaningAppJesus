// Pure rules for jobs (documents in `properties`, written by the web and the mobile app).

export interface JobDoc {
    client?: string;
    address?: string;
    city?: string;
    scheduleDate?: string;
    beforePhotos?: unknown;
    afterPhotos?: unknown;
    employeeStartedAt?: string | null;
    employeeFinishedAt?: string | null;
    employeeFinishedBy?: string | null;
    employeeFinishedById?: string | null;
    /** Employee notes joined with line breaks (contract with the web). */
    employeeNote?: string;
    notesHistory?: unknown;
}

export interface RoleDoc {
    name?: string;
}

const isFilledText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

/** The job was just marked completed: no finish time before, one now. Undoing and finishing again counts again. */
export const isJobJustFinished = (before: JobDoc | null, after: JobDoc | null): boolean =>
    !!after && isFilledText(after.employeeFinishedAt) && !isFilledText(before?.employeeFinishedAt);

/** Audience chosen by the owner: the role named "Admin" in settings_roles (any capitalization). */
export const isAdminRole = (role: RoleDoc): boolean => typeof role.name === 'string' && role.name.trim().toLowerCase() === 'admin';

export const photoCountOf = (photos: unknown): number => (Array.isArray(photos) ? photos.filter(isFilledText).length : 0);

const MAX_NOTE_LENGTH = 500;

interface NoteEntry {
    field?: unknown;
    text?: unknown;
    at?: unknown;
}

const truncate = (text: string, maxLength: number) => (text.length > maxLength ? `${text.slice(0, maxLength - 1).trimEnd()}…` : text);

/**
 * The employee's most recent note: the newest `employeeNote` entry of `notesHistory`, or (older jobs without
 * history) the last line of `employeeNote`. Empty when the employee left no note.
 */
export const latestEmployeeNote = (job: JobDoc): string => {
    const history = Array.isArray(job.notesHistory) ? (job.notesHistory as NoteEntry[]) : [];
    const entries = history.filter((entry) => entry?.field === 'employeeNote' && isFilledText(entry.text));
    const newest = entries.reduce<NoteEntry | null>((latest, entry) => (!latest || String(entry.at ?? '') >= String(latest.at ?? '') ? entry : latest), null);
    const lastLine =
        (job.employeeNote ?? '')
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean)
            .pop() ?? '';
    const note = typeof newest?.text === 'string' ? newest.text.trim() : lastLine;
    return truncate(note, MAX_NOTE_LENGTH);
};

/** Up to `maxCount` After photo links, newest last as stored. Only https links are used in the email. */
export const afterPhotoUrls = (job: JobDoc, maxCount: number): string[] =>
    (Array.isArray(job.afterPhotos) ? job.afterPhotos : []).filter((url): url is string => isFilledText(url) && url.startsWith('https://')).slice(0, maxCount);

/** Whole minutes between Start Job and Finish, or null when either is missing or they are out of order. */
export const minutesOnSite = (job: JobDoc): number | null => {
    const started = Date.parse(job.employeeStartedAt ?? '');
    const finished = Date.parse(job.employeeFinishedAt ?? '');
    if (Number.isNaN(started) || Number.isNaN(finished) || finished < started) return null;
    return Math.round((finished - started) / 60_000);
};

/** 170 → "2h 50m", 45 → "45m", 120 → "2h". */
export const formatDuration = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (hours === 0) return `${rest}m`;
    return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
};
