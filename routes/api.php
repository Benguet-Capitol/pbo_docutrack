<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\DocumentController;
use App\Http\Controllers\Api\RecordController;
use App\Http\Controllers\Api\PassSlipController;
use App\Http\Controllers\Api\TimeSlipController;
use App\Http\Controllers\Api\TravelOrderController;
use App\Http\Controllers\Api\LeaveController;
use App\Http\Controllers\Api\TardinessController;
use App\Http\Controllers\Api\CertificateOfAppearanceController;
use App\Http\Controllers\Api\TrashController;
use App\Http\Controllers\Api\ActivityLogController;

// Users, Employees, Offices, Municipalities and Records CRUD live in routes/web.php.
// Every route here requires a signed-in user. Reads are open to any signed-in user;
// writes require the matching RoleService permission (see App\Http\Middleware\EnsurePermission).

Route::middleware(['web', 'auth'])->get('/user/current', [UserController::class, 'getCurrentUser']);

// Shared Records API (read-only) for other PBO systems, e.g. pbo-registryV2's Archives: no session, an API key instead
// (X-API-Key, keys in RECORDS_API_KEYS). Only the shared record categories; see docs/records-api.md.
Route::prefix('v1/records')->middleware(['api.key:records', 'throttle:120,1'])->group(function () {
    Route::get('/categories', [\App\Http\Controllers\Api\V1\SharedRecordController::class, 'categories']);
    Route::get('/deleted', [\App\Http\Controllers\Api\V1\SharedRecordController::class, 'deleted']);
    Route::get('/', [\App\Http\Controllers\Api\V1\SharedRecordController::class, 'index']);
    Route::get('/{id}', [\App\Http\Controllers\Api\V1\SharedRecordController::class, 'show'])->whereNumber('id');
    Route::get('/{id}/file', [\App\Http\Controllers\Api\V1\SharedRecordController::class, 'file'])->whereNumber('id');
});

// Shared Leaves API (read-only): one employee's leave summary for a year, e.g. on their pbo-registryV2 profile.
// Its own keys (LEAVES_API_KEYS); the employee by HRIS employee ID. See docs/leaves-api.md.
Route::prefix('v1/leaves')->middleware(['api.key:leaves', 'throttle:120,1'])->group(function () {
    Route::get('/employees/{employeeId}', [\App\Http\Controllers\Api\V1\SharedLeaveController::class, 'summary']);
});

// Shared Locator API (read-only): where PBO staff are, per day, e.g. on pbo-registryV2's Locator Chart page.
// Its own keys (LOCATOR_API_KEYS); computed statuses only. See docs/locator-api.md.
Route::prefix('v1/locator')->middleware(['api.key:locator', 'throttle:120,1'])->group(function () {
    Route::get('/', [\App\Http\Controllers\Api\V1\SharedLocatorController::class, 'index']);
});

// Shared Filing API: PBO staff file and edit their own leaves, pass slips, time slips and tardiness, e.g. from their pbo-registryV2
// profile. Its own keys (FILING_API_KEYS); the employee by HRIS employee ID. See docs/filing-api.md.
Route::prefix('v1/filing/employees/{employeeId}')->middleware(['api.key:filing', 'throttle:60,1'])->group(function () {
    Route::get('/', [\App\Http\Controllers\Api\V1\SharedFilingController::class, 'index']);
    Route::post('/{module}', [\App\Http\Controllers\Api\V1\SharedFilingController::class, 'store'])->whereIn('module', ['leaves', 'pass-slips', 'time-slips', 'tardiness']);
    Route::put('/{module}/{id}', [\App\Http\Controllers\Api\V1\SharedFilingController::class, 'update'])->whereIn('module', ['leaves', 'pass-slips', 'time-slips', 'tardiness']);
    Route::get('/{module}/{id}/print', [\App\Http\Controllers\Api\V1\SharedFilingController::class, 'printUrl'])->whereIn('module', ['leaves', 'pass-slips', 'time-slips', 'tardiness', 'travel-orders']);
});

// Documents API
Route::middleware(['web', 'auth'])->group(function () {
    // More specific routes first
    Route::get('/documents/generate/tracking-no', [DocumentController::class, 'generateTrackingNo'])->middleware('permission:documents.create');

    // General routes
    Route::get('/documents', [DocumentController::class, 'index']);
    Route::post('/documents', [DocumentController::class, 'store'])->middleware('permission:documents.create');
    Route::put('/documents/{id}', [DocumentController::class, 'update'])->middleware('permission:documents.edit');
    Route::get('/documents/{id}/transactions', [DocumentController::class, 'getTransactions']);
    Route::post('/documents/{id}/forward', [DocumentController::class, 'forward'])->middleware('permission:documents.forward');
    Route::post('/documents/{id}/receive', [DocumentController::class, 'receive'])->middleware('permission:documents.receive');
    Route::post('/documents/{id}/finalize', [DocumentController::class, 'finalize'])->middleware('permission:documents.finalize,documents.finalize_budget_proposals,documents.view'); // a Budget Proposal's creator too (checked in the controller)
    Route::delete('/documents/{id}', [DocumentController::class, 'destroy'])->middleware('permission:documents.delete');

    // Document Checklist API (saved when a document is created and when it is edited)
    Route::get('/documents/checklist/template/{documentType}', [DocumentController::class, 'getChecklistTemplate']);
    Route::post('/documents/{id}/checklist/save', [DocumentController::class, 'saveChecklist'])->middleware('permission:documents.create,documents.edit');
    Route::get('/documents/{id}/checklist/records', [DocumentController::class, 'getChecklistRecords']);
});

// Records API (CRUD is in routes/web.php)
Route::middleware(['web', 'auth'])->group(function () {
    Route::get('/records/generate/record-no', [RecordController::class, 'generateRecordNo'])->middleware('permission:records.create');
});

// Pass Slips API
Route::middleware(['web', 'auth'])->group(function () {
    Route::get('/pass-slips', [PassSlipController::class, 'index'])->middleware('permission:pass_slips.view,hr_summary.view,locator_chart.view');
    Route::post('/pass-slips', [PassSlipController::class, 'store'])->middleware('permission:pass_slips.create');
    Route::put('/pass-slips/{passSlip}', [PassSlipController::class, 'update'])->middleware('permission:pass_slips.edit');
    Route::delete('/pass-slips/{passSlip}', [PassSlipController::class, 'destroy'])->middleware('permission:pass_slips.delete');
});

// Time Slips API
Route::middleware(['web', 'auth'])->group(function () {
    Route::get('/time-slips', [TimeSlipController::class, 'index'])->middleware('permission:time_slips.view,hr_summary.view');
    Route::post('/time-slips', [TimeSlipController::class, 'store'])->middleware('permission:time_slips.create');
    Route::put('/time-slips/{timeSlip}', [TimeSlipController::class, 'update'])->middleware('permission:time_slips.edit');
    Route::delete('/time-slips/{timeSlip}', [TimeSlipController::class, 'destroy'])->middleware('permission:time_slips.delete');
});

// Certificate of Appearance API
Route::middleware(['web', 'auth'])->group(function () {
    Route::get('/certificate-of-appearances', [CertificateOfAppearanceController::class, 'index']);
    Route::post('/certificate-of-appearances', [CertificateOfAppearanceController::class, 'store'])->middleware('permission:certificate_of_appearances.create');
    Route::put('/certificate-of-appearances/{certificateOfAppearance}', [CertificateOfAppearanceController::class, 'update'])->middleware('permission:certificate_of_appearances.edit');
    Route::delete('/certificate-of-appearances/{certificateOfAppearance}', [CertificateOfAppearanceController::class, 'destroy'])->middleware('permission:certificate_of_appearances.delete');
});

// Travel Orders API
Route::middleware(['web', 'auth'])->group(function () {
    Route::get('/travel-orders', [TravelOrderController::class, 'index'])->middleware('permission:travel_orders.view,hr_summary.view,locator_chart.view');
    Route::post('/travel-orders', [TravelOrderController::class, 'store'])->middleware('permission:travel_orders.create');
    Route::put('/travel-orders/{travelOrder}', [TravelOrderController::class, 'update'])->middleware('permission:travel_orders.edit');
    Route::delete('/travel-orders/{travelOrder}', [TravelOrderController::class, 'destroy'])->middleware('permission:travel_orders.delete');
    Route::post('/travel-orders/{travelOrder}/trip-ticket', [TravelOrderController::class, 'tripTicket'])->middleware('permission:travel_orders.view');
});

// Leaves API
Route::middleware(['web', 'auth'])->group(function () {
    Route::get('/leaves', [LeaveController::class, 'index'])->middleware('permission:leaves.view,hr_summary.view,locator_chart.view');
    Route::get('/leaves/{leave}/form', [LeaveController::class, 'exportForm'])->middleware('permission:leaves.view');
    Route::get('/leaves/control-numbers', [LeaveController::class, 'controlNumbers'])->middleware('permission:leaves.create,leaves.edit');
    Route::get('/leaves/employee-salary/{employee}', [LeaveController::class, 'employeeSalary'])->middleware('permission:leaves.create,leaves.edit');
    Route::post('/leaves', [LeaveController::class, 'store'])->middleware('permission:leaves.create');
    Route::put('/leaves/{leave}', [LeaveController::class, 'update'])->middleware('permission:leaves.edit');
    Route::delete('/leaves/{leave}', [LeaveController::class, 'destroy'])->middleware('permission:leaves.delete');
});

// Tardiness/Undertime API
Route::middleware(['web', 'auth'])->group(function () {
    Route::get('/tardiness', [TardinessController::class, 'index'])->middleware('permission:tardiness.view,hr_summary.view,locator_chart.view');
    Route::post('/tardiness', [TardinessController::class, 'store'])->middleware('permission:tardiness.create');
    Route::put('/tardiness/{tardiness}', [TardinessController::class, 'update'])->middleware('permission:tardiness.edit');
    Route::delete('/tardiness/{tardiness}', [TardinessController::class, 'destroy'])->middleware('permission:tardiness.delete');
});

// Trash API
Route::middleware(['web', 'auth'])->group(function () {
    // Used by every create form to skip control numbers reserved by trashed records
    Route::get('/trash/control-numbers/{module}', [TrashController::class, 'controlNumbers']);

    Route::middleware('permission:trash.manage')->group(function () {
        Route::get('/trash', [TrashController::class, 'index']);
        Route::get('/trash/modules', [TrashController::class, 'modules']);
        Route::post('/trash/restore', [TrashController::class, 'restore']);
        Route::post('/trash/force-delete', [TrashController::class, 'forceDelete'])->middleware('throttle:10,1');
    });
});

// Activity Logs API
Route::middleware(['web', 'auth', 'permission:activity_logs.view'])->group(function () {
    Route::get('/activity-logs', [ActivityLogController::class, 'index']);
    Route::get('/activity-logs/filters', [ActivityLogController::class, 'filters']);
    Route::get('/activity-logs/export', [ActivityLogController::class, 'export']);
});
