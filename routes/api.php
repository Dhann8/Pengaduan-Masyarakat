<?php

use App\Http\Controllers\Api\AdminAnalyticsController;
use App\Http\Controllers\Api\AdminCategoryController;
use App\Http\Controllers\Api\AdminComplaintController;
use App\Http\Controllers\Api\AdminDashboardController;
use App\Http\Controllers\Api\AdminDepartmentController;
use App\Http\Controllers\Api\AdminMasterConfigController;
use App\Http\Controllers\Api\AdminNotificationController;
use App\Http\Controllers\Api\AdminRegionController;
use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CitizenComplaintController;
use App\Http\Controllers\Api\OfficerComplaintController;
use App\Http\Controllers\Api\PublicComplaintController;
use App\Http\Controllers\Api\SecurityController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {

    // PUBLIC API (Landing Page & Peta Publik)
    Route::prefix('public')->group(function () {
        Route::get('/complaints', [PublicComplaintController::class, 'index']);
        Route::get('/complaints/{ticketCode}', [PublicComplaintController::class, 'show']);
        Route::get('/disaster-alerts', [PublicComplaintController::class, 'disasterAlerts']);
        Route::get('/map-markers', [PublicComplaintController::class, 'mapMarkers']);
        Route::get('/statistics', [PublicComplaintController::class, 'statistics']);
        Route::get('/categories', [PublicComplaintController::class, 'categories']);
        Route::get('/departments', [PublicComplaintController::class, 'departments']);
        Route::get('/districts', [PublicComplaintController::class, 'districts']);
        Route::get('/districts/{districtId}/villages', [PublicComplaintController::class, 'villages']);
        Route::post('/complaints/{ticketCode}/support', [PublicComplaintController::class, 'support']);
    });

    // Tracking Cepat Nomor Tiket
    Route::get('/track/{ticketCode}', [PublicComplaintController::class, 'track']);

    // Kirim Pengaduan Warga (Wajib login dengan akun terverifikasi)
    Route::post('/complaints', [CitizenComplaintController::class, 'store'])->middleware('auth:sanctum');

    // AUTHENTICATION (Sanctum)
    Route::prefix('auth')->group(function () {
        Route::post('/register/send-otp', [AuthController::class, 'sendRegisterOtp']);
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login']);

        Route::middleware('auth:sanctum')->group(function () {
            Route::get('/me', [AuthController::class, 'me']);
            Route::post('/logout', [AuthController::class, 'logout']);
        });
    });

    // CITIZEN / MASYARAKAT AREA
    Route::middleware('auth:sanctum')->prefix('citizen')->group(function () {
        Route::get('/complaints', [CitizenComplaintController::class, 'myComplaints']);
        Route::post('/complaints/{ticketCode}/rating', [CitizenComplaintController::class, 'feedback']);
    });

    // OPD / PETUGAS LAPANGAN AREA
    Route::middleware('auth:sanctum')->prefix('officer')->group(function () {
        Route::get('/assignments', [OfficerComplaintController::class, 'assignments']);
        Route::post('/complaints/{ticketCode}/progress', [OfficerComplaintController::class, 'updateProgress']);
    });

    // EXECUTIVE ADMIN AREA
    Route::prefix('admin')->group(function () {
        // Metrik & Dashboard
        Route::get('/dashboard/metrics', [AdminComplaintController::class, 'metrics']);
        Route::get('/complaints', [AdminComplaintController::class, 'index']);
        Route::get('/complaints/{ticketCode}', [AdminComplaintController::class, 'show']);
        Route::post('/complaints/{ticketCode}/verify', [AdminComplaintController::class, 'verify']);
        Route::patch('/complaints/{ticketCode}/status', [AdminComplaintController::class, 'updateStatus']);
        Route::post('/complaints/{ticketCode}/sla-warning', [AdminComplaintController::class, 'sendSlaWarning']);
        Route::delete('/complaints/{ticketCode}', [AdminComplaintController::class, 'destroy']);
        // Master Data Dinas (Departments)
        Route::get('/departments', [AdminDepartmentController::class, 'index']);
        Route::post('/departments', [AdminDepartmentController::class, 'store']);
        Route::get('/departments/{id}', [AdminDepartmentController::class, 'show']);
        Route::put('/departments/{id}', [AdminDepartmentController::class, 'update']);
        Route::delete('/departments/{id}', [AdminDepartmentController::class, 'destroy']);

        // Master Data Kategori (Categories)
        Route::get('/categories', [AdminCategoryController::class, 'index']);
        Route::post('/categories', [AdminCategoryController::class, 'store']);
        Route::get('/categories/{id}', [AdminCategoryController::class, 'show']);
        Route::put('/categories/{id}', [AdminCategoryController::class, 'update']);
        Route::delete('/categories/{id}', [AdminCategoryController::class, 'destroy']);

        // Master Klasifikasi, Tingkat Prioritas & SLA, Alasan Penolakan & Pengaturan Global
        Route::get('/complaint-classifications', [AdminMasterConfigController::class, 'classifications']);
        Route::post('/complaint-classifications', [AdminMasterConfigController::class, 'storeClassification']);
        Route::put('/complaint-classifications/{id}', [AdminMasterConfigController::class, 'updateClassification']);
        Route::delete('/complaint-classifications/{id}', [AdminMasterConfigController::class, 'destroyClassification']);

        Route::get('/urgency-levels', [AdminMasterConfigController::class, 'urgencyLevels']);
        Route::post('/urgency-levels', [AdminMasterConfigController::class, 'storeUrgencyLevel']);
        Route::put('/urgency-levels/{id}', [AdminMasterConfigController::class, 'updateUrgencyLevel']);
        Route::delete('/urgency-levels/{id}', [AdminMasterConfigController::class, 'destroyUrgencyLevel']);

        Route::get('/rejection-reasons', [AdminMasterConfigController::class, 'rejectionReasons']);
        Route::post('/rejection-reasons', [AdminMasterConfigController::class, 'storeRejectionReason']);
        Route::put('/rejection-reasons/{id}', [AdminMasterConfigController::class, 'updateRejectionReason']);
        Route::delete('/rejection-reasons/{id}', [AdminMasterConfigController::class, 'destroyRejectionReason']);
        Route::get('/system-settings', [AdminMasterConfigController::class, 'systemSettings']);
        Route::put('/system-settings/{key}', [AdminMasterConfigController::class, 'updateSystemSetting']);

        // Master Data Pengguna (Users)
        Route::get('/users', [AdminUserController::class, 'index']);
        Route::post('/users', [AdminUserController::class, 'store']);
        Route::put('/users/{id}', [AdminUserController::class, 'update']);
        Route::delete('/users/{id}', [AdminUserController::class, 'destroy']);

        // Master Data Sebaran Wilayah (Kluster, Kecamatan, Desa/Kelurahan)
        Route::get('/regions/summary', [AdminRegionController::class, 'summary']);
        Route::get('/regions', [AdminRegionController::class, 'index']);

        Route::get('/region-clusters', [AdminRegionController::class, 'indexClusters']);
        Route::post('/region-clusters', [AdminRegionController::class, 'storeCluster']);
        Route::put('/region-clusters/{id}', [AdminRegionController::class, 'updateCluster']);
        Route::delete('/region-clusters/{id}', [AdminRegionController::class, 'destroyCluster']);

        Route::get('/districts', [AdminRegionController::class, 'indexDistricts']);
        Route::post('/districts', [AdminRegionController::class, 'storeDistrict']);
        Route::put('/districts/{id}', [AdminRegionController::class, 'updateDistrict']);
        Route::delete('/districts/{id}', [AdminRegionController::class, 'destroyDistrict']);

        Route::get('/villages', [AdminRegionController::class, 'indexVillages']);
        Route::post('/villages', [AdminRegionController::class, 'storeVillage']);
        Route::put('/villages/{id}', [AdminRegionController::class, 'updateVillage']);
        Route::delete('/villages/{id}', [AdminRegionController::class, 'destroyVillage']);

        // Eksekutif Analitik Data dari Database
        Route::get('/analytics/overview', [AdminDashboardController::class, 'overview']);
        Route::get('/analytics/csat', [AdminAnalyticsController::class, 'csat']);
        Route::get('/analytics/trends', [AdminAnalyticsController::class, 'trends']);
        Route::get('/analytics/regions', [AdminAnalyticsController::class, 'regions']);
        Route::get('/analytics/opd', [AdminAnalyticsController::class, 'opd']);

        // Notifikasi Terpadu Real-time dari Database
        Route::get('/notifications', [AdminNotificationController::class, 'index']);
        Route::patch('/notifications/{id}/read', [AdminNotificationController::class, 'markAsRead']);
        Route::patch('/notifications/{id}/toggle', [AdminNotificationController::class, 'toggleRead']);
        Route::post('/notifications/mark-all-read', [AdminNotificationController::class, 'markAllAsRead']);
        Route::delete('/notifications/{id}', [AdminNotificationController::class, 'destroy']);
        Route::delete('/notifications', [AdminNotificationController::class, 'clearAll']);
    });

    // SYSTEM SECURITY & PROTECTION AUDIT
    Route::prefix('security')->group(function () {
        Route::get('/health', [SecurityController::class, 'systemHealth']);
        Route::post('/validate', [SecurityController::class, 'validatePayload']);
        Route::get('/verify-session', [SecurityController::class, 'verifySession']);
    });
});
