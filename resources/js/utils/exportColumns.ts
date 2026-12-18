import type { ExportColumn } from './exportExcel';

/**
 * The Excel columns of each list page, as its table shows them, with full dates (the year included) and plain text.
 */

/** 2026-12-18 → Dec 18, 2026 */
export const xDate = (value: string | null | undefined): string => {
    if (!value) return '';
    const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
    return y && m && d ? new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : String(value);
};

/** 13:30 → 1:30 PM; words (ASAP, NWD…) as they are */
export const xTime = (value: string | null | undefined): string => {
    if (!value) return '';
    if (!value.includes(':')) return value;
    const [h, m] = value.split(':');
    const hour = parseInt(h, 10);
    return Number.isNaN(hour) ? value : `${hour % 12 || 12}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
};

/** ["2026-12-01 - 2026-12-03", "2026-12-07"] → "Dec 1, 2026 - Dec 3, 2026; Dec 7, 2026" */
export const xDates = (values: string[] | null | undefined): string =>
    (values ?? []).map((entry) => entry.split(' - ').map((d) => xDate(d.trim())).join(' - ')).join('; ');

const names = (people: Array<{ name?: string | null }> | null | undefined) => (people ?? []).map((p) => p.name).filter(Boolean).join('; ');

export const LEAVE_COLUMNS: ExportColumn<any>[] = [
    { label: 'Control No', value: (l) => l.control_no },
    { label: 'Filing Date', value: (l) => xDate(l.date_of_filing) },
    { label: 'Employee', value: (l) => l.employee?.name },
    { label: 'Leave Type', value: (l) => (l.entries?.length ? l.entries.map((e: any) => `${e.type_of_leave}${l.entries.length > 1 ? ` (${e.number_of_working_days_applied_for}d)` : ''}`).join('; ') : l.type_of_leave) },
    { label: 'Days Applied', value: (l) => Number(l.number_of_working_days_applied_for) || l.number_of_working_days_applied_for },
    { label: 'Half Day', value: (l) => (l.is_half_day ? l.half_day_period ?? 'Yes' : '') },
    { label: 'Inclusive Dates', value: (l) => xDates(l.inclusive_dates) },
    { label: 'Recommendation', value: (l) => (l.recommendation === 'disapproval' ? `For disapproval${l.disapproval_reason ? `: ${l.disapproval_reason}` : ''}` : l.recommendation === 'approval' ? 'For approval' : '') },
];

export const TRAVEL_ORDER_COLUMNS: ExportColumn<any>[] = [
    { label: 'Control No', value: (o) => o.control_no },
    { label: 'Date', value: (o) => xDate(o.date) },
    { label: 'Employees', value: (o) => names(o.employees) },
    { label: 'Going To', value: (o) => o.going_to },
    { label: 'Inclusive Dates', value: (o) => xDates(o.inclusive_dates?.length ? o.inclusive_dates : [o.from_date === o.to_date ? o.from_date : `${o.from_date} - ${o.to_date}`]) },
    { label: 'Purpose', value: (o) => (Array.isArray(o.purpose) ? o.purpose.join('; ') : o.purpose) },
    { label: 'Vehicle', value: (o) => o.vehicle },
    { label: 'Plate Number', value: (o) => o.plate_number },
    { label: 'Driver', value: (o) => o.driver },
];

export const PASS_SLIP_COLUMNS: ExportColumn<any>[] = [
    { label: 'Control No', value: (s) => s.control_no },
    { label: 'Date', value: (s) => xDate(s.date) },
    { label: 'Employees', value: (s) => names(s.employees) },
    { label: 'Inclusive Dates', value: (s) => xDates(s.inclusive_dates) },
    { label: 'Leave Time', value: (s) => xTime(s.requested_time) },
    { label: 'Purpose', value: (s) => s.purpose },
    { label: 'Location', value: (s) => s.location },
    { label: 'Return Time', value: (s) => xTime(s.expected_return_time) },
    { label: 'Vehicle', value: (s) => s.vehicle },
];

export const TIME_SLIP_COLUMNS: ExportColumn<any>[] = [
    { label: 'Control No', value: (s) => s.control_no },
    { label: 'Date', value: (s) => xDate(s.date) },
    { label: 'Employee', value: (s) => s.requesting_employee?.name },
    { label: 'In AM', value: (s) => xTime(s.time_in_am) },
    { label: 'Out AM', value: (s) => xTime(s.time_out_am) },
    { label: 'In PM', value: (s) => xTime(s.time_in_pm) },
    { label: 'Out PM', value: (s) => xTime(s.time_out_pm) },
    { label: 'Reason', value: (s) => s.reason },
];

export const TARDINESS_COLUMNS: ExportColumn<any>[] = [
    { label: 'Control No', value: (r) => r.control_no },
    { label: 'Date Filed', value: (r) => xDate(r.date_filed) },
    { label: 'Employee', value: (r) => r.employee?.name },
    { label: 'Type', value: (r) => r.type },
    { label: 'Requested Date', value: (r) => xDate(r.requested_date) },
    { label: 'Requested Time', value: (r) => xTime(r.requested_time) },
    { label: 'Return Time', value: (r) => xTime(r.return_time) },
    { label: 'Reason', value: (r) => r.reason },
];

export const CERTIFICATE_COLUMNS: ExportColumn<any>[] = [
    { label: 'Control No', value: (c) => c.control_no },
    { label: 'Date', value: (c) => xDate(c.date) },
    { label: 'Name', value: (c) => c.name },
    { label: 'Office', value: (c) => c.office },
    { label: 'Purpose', value: (c) => c.purpose },
];

/** "Year 2026" or "All years" for the file's subtitle */
export const yearLabel = (year: number | null | undefined) => (year ? `Year ${year}` : 'All years');
