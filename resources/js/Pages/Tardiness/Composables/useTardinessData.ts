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

export interface TardinessRecord {
    id: number;
    control_no: string;
    date_filed: string;
    type: string;
    requested_date: string;
    employee_id: number;
    employee: Employee;
    requested_time: string;
    reason: string;
    return_time: string | null;
    supervisor_employee_id: number | null;
    approved_by_employee_id?: number | null;
    approved_by_title?: string | null;
    supervisor?: Employee;
    created_at: string;
    updated_at: string;
}

export function useTardinessData() {
    const tardiness = ref<TardinessRecord[]>([]);
    const employees = ref<Employee[]>([]);
    // A link may open the list on a record (?search=, e.g. a navbar search result)
    const searchQuery = ref(urlParam('search') ?? '');
    const currentPage = ref(1);

    /** Year shown in the list, based on date_filed (defaults to the current year) */
    const { selectedYear, availableYears, filterByYear } = useYearFilter(tardiness, (record) => record.date_filed);
    watch(selectedYear, () => {
        currentPage.value = 1;
    });
    const itemsPerPage = ref(10);
    const sortBy = ref<'id' | 'control_no' | 'requested_date' | 'type' | 'reason'>('id');
    const sortOrder = ref<'asc' | 'desc'>('desc');
    // Remembered between visits (per user): per page, sort, year
    useRememberedSettings('tardiness', { itemsPerPage, sortBy, sortOrder, selectedYear }, urlYear() !== undefined ? ['selectedYear'] : []);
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

    const formatDateForDisplay = (dateStr: string): string => {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    };

    const filteredTardiness = computed(() => {
        let filtered = filterByYear(tardiness.value);

        if (searchQuery.value) {
            const query = searchQuery.value.toLowerCase();
            filtered = filtered.filter(record => {
                // Search in control_no
                if (record.control_no.toLowerCase().includes(query)) return true;
                
                // Search in employee name
                if (record.employee?.name.toLowerCase().includes(query)) return true;
                
                // Search in reason
                if (record.reason.toLowerCase().includes(query)) return true;
                
                // Search in type
                if (record.type.toLowerCase().includes(query)) return true;
                
                // Search in requested_time (both raw and formatted)
                if (record.requested_time.toLowerCase().includes(query)) return true;
                if (formatTimeForSearch(record.requested_time).toLowerCase().includes(query)) return true;
                
                // Search in return_time (both raw and formatted)
                if (record.return_time && record.return_time.toLowerCase().includes(query)) return true;
                if (record.return_time && formatTimeForSearch(record.return_time).toLowerCase().includes(query)) return true;
                
                // Search in requested_date (both raw and formatted)
                if (record.requested_date.toLowerCase().includes(query)) return true;
                if (formatDateForDisplay(record.requested_date).toLowerCase().includes(query)) return true;
                
                // Search in date_filed (both raw and formatted)
                if (record.date_filed.toLowerCase().includes(query)) return true;
                if (formatDateForDisplay(record.date_filed).toLowerCase().includes(query)) return true;
                
                // Search in supervisor name
                if (record.supervisor?.name.toLowerCase().includes(query)) return true;
                
                return false;
            });
        }

        // Sort by specified field and order
        filtered.sort((a, b) => {
            let aVal: any;
            let bVal: any;

            if (sortBy.value === 'id') {
                aVal = a.id;
                bVal = b.id;
            } else if (sortBy.value === 'control_no') {
                aVal = a.control_no || '';
                bVal = b.control_no || '';
            } else if (sortBy.value === 'requested_date') {
                aVal = a.requested_date || '';
                bVal = b.requested_date || '';
            } else if (sortBy.value === 'type') {
                aVal = (a.type || '').toLowerCase();
                bVal = (b.type || '').toLowerCase();
            } else if (sortBy.value === 'reason') {
                aVal = (a.reason || '').toLowerCase();
                bVal = (b.reason || '').toLowerCase();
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
        return Math.ceil(filteredTardiness.value.length / itemsPerPage.value);
    });

    const paginatedTardiness = computed(() => {
        const start = (currentPage.value - 1) * itemsPerPage.value;
        const end = start + itemsPerPage.value;
        return filteredTardiness.value.slice(start, end);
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

    const fetchTardiness = async () => {
        try {
            loading.value = true;
            error.value = null;
            const response = await fetch('/api/tardiness');
            if (!response.ok) throw new Error('Failed to fetch records');
            const result = await response.json();
            tardiness.value = result.data || result;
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
        tardiness,
        employees,
        searchQuery,
        currentPage,
        itemsPerPage,
        sortBy,
        sortOrder,
        loading,
        error,
        filteredTardiness,
        sortedEmployees,
        totalPages,
        paginatedTardiness,
        paginationRange,
        fetchTardiness,
        fetchEmployees,
        toggleSort,
        getProvincialBudgetOfficer,
        getProvincialGovernor,
        getEmployeeById,
    };
}
