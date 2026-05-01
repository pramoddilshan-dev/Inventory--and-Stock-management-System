<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use Exception;

class ReportController extends Controller
{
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

    public function getTraceabilityReport(Request $request)
    {
        try {
            $start = $request->filled('start_date') ? Carbon::parse($request->query('start_date'))->startOfDay() : Carbon::now()->subMonths(3);
            $end = $request->filled('end_date') ? Carbon::parse($request->query('end_date'))->endOfDay() : Carbon::now()->endOfDay();

            $packingFlow = DB::table('packing_records')
                ->leftJoin('customers', 'packing_records.customer_id', '=', 'customers.id')
                ->select(
                    'packing_records.packing_date as Date',
                    'packing_records.product_name as Product',
                    'packing_records.batch_reference as Batch_Ref',
                    'packing_records.pack_size as Pack_Size',
                    'packing_records.quantity_packed as Qty',
                    'customers.name as Customer_Name',
                    DB::raw("'PACKING' as Flow_Type")
                )
                ->whereBetween('packing_records.packing_date', [$start, $end])
                ->orderBy('packing_records.packing_date', 'desc')
                ->get();

            return response()->json($packingFlow);
        } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    /**
     * NEW: Material Flow Report (In/Out Analytics)
     */
    public function getMaterialFlowReport(Request $request)
    {
        try {
            $start = $request->filled('start_date') ? Carbon::parse($request->query('start_date'))->startOfDay() : Carbon::now()->startOfMonth();
            $end = $request->filled('end_date') ? Carbon::parse($request->query('end_date'))->endOfDay() : Carbon::now()->endOfMonth();

            $flow = DB::table('stock_history')
                ->join('raw_materials', 'stock_history.raw_material_id', '=', 'raw_materials.id')
                ->select(
                    'stock_history.created_at as Date',
                    'raw_materials.item_name as Material',
                    'stock_history.type as Transaction_Type',
                    'stock_history.quantity as Qty',
                    'stock_history.reference_code as Reference',
                    'stock_history.remarks as Note'
                )
                ->whereBetween('stock_history.created_at', [$start, $end])
                ->orderBy('stock_history.created_at', 'desc')
                ->get();

            return response()->json($flow);
        } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }
}