<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use Exception;

class ReportController extends Controller
{
    /**
     * Advanced Costing & Valuation Report
     */
    public function getCostAnalytics(Request $request)
    {
        try {
            $start = $request->query('start_date') ? Carbon::parse($request->query('start_date')) : Carbon::now()->startOfMonth();
            $end = $request->query('end_date') ? Carbon::parse($request->query('end_date')) : Carbon::now()->endOfMonth();

            // Total Purchase Value for the period
            $totalPurchase = DB::table('brn_items')
                ->join('brn_headers', 'brn_items.brn_header_id', '=', 'brn_headers.id')
                ->whereBetween('brn_headers.purchase_date', [$start, $end])
                ->sum(DB::raw('purchase_price * quantity'));

            // Spending by Category
            $byCategory = DB::table('brn_items')
                ->join('raw_materials', 'brn_items.raw_material_id', '=', 'raw_materials.id')
                ->select('raw_materials.category', 
                    DB::raw('SUM(purchase_price * quantity) as total_spent'),
                    DB::raw('COUNT(*) as item_count'))
                ->groupBy('raw_materials.category')
                ->get();

            // Live Inventory Valuation
            $inventoryValuation = DB::table('stocks')
                ->join('raw_materials', 'stocks.raw_material_id', '=', 'raw_materials.id')
                ->select(
                    'raw_materials.item_name',
                    'stocks.location',
                    DB::raw('SUM(stocks.quantity) as current_qty'),
                    DB::raw('SUM(stocks.quantity * stocks.unit_cost) as total_value')
                )
                ->groupBy('raw_materials.item_name', 'stocks.location')
                ->get();

            return response()->json([
                'summary' => [
                    'total_spending' => round($totalPurchase, 2),
                    'total_inventory_value' => round($inventoryValuation->sum('total_value'), 2),
                    'active_categories' => $byCategory->count(),
                ],
                'by_category' => $byCategory,
                'valuation' => $inventoryValuation,
                'period' => ['start' => $start->toDateString(), 'end' => $end->toDateString()]
            ]);
        } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * Detailed Export-Ready Stock Report - FIXED QUERY
     */
    public function getStockReports() 
    {
        try {
            // Join only with raw_materials to be safe
            $stocks = DB::table('stocks')
                ->join('raw_materials', 'stocks.raw_material_id', '=', 'raw_materials.id')
                ->select(
                    'raw_materials.item_name as Material',
                    'raw_materials.category as Category',
                    'stocks.batch_number as Batch',
                    'stocks.quantity as Qty',
                    'raw_materials.unit_of_measure as UOM',
                    'stocks.unit_cost as Unit_Price',
                    DB::raw('(stocks.quantity * stocks.unit_cost) as Stock_Value'),
                    'stocks.location as Location',
                    'stocks.expiry_date as Expiry'
                )
                ->where('stocks.quantity', '>', 0)
                ->orderBy('stocks.location', 'desc')
                ->get();

            return response()->json($stocks);
        } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    public function getTraceabilityReport()
    {
        try {
            $traceability = DB::table('blending_records')
                ->join('raw_materials', 'blending_records.raw_material_id', '=', 'raw_materials.id')
                ->select(
                    'blending_records.created_at as Date',
                    'raw_materials.item_name as Material',
                    'blending_records.input_batch_number as In_Batch',
                    'blending_records.new_batch_number as Out_Batch',
                    'blending_records.input_weight as In_Qty',
                    'blending_records.output_weight as Out_Qty',
                    DB::raw('(input_weight - output_weight) as Loss')
                )->orderBy('Date', 'desc')->get();

            return response()->json($traceability);
        } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }
}