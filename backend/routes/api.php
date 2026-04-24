<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Controllers Import
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\SupplierController;
use App\Http\Controllers\Api\RawMaterialController;
use App\Http\Controllers\Api\BrnController;
use App\Http\Controllers\Api\StockController;
use App\Http\Controllers\Api\BlendingController;
use App\Http\Controllers\Api\KitchenController;
use App\Http\Controllers\Api\PackingController;
use App\Http\Controllers\Api\BrandController;
use App\Http\Controllers\Api\ReportController; 

/*
|--------------------------------------------------------------------------
| Public Routes
|--------------------------------------------------------------------------
*/
Route::post('/login', [AuthController::class, 'login']);

/*
|--------------------------------------------------------------------------
| Protected Routes (Auth Required)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->group(function () {
    
    // Auth & User
    Route::get('/user', function (Request $request) {
        return $request->user();
    });
    Route::post('/logout', [AuthController::class, 'logout']);

    // Dashboard
    Route::get('/reports/dashboard-stats', [ReportController::class, 'getDashboardStats']);
    Route::get('/dashboard-stats', [DashboardController::class, 'getStats']);

    // Masters & Resources
    Route::apiResource('brands', BrandController::class);
    Route::apiResource('suppliers', SupplierController::class);
    Route::apiResource('materials', RawMaterialController::class);
    
    // Manual Resource Overrides/Extras
    Route::put('/materials/{id}', [RawMaterialController::class, 'update']);
    Route::delete('/materials/{id}', [RawMaterialController::class, 'destroy']);
    Route::delete('/suppliers/{id}', [SupplierController::class, 'destroy']);

    // Inventory & BRN
    Route::apiResource('brn', BrnController::class);
    Route::apiResource('stock', StockController::class);
    Route::get('/stocks', [StockController::class, 'index']); // For compatibility
    Route::get('/stocks/location/{location}', [StockController::class, 'getByLocation']);

    // Blending & Production
    Route::apiResource('blending', BlendingController::class);
    Route::apiResource('kitchen-issue', KitchenController::class);
    Route::apiResource('packing', PackingController::class);
    
    // Additional Production Routes
    Route::get('/kitchen-issues', [KitchenController::class, 'index']);
    Route::get('/packing-records', [PackingController::class, 'index']);

    // Reports Section
    Route::prefix('reports')->group(function () {
        Route::get('/costs', [ReportController::class, 'getCostAnalytics']);
        Route::get('/stocks', [ReportController::class, 'getStockReports']);
        Route::get('/kitchen-summary', [ReportController::class, 'getKitchenSummary']);
        Route::get('/batch-flow/{batch}', [ReportController::class, 'getBatchFlow']);
        Route::get('/supplier-costs', [ReportController::class, 'getSupplierCosts']);
        Route::get('/weekly-costs', [ReportController::class, 'getWeeklyCosts']);
        Route::get('/traceability', [ReportController::class, 'getTraceabilityReport']);
    });
});