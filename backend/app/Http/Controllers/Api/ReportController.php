<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use Exception;

class ReportController extends Controller
{
    // ... (getCostAnalytics and getStockReports remain the same to avoid breaking anything)

    public function getCostAnalytics(Request $request)
    {
        try {
            $start = $request->filled('start_date') ? Carbon::parse($request->query('start_date'))->startOfDay() : Carbon::now()->startOfMonth();
            $end = $request->filled('end_date') ? Carbon::parse($request->query('end_date'))->endOfDay() : Carbon::now()->endOfMonth();

            $totalPurchase = DB::table('brn_items')
                ->join('brn_headers', 'brn_items.brn_header_id', '=', 'brn_headers.id')
                ->whereBetween('brn_headers.purchase_date', [$start, $end])
                ->sum(DB::raw('purchase_price * quantity'));

            $byCategory = DB::table('brn_items')
                ->join('brn_headers', 'brn_items.brn_header_id', '=', 'brn_headers.id')
                ->join('raw_materials', 'brn_items.raw_material_id', '=', 'raw_materials.id')
                ->whereBetween('brn_headers.purchase_date', [$start, $end])
                ->select(
                    'raw_materials.category', 
                    DB::raw('SUM(brn_items.purchase_price * brn_items.quantity) as total_spent'),
                    DB::raw('COUNT(*) as item_count')
                )
                ->groupBy('raw_materials.category')
                ->get();

            $inventoryValuation = DB::table('stocks')
                ->join('raw_materials', 'stocks.raw_material_id', '=', 'raw_materials.id')
                ->select(
                    'raw_materials.item_name',
                    'stocks.location',
                    DB::raw('SUM(stocks.quantity) as current_qty'),
                    DB::raw('SUM(stocks.quantity * stocks.unit_cost) as total_value')
                )
                ->where('stocks.quantity', '>', 0)
                ->groupBy('raw_materials.item_name', 'stocks.location')
                ->get();

            $detailedCosts = DB::table('brn_items')
                ->join('brn_headers', 'brn_items.brn_header_id', '=', 'brn_headers.id')
                ->join('raw_materials', 'brn_items.raw_material_id', '=', 'raw_materials.id')
                ->select(
                    'brn_headers.brn_code as BRN_No',
                    'brn_headers.purchase_date as Added_Date',
                    'raw_materials.item_name as Material_Name',
                    'raw_materials.unit_of_measure as UOM',
                    'brn_items.quantity as Qty',
                    'brn_items.purchase_price as Unit_Price',
                    DB::raw('(brn_items.quantity * brn_items.purchase_price) as Total_Cost')
                )
                ->whereBetween('brn_headers.purchase_date', [$start, $end])
                ->orderBy('brn_headers.purchase_date', 'desc')
                ->get();

            return response()->json([
                'summary' => [
                    'total_spending' => round($totalPurchase, 2),
                    'total_inventory_value' => round($inventoryValuation->sum('total_value'), 2),
                    'active_categories' => $byCategory->count(),
                ],
                'by_category' => $byCategory,
                'valuation' => $inventoryValuation,
                'detailed_costs' => $detailedCosts,
                'period' => ['start' => $start->toDateString(), 'end' => $end->toDateString()]
            ]);

        } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    public function getStockReports(Request $request) 
    {
        try {
            $start = $request->filled('start_date') ? Carbon::parse($request->query('start_date'))->startOfDay() : Carbon::now()->startOfMonth();
            $end = $request->filled('end_date') ? Carbon::parse($request->query('end_date'))->endOfDay() : Carbon::now()->endOfMonth();

            $stocks = DB::table('stocks')
                ->join('raw_materials', 'stocks.raw_material_id', '=', 'raw_materials.id')
                ->select(
                    'stocks.batch_number as Batch_No',
                    'stocks.created_at as Added_Date',
                    'raw_materials.item_name as Material_Name',
                    'raw_materials.category as Category',
                    'stocks.expiry_date as Expire_Date',
                    'raw_materials.unit_of_measure as UOM',
                    'stocks.quantity as Qty',
                    'stocks.unit_cost as Unit_Price',
                    DB::raw('(stocks.quantity * stocks.unit_cost) as Total_Cost'),
                    'stocks.location as Location'
                )
                ->whereBetween('stocks.created_at', [$start, $end])
                ->orderBy('stocks.created_at', 'desc')
                ->get();

            return response()->json($stocks);
        } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    public function getTraceabilityReport()
    {
        try {
            // 1. Blending Flows (Raw -> Intermediate)
            $blendingFlow = DB::table('blending_records')
                ->join('raw_materials', 'blending_records.raw_material_id', '=', 'raw_materials.id')
                // Join stocks to get unit cost for input
                ->leftJoin('stocks', function($join) {
                    $join->on('blending_records.raw_material_id', '=', 'stocks.raw_material_id')
                         ->on('blending_records.input_batch_number', '=', 'stocks.batch_number');
                })
                ->select(
                    'blending_records.blending_date as Date',
                    'raw_materials.item_name as Material',
                    'blending_records.input_batch_number as In_Batch',
                    'blending_records.new_batch_number as Out_Batch',
                    'blending_records.input_weight as Qty',
                    DB::raw("'Raw to Intermediate' as Flow_Type"),
                    'stocks.unit_cost as Unit_Price',
                    DB::raw('(blending_records.input_weight * stocks.unit_cost) as Total_Value')
                );

            // 2. Kitchen Issue Flows (Raw/Intermediate -> Kitchen)
            $kitchenFlow = DB::table('kitchen_issues')
                ->join('raw_materials', 'kitchen_issues.raw_material_id', '=', 'raw_materials.id')
                ->leftJoin('stocks', function($join) {
                    $join->on('kitchen_issues.raw_material_id', '=', 'stocks.raw_material_id')
                         ->on('kitchen_issues.batch_number', '=', 'stocks.batch_number');
                })
                ->select(
                    'kitchen_issues.issue_date as Date',
                    'raw_materials.item_name as Material',
                    'kitchen_issues.batch_number as In_Batch',
                    DB::raw("'KITCHEN' as Out_Batch"),
                    'kitchen_issues.quantity as Qty',
                    DB::raw("CONCAT(kitchen_issues.source_level, ' to Kitchen') as Flow_Type"),
                    'stocks.unit_cost as Unit_Price',
                    DB::raw('(kitchen_issues.quantity * stocks.unit_cost) as Total_Value')
                );

            // Combine both using Union
            $fullFlow = $blendingFlow->unionAll($kitchenFlow)
                ->orderBy('Date', 'desc')
                ->get();

            return response()->json($fullFlow);
        } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }
}