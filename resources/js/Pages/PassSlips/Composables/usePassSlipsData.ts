import { useRememberedSettings } from '@/Composables/useRememberedSettings';
import { urlYear, urlParam } from '@/utils/urlQuery';
import { ref, computed, watch } from 'vue';
import { useYearFilter } from '@/Composables/useYearFilter';
import { isProvincialBudgetOfficer, isProvincialGovernor } from '@/Composables/useOfficials';

export interface Employee {
    id: number;
    name: string;
    employee_id: string;
    designation?: string;
    office_id?: number;
    office?: {
        id: number;
        name: string;
    };
}

export interface PassSlip {
    id: number;
    control_no: string;
    date: string;
    inclusive_dates?: string[];
    requested_time: string;
    purpose: string;
    location: string;
    expected_return_time: string;
    remarks: string | null;
    vehicle?: string;
    employees: Employee[];
    recommending_approval_employee_id: number | null;
    recommending_approval_employee_ids?: number[];
    approved_by_employee_id?: number | null;
    approved_by_title?: string | null;
    created_at: string;
    updated_at: string;
}

export function usePassSlipsData() {
    const passSlips = ref<PassSlip[]>([]);
    const employees = ref<Employee[]>([]);
    // A link may open the list on a record (?search=, e.g. a navbar search result)
    const searchQuery = ref(urlParam('search') ?? '');
    const currentPage = ref(1);

    /** Year shown in the list, based on date (defaults to the current year) */
    const { selectedYear, availableYears, filterByYear } = useYearFilter(passSlips, (slip) => slip.date);
    watch(selectedYear, () => {
        currentPage.value = 1;
    });
    const itemsPerPage = ref(10);
    const sortBy = ref<'id' | 'control_no' | 'date' | 'requested_time' | 'purpose' | 'location'>('control_no');
    const sortOrder = ref<'asc' | 'desc'>('desc');
    // Remembered between visits (per user): per page, sort, year
    useRememberedSettings('pass-slips', { itemsPerPage, sortBy, sortOrder, selectedYear }, urlYear() !== undefined ? ['selectedYear'] : []);
    const loading = ref(false);
    const error = ref<string | null>(null);

    // Helper function to format time for search
    const formatTimeForSearch = (timeStr: string | null): string => {
        if (!timeStr) return '';
        try {
            const [hours, minutes] = timeStr.split(':');
            const hour = parseInt(hours);
            const ampm = hour >= 12 ? 'PM' : 'AM';
            const displayHour = hour % 12 || 12;
            return `${displayHour}:${minutes} ${ampm}`;
        } catch (e) {
            return '';
        }
    };

    const formattedDate = (dateStr: string): string => {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    };

    const formatInclusiveDateForSearch = (dateEntry: string): string => {
        if (!dateEntry) return '';
        
        if (dateEntry.includes(' - ')) {
            const [startStr, endStr] = dateEntry.split(' - ');
            const startDate = new Date(startStr.trim());
            const endDate = new Date(endStr.trim());
            const start = startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            const end = endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            return `${start} - ${end}`;
        } else {
            const date = new Date(dateEntry.trim());
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        }
    };

    const filteredPassSlips = computed(() => {
        let filtered = filterByYear(passSlips.value);

        if (searchQuery.value) {
            const query = searchQuery.value.toLowerCase();
            filtered = filtered.filter(slip => {
                // Search in control_no
                if (slip.control_no?.toLowerCase().includes(query)) return true;

                // Search in date (both raw and formatted)
                if (slip.date?.toLowerCase().includes(query)) return true;
                if (slip.date && formattedDate(slip.date).toLowerCase().includes(query)) return true;

                // Search in inclusive_dates (both raw and formatted)
                if (slip.inclusive_dates && slip.inclusive_dates.length > 0) {
                    if (slip.inclusive_dates.some(date => date?.toLowerCase().includes(query))) return true;
                    if (slip.inclusive_dates.some(date => date && formatInclusiveDateForSearch(date).toLowerCase().includes(query))) return true;
                }

                // Search in requested_time (both raw and formatted)
                if (slip.requested_time?.toLowerCase().includes(query)) return true;
                if (slip.requested_time && formatTimeForSearch(slip.requested_time).toLowerCase().includes(query)) return true;

                // Search in purpose
                if (slip.purpose?.toLowerCase().includes(query)) return true;

                // Search in location
                if (slip.location?.toLowerCase().includes(query)) return true;

                // Search in expected_return_time (both raw and formatted)
                if (slip.expected_return_time?.toLowerCase().includes(query)) return true;
                if (slip.expected_return_time && formatTimeForSearch(slip.expected_return_time).toLowerCase().includes(query)) return true;

                // Search in remarks
                if (slip.remarks && slip.remarks.toLowerCase().includes(query)) return true;

                // Search in vehicle
                if (slip.vehicle && slip.vehicle.toLowerCase().includes(query)) return true;

                // Search in employee names
                if (slip.employees.some(emp => emp.name?.toLowerCase().includes(query))) return true;

                return false;
            });
        }

        // Sort by field and order
        filtered.sort((a, b) => {
            let aVal: any;
            let bVal: any;

            if (sortBy.value === 'id') {
                aVal = a.id;
                bVal = b.id;
            } else {
                aVal = a[sortBy.value as keyof PassSlip];
                bVal = b[sortBy.value as keyof PassSlip];
                aVal = aVal?.toString().toLowerCase() || '';
                bVal = bVal?.toString().toLowerCase() || '';
            }

            let comparison = 0;
            if (aVal < bVal) comparison = -1;
            if (aVal > bVal) comparison = 1;
            return sortOrder.value === 'asc' ? comparison : -comparison;
        });

        return filtered;
    });

    const sortedEmployees = computed(() => {
        return employees.value.slice().sort((a, b) => {
            const lastNameA = a.name.split(' ').pop()?.toLowerCase() || '';
            const lastNameB = b.name.split(' ').pop()?.toLowerCase() || '';
            return lastNameA.localeCompare(lastNameB);
        });
    });

    const totalPages = computed(() => {
        return Math.ceil(filteredPassSlips.value.length / itemsPerPage.value);
    });

    const paginatedPassSlips = computed(() => {
        const start = (currentPage.value - 1) * itemsPerPage.value;
        const end = start + itemsPerPage.value;
        return filteredPassSlips.value.slice(start, end);
    });

    const paginationRange = computed(() => {
        const range: (number | string)[] = [];
        const maxPages = 5;
        const halfPages = Math.floor(maxPages / 2);

        if (totalPages.value <= maxPages) {
            for (let i = 1; i <= totalPages.value; i++) {
                range.push(i);
            }
        } else {
            let start = Math.max(1, currentPage.value - halfPages);
            let end = Math.min(totalPages.value, start + maxPages - 1);

            if (end - start < maxPages - 1) {
                start = Math.max(1, end - maxPages + 1);
            }

            if (start > 1) {
                range.push(1);
                if (start > 2) range.push('...');
            }

            for (let i = start; i <= end; i++) {
                range.push(i);
            }

            if (end < totalPages.value) {
                if (end < totalPages.value - 1) range.push('...');
                range.push(totalPages.value);
            }
        }

        return range;
    });

    const fetchPassSlips = async () => {
        try {
            loading.value = true;
            error.value = null;
            const response = await fetch('/api/pass-slips');
            if (!response.ok) throw new Error('Failed to fetch pass slips');
            const result = await response.json();
            passSlips.value = result.data || result;
        } catch (err: any) {
            error.value = err.message;
            throw err;
        } finally {
            loading.value = false;
        }
    };

    const fetchEmployees = async () => {
        try {
            const response = await fetch('/api/employees?scope=pbo');
            if (!response.ok) throw new Error('Failed to fetch employees');
            employees.value = await response.json();
        } catch (err: any) {
            console.error('Failed to load employees:', err);
        }
    };

    const getProvincialBudgetOfficer = (): Employee | null => {
        return employees.value.find((emp: Employee) => isProvincialBudgetOfficer(emp)) || null;
    };

    const getProvincialGovernor = (): Employee | null => {
        return employees.value.find((emp: Employee) => isProvincialGovernor(emp)) || null;
    };

    const getEmployeeById = (id: number): Employee | null => {
        return employees.value.find(emp => emp.id === id) || null;
    };

    const toggleSort = (field: string) => {
        if (sortBy.value === field) {
            sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc';
        } else {
            sortBy.value = field as any;
            sortOrder.value = 'asc';
        }
        currentPage.value = 1;
    };

    return {
        selectedYear,
        availableYears,
        passSlips,
        employees,
        searchQuery,
        currentPage,
        itemsPerPage,
        sortBy,
        sortOrder,
        loading,
        error,
        filteredPassSlips,
        sortedEmployees,
        totalPages,
        paginatedPassSlips,
        paginationRange,
        fetchPassSlips,
        fetchEmployees,
        toggleSort,
        getProvincialBudgetOfficer,
        getProvincialGovernor,
        getEmployeeById,
        formattedDate,
        formatTimeForSearch,
    };
}
