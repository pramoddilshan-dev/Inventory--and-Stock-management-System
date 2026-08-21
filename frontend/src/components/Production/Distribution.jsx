import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Distribution = () => {
  // Navigation Tabs state: dispatch (Morning), reconcile (Evening), master (Setup), history (Reporting Engine)
  const [activeTab, setActiveTab] = useState('dispatch'); 
  const [masterSubTab, setMasterSubTab] = useState('vehicle'); // vehicle or rep inside master tab
  const [searchQuery, setSearchQuery] = useState('');

  // Helper to get current local date string (YYYY-MM-DD)
  const getCurrentDateString = () => {
    return new Date().toISOString().slice(0, 10);
  };

  // Helper to get a date string from a few days back (Defaulting history intervals to last 7 days)
  const getPastDateString = (daysAgo) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().slice(0, 10);
  };

  // Master Form States
  const [vehicleForm, setVehicleForm] = useState({ vehicle_no: '', route_area: '' });
  const [repForm, setRepForm] = useState({ rep_code: '', name: '', phone: '' });
  
  // Edit Mode States for Master Data Updates
  const [editingVehicleId, setEditingVehicleId] = useState(null);
  const [editingRepId, setEditingRepId] = useState(null);
  
  // Morning Dispatch Form State
  const [dispatchForm, setDispatchForm] = useState({
    vehicle_id: '',
    sales_rep_id: '',
    dispatch_date: getCurrentDateString(),
    route: '' // 🌟 NEW: Fleet tracking route string state parameter
  });

  // Evening Reconciliation State
  const [selectedDispatch, setSelectedDispatch] = useState(null);
  const [reconcileActionType, setReconcileActionType] = useState('carry_forward'); // carry_forward or unload_to_store
  const [reconcileItems, setReconcileItems] = useState([]); // holds array of item balances being edited

  // New Features State Variables
  const [selectedVehicleStockData, setSelectedVehicleStockData] = useState(null); // Holds dynamic live truck items data
  const [selectedVehicleNo, setSelectedVehicleNo] = useState(''); // Tracking active vehicle plate context

  // History Filter Engine States
  const [historyStartDate, setHistoryStartDate] = useState(getPastDateString(7)); // Default to past rolling week
  const [historyEndDate, setHistoryEndDate] = useState(getCurrentDateString());
  const [historicalRecordsList, setHistoricalRecordsList] = useState([]); // Aggregating responses

  // Data Storage States
  const [masterItems, setMasterItems] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [salesReps, setSalesReps] = useState([]);
  const [pendingDispatches, setPendingDispatches] = useState([]);
  
  // Dynamic Loading List for bulk item allocations in the morning
  const [bulkLoadItems, setBulkLoadItems] = useState([]);

  // UI Notification & Custom Modal States
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [customModal, setCustomModal] = useState({ show: false, title: '', message: '', onConfirm: null });

  // 🌟 NEW: Local search parameters to prevent grid overlaps or state mutations
  const [morningSearchQuery, setMorningSearchQuery] = useState('');
  const [liveStockSearchQuery, setLiveStockSearchQuery] = useState('');

  // Initial Boot: Fetch configuration dependencies
  useEffect(() => {
    fetchInitialSetupData();
    // Reset view tracking data on view shifts to prevent overlapping states
    setSelectedVehicleStockData(null);
    setSelectedVehicleNo('');
    setMorningSearchQuery(''); // 🌟 NEW: Flush morning search parameters on view alterations
    setLiveStockSearchQuery(''); // 🌟 NEW: Flush stock checking query bounds on view shifts
    cancelMasterEdit(); // Clear active edits when tabs change
  }, [activeTab, masterSubTab]);

  const fetchInitialSetupData = async () => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      // Pull items from your existing Final Production API to populate bulk allocations
      const resItems = await axios.get('/api/distribution/main-stock-items', config);
      if (resItems.data.success) {
        setMasterItems(resItems.data.data || []);
      }

      // Pull distribution data modules (Fetches ALL records to populate master table including inactive ones)
      const resVehicles = await axios.get('/api/distribution/vehicles', config);
      if (resVehicles.data.success) setVehicles(resVehicles.data.data || []);

      const resReps = await axios.get('/api/distribution/sales-reps', config);
      if (resReps.data.success) setSalesReps(resReps.data.data || []);

      if (activeTab === 'reconcile') {
        const resPending = await axios.get('/api/distribution/pending-trips', config);
        if (resPending.data.success) setPendingDispatches(resPending.data.data || []);
      }

      if (activeTab === 'history') {
        fetchHistoricalLogisticsLogs();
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

  // Fetch live rolling stock entries for a specific vehicle from backend API
  const fetchVehicleLiveStock = async (vehicleId, vehicleNo) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await axios.get(`/api/distribution/vehicle-stock/${vehicleId}`, config);
      if (res.data.success) {
        setSelectedVehicleStockData(res.data.data || []);
        setSelectedVehicleNo(vehicleNo);
      } else {
        showNotification('error', 'Failed to fetch the real-time lorry stock lines.');
      }
    } catch (err) {
      showNotification('error', 'Network error occurred while fetching vehicle rolling warehouse stock.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch aggregated historical database logs based on date filter bounds
  const fetchHistoricalLogisticsLogs = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const config = { 
        headers: { Authorization: `Bearer ${token}` },
        params: { start_date: historyStartDate, end_date: historyEndDate }
      };
      const res = await axios.get('/api/distribution/dispatch-history', config);
      if (res.data.success) {
        setHistoricalRecordsList(res.data.data || []);
      } else {
        showNotification('error', 'Failed to pull filtered historical logs parameters.');
      }
    } catch (err) {
      showNotification('error', 'Authentication failure tracking archive logs databases.');
    } finally {
      setLoading(false);
    }
  };

  // Handles exporting and downloading the logistics summary report as a PDF
  const handleExportPDF = async () => {
    try {
        const token = localStorage.getItem('token');

        const response = await axios.get('/api/distribution/dispatch-history-pdf', {
            headers: { 
                Authorization: `Bearer ${token}` 
            },
            params: { 
                start_date: historyStartDate, 
                end_date: historyEndDate 
            },
            responseType: 'blob' 
        });

        const blob = new Blob([response.data], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `Logistics_Summary_Report_${historyStartDate}.pdf`);
        document.body.appendChild(link);
        link.click();
        
        link.remove();
        window.URL.revokeObjectURL(url);

    } catch (error) {
        console.error("PDF Download Error:", error);
        alert("Failed to download the PDF report. Please try again.");
    }
  };

  // ==========================================================================
  // MORNING LOGIC: BULK LOADING INTERFACE HANDLERS
  // ==========================================================================
  
  const handleVehicleSelectionChange = async (vehicleId) => {
    setDispatchForm({ ...dispatchForm, vehicle_id: vehicleId });
    if (!vehicleId) {
      setBulkLoadItems([]);
      return;
    }

    const selectedVehicle = vehicles.find(v => v.id === parseInt(vehicleId));
    
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await axios.get(`/api/distribution/vehicle-stock/${vehicleId}`, config);
      
      if (res.data.success) {
        const liveStockData = res.data.data || [];
        const structuredBulkItems = masterItems.map(item => {
          const liveLeftover = liveStockData.find(s => s.final_item_id === item.id);
          return {
            final_item_id: item.id,
            item_name: item.item_name,
            item_code: item.item_code,
            uom: item.uom || 'Pkt',
            carried_forward_qty: liveLeftover ? liveLeftover.current_qty : 0,
            new_loaded_qty: 0
          };
        });
        setBulkLoadItems(structuredBulkItems);
        return;
      }
    } catch (err) {
      console.error("Error fetching live vehicle stock from backend, falling back to local object maps.", err);
    }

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
        route: dispatchForm.route, // 🌟 NEW: Appended typed journey route payload parameters
        items: filteredItemsToSend
      };

      const res = await axios.post('/api/distribution/load-stock', payload, config);
      if (res.data.success) {
        showNotification('success', `Dispatch generated successfully! Gate Pass: ${res.data.gate_pass}`);
        setDispatchForm({ vehicle_id: '', sales_rep_id: '', dispatch_date: getCurrentDateString(), route: '' }); // 🌟 NEW: Resets route state
        setBulkLoadItems([]);
        setMorningSearchQuery(''); // 🌟 NEW: Clears current bulk list search state context
        fetchInitialSetupData();
      }
    } catch (err) {
      showNotification('error', err.response?.data?.message || 'Dispatch routing authorization failed.');
    } finally { setLoading(false); }
  };

  // ==========================================================================
  // EVENING LOGIC: TWO-WAY RECONCILIATION CALCULATION ALGORITHM
  // ==========================================================================
  
  const activateEveningReconcileMode = (dispatchTrip) => {
    setSelectedDispatch(dispatchTrip);
    
    // Map items from backend dispatch logs into dynamic editing states
    const itemsMap = dispatchTrip.items.map(i => ({
      final_item_id: i.final_item_id,
      item_name: i.item?.item_name || `Item ID: ${i.final_item_id}`,
      item_code: i.item?.item_code || '-',
      uom: i.item?.uom || 'Pkt',
      total_qty: i.total_qty, 
      actual_sales: '', 
      damaged_qty: '', 
      remaining_qty: '' 
    }));
    
    setReconcileItems(itemsMap);
  };

  const handleEveningItemFormMetrics = (itemId, alteredField, numericValue) => {
    const value = numericValue === "" ? "" : (parseInt(numericValue) || 0);
    const numericValForCalc = parseInt(numericValue) || 0;
    
    setReconcileItems(prev => prev.map(item => {
      if (item.final_item_id !== itemId) return item;

      let updatedItem = { ...item, [alteredField]: value };
      const totalCeiling = updatedItem.total_qty;

      const currentSales = alteredField === 'actual_sales' ? numericValForCalc : (parseInt(item.actual_sales) || 0);
      const currentDamaged = alteredField === 'damaged_qty' ? numericValForCalc : (parseInt(item.damaged_qty) || 0);
      const currentRemaining = alteredField === 'remaining_qty' ? numericValForCalc : (parseInt(item.remaining_qty) || 0);

      // TWO-WAY AUTO COMPUTE EQUATION FORMULA
      if (alteredField === 'actual_sales') {
        let computedRemaining = totalCeiling - currentSales - currentDamaged;
        if (computedRemaining < 0) {
          updatedItem.actual_sales = totalCeiling - currentDamaged;
          computedRemaining = 0;
        }
        updatedItem.remaining_qty = computedRemaining;
      } else if (alteredField === 'remaining_qty') {
        let computedSales = totalCeiling - currentRemaining - currentDamaged;
        if (computedSales < 0) {
          updatedItem.remaining_qty = totalCeiling - currentDamaged;
          computedSales = 0;
        }
        updatedItem.actual_sales = computedSales;
      } else if (alteredField === 'damaged_qty') {
        let computedRemaining = totalCeiling - currentSales - currentDamaged;
        if (computedRemaining < 0) {
          updatedItem.damaged_qty = totalCeiling - currentSales;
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
      
      const finalizedPayloadItems = reconcileItems.map(item => ({
        final_item_id: item.final_item_id,
        actual_sales: parseInt(item.actual_sales) || 0,
        damaged_qty: parseInt(item.damaged_qty) || 0,
        remaining_qty: parseInt(item.remaining_qty) || 0
      }));

      const payload = {
        action_type: reconcileActionType,
        items: finalizedPayloadItems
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
  // SETUP SUB-FORMS: MASTER CRUDS (CREATE, EDIT, TOGGLE STATUS)
  // ==========================================================================
  
  // Cancels any active edit modes and resets forms
  const cancelMasterEdit = () => {
    setEditingVehicleId(null);
    setVehicleForm({ vehicle_no: '', route_area: '' });
    setEditingRepId(null);
    setRepForm({ rep_code: '', name: '', phone: '' });
  };

  // Setup form with existing data to initiate PUT request flow
  const initiateEditVehicle = (vehicle) => {
    setEditingVehicleId(vehicle.id);
    setVehicleForm({ vehicle_no: vehicle.vehicle_no, route_area: vehicle.route_area });
  };

  const initiateEditRep = (rep) => {
    setEditingRepId(rep.id);
    setRepForm({ rep_code: rep.rep_code, name: rep.name, phone: rep.phone });
  };

  // Submit Handler: Dynamically switches between POST (Create) and PUT (Update)
  const handleMasterSetupSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };

      if (masterSubTab === 'vehicle') {
        if (editingVehicleId) {
          const res = await axios.put(`/api/distribution/vehicles/${editingVehicleId}`, vehicleForm, config);
          if (res.data.success) {
            showNotification('success', 'Mobile stock location terminal updated.');
            cancelMasterEdit();
          }
        } else {
          const res = await axios.post('/api/distribution/vehicles', vehicleForm, config);
          if (res.data.success) {
            showNotification('success', 'Mobile stock location terminal synchronized.');
            setVehicleForm({ vehicle_no: '', route_area: '' });
          }
        }
      } else {
        if (editingRepId) {
          const res = await axios.put(`/api/distribution/sales-reps/${editingRepId}`, repForm, config);
          if (res.data.success) {
            showNotification('success', 'Field distribution representative details updated.');
            cancelMasterEdit();
          }
        } else {
          const res = await axios.post('/api/distribution/sales-reps', repForm, config);
          if (res.data.success) {
            showNotification('success', 'Field distribution representative authenticated.');
            setRepForm({ rep_code: '', name: '', phone: '' });
          }
        }
      }
      fetchInitialSetupData();
    } catch (err) {
      showNotification('error', err.response?.data?.message || 'Failed to register master data variables.');
    } finally { setLoading(false); }
  };

  // Dedicated togglers for managing operational status dynamically via PATCH endpoints
  const toggleVehicleStatus = async (id) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await axios.patch(`/api/distribution/vehicles/${id}/toggle-status`, {}, config);
      if (res.data.success) {
        showNotification('success', res.data.message || 'Vehicle operational status updated.');
        fetchInitialSetupData();
      }
    } catch (err) {
      showNotification('error', 'Failed to toggle vehicle status.');
    } finally { setLoading(false); }
  };

  const toggleRepStatus = async (id) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await axios.patch(`/api/distribution/sales-reps/${id}/toggle-status`, {}, config);
      if (res.data.success) {
        showNotification('success', res.data.message || 'Representative operational status updated.');
        fetchInitialSetupData();
      }
    } catch (err) {
      showNotification('error', 'Failed to toggle representative status.');
    } finally { setLoading(false); }
  };

  const getFilteredDataList = () => {
    if (activeTab === 'master') {
      return masterSubTab === 'vehicle' ? vehicles : salesReps;
    }
    return pendingDispatches;
  };

  const computedDisplayData = getFilteredDataList();

  // 🌟 NEW: Compute filtered datasets based on live search parameters
  const filteredBulkLoadItems = bulkLoadItems.filter(item => 
    item.item_name.toLowerCase().includes(morningSearchQuery.toLowerCase()) ||
    item.item_code.toLowerCase().includes(morningSearchQuery.toLowerCase())
  );

  const filteredLiveStockData = selectedVehicleStockData 
    ? selectedVehicleStockData.filter(st => 
        st.item_name.toLowerCase().includes(liveStockSearchQuery.toLowerCase()) ||
        st.item_code.toLowerCase().includes(liveStockSearchQuery.toLowerCase())
      )
    : [];

  return (
    <div className="p-6 bg-slate-950 min-h-screen text-slate-100 font-sans antialiased selection:bg-indigo-500/30 relative">
      
      {/* HEADER BAR */}
      <div className="mb-8 border-b border-indigo-900/40 pb-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100 uppercase">
            Distribution & Logistics Management
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-medium tracking-normal">Govern morning mobile dispatches, vehicle rolling warehouses, and run evening audit cross-balances.</p>
        </div>
      </div>

      {/* FLOATING TOAST NOTIFICATION SYSTEM (Production Style Preview) */}
      {message.text && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl text-xs font-bold tracking-wide border transition-all duration-300 shadow-2xl flex items-center gap-3 animate-fade-in-up ${
          message.type === 'success' ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-400' : 'bg-rose-950/90 border-rose-500/50 text-rose-400'
        }`}>
          <span>{message.text}</span>
        </div>
      )}

      {/* GLOBAL TAB SWITCH ENGINE */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div className="flex flex-wrap space-x-2 bg-slate-900/60 p-1.5 rounded-xl border border-slate-800/80 w-fit backdrop-blur-md">
          <button onClick={() => { setActiveTab('dispatch'); setSelectedDispatch(null); }} className={`px-4 py-2 text-xs font-bold rounded-lg tracking-wide transition-all duration-300 ${activeTab === 'dispatch' ? 'bg-indigo-600 shadow-lg shadow-indigo-600/20 text-white' : 'text-slate-400 hover:text-slate-200'}`}>
            Morning Loading Dispatch
          </button>
          <button onClick={() => { setActiveTab('reconcile'); }} className={`px-4 py-2 text-xs font-bold rounded-lg tracking-wide transition-all duration-300 ${activeTab === 'reconcile' ? 'bg-indigo-600 shadow-lg shadow-indigo-600/20 text-white' : 'text-slate-400 hover:text-slate-200'}`}>
            Evening Reconciliation
          </button>
          <button onClick={() => { setActiveTab('history'); setSelectedDispatch(null); }} className={`px-4 py-2 text-xs font-bold rounded-lg tracking-wide transition-all duration-300 ${activeTab === 'history' ? 'bg-indigo-600 shadow-lg shadow-indigo-600/20 text-white' : 'text-slate-400 hover:text-slate-200'}`}>
            Logistics History & Reports
          </button>
          <button onClick={() => { setActiveTab('master'); setSelectedDispatch(null); }} className={`px-4 py-2 text-xs font-bold rounded-lg tracking-wide transition-all duration-300 ${activeTab === 'master' ? 'bg-indigo-600 shadow-lg shadow-indigo-600/20 text-white' : 'text-slate-400 hover:text-slate-200'}`}>
            Distribution Registry Setup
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
              <h2 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-4">Initialize Dispatch Assignment</h2>
              
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1 tracking-wider">Select Target Fleet Vehicle</label>
                <select 
                  value={dispatchForm.vehicle_id} 
                  onChange={(e) => handleVehicleSelectionChange(e.target.value)} 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-medium focus:outline-none focus:border-indigo-500" 
                  required
                >
                  <option value="">-- Choose Truck Location --</option>
                  {vehicles.map(v => v.is_active && <option key={v.id} value={v.id}>{v.vehicle_no} ({v.route_area})</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1 tracking-wider">Assigned Sales Personnel</label>
                <select 
                  value={dispatchForm.sales_rep_id} 
                  onChange={(e) => setDispatchForm({ ...dispatchForm, sales_rep_id: e.target.value })} 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-medium focus:outline-none focus:border-indigo-500" 
                  required
                >
                  <option value="">-- Choose Sales Rep --</option>
                  {salesReps.map(r => r.is_active && <option key={r.id} value={r.id}>{r.name} ({r.rep_code})</option>)}
                </select>
              </div>

              {/* 🌟 NEW: Added Text Input Field for Route Tracking Registration */}
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1 tracking-wider">Journey Distribution Route</label>
                <input 
                  type="text" 
                  placeholder="e.g. Route 05 / Southern Bounds" 
                  value={dispatchForm.route} 
                  onChange={(e) => setDispatchForm({ ...dispatchForm, route: e.target.value })} 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-medium focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1 tracking-wider">Dispatch Date</label>
                <input 
                  type="date" 
                  value={dispatchForm.dispatch_date} 
                  onChange={(e) => setDispatchForm({ ...dispatchForm, dispatch_date: e.target.value })} 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-indigo-400 font-mono font-bold focus:outline-none focus:border-indigo-500" 
                  required 
                />
              </div>

              <div className="pt-4 border-t border-slate-800/80">
                <button type="submit" disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-700 font-bold text-xs py-2.5 rounded-xl transition-all shadow-md shadow-indigo-600/10 tracking-wide uppercase">
                  {loading ? 'Authorizing Dispatch...' : 'Generate Loading Gate-Pass'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: EVENING AUDIT RUN RECONCILIATION FORMS CONTAINER */}
          {activeTab === 'reconcile' && (
            <div className="space-y-4">
              <h2 className="text-xs font-bold text-purple-400 uppercase tracking-wider mb-2">Audit Desk Clearance</h2>
              
              {!selectedDispatch ? (
                <p className="text-xs text-slate-400 font-medium leading-relaxed italic">Select an active morning loaded route track row from the database logs view on your right screen layout to begin ledger balances processing.</p>
              ) : (
                <form onSubmit={handleEveningReconciliationSubmit} className="space-y-4">
                  <div className="bg-slate-950 p-3 border border-slate-800/60 rounded-xl space-y-1">
                    <div className="text-[11px] font-mono text-slate-400 font-semibold">Gatepass No: <span className="text-indigo-400 font-bold">{selectedDispatch.gate_pass_no}</span></div>
                    <div className="text-[11px] font-mono text-slate-400 font-semibold">Truck Fleet: <span className="text-slate-200 font-bold">{selectedDispatch.vehicle?.vehicle_no}</span></div>
                    <div className="text-[11px] font-mono text-slate-400 font-semibold">Rep Account: <span className="text-slate-200 font-bold">{selectedDispatch.sales_rep?.name}</span></div>
                    {/* 🌟 NEW: Appended Route presentation element context to Evening Desk Sidebar */}
                    <div className="text-[11px] font-mono text-slate-400 font-semibold">Tracked Route: <span className="text-emerald-400 font-bold">{selectedDispatch.route || 'No Route Assigned'}</span></div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1 tracking-wider">Fleet End of Day Storage Routing Action</label>
                    <select 
                      value={reconcileActionType} 
                      onChange={(e) => setReconcileActionType(e.target.value)} 
                      className="w-full bg-slate-950 border border-purple-900/40 rounded-xl px-3 py-2 text-xs text-purple-400 font-bold focus:outline-none"
                    >
                      <option value="carry_forward">Carry Forward Assets (Retain inside Lorry Truck)</option>
                      <option value="unload_to_store">Empty Return (Unload remaining cargo items back to Factory Warehouse)</option>
                    </select>
                  </div>

                  <div className="pt-2 flex gap-2">
                    <button 
                      type="button" 
                      onClick={() => triggerCustomConfirm('Authenticate Audit Balance Closure', 'Are you confident the current verified math checks correlate identically with active physical floor counts?', handleEveningReconciliationSubmit)} 
                      disabled={loading} 
                      className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs py-2.5 rounded-xl transition-all shadow-md tracking-wide uppercase"
                    >
                      {loading ? 'Processing...' : 'Verify & Close Shift Logs'}
                    </button>
                    <button type="button" onClick={() => setSelectedDispatch(null)} className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 rounded-xl text-xs font-bold tracking-wide uppercase">Cancel</button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB 4: HISTORICAL TIMELINE CONFIGURATION CONTROL ENGINE */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              <h2 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2">Filter Parameters</h2>
              <p className="text-[11px] text-slate-400 font-medium leading-relaxed">Select custom date range thresholds to compile localized summaries or print PDF data manifests.</p>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1 tracking-wider">Start Date Threshold</label>
                <input 
                  type="date" 
                  value={historyStartDate} 
                  onChange={(e) => setHistoryStartDate(e.target.value)} 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono font-bold focus:outline-none focus:border-indigo-500" 
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1 tracking-wider">End Date Threshold</label>
                <input 
                  type="date" 
                  value={historyEndDate} 
                  onChange={(e) => setHistoryEndDate(e.target.value)} 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono font-bold focus:outline-none focus:border-indigo-500" 
                />
              </div>

              <div className="pt-2 space-y-2">
                <button 
                  type="button" 
                  onClick={fetchHistoricalLogisticsLogs} 
                  disabled={loading}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 rounded-xl transition-all shadow-md tracking-wide uppercase"
                >
                  {loading ? 'Compiling Datasets...' : 'Sync History Preview'}
                </button>
                
                <button 
                  type="button" 
                  onClick={handleExportPDF} 
                  disabled={loading || historicalRecordsList.length === 0}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-900 disabled:text-slate-600 text-white font-bold text-xs py-2.5 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 tracking-wide uppercase"
                >
                  Export Document PDF
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: REGISTER STATIC ASSETS SYSTEM DATA CONTROL MODULES */}
          {activeTab === 'master' && (
            selectedVehicleStockData ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-indigo-900/40 pb-2 mb-2">
                  <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider">Live Stock: {selectedVehicleNo}</h3>
                  <button 
                    type="button" 
                    onClick={() => { setSelectedVehicleStockData(null); setSelectedVehicleNo(''); setLiveStockSearchQuery(''); }}
                    className="text-[10px] text-slate-400 hover:text-slate-200 uppercase font-black bg-slate-800 px-2.5 py-1 rounded-lg transition-all"
                  >
                    Back
                  </button>
                </div>

                {/* 🌟 NEW: Live Stock Search Filter Field */}
                <div>
                  <input 
                    type="text"
                    placeholder="Search live stock item by name/code..."
                    value={liveStockSearchQuery}
                    onChange={(e) => setLiveStockSearchQuery(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-medium placeholder-slate-500"
                  />
                </div>

                <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                  {filteredLiveStockData.length === 0 ? (
                    <p className="text-xs text-slate-500 italic text-center py-4 font-medium">No matching live inventory items found.</p>
                  ) : (
                    filteredLiveStockData.map((st, index) => (
                      <div key={index} className="bg-slate-950 p-2.5 border border-slate-800/60 rounded-xl flex justify-between items-center">
                        <div>
                          <div className="text-xs font-bold text-slate-200">{st.item_name}</div>
                          <div className="text-[10px] font-mono text-slate-500 font-bold">{st.item_code}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-mono font-bold text-emerald-400">{st.current_qty}</div>
                          <div className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">{st.uom}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleMasterSetupSubmit} className="space-y-4">
                <div className="flex bg-slate-950 border border-slate-800/80 p-1 rounded-xl mb-4">
                  <button type="button" onClick={() => setMasterSubTab('vehicle')} className={`flex-1 py-1.5 text-[10px] font-black uppercase rounded-lg transition-all tracking-wider ${masterSubTab === 'vehicle' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}>Lorry Mobile Warehouse</button>
                  <button type="button" onClick={() => setMasterSubTab('rep')} className={`flex-1 py-1.5 text-[10px] font-black uppercase rounded-lg transition-all tracking-wider ${masterSubTab === 'rep' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}>Sales Representative</button>
                </div>

                {masterSubTab === 'vehicle' ? (
                  <>
                    <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider border-b border-slate-800/80 pb-2">
                      {editingVehicleId ? 'Modify Fleet Location Identity' : 'Register Lorry Location'}
                    </h3>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1 tracking-wider">Vehicle Registration Plate Number</label>
                      <input type="text" placeholder="e.g. WP-BCA-5623" value={vehicleForm.vehicle_no} onChange={(e) => setVehicleForm({ ...vehicleForm, vehicle_no: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 focus:outline-none focus:border-indigo-500" required />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1 tracking-wider">Assigned Route Sector</label>
                      <input type="text" placeholder="e.g. Balangoda Sector" value={vehicleForm.route_area} onChange={(e) => setVehicleForm({ ...vehicleForm, route_area: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 focus:outline-none focus:border-indigo-500" required />
                    </div>
                  </>
                ) : (
                  <>
                    <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider border-b border-slate-800/80 pb-2">
                      {editingRepId ? 'Update Representative Profile' : 'Add Field Agent Representative'}
                    </h3>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1 tracking-wider">Representative Staff Identifier Code</label>
                      <input type="text" placeholder="e.g. REP-42" value={repForm.rep_code} onChange={(e) => setRepForm({ ...repForm, rep_code: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 focus:outline-none focus:border-indigo-500" required />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1 tracking-wider">Representative Professional Name</label>
                      <input type="text" placeholder="e.g. Kamal Perera" value={repForm.name} onChange={(e) => setRepForm({ ...repForm, name: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 focus:outline-none focus:border-indigo-500" required />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1 tracking-wider">Contact Phone Number</label>
                      <input type="text" placeholder="e.g. 077XXXXXXX" value={repForm.phone} onChange={(e) => setRepForm({ ...repForm, phone: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 focus:outline-none focus:border-indigo-500" required />
                    </div>
                  </>
                )}

                <div className="flex gap-2 pt-2">
                  <button type="submit" disabled={loading} className="flex-1 bg-indigo-600 hover:bg-indigo-700 font-bold text-xs py-2.5 rounded-xl transition-all tracking-wide uppercase shadow-md shadow-indigo-600/20">
                    {(editingVehicleId || editingRepId) ? 'Save Updates' : 'Commit New Entry'}
                  </button>
                  {(editingVehicleId || editingRepId) && (
                    <button type="button" onClick={cancelMasterEdit} className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-4 rounded-xl transition-all uppercase tracking-wide">
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )
          )}

        </div>

        {/* ==================================================================== */}
        {/* RIGHT SIDE BLOCK: MASS INVENTORY ALLOCATION LIST / LOG TABLES PANEL  */}
        {/* ==================================================================== */}
        <div className="lg:col-span-2 bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-xl shadow-xl flex flex-col h-[580px]">
          
          {/* TAB 1 ACTION MODE: MASS MASTER LIST CHECKBOX LINE LAYOUT ELEMENTS */}
          {activeTab === 'dispatch' && (
            <>
              {/* 🌟 NEW: Layout Header restructured to cleanly accommodate search input filter limits */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                <h2 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Bulk Fleet Loading Matrix Layout</h2>
                {dispatchForm.vehicle_id && (
                  <input 
                    type="text" 
                    placeholder="Search item name or code..." 
                    value={morningSearchQuery}
                    onChange={(e) => setMorningSearchQuery(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 w-full sm:w-64 font-medium font-sans"
                  />
                )}
              </div>
              
              <div className="overflow-y-auto flex-1 pr-1 border border-slate-800 rounded-xl bg-slate-950/60">
                {!dispatchForm.vehicle_id ? (
                  <div className="text-center p-12 text-slate-500 font-bold text-xs">Assign a dynamic target fleet warehouse location on your left control console to initialize cross-grid allocation inputs.</div>
                ) : filteredBulkLoadItems.length === 0 ? (
                  <div className="text-center p-12 text-slate-500 font-bold text-xs">No matching master inventory products discovered.</div>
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
                    <tbody className="divide-y divide-slate-800/60 font-medium">
                      {/* 🌟 NEW: Mapped through filtered list bounds instead of raw bulk entries */}
                      {filteredBulkLoadItems.map((item) => (
                        <tr key={item.final_item_id} className="hover:bg-emerald-600/5 transition-all text-slate-300">
                          <td className="p-3 font-mono text-emerald-400 font-bold">{item.item_code}</td>
                          <td className="p-3 font-bold text-slate-200">{item.item_name}</td>
                          <td className="p-3 text-center"><span className="bg-slate-800 px-1.5 py-0.5 text-[10px] rounded border border-slate-700 text-slate-400 font-bold">{item.uom}</span></td>
                          <td className="p-3 text-center font-mono text-slate-400 font-bold">{item.carried_forward_qty}</td>
                          <td className="p-2 text-center">
                            <input 
                              type="number" 
                              min="0" 
                              value={item.new_loaded_qty === 0 ? '' : item.new_loaded_qty} 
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
              <h2 className="text-xs font-bold text-purple-400 uppercase tracking-wider mb-4">Pending Un-Reconciled Route Operations Logs</h2>
              <div className="overflow-y-auto flex-1 pr-1 border border-slate-800 rounded-xl bg-slate-950/60">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-slate-400 border-b border-slate-800 uppercase text-[9px] font-bold tracking-wider sticky top-0 z-10">
                      <th className="p-3">Dispatch Date</th>
                      <th className="p-3">Gate Pass No</th>
                      <th className="p-3">Lorry Terminal No</th>
                      <th className="p-3">Assigned Sales Agent</th>
                      <th className="p-3">Journey Route</th> {/* 🌟 NEW: Column header to display route parameters */}
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3 text-center">Action Console</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-medium">
                    {computedDisplayData.length === 0 ? (
                      <tr><td colSpan="7" className="text-center p-8 text-slate-500 font-bold">All fleets reconciled. Outstanding pending tracking registers cleared.</td></tr>
                    ) : (
                      computedDisplayData.map((trip) => (
                        <tr key={trip.id} className="hover:bg-purple-600/5 text-slate-300 transition-all">
                          <td className="p-3 font-mono text-slate-400 font-bold">{trip.dispatch_date}</td>
                          <td className="p-3 font-mono font-bold text-purple-400">{trip.gate_pass_no}</td>
                          <td className="p-3 font-bold text-slate-200">{trip.vehicle?.vehicle_no}</td>
                          <td className="p-3 font-bold text-slate-300">{trip.sales_rep?.name}</td>
                          <td className="p-3 font-mono font-bold text-indigo-400">{trip.route || '-'}</td> {/* 🌟 NEW: Render route tracking column index cells */}
                          <td className="p-3 text-center"><span className="px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-amber-500/10 border border-amber-500/30 text-amber-400">LOADED OUT</span></td>
                          <td className="p-3 text-center">
                            <button onClick={() => activateEveningReconcileMode(trip)} className="bg-purple-950 border border-purple-800/80 text-purple-300 font-black px-3 py-1 rounded-lg text-[10px] tracking-wider uppercase hover:bg-purple-900 transition-all shadow-md">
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
                <h2 className="text-xs font-bold text-purple-400 uppercase tracking-wider">Cross-Audit Run Balance: Compute Sheet</h2>
                <span className="text-[10px] bg-slate-950 px-2 py-1 border border-purple-900/40 rounded-lg font-mono text-purple-300 font-bold">Formula Equation Rule: Total = Sales + Damage + Leftover</span>
              </div>
              <div className="overflow-y-auto flex-1 pr-1 border border-purple-900/30 rounded-xl bg-slate-950/60">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-slate-400 border-b border-slate-800 uppercase text-[9px] font-bold tracking-wider sticky top-0 z-10">
                      <th className="p-3">Product Name</th>
                      <th className="p-3 text-center font-black text-slate-400">Total Loaded</th>
                      <th className="p-3 text-center text-indigo-400" style={{ width: '100px' }}>Actual Sales</th>
                      <th className="p-3 text-center text-rose-400 bg-rose-950/10 rounded-t-lg" style={{ width: '100px' }}>Damaged Qty</th>
                      <th className="p-3 text-center text-emerald-400" style={{ width: '100px' }}>Remaining Leftover</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-medium">
                    {reconcileItems.map((item) => (
                      <tr key={item.final_item_id} className="hover:bg-purple-600/5 text-slate-300 transition-all">
                        <td className="p-3">
                          <div className="font-bold text-slate-200">{item.item_name}</div>
                          <div className="text-[9px] font-mono text-slate-500 font-bold">{item.item_code}</div>
                        </td>
                        <td className="p-3 text-center font-mono font-black text-slate-300">{item.total_qty} <span className="text-[9px] text-slate-500 font-bold">{item.uom}</span></td>
                        <td className="p-2">
                          <input 
                            type="number" 
                            min="0"
                            value={item.actual_sales} 
                            placeholder="0"
                            onChange={(e) => handleEveningItemFormMetrics(item.final_item_id, 'actual_sales', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 font-mono font-bold text-center py-1 rounded text-indigo-400 text-xs" 
                          />
                        </td>
                        <td className="p-2 bg-rose-950/10 rounded-lg">
                          <input 
                            type="number" 
                            min="0"
                            value={item.damaged_qty} 
                            placeholder="0"
                            onChange={(e) => handleEveningItemFormMetrics(item.final_item_id, 'damaged_qty', e.target.value)}
                            className={`w-full bg-slate-950 border ${item.damaged_qty > 0 ? 'border-rose-500 bg-rose-950/20' : 'border-slate-800'} focus:border-rose-500 font-mono font-bold text-center py-1 rounded text-rose-400 text-xs transition-all`} 
                          />
                        </td>
                        <td className="p-2">
                          <input 
                            type="number" 
                            min="0"
                            value={item.remaining_qty} 
                            placeholder="0"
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

          {/* TAB 4 ACTION MODE: WELL-ARRANGED HISTORICAL PREVIEW MATRIX */}
          {activeTab === 'history' && (
            <>
              <h2 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-4">Historical Logistics Statements Summary Log</h2>
              <div className="overflow-y-auto flex-1 pr-1 border border-slate-800 rounded-xl bg-slate-950/60">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-slate-400 border-b border-slate-800 uppercase text-[9px] font-bold tracking-wider sticky top-0 z-10">
                      <th className="p-4 w-1/4">Voyage / Representative</th>
                      <th className="p-4 text-center">Status</th>
                      <th className="p-4 w-3/5">Cargo Distribution Matrix Analysis</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-medium font-sans">
                    {historicalRecordsList.length === 0 ? (
                      <tr><td colSpan="3" className="text-center p-12 text-slate-500 font-bold">No tracking historical statements recorded within this selected period window. Use filter queries.</td></tr>
                    ) : (
                      historicalRecordsList.map((log) => (
                        <tr key={log.id} className="hover:bg-indigo-900/10 text-slate-300 transition-all align-top">
                          
                          {/* Log Primary Details Section */}
                          <td className="p-4 space-y-3">
                            <div className="space-y-0.5">
                               <div className="text-slate-300 font-bold text-[10px] uppercase tracking-widest">{log.dispatch_date}</div>
                               <div className="text-indigo-400 font-black text-xs">{log.gate_pass_no}</div>
                            </div>
                            <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800 space-y-1">
                                <div className="text-[10px] text-slate-400 font-sans font-bold flex justify-between"><span>Fleet:</span><span className="text-slate-200">{log.vehicle?.vehicle_no}</span></div>
                                <div className="text-[10px] text-slate-400 font-sans font-bold flex justify-between"><span>Agent:</span><span className="text-slate-200">{log.sales_rep?.name || 'N/A'}</span></div>
                                {/* 🌟 NEW: Render the route parameter indicator directly on the historical layout summary logs */}
                                <div className="text-[10px] text-slate-400 font-sans font-bold flex justify-between"><span>Route:</span><span className="text-emerald-400 font-mono font-bold truncate max-w-[100px]">{log.route || '-'}</span></div>
                            </div>
                          </td>
                          
                          {/* Log Status Identifier Section */}
                          <td className="p-4 text-center">
                            <span className={`px-2.5 py-1 rounded text-[9px] font-black uppercase tracking-wider border shadow-sm ${
                              log.status === 'reconciled' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-emerald-500/5' :
                              log.status === 'unloaded' ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 shadow-indigo-500/5' : 'bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-amber-500/5'
                            }`}>
                              {log.status}
                            </span>
                          </td>

                          {/* Re-arranged Well-Structured Items Grid Detail Window */}
                          <td className="p-3">
                            <div className="bg-slate-950/80 border border-slate-800 rounded-lg overflow-hidden shadow-inner">
                              <div className="grid grid-cols-5 text-[9px] uppercase font-black text-slate-500 bg-slate-900/60 p-2 border-b border-slate-800">
                                 <span className="col-span-2">Product Reference</span>
                                 <span className="text-center">Load Limits</span>
                                 <span className="text-center">Sales Metric</span>
                                 <span className="text-right pr-2">Return Checks</span>
                              </div>
                              <div className="max-h-[140px] overflow-y-auto p-2 space-y-1 custom-scrollbar">
                                {log.items?.map((ch, idx) => (
                                  <div key={idx} className="grid grid-cols-5 items-center text-[11px] hover:bg-slate-900/40 p-1 rounded transition-colors">
                                    <span className="col-span-2 font-bold text-slate-300 truncate pr-2" title={ch.item?.item_name}>{ch.item?.item_name || `ID: ${ch.final_item_id}`}</span>
                                    <span className="text-center font-mono font-bold text-slate-500">{ch.total_qty}</span>
                                    <span className="text-center font-mono font-bold text-indigo-400">{ch.actual_sales ?? 0}</span>
                                    <span className="text-right font-mono font-bold pr-2 flex justify-end gap-1.5">
                                      {ch.damaged_qty > 0 && <span className="text-rose-400" title="Damaged">D:{ch.damaged_qty}</span>}
                                      {ch.remaining_qty > 0 && <span className="text-emerald-400" title="Returned to Warehouse/Lorry">R:{ch.remaining_qty}</span>}
                                      {ch.damaged_qty === 0 && ch.remaining_qty === 0 && <span className="text-slate-600">-</span>}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* TAB 3 ACTION MODE: CONSTANTS REGISTRY LOG LIST VIEW DATA GRID */}
          {activeTab === 'master' && (
            <>
              <h2 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-4">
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
                      <th className="p-3 text-center w-40">Actions Console</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-medium">
                    {computedDisplayData.length === 0 ? (
                      <tr><td colSpan="4" className="text-center p-8 text-slate-500 font-bold">No master constants dataset found. Use configuration panel.</td></tr>
                    ) : (
                      computedDisplayData.map((data) => (
                        <tr key={data.id} className="hover:bg-indigo-600/5 text-slate-300 transition-all">
                          {masterSubTab === 'vehicle' ? (
                            <>
                              <td className="p-3 font-mono font-bold text-indigo-400">{data.vehicle_no}</td>
                              <td className="p-3 font-bold text-slate-200">{data.route_area}</td>
                              <td className="p-3 text-center font-mono font-black text-slate-400">
                                <div className="flex items-center justify-center gap-2">
                                  <span className="font-sans font-bold text-slate-400">{data.live_stocks?.filter(s => s.quantity > 0).length || 0} Products</span>
                                  <button 
                                    type="button"
                                    onClick={() => fetchVehicleLiveStock(data.id, data.vehicle_no)}
                                    className="bg-indigo-950 border border-indigo-800/50 hover:bg-indigo-900 text-indigo-400 font-black px-2 py-1 rounded-lg text-[10px] uppercase tracking-wider transition-all ml-2"
                                  >
                                    View Live Stock
                                  </button>
                                </div>
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="p-3 font-mono text-slate-400 font-bold">{data.rep_code}</td>
                              <td className="p-3 font-bold text-slate-200">{data.name}</td>
                              <td className="p-3 text-slate-400 font-bold">{data.phone}</td>
                            </>
                          )}
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {/* Integrated Edit Context Trigger Action */}
                              <button 
                                onClick={() => masterSubTab === 'vehicle' ? initiateEditVehicle(data) : initiateEditRep(data)} 
                                className="px-2 py-1 rounded text-[9px] font-black uppercase tracking-wider bg-slate-800 border border-slate-700 text-slate-300 hover:bg-indigo-600 hover:text-white hover:border-indigo-500 transition-all"
                              >
                                Edit
                              </button>
                              
                              {/* Advanced Dual-State Toggle Action Button Component */}
                              <button 
                                onClick={() => masterSubTab === 'vehicle' ? toggleVehicleStatus(data.id) : toggleRepStatus(data.id)} 
                                className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-wider border transition-all ${
                                  data.is_active 
                                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-rose-500/20 hover:text-rose-400 hover:border-rose-500/40' 
                                    : 'bg-rose-950 border-rose-900/60 text-rose-500 hover:bg-emerald-500/20 hover:text-emerald-400 hover:border-emerald-500/40'
                                }`}
                                title={data.is_active ? 'Click to deactivate operational status' : 'Click to reactivate operational status'}
                              >
                                {data.is_active ? 'Active' : 'Inactive'}
                              </button>
                            </div>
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
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-[60] p-4 transition-all duration-300">
          <div className="bg-slate-900 border border-purple-900/40 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4 transform transition-all scale-100">
            <h3 className="text-xs font-black text-purple-400 uppercase tracking-wider border-b border-slate-800/80 pb-2">{customModal.title}</h3>
            <p className="text-xs text-slate-300 leading-relaxed font-bold">{customModal.message}</p>
            <div className="flex gap-2 justify-end pt-2">
              <button onClick={customModal.onConfirm} className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md shadow-purple-600/10 transition-all uppercase tracking-wide">
                Authorize Transaction
              </button>
              <button onClick={() => setCustomModal({ show: false, title: '', message: '', onConfirm: null })} className="bg-slate-800 hover:bg-slate-700 text-slate-400 text-xs font-bold px-4 py-2 rounded-xl transition-all uppercase tracking-wide">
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