import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Distribution = () => {
  // Navigation Tabs state: dispatch (Morning), reconcile (Evening), master (Setup)
  const [activeTab, setActiveTab] = useState('dispatch'); 
  const [masterSubTab, setMasterSubTab] = useState('vehicle'); // vehicle or rep inside master tab
  const [searchQuery, setSearchQuery] = useState('');

  // Helper to get current local date string (YYYY-MM-DD)
  const getCurrentDateString = () => {
    return new Date().toISOString().slice(0, 10);
  };

  // 📝 MASTER FORM STATES
  const [vehicleForm, setVehicleForm] = useState({ vehicle_no: '', route_area: '' });
  const [repForm, setRepForm] = useState({ rep_code: '', name: '', phone: '' });
  
  // ☀️ MORNING DISPATCH FORM STATE
  const [dispatchForm, setDispatchForm] = useState({
    vehicle_id: '',
    sales_rep_id: '',
    dispatch_date: getCurrentDateString()
  });

  // 🌙 EVENING RECONCILIATION STATE
  const [selectedDispatch, setSelectedDispatch] = useState(null);
  const [reconcileActionType, setReconcileActionType] = useState('carry_forward'); // carry_forward or unload_to_store
  const [reconcileItems, setReconcileItems] = useState([]); // holds array of item balances being edited

  // DATA STORAGE STATES
  const [masterItems, setMasterItems] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [salesReps, setSalesReps] = useState([]);
  const [pendingDispatches, setPendingDispatches] = useState([]);
  
  // Dynamic Loading List for bulk item allocations in the morning
  const [bulkLoadItems, setBulkLoadItems] = useState([]);

  // UI NOTIFICATION & CUSTOM MODAL STATES
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [customModal, setCustomModal] = useState({ show: false, title: '', message: '', onConfirm: null });

  // Initial Boot: Fetch configuration dependencies
  useEffect(() => {
    fetchInitialSetupData();
  }, [activeTab]);

  const fetchInitialSetupData = async () => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      // Pull items from your existing Final Production API to populate bulk allocations
      const resItems = await axios.get('/api/final-production/items?per_page=100', config);
      if (resItems.data.success) {
        setMasterItems(resItems.data.data.data || resItems.data.data || []);
      }

      // Pull distribution data modules
      const resVehicles = await axios.get('/api/distribution/vehicles', config);
      if (resVehicles.data.success) setVehicles(resVehicles.data.data || []);

      const resReps = await axios.get('/api/distribution/sales-reps', config);
      if (resReps.data.success) setSalesReps(resReps.data.data || []);

      if (activeTab === 'reconcile') {
        const resPending = await axios.get('/api/distribution/pending-trips', config);
        if (resPending.data.success) setPendingDispatches(resPending.data.data || []);
      }
    } catch (err) {
      console.error("Error syncing distribution requirements.", err);
    }
  };

  const showNotification = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const triggerCustomConfirm = (title, message, onConfirmAction) => {
    setCustomModal({
      show: true,
      title,
      message,
      onConfirm: () => {
        onConfirmAction();
        setCustomModal({ show: false, title: '', message: '', onConfirm: null });
      }
    });
  };

  // ==========================================================================
  // ☀️ MORNING LOGIC: BULK LOADING INTERFACE HANDLERS
  // ==========================================================================
  
  const handleVehicleSelectionChange = (vehicleId) => {
    setDispatchForm({ ...dispatchForm, vehicle_id: vehicleId });
    if (!vehicleId) {
      setBulkLoadItems([]);
      return;
    }

    const selectedVehicle = vehicles.find(v => v.id === parseInt(vehicleId));
    
    // SMART LOGIC: Match all production master items against the vehicle's active live rolling stock
    const structuredBulkItems = masterItems.map(item => {
      const liveLeftover = selectedVehicle?.live_stocks?.find(s => s.final_item_id === item.id);
      return {
        final_item_id: item.id,
        item_name: item.item_name,
        item_code: item.item_code,
        uom: item.uom || 'Pkt',
        carried_forward_qty: liveLeftover ? liveLeftover.quantity : 0,
        new_loaded_qty: 0
      };
    });

    setBulkLoadItems(structuredBulkItems);
  };

  const handleNewLoadQtyChange = (itemId, val) => {
    const qty = parseInt(val) || 0;
    setBulkLoadItems(prev => prev.map(item => 
      item.final_item_id === itemId ? { ...item, new_loaded_qty: qty } : item
    ));
  };

  const handleMorningDispatchSubmit = async (e) => {
    e.preventDefault();
    if (!dispatchForm.vehicle_id || !dispatchForm.sales_rep_id) {
      showNotification('error', 'Please assign both a vehicle location and sales representative.');
      return;
    }

    const filteredItemsToSend = bulkLoadItems.filter(i => (i.carried_forward_qty + i.new_loaded_qty) > 0);
    if (filteredItemsToSend.length === 0) {
      showNotification('error', 'Cannot dispatch empty inventory payload. Load values must exceed zero.');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      const payload = {
        vehicle_id: dispatchForm.vehicle_id,
        sales_rep_id: dispatchForm.sales_rep_id,
        dispatch_date: dispatchForm.dispatch_date,
        items: filteredItemsToSend
      };

      const res = await axios.post('/api/distribution/load-stock', payload, config);
      if (res.data.success) {
        showNotification('success', `Dispatch generated successfully! Gate Pass: ${res.data.gate_pass}`);
        setDispatchForm({ vehicle_id: '', sales_rep_id: '', dispatch_date: getCurrentDateString() });
        setBulkLoadItems([]);
        fetchInitialSetupData();
      }
    } catch (err) {
      showNotification('error', err.response?.data?.message || 'Dispatch routing authorization failed.');
    } finally { setLoading(false); }
  };

  // ==========================================================================
  // 🌙 EVENING LOGIC: TWO-WAY RECONCILIATION CALCULATION ALGORITHM
  // ==========================================================================
  
  const activateEveningReconcileMode = (dispatchTrip) => {
    setSelectedDispatch(dispatchTrip);
    
    // Map items from backend dispatch logs into dynamic editing states
    const itemsMap = dispatchTrip.items.map(i => ({
      final_item_id: i.final_item_id,
      item_name: i.item?.item_name || `Item ID: ${i.final_item_id}`,
      item_code: i.item?.item_code || '-',
      uom: i.item?.uom || 'Pkt',
      total_qty: i.total_qty, // fixed ceiling constraint
      actual_sales: 0,
      damaged_qty: 0,
      remaining_qty: i.total_qty // default initialized state balance
    }));
    
    setReconcileItems(itemsMap);
  };

  const handleEveningItemFormMetrics = (itemId, alteredField, numericValue) => {
    const value = parseInt(numericValue) || 0;
    
    setReconcileItems(prev => prev.map(item => {
      if (item.final_item_id !== itemId) return item;

      let updatedItem = { ...item, [alteredField]: value };
      const totalCeiling = updatedItem.total_qty;

      // TWO-WAY AUTO COMPUTE EQUATION FORMULA
      if (alteredField === 'actual_sales') {
        // CASE A: Sales updated -> compute remaining balances dynamically
        let computedRemaining = totalCeiling - updatedItem.actual_sales - updatedItem.damaged_qty;
        if (computedRemaining < 0) {
          updatedItem.actual_sales = totalCeiling - updatedItem.damaged_qty;
          computedRemaining = 0;
        }
        updatedItem.remaining_qty = computedRemaining;
      } else if (alteredField === 'remaining_qty') {
        // CASE B: Remaining count counted manually -> auto update true sales parameters
        let computedSales = totalCeiling - updatedItem.remaining_qty - updatedItem.damaged_qty;
        if (computedSales < 0) {
          updatedItem.remaining_qty = totalCeiling - updatedItem.damaged_qty;
          computedSales = 0;
        }
        updatedItem.actual_sales = computedSales;
      } else if (alteredField === 'damaged_qty') {
        // Adjust remaining stock downwards first to balance damaged inputs
        let computedRemaining = totalCeiling - updatedItem.actual_sales - updatedItem.damaged_qty;
        if (computedRemaining < 0) {
          updatedItem.damaged_qty = totalCeiling - updatedItem.actual_sales;
          computedRemaining = 0;
        }
        updatedItem.remaining_qty = computedRemaining;
      }

      return updatedItem;
    }));
  };

  const handleEveningReconciliationSubmit = async (e) => {
    
    if (e && e.preventDefault) e.preventDefault(); 
    
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      const payload = {
        action_type: reconcileActionType,
        items: reconcileItems
      };

      const res = await axios.post(`/api/distribution/reconcile/${selectedDispatch.id}`, payload, config);
      if (res.data.success) {
        showNotification('success', 'Evening clearance authenticated and closed successfully.');
        setSelectedDispatch(null);
        setReconcileItems([]);
        fetchInitialSetupData();
      }
    } catch (err) {
      showNotification('error', err.response?.data?.message || 'Verification audit rejected.');
    } finally { setLoading(false); }
  };

  // ==========================================================================
  // ⚙️ SETUP SUB-FORMS: MASTER CRUDS
  // ==========================================================================
  
  const handleMasterSetupSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };

      if (masterSubTab === 'vehicle') {
        const res = await axios.post('/api/distribution/vehicles', vehicleForm, config);
        if (res.data.success) {
          showNotification('success', 'Mobile stock location terminal synchronized.');
          setVehicleForm({ vehicle_no: '', route_area: '' });
        }
      } else {
        const res = await axios.post('/api/distribution/sales-reps', repForm, config);
        if (res.data.success) {
          showNotification('success', 'Field distribution representative authenticated.');
          setRepForm({ rep_code: '', name: '', phone: '' });
        }
      }
      fetchInitialSetupData();
    } catch (err) {
      showNotification('error', 'Failed to register master data variables.');
    } finally { setLoading(false); }
  };

  // Filtering for active query search configurations
  const getFilteredDataList = () => {
    if (activeTab === 'master') {
      return masterSubTab === 'vehicle' ? vehicles : salesReps;
    }
    return pendingDispatches;
  };

  const computedDisplayData = getFilteredDataList();

  return (
    <div className="p-6 bg-slate-950 min-h-screen text-slate-100 font-sans">
      
      {/* HEADER BAR */}
      <div className="mb-8 border-b border-indigo-900/40 pb-4 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent tracking-wide">
            DISTRIBUTION & LOGISTICS MANAGEMENT
          </h1>
          <p className="text-xs text-slate-400 mt-1">Govern morning mobile dispatches, vehicle rolling warehouses, and run evening audit cross-balances.</p>
        </div>
      </div>

      {/* TOAST SYSTEM ALERTS */}
      {message.text && (
        <div className={`mb-6 p-3 rounded-lg text-xs font-semibold backdrop-blur-md border ${
          message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
        }`}>
          {message.text}
        </div>
      )}

      {/* GLOBAL TAB SWITCH ENGINE */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div className="flex space-x-2 bg-slate-900/60 p-1.5 rounded-xl border border-slate-800/80 w-fit backdrop-blur-md">
          <button onClick={() => { setActiveTab('dispatch'); setSelectedDispatch(null); }} className={`px-4 py-2 text-xs font-bold rounded-lg transition-all duration-300 ${activeTab === 'dispatch' ? 'bg-indigo-600 shadow-lg shadow-indigo-600/30 text-white' : 'text-slate-400 hover:text-slate-200'}`}>
            ☀️ Morning Loading Dispatch
          </button>
          <button onClick={() => { setActiveTab('reconcile'); }} className={`px-4 py-2 text-xs font-bold rounded-lg transition-all duration-300 ${activeTab === 'reconcile' ? 'bg-indigo-600 shadow-lg shadow-indigo-600/30 text-white' : 'text-slate-400 hover:text-slate-200'}`}>
            🌙 Evening Reconciliation
          </button>
          <button onClick={() => { setActiveTab('master'); setSelectedDispatch(null); }} className={`px-4 py-2 text-xs font-bold rounded-lg transition-all duration-300 ${activeTab === 'master' ? 'bg-indigo-600 shadow-lg shadow-indigo-600/30 text-white' : 'text-slate-400 hover:text-slate-200'}`}>
            🚚 Distribution Registry Setup
          </button>
        </div>
      </div>

      {/* CORE CONTROL CONTAINER GRID MAP */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* ==================================================================== */}
        {/* LEFT SIDE BLOCK: DYNAMIC ENTRY INTERFACE PANEL                       */}
        {/* ==================================================================== */}
        <div className="lg:col-span-1 bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-xl shadow-xl">
          
          {/* TAB 1: MORNING LOADING SYSTEM FORM */}
          {activeTab === 'dispatch' && (
            <form onSubmit={handleMorningDispatchSubmit} className="space-y-4">
              <h2 className="text-sm font-bold text-indigo-400 uppercase tracking-wider mb-4">Initialize Dispatch Assignment</h2>
              
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Select Target Fleet Vehicle</label>
                <select 
                  value={dispatchForm.vehicle_id} 
                  onChange={(e) => handleVehicleSelectionChange(e.target.value)} 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500" 
                  required
                >
                  <option value="">-- Choose Truck Location --</option>
                  {vehicles.map(v => v.is_active && <option key={v.id} value={v.id}>{v.vehicle_no} ({v.route_area})</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Assigned Sales Personnel</label>
                <select 
                  value={dispatchForm.sales_rep_id} 
                  onChange={(e) => setDispatchForm({ ...dispatchForm, sales_rep_id: e.target.value })} 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500" 
                  required
                >
                  <option value="">-- Choose Sales Rep --</option>
                  {salesReps.map(r => r.is_active && <option key={r.id} value={r.id}>{r.name} ({r.rep_code})</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Dispatch Date</label>
                <input 
                  type="date" 
                  value={dispatchForm.dispatch_date} 
                  onChange={(e) => setDispatchForm({ ...dispatchForm, dispatch_date: e.target.value })} 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-indigo-400 font-mono focus:outline-none focus:border-indigo-500" 
                  required 
                />
              </div>

              <div className="pt-4 border-t border-slate-800/80">
                <button type="submit" disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-700 font-bold text-xs py-2.5 rounded-xl transition-all shadow-md shadow-indigo-600/20">
                  {loading ? 'Authorizing Dispatch...' : 'Generate Loading Gate-Pass'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: EVENING AUDIT RUN RECONCILIATION FORMS CONTAINER */}
          {activeTab === 'reconcile' && (
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-purple-400 uppercase tracking-wider mb-2">Audit Desk Clearance</h2>
              
              {!selectedDispatch ? (
                <p className="text-xs text-slate-500 italic">Select an active morning loaded route track row from the database logs view on your right screen layout to begin ledger balances processing.</p>
              ) : (
                <form onSubmit={handleEveningReconciliationSubmit} className="space-y-4">
                  <div className="bg-slate-950 p-3 border border-slate-800/60 rounded-xl space-y-1">
                    <div className="text-[11px] font-mono text-slate-400">Gatepass No: <span className="text-indigo-400 font-bold">{selectedDispatch.gate_pass_no}</span></div>
                    <div className="text-[11px] font-mono text-slate-400">Truck Fleet: <span className="text-slate-200 font-bold">{selectedDispatch.vehicle?.vehicle_no}</span></div>
                    <div className="text-[11px] font-mono text-slate-400">Rep Account: <span className="text-slate-200 font-bold">{selectedDispatch.sales_rep?.name}</span></div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Fleet End of Day Storage Routing Action</label>
                    <select 
                      value={reconcileActionType} 
                      onChange={(e) => setReconcileActionType(e.target.value)} 
                      className="w-full bg-slate-950 border border-purple-900/40 rounded-xl px-3 py-2 text-xs text-purple-400 font-bold focus:outline-none"
                    >
                      <option value="carry_forward">🔄 Carry Forward Assets (Retain inside Lorry Truck)</option>
                      <option value="unload_to_store">🏪 Empty Return (Unload remaining cargo items back to Factory Warehouse)</option>
                    </select>
                  </div>

                  <div className="pt-2 flex gap-2">
                    <button 
                      type="button" 
                      onClick={() => triggerCustomConfirm('Authenticate Audit Balance Closure', 'Are you confident the current verified math checks correlate identically with active physical floor counts?', handleEveningReconciliationSubmit)} 
                      disabled={loading} 
                      className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs py-2.5 rounded-xl transition-all shadow-lg"
                    >
                      {loading ? 'Processing Floor Entry...' : 'Verify & Close Shift Logs'}
                    </button>
                    <button type="button" onClick={() => setSelectedDispatch(null)} className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 rounded-xl text-xs font-bold">Cancel</button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB 3: REGISTER STATIC ASSETS SYSTEM DATA CONTROL MODULES */}
          {activeTab === 'master' && (
            <form onSubmit={handleMasterSetupSubmit} className="space-y-4">
              <div className="flex bg-slate-950 border border-slate-800/80 p-1 rounded-xl mb-4">
                <button type="button" onClick={() => setMasterSubTab('vehicle')} className={`flex-1 py-1.5 text-[10px] font-black uppercase rounded-lg transition-all ${masterSubTab === 'vehicle' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>+ Lorry Mobile Wh</button>
                <button type="button" onClick={() => setMasterSubTab('rep')} className={`flex-1 py-1.5 text-[10px] font-black uppercase rounded-lg transition-all ${masterSubTab === 'rep' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>+ Sales Representative</button>
              </div>

              {masterSubTab === 'vehicle' ? (
                <>
                  <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wide">Register Lorry Location</h3>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Vehicle Registration Plate Number</label>
                    <input type="text" placeholder="e.g. WP-BCA-5623" value={vehicleForm.vehicle_no} onChange={(e) => setVehicleForm({ ...vehicleForm, vehicle_no: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500" required />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Assigned Route Area Area</label>
                    <input type="text" placeholder="e.g. Balangoda Sector" value={vehicleForm.route_area} onChange={(e) => setVehicleForm({ ...vehicleForm, route_area: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500" required />
                  </div>
                </>
              ) : (
                <>
                  <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wide">Add Field Agent Representative</h3>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Representative Staff Identifier Code</label>
                    <input type="text" placeholder="e.g. REP-42" value={repForm.rep_code} onChange={(e) => setRepForm({ ...repForm, rep_code: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500" required />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Representative Professional Name</label>
                    <input type="text" placeholder="e.g. Kamal Perera" value={repForm.name} onChange={(e) => setRepForm({ ...repForm, name: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500" required />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Contact Phone Number</label>
                    <input type="text" placeholder="e.g. 077XXXXXXX" value={repForm.phone} onChange={(e) => setRepForm({ ...repForm, phone: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500" required />
                  </div>
                </>
              )}

              <button type="submit" disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-700 font-bold text-xs py-2.5 rounded-xl transition-all">
                Save System Constants
              </button>
            </form>
          )}

        </div>

        {/* ==================================================================== */}
        {/* RIGHT SIDE BLOCK: MASS INVENTORY ALLOCATION LIST / LOG TABLES PANEL  */}
        {/* ==================================================================== */}
        <div className="lg:col-span-2 bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-xl shadow-xl flex flex-col h-[580px]">
          
          {/* TAB 1 ACTION MODE: MASS MASTER LIST CHECKBOX LINE LAYOUT ELEMENTS */}
          {activeTab === 'dispatch' && (
            <>
              <h2 className="text-sm font-bold text-emerald-400 uppercase tracking-wider mb-4">Bulk Fleet Loading Matrix Layout</h2>
              <div className="overflow-y-auto flex-1 pr-1 border border-slate-800 rounded-xl bg-slate-950/60">
                {!dispatchForm.vehicle_id ? (
                  <div className="text-center p-12 text-slate-500 font-medium text-xs">Assign a dynamic target fleet warehouse location on your left control console to initialize cross-grid allocation inputs.</div>
                ) : (
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-slate-400 border-b border-slate-800 uppercase text-[9px] font-bold tracking-wider sticky top-0 z-10">
                        <th className="p-3">Item Code</th>
                        <th className="p-3">Product Name</th>
                        <th className="p-3 text-center">UOM</th>
                        <th className="p-3 text-center">Carried Leftovers (Yesterday)</th>
                        <th className="p-3 text-center" style={{ width: '120px' }}>New Morning Loading Input</th>
                        <th className="p-3 text-right">Aggregated Net Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {bulkLoadItems.map((item) => (
                        <tr key={item.final_item_id} className="hover:bg-emerald-600/5 transition-all text-slate-300">
                          <td className="p-3 font-mono text-emerald-400 font-bold">{item.item_code}</td>
                          <td className="p-3 font-semibold text-slate-200">{item.item_name}</td>
                          <td className="p-3 text-center"><span className="bg-slate-800 px-1.5 py-0.5 text-[10px] rounded border border-slate-700 text-slate-400">{item.uom}</span></td>
                          <td className="p-3 text-center font-mono text-slate-400 font-bold">{item.carried_forward_qty}</td>
                          <td className="p-2 text-center">
                            <input 
                              type="number" 
                              min="0" 
                              value={item.new_loaded_qty || ''} 
                              placeholder="0"
                              onChange={(e) => handleNewLoadQtyChange(item.final_item_id, e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-center font-mono font-bold text-indigo-400 focus:outline-none focus:border-indigo-500 text-xs" 
                            />
                          </td>
                          <td className="p-3 text-right font-mono font-black text-slate-100">{item.carried_forward_qty + item.new_loaded_qty}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {/* TAB 2 ACTION MODE: RECONCILIATION EDIT LINE GRID VIEW */}
          {activeTab === 'reconcile' && !selectedDispatch && (
            <>
              <h2 className="text-sm font-bold text-purple-400 uppercase tracking-wider mb-4">Pending Un-Reconciled Route Operations Logs</h2>
              <div className="overflow-y-auto flex-1 pr-1 border border-slate-800 rounded-xl bg-slate-950/60">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-slate-400 border-b border-slate-800 uppercase text-[9px] font-bold tracking-wider sticky top-0 z-10">
                      <th className="p-3">Dispatch Date</th>
                      <th className="p-3">Gate Pass No</th>
                      <th className="p-3">Lorry Terminal No</th>
                      <th className="p-3">Assigned Sales Agent</th>
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3 text-center">Action Console</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {computedDisplayData.length === 0 ? (
                      <tr><td colSpan="6" className="text-center p-8 text-slate-500 font-medium">All fleets reconciled. Outstanding pending tracking registers cleared.</td></tr>
                    ) : (
                      computedDisplayData.map((trip) => (
                        <tr key={trip.id} className="hover:bg-purple-600/5 text-slate-300 transition-all">
                          <td className="p-3 font-mono text-slate-400">{trip.dispatch_date}</td>
                          <td className="p-3 font-mono font-bold text-purple-400">{trip.gate_pass_no}</td>
                          <td className="p-3 font-bold text-slate-200">{trip.vehicle?.vehicle_no}</td>
                          <td className="p-3 font-medium text-slate-300">{trip.sales_rep?.name}</td>
                          <td className="p-3 text-center"><span className="px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wide bg-amber-500/10 border border-amber-500/30 text-amber-400">LOADED OUT</span></td>
                          <td className="p-3 text-center">
                            <button onClick={() => activateEveningReconcileMode(trip)} className="bg-purple-950 border border-purple-800/80 text-purple-300 font-black px-3 py-1 rounded-lg text-[10px] tracking-wide uppercase hover:bg-purple-900 transition-all">
                              Run Ledger Audit
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* TAB 2 EDIT MODE INTERFACE LAYOUT ACTIVE BALANCE CHECKS */}
          {activeTab === 'reconcile' && selectedDispatch && (
            <>
              <div className="mb-4 flex justify-between items-center">
                <h2 className="text-sm font-bold text-purple-400 uppercase tracking-wider">Cross-Audit Run Balance: Compute Sheet</h2>
                <span className="text-[10px] bg-slate-950 px-2 py-1 border border-purple-900/40 rounded-lg font-mono text-purple-300">Formula Equation Rule: Total = Sales + Damage + Leftover</span>
              </div>
              <div className="overflow-y-auto flex-1 pr-1 border border-purple-900/30 rounded-xl bg-slate-950/60">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-slate-400 border-b border-slate-800 uppercase text-[9px] font-bold tracking-wider sticky top-0 z-10">
                      <th className="p-3">Product Name</th>
                      <th className="p-3 text-center font-black text-slate-400">Total Loaded</th>
                      <th className="p-3 text-center text-indigo-400" style={{ width: '100px' }}>Actual Sales</th>
                      <th className="p-3 text-center text-rose-400" style={{ width: '100px' }}>Damaged Qty</th>
                      <th className="p-3 text-center text-emerald-400" style={{ width: '100px' }}>Remaining Leftover</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {reconcileItems.map((item) => (
                      <tr key={item.final_item_id} className="hover:bg-purple-600/5 text-slate-300 transition-all">
                        <td className="p-3">
                          <div className="font-bold text-slate-200">{item.item_name}</div>
                          <div className="text-[9px] font-mono text-slate-500">{item.item_code}</div>
                        </td>
                        <td className="p-3 text-center font-mono font-black text-slate-300">{item.total_qty} <span className="text-[9px] text-slate-600">{item.uom}</span></td>
                        <td className="p-2">
                          <input 
                            type="number" 
                            min="0"
                            value={item.actual_sales} 
                            onChange={(e) => handleEveningItemFormMetrics(item.final_item_id, 'actual_sales', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 font-mono font-bold text-center py-1 rounded text-indigo-400 text-xs" 
                          />
                        </td>
                        <td className="p-2">
                          <input 
                            type="number" 
                            min="0"
                            value={item.damaged_qty} 
                            onChange={(e) => handleEveningItemFormMetrics(item.final_item_id, 'damaged_qty', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500 font-mono font-bold text-center py-1 rounded text-rose-400 text-xs" 
                          />
                        </td>
                        <td className="p-2">
                          <input 
                            type="number" 
                            min="0"
                            value={item.remaining_qty} 
                            onChange={(e) => handleEveningItemFormMetrics(item.final_item_id, 'remaining_qty', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 font-mono font-bold text-center py-1 rounded text-emerald-400 text-xs" 
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* TAB 3 ACTION MODE: CONSTANTS REGISTRY LOG LIST VIEW DATA GRID */}
          {activeTab === 'master' && (
            <>
              <h2 className="text-sm font-bold text-indigo-400 uppercase tracking-wider mb-4">
                {masterSubTab === 'vehicle' ? 'Registered Fleet Warehouses' : 'Authenticated Sales Representatives Fleet'}
              </h2>
              <div className="overflow-y-auto flex-1 pr-1 border border-slate-800 rounded-xl bg-slate-950/60">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-slate-400 border-b border-slate-800 uppercase text-[9px] font-bold tracking-wider sticky top-0 z-10">
                      {masterSubTab === 'vehicle' ? (
                        <>
                          <th className="p-3">Vehicle Location Plate No</th>
                          <th className="p-3">Mapped Destination Route Sector</th>
                          <th className="p-3 text-center">Live Asset Stock Lines Left Inside</th>
                        </>
                      ) : (
                        <>
                          <th className="p-3">Staff Code</th>
                          <th className="p-3">Agent Full Name</th>
                          <th className="p-3">Contact Secure Phone</th>
                        </>
                      )}
                      <th className="p-3 text-center">Operational Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {computedDisplayData.length === 0 ? (
                      <tr><td colSpan="4" className="text-center p-8 text-slate-500 font-medium">No master constants dataset found. Use configuration panel.</td></tr>
                    ) : (
                      computedDisplayData.map((data) => (
                        <tr key={data.id} className="hover:bg-indigo-600/5 text-slate-300 transition-all">
                          {masterSubTab === 'vehicle' ? (
                            <>
                              <td className="p-3 font-mono font-bold text-indigo-400">{data.vehicle_no}</td>
                              <td className="p-3 font-semibold text-slate-200">{data.route_area}</td>
                              <td className="p-3 text-center font-mono font-black text-slate-400">{data.live_stocks?.filter(s => s.quantity > 0).length || 0} Products</td>
                            </>
                          ) : (
                            <>
                              <td className="p-3 font-mono text-slate-400">{data.rep_code}</td>
                              <td className="p-3 font-bold text-slate-200">{data.name}</td>
                              <td className="p-3 text-slate-400">{data.phone}</td>
                            </>
                          )}
                          <td className="p-3 text-center">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wide border ${data.is_active ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-slate-800 border-slate-700 text-slate-500'}`}>
                              {data.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

        </div>

      </div>

      {/* ==================================================================== */}
      {/* EMBEDDED MODAL INTERFACE COMPONENTS: RAW WINDOWS POPUPS OVERRIDES    */}
      {/* ==================================================================== */}
      {customModal.show && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all duration-300">
          <div className="bg-slate-900 border border-purple-900/40 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4 transform transition-all scale-100">
            <h3 className="text-sm font-black text-purple-400 uppercase tracking-wider border-b border-slate-800/80 pb-2">{customModal.title}</h3>
            <p className="text-xs text-slate-300 leading-relaxed font-medium">{customModal.message}</p>
            <div className="flex gap-2 justify-end pt-2">
              <button onClick={customModal.onConfirm} className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-lg shadow-purple-600/20 transition-all">
                Authorize Transaction
              </button>
              <button onClick={() => setCustomModal({ show: false, title: '', message: '', onConfirm: null })} className="bg-slate-800 hover:bg-slate-700 text-slate-400 text-xs font-bold px-4 py-2 rounded-xl transition-all">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Distribution;