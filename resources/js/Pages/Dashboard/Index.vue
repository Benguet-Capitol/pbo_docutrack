<template>
    <PageHead />
    <AuthenticatedLayout>
        <template #header>
            <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <h2
                    class="text-xl font-semibold leading-tight text-gray-800 dark:text-gray-200"
                >
                    Dashboard<FeatureMapLink module="dashboard" />
                </h2>
                <!-- The page guide, on the right of the header -->
                <div class="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <GuideButton page="dashboard" />
                    <span>How to read the Dashboard</span>
                </div>
            </div>
        </template>

        <div class="py-6 px-4 sm:px-6 lg:px-8 space-y-8">
            <!-- HR Summary Panel Component: every employee's records (only with "View all employees' leaves") -->
            <HRSummaryPanel
                v-if="canViewHRSummary && canViewAllLeaves"
                :canViewHRSummary="canViewHRSummary"
                :hrLoading="hrLoading"
                :selectedHRYear="selectedHRYear"
                :selectedHRMonth="selectedHRMonth"
                :availableHRYears="availableHRYears"
                :currentMonthLeaves="currentMonthLeaves"
                :currentMonthLeavesByType="currentMonthLeavesByType"
                :currentMonthLeavesByTypeWithEmployees="currentMonthLeavesByTypeWithEmployees"
                :currentMonthTravelOrders="currentMonthTravelOrders"
                :uniqueEmployeesTravelOrders="uniqueEmployeesTravelOrders"
                :currentMonthTravelOrdersByEmp="currentMonthTravelOrdersByEmp"
                :currentMonthPassSlips="currentMonthPassSlips"
                :uniqueEmployeesPassSlips="uniqueEmployeesPassSlips"
                :currentMonthPassSlipsByEmp="currentMonthPassSlipsByEmp"
                :currentMonthTardiness="currentMonthTardiness"
                :uniqueEmployeesTardiness="uniqueEmployeesTardiness"
                :currentMonthTardinessByEmp="currentMonthTardinessByEmp"
                :employeeLeavesSummary="employeeLeavesSummary"
                :uniqueLeaveTypes="uniqueLeaveTypes"
                :formatDateRange="formatDateRange"
                :formatTime="formatTime"
                :formatInclusiveDates="formatInclusiveDates"
                :getOtherLeaveTypes="getOtherLeaveTypes"
                :getOtherLeaveTypesMap="getOtherLeaveTypesMap"
                @update:selectedHRYear="handleUpdateHRYear"
                @update:selectedHRMonth="handleUpdateHRMonth"
                @showSummaryModal="handleShowSummaryModal"
            />

            <!-- Everyone else: their own leaves, travel orders, pass slips and tardiness/undertime -->
            <MyHRSummary
                v-else-if="canViewHRSummary"
                :employee-id="ownEmployeeId"
                :year="selectedHRYear"
                :years="availableHRYears"
                :leaves="leaves"
                :all-leaves="allLeaves"
                :travel-orders="travelOrders"
                :pass-slips="passSlips"
                :tardiness="tardiness"
                :loading="hrLoading"
                @update:year="handleUpdateHRYear"
            />

            <!-- Documents Section Component -->
            <DocumentsSection
                :documents="documents"
                :search-query="searchQuery"
                :sort-by="sortBy"
                :sort-order="sortOrder"
                :items-per-page="itemsPerPage"
                :current-page="currentPage"
                :expanded-document-id="expandedDocumentId"
                :selected-year="selectedYear"
                :selected-semester="selectedSemester"
                :selected-user="selectedUser"
                :filtered-documents="filteredDocuments"
                :paginated-documents="paginatedDocuments"
                :total-pages="totalPages"
                :available-years="availableYears"
                :available-users="availableUsers"
                :loading="loading"
                :error="error"
                :calculate-processing-time="calculateProcessingTime"
                :get-time-left-text="getTimeLeftText"
                :get-time-left-styles="getTimeLeftStyles"
                :get-custodian-name="getCustodianName"
                :format-duration="formatDuration"
                :get-action-type="getActionType"
                :match-year-and-semester="matchesYearAndSemester"
                @update:searchQuery="handleUpdateSearchQuery"
                @update:itemsPerPage="handleUpdateItemsPerPage"
                @update:currentPage="handleUpdateCurrentPage"
                @update:selectedYear="handleUpdateSelectedYear"
                @update:selectedSemester="handleUpdateSelectedSemester"
                @update:selectedUser="handleUpdateSelectedUser"
                @sort="handleSort"
                @toggleExpanded="toggleExpanded"
                @showReportModal="handleShowReportModal"
            />

            <!-- Statistics Panels Grid -->
            <div class="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
                <!-- User Statistics Component -->
                <UserStatisticsSection
                    :periodLabel="statisticsPeriodLabel"
                    :filteredUserStatistics="filteredUserStatistics"
                    :expandedUserId="expandedUserId"
                    :selectedUserDetails="selectedUserDetails"
                    :formatHours="formatHours"
                    @expandUser="toggleUserExpanded"
                />

                <!-- Document Statistics Component -->
                <DocumentStatisticsSection
                    :periodLabel="statisticsPeriodLabel"
                    :documentProcessingStatistics="documentProcessingStatistics"
                    :expandedDocumentType="expandedDocumentType"
                    :filteredDocuments="filteredDocuments"
                    :formatHours="formatHours"
                    :calculateProcessingTime="calculateProcessingTime"
                    :getTimeLeftText="getTimeLeftText"
                    :getTimeLeftStyles="getTimeLeftStyles"
                    @expandDocumentType="toggleDocumentTypeExpanded"
                />
            </div>

            <!-- Records Summary Panel Component -->
            <RecordsSummaryPanel />

            <!-- Report Modals Component -->
            <ReportModals
                :showReportModal="showReportModal"
                :reportYearValue="reportData.year"
                :reportYears="reportYears"
                :reportAsOfDateValue="reportData.asOfDate"
                :reportDocumentTypeValue="reportData.documentType"
                :reportReviewedByValue="reportData.reviewedBy"
                :reportCertifiedCorrectValue="reportData.certifiedCorrect"
                :availableDocumentTypes="availableDocumentTypes"
                :supervisorUsers="supervisorUsers"
                :administratorUsers="administratorUsers"
                :reportError="reportErrors.submit || reportErrors.general || ''"
                :showSummaryModal="showSummaryModal"
                :summaryMonthValue="summaryData.month"
                :summaryEmploymentTypeValue="summaryData.employmentType"
                :summaryCasualPeriodValue="summaryData.casualPeriod"
                :summaryPreparedByValue="summaryData.preparedBy"
                :summaryCertifiedCorrectValue="summaryData.certifiedCorrect"
                :summaryCertifiedCorrectTitleValue="summaryData.certifiedCorrectTitle"
                :pboStaffEmployees="pboStaffEmployees"
                :defaultPreparedById="currentUserEmployeeId"
                :defaultCertifiedCorrectId="provincialBudgetOfficerId"
                :summaryRemarksValue="summaryData.remarks"
                :administrativeStaffEmployees="administrativeStaffEmployees"
                :summaryError="summaryErrors.submit || summaryErrors.general || ''"
                :lastDayOfMonth="lastDayOfSelectedMonth"
                @update:report-year="(val) => reportData.year = val"
                @update:report-as-of-date="(val) => reportData.asOfDate = val"
                @update:report-document-type="(val) => reportData.documentType = val"
                @update:report-reviewed-by="(val) => reportData.reviewedBy = val"
                @update:report-certified-correct="(val) => reportData.certifiedCorrect = val"
                @update:summary-month="(val) => summaryData.month = val"
                @update:summary-employment-type="(val) => summaryData.employmentType = val"
                @update:summary-casual-period="(val) => summaryData.casualPeriod = val"
                @update:summary-prepared-by="(val) => summaryData.preparedBy = val"
                @update:summary-certified-correct="(val) => summaryData.certifiedCorrect = val"
                @update:summary-certified-correct-title="(val) => summaryData.certifiedCorrectTitle = val"
                @update:summary-remarks="(val) => summaryData.remarks = val"
                @close-report-modal="showReportModal = false"
                @close-summary-modal="showSummaryModal = false"
                @generate-report="generateReport"
                @generate-summary-report="generateSummaryReport"
            />
        </div>

        </AuthenticatedLayout>
</template>

<script setup lang="ts">
import FeatureMapLink from '@/Components/FeatureMapLink.vue';
import GuideButton from '@/Components/GuideButton.vue';
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { employeeOfUser } from '@/Composables/useUserEmployee';
import { isPboStaff, findProvincialBudgetOfficer } from '@/Composables/useOfficials';
import { usePage } from '@inertiajs/vue3';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout.vue';
import PageHead from '@/Components/PageHead.vue';
import HRSummaryPanel from './Partials/HRSummaryPanel.vue';
import MyHRSummary from './Partials/MyHRSummary.vue';
import DocumentsSection from './Partials/DocumentsSection.vue';
import UserStatisticsSection from './Partials/UserStatisticsSection.vue';
import DocumentStatisticsSection from './Partials/DocumentStatisticsSection.vue';
import RecordsSummaryPanel from './Partials/RecordsSummaryPanel.vue';
import ReportModals from './Partials/ReportModals.vue';
import { useDocuments } from './Composables/useDocuments';
import { useHRData } from './Composables/useHRData';
import { useProcessingTime } from './Composables/useProcessingTime';
import { useStatistics } from './Composables/useStatistics';
import { useUtilities } from './Composables/useUtilities';
import { useReports } from './Composables/useReports';

// ============== Initialize Composables ==============
const documentsComposable = useDocuments();
const hrComposable = useHRData();
const utilitiesComposable = useUtilities();

// ============== Computed Properties (before reportsComposable initialization) ==============
const page = usePage();
/** Every employee's leaves (and the full HR summary); without it, the Dashboard shows the user's own summary */
const canViewAllLeaves = computed(() => ((page.props.auth as any)?.permissions || []).includes('leaves.view_all'));
/** The signed-in user's employee */
const ownEmployeeId = computed<number | null>(() => Number((page.props.auth as any)?.user?.employee_id) || null);
const canViewHRSummary = computed(() => ((page.props.auth as any)?.permissions || []).includes('hr_summary.view'));

const supervisorUsers = computed(() => {
    return documentsComposable.users.value.filter(user => user.usertype === 'Supervisor');
});

const administratorUsers = computed(() => {
    return documentsComposable.users.value.filter(user => user.usertype === 'Administrator');
});

// Summary of Leaves, TOs, PS and Tardiness/Undertime: signatories from the PBO staff
const pboStaffEmployees = computed(() =>
    (documentsComposable.employees.value as any[]).filter((emp) => isPboStaff(emp)).sort((a, b) => a.name.localeCompare(b.name))
);
/** Prepared By default: the signed-in user's employee, when PBO staff */
const currentUserEmployeeId = computed(() => {
    const emp = employeeOfUser(pboStaffEmployees.value, (page.props.auth as any)?.user);
    return emp ? emp.id : null;
});
/** Certified Correct default: the Provincial Budget Officer */
const provincialBudgetOfficerId = computed(() => findProvincialBudgetOfficer(pboStaffEmployees.value)?.id ?? null);

const administrativeStaffEmployees = computed(() => {
    const adminUsers = documentsComposable.users.value.filter(user => user.usertype === 'Administrative');
    return adminUsers.map(user => {
        const emp = employeeOfUser(documentsComposable.employees.value, user);
        return emp || { id: user.id, name: user.name, designation: '' };
    });
});

// Get available document types from all documents
const availableDocumentTypes = computed(() => {
    const types = new Set<string>();
    documents.value.forEach(doc => {
        if (doc.document_type) {
            types.add(doc.document_type);
        }
    });
    return Array.from(types).sort();
});

// Now initialize reportsComposable with administrativeStaffEmployees
const reportsComposable = useReports(
    documentsComposable.documents,
    documentsComposable.users,
    documentsComposable.employees,
    hrComposable.leaves,
    hrComposable.travelOrders,
    hrComposable.passSlips,
    hrComposable.tardiness,
    pboStaffEmployees as any,
    hrComposable.timeSlips
);

// ============== Extract States from Composables ==============
const {
    documents,
    searchQuery,
    sortBy,
    sortOrder,
    itemsPerPage,
    currentPage,
    expandedDocumentId,
    loading,
    error,
    selectedYear,
    selectedSemester,
    selectedUser,
    offices,
    municipalities,
    users,
    employees,
    availableYears,
    availableUsers,
    filteredDocuments,
    paginatedDocuments,
    totalPages,
    fetchDocuments,
    toggleExpanded,
    changePage,
    getDocumentsForType,
    getEmployeeDesignation,
    matchesYearAndSemester
} = documentsComposable;

/** Period shown on the statistics panels: they follow the Document Tracking Summary's year and semester */
const statisticsPeriodLabel = computed(() => {
    const semester = selectedSemester.value === 1 ? '1st Semester' : selectedSemester.value === 2 ? '2nd Semester' : '';
    const year = selectedYear.value ? String(selectedYear.value) : 'All Years';
    return semester ? `${year} · ${semester}` : year;
});

const {
    leaves,
    allLeaves,
    travelOrders,
    passSlips,
    tardiness,
    hrLoading,
    selectedHRMonth,
    selectedHRYear,
    expandedHRType,
    fetchLeaves,
    fetchTravelOrders,
    fetchPassSlips,
    fetchTardiness,
    fetchAllHRData,
    currentMonthLeaves,
    availableHRYears,
    currentMonthLeavesByType,
    currentMonthLeavesByTypeWithEmployees,
    currentMonthTravelOrders,
    uniqueEmployeesTravelOrders,
    currentMonthTravelOrdersByEmp,
    currentMonthPassSlips,
    uniqueEmployeesPassSlips,
    currentMonthPassSlipsByEmp,
    currentMonthTardiness,
    uniqueEmployeesTardiness,
    currentMonthTardinessByEmp,
    uniqueLeaveTypes,
    employeeLeavesSummary,
    toggleHRExpanded
} = hrComposable;

const {
    formatHours,
    formatDuration,
    formatDateRange,
    formatInclusiveDates,
    formatTime,
    getOtherLeaveTypes,
    getOtherLeaveTypesMap,
    getActionType
} = utilitiesComposable;

const {
    showReportModal,
    reportData,
    reportYears,
    reportErrors,
    showSummaryModal,
    summaryData,
    summaryErrors,
    months,
    generateReport,
    generateSummaryReport
} = reportsComposable;

// ============== Processing Time and Statistics ==============
const currentTime = ref(new Date());
let timeUpdateInterval: number | null = null;

const processingTimeComposable = useProcessingTime(
    currentTime,
    offices,
    municipalities,
    formatHours,
    users
);

const {
    calculateProcessingTime,
    getTimeLeftText,
    getTimeLeftStyles,
    getCustodianName
} = processingTimeComposable;

// ============== Expand State ==============
const expandedUserId = ref<number | undefined>(undefined);
const expandedDocumentType = ref<string | undefined>(undefined);

// Pass the needed refs to statistics composable
const statisticsComposable = useStatistics(
    documents,
    selectedYear,
    selectedSemester,
    selectedUser,
    expandedUserId,
    expandedDocumentType,
    offices,
    municipalities,
    users
);

const {
    filteredUserStatistics,
    selectedUserDetails,
    documentProcessingStatistics
} = statisticsComposable;

const lastDayOfSelectedMonth = computed(() => {
    if (!summaryData.value.month) return 28;
    const currentYear = new Date().getFullYear();
    return new Date(currentYear, summaryData.value.month, 0).getDate();
});

// ============== Event Handlers ==============
const handleUpdateHRMonth = (val: number) => {
    selectedHRMonth.value = val;
};

const handleUpdateHRYear = (val: number) => {
    selectedHRYear.value = val;
};

const handleUpdateSearchQuery = (val: string) => {
    searchQuery.value = val;
};

const handleUpdateItemsPerPage = (val: number) => {
    itemsPerPage.value = val;
};

const handleUpdateCurrentPage = (val: number) => {
    currentPage.value = val;
};

const handleUpdateSelectedYear = (val: number | null) => {
    selectedYear.value = val;
};

const handleUpdateSelectedSemester = (val: number | null) => {
    selectedSemester.value = val;
};

const handleUpdateSelectedUser = (val: number | null) => {
    selectedUser.value = val;
};

const handleSort = (by: string, order: string) => {
    sortBy.value = by;
    sortOrder.value = order as 'asc' | 'desc';
};

const handleUpdateReportModal = (val: boolean) => {
    showReportModal.value = val;
};

const handleUpdateReportData = (val: any) => {
    reportData.value = val;
};

const handleUpdateReportErrors = (val: any) => {
    reportErrors.value = val;
};

const handleUpdateSummaryModal = (val: boolean) => {
    showSummaryModal.value = val;
};

const handleUpdateSummaryData = (val: any) => {
    summaryData.value = val;
};

const handleUpdateSummaryErrors = (val: any) => {
    summaryErrors.value = val;
};

const handleShowSummaryModal = () => {
    // Set the summary month to the selected HR month from the panel
    summaryData.value = {
        ...summaryData.value,
        month: selectedHRMonth.value !== null ? selectedHRMonth.value + 1 : new Date().getMonth() + 1,
        year: selectedHRYear.value || new Date().getFullYear()
    };
    showSummaryModal.value = true;
};

const handleShowReportModal = () => {
    showReportModal.value = true;
};

const handleGenerateSummaryReport = async () => {
    await generateSummaryReport();
};

// ============== Actions ==============
const toggleUserExpanded = (userIdOrIndex: number | { userId: number }) => {
    const userId = typeof userIdOrIndex === 'object' ? userIdOrIndex.userId : userIdOrIndex;
    expandedUserId.value = expandedUserId.value === userId ? undefined : userId;
};

const toggleDocumentTypeExpanded = (documentType: string) => {
    expandedDocumentType.value = expandedDocumentType.value === documentType ? undefined : documentType;
};

// ============== Lifecycle Hooks ==============
onMounted(async () => {
    try {
        // Fetch all data
        // HR data (leaves, slips, travel orders) is personal data: only loaded for roles allowed to see the HR summary
        await Promise.all([
            fetchDocuments(),
            canViewHRSummary.value ? fetchAllHRData() : Promise.resolve(),
        ]);
    } catch (e) {
        console.error('Error fetching dashboard data:', e);
    }

    // Set up real-time updates
    timeUpdateInterval = setInterval(() => {
        currentTime.value = new Date();
    }, 1000);
});

onUnmounted(() => {
    if (timeUpdateInterval) {
        clearInterval(timeUpdateInterval);
        timeUpdateInterval = null;
    }
});
</script>
