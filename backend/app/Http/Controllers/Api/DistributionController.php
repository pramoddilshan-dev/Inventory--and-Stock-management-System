<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use App\Models\Vehicle;
use App\Models\SalesRep;
use App\Models\VehicleStock;
use App\Models\DailyDispatch;
use App\Models\DailyDispatchItem;

class DistributionController extends Controller
{
    // ==========================================
    // MASTER DATA CONFIGURATIONS
    // ==========================================
    
    public function getVehicles()
    {
        // Load active mobile stores with their corresponding live rolling stock
        $vehicles = Vehicle::with('liveStocks')->get();
        return response()->json(['success' => true, 'data' => $vehicles]);
    }

    public function storeVehicle(Request $request)
    {
        $validated = $request->validate([
            'vehicle_no' => 'required|string|unique:vehicles,vehicle_no',
            'route_area' => 'required|string'
        ]);

        $vehicle = Vehicle::create($validated);
        return response()->json(['success' => true, 'message' => 'Mobile location vehicle registered.', 'data' => $vehicle]);
    }

    public function getSalesReps()
    {
        return response()->json(['success' => true, 'data' => SalesRep::all()]);
    }

    public function storeSalesRep(Request $request)
    {
        $validated = $request->validate([
            'rep_code' => 'required|string|unique:sales_reps,rep_code',
            'name' => 'required|string',
            'phone' => 'required|string'
        ]);

        $rep = SalesRep::create($validated);
        return response()->json(['success' => true, 'message' => 'Sales representative registered.', 'data' => $rep]);
    }

    // ==========================================
    // ☀️ MORNING PROCESS: BULK LOADING LOGIC
    // ==========================================
    
    public function loadStock(Request $request)
    {
        $request->validate([
            'vehicle_id' => 'required|exists:vehicles,id',
            'sales_rep_id' => 'required|exists:sales_reps,id',
            'dispatch_date' => 'required|date',
            'items' => 'required|array|min:1',
            'items.*.final_item_id' => 'required',
            'items.*.new_loaded_qty' => 'required|integer|min:0'
        ]);

        // SAFETY CHECK 1: Ensure vehicle has no un-reconciled outstanding trips pending
        $pendingTrip = DailyDispatch::where('vehicle_id', $request->vehicle_id)
            ->where('status', 'loaded')
            ->exists();

        if ($pendingTrip) {
            return response()->json([
                'success' => false, 
                'message' => 'Dispatch Rejected! This vehicle has an outstanding pending trip that must be reconciled first.'
            ], 422);
        }

        // Generate a cryptographically structured unique Gate Pass identifier
        $gatePassNo = 'GP-' . strtoupper(Str::random(5)) . '-' . date('Ymd');

        DB::beginTransaction();
        try {
            // Create the Master Trip Record
            $dispatch = DailyDispatch::create([
                'dispatch_date' => $request->dispatch_date,
                'gate_pass_no' => $gatePassNo,
                'vehicle_id' => $request->vehicle_id,
                'sales_rep_id' => $request->sales_rep_id,
                'status' => 'loaded',
                'user_id' => auth()->id() ?? 1 // Fallback helper if auth middleware differs
            ]);

            foreach ($request->items as $itemInput) {
                // Skip inputs with zero fresh items unless it has leftovers in rolling inventory
                $newLoaded = (int)$itemInput['new_loaded_qty'];

                // Pull current leftover stock inside the vehicle (Rolling Stock)
                $currentVehicleStock = VehicleStock::where('vehicle_id', $request->vehicle_id)
                    ->where('final_item_id', $itemInput['final_item_id'])
                    ->first();

                $carriedForward = $currentVehicleStock ? $currentVehicleStock->quantity : 0;
                $totalQty = $carriedForward + $newLoaded;

                if ($totalQty <= 0) continue; 

                // ⚠️ BULLETPROOF AUDITING NOTE: Deduct $newLoaded from your MAIN store stock here if applicable.
                // Example: MainProductionStockRepository::deduct($itemInput['final_item_id'], $newLoaded);

                // Record detailed items log
                DailyDispatchItem::create([
                    'dispatch_id' => $dispatch->id,
                    'final_item_id' => $itemInput['final_item_id'],
                    'carried_forward_qty' => $carriedForward,
                    'new_loaded_qty' => $newLoaded,
                    'total_qty' => $totalQty
                ]);

                // Update the dynamic live mobile stock warehouse register
                VehicleStock::updateOrCreate(
                    ['vehicle_id' => $request->vehicle_id, 'final_item_id' => $itemInput['final_item_id']],
                    ['quantity' => $totalQty]
                );
            }

            DB::commit();
            return response()->json(['success' => true, 'message' => 'Lorry stock dispatch generated successfully.', 'gate_pass' => $gatePassNo]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Dispatch error occurred: ' . $e->getMessage());
            return response()->json(['success' => false, 'message' => 'Failed to initialize dispatch routing logs.'], 500);
        }
    }

    // ==========================================
    // 🌙 EVENING PROCESS: RECONCILIATION LOGIC
    // ==========================================
    
    public function reconcileDispatch(Request $request, $id)
    {
        $request->validate([
            'action_type' => 'required|in:carry_forward,unload_to_store',
            'items' => 'required|array',
            'items.*.final_item_id' => 'required',
            'items.*.actual_sales' => 'required|integer|min:0',
            'items.*.damaged_qty' => 'required|integer|min:0',
            'items.*.remaining_qty' => 'required|integer|min:0'
        ]);

        $dispatch = DailyDispatch::where('id', $id)->where('status', 'loaded')->firstOrFail();

        DB::beginTransaction();
        try {
            foreach ($request->items as $itemRecon) {
                $childItem = DailyDispatchItem::where('dispatch_id', $dispatch->id)
                    ->where('final_item_id', $itemRecon['final_item_id'])
                    ->first();

                if (!$childItem) continue;

                // Mathematics Safety Check Verification
                // Total Loaded = Sales + Damaged + Remaining Leftover
                $sumCheck = (int)$itemRecon['actual_sales'] + (int)$itemRecon['damaged_qty'] + (int)$itemRecon['remaining_qty'];
                if ($sumCheck !== $childItem->total_qty) {
                    throw new \Exception("Reconciliation mismatch for item ID: " . $itemRecon['final_item_id'] . ". Computed balances must equate loaded limits.");
                }

                // Update Trip Analytics Logs
                $childItem->update([
                    'actual_sales' => $itemRecon['actual_sales'],
                    'damaged_qty' => $itemRecon['damaged_qty'],
                    'remaining_qty' => $itemRecon['remaining_qty']
                ]);

                // Handle Lorry Live Stock depending on User Selector Action Input Mode
                if ($request->action_type === 'carry_forward') {
                    // Retain leftovers as rolling active inventory inside the truck for next shift
                    VehicleStock::updateOrCreate(
                        ['vehicle_id' => $dispatch->vehicle_id, 'final_item_id' => $itemRecon['final_item_id']],
                        ['quantity' => $itemRecon['remaining_qty']]
                    );
                } else {
                    // Option B: Completely Unload and clean truck back to primary warehouse factory stock
                    VehicleStock::updateOrCreate(
                        ['vehicle_id' => $dispatch->vehicle_id, 'final_item_id' => $itemRecon['final_item_id']],
                        ['quantity' => 0]
                    );

                    // ⚠️ AUDITING NOTE: Return $itemRecon['remaining_qty'] back into your MAIN store inventory database records here.
                    // Example: MainProductionStockRepository::credit($itemRecon['final_item_id'], $itemRecon['remaining_qty']);
                }
            }

            // Update Master Status flag tracking parameters
            $dispatch->status = $request->action_type === 'carry_forward' ? 'reconciled' : 'unloaded';
            $dispatch->save();

            DB::commit();
            return response()->json(['success' => true, 'message' => 'Evening stock clearance authenticated and closed successfully.']);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
        }
    }

    public function getPendingDispatches()
    {
        // Fetches active dispatches pending evening reconciliation tracking
        $logs = DailyDispatch::with(['vehicle', 'salesRep', 'items'])
            ->where('status', 'loaded')
            ->orderBy('id', 'DESC')
            ->get();

        return response()->json(['success' => true, 'data' => $logs]);
    }
}