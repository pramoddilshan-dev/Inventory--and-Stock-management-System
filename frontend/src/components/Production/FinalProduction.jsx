import React, { useState, useEffect } from 'react';
import axios from 'axios';

const FinalProduction = () => {
  // Navigation Tabs state
  const [activeTab, setActiveTab] = useState('intake'); // intake, items, staff

  // Search input state
  const [searchQuery, setSearchQuery] = useState('');

  // Helper to get current local date-time string for input (YYYY-MM-DDTHH:MM)
  const getCurrentDateTimeString = () => {
    const tzoffset = (new Date()).getTimezoneOffset() * 60000; 
    const localISOTime = (new Date(Date.now() - tzoffset)).toISOString().slice(0, 16);
    return localISOTime;
  };

  // Form Initial States for Reset Logic
  const initialItemForm = { item_name: '', item_code: '', uom: 'Pkt', cost_price: '', selling_price: '', shelf_life: '' };
  const initialHandlerForm = { handler_name: '', handler_code: '', phone: '' };
  const initialIntakeForm = { final_item_id: '', handler_id: '', quantity: '', created_at: getCurrentDateTimeString() };

  // Form States
  const [itemForm, setItemForm] = useState(initialItemForm);
  const [handlerForm, setHandlerForm] = useState(initialHandlerForm);
  const [intakeForm, setIntakeForm] = useState(initialIntakeForm);

  // Selected Item object to find UOM dynamically
  const [selectedItem, setSelectedItem] = useState(null);

  // Edit States
  const [editingHandlerId, setEditingHandlerId] = useState(null);
  const [editingItemId, setEditingItemId] = useState(null);
  const [editingIntakeId, setEditingIntakeId] = useState(null); 

  // Paginated Data States
  const [itemsData, setItemsData] = useState({ data: [], current_page: 1, last_page: 1 });
  const [handlersData, setHandlersData] = useState({ data: [], current_page: 1, last_page: 1 });
  const [intakeLogsData, setIntakeLogsData] = useState({ data: [], current_page: 1, last_page: 1 });

  // Master lists for the dropdown options
  const [dropdownItems, setDropdownItems] = useState([]);
  const [dropdownHandlers, setDropdownHandlers] = useState([]);

  // UI States
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Custom Confirmation Modal Dialog State
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: '', message: '', onConfirm: null });

  // Load static dropdown choices once on initialization
  useEffect(() => {
    fetchDropdownData();
  }, []);

  // Trigger paginated list reloading whenever the tab or search query string changes
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchPaginatedData(activeTab, 1, searchQuery);
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [activeTab, searchQuery]);

  // Fetch items and handlers unconditionally to fill state select components smoothly
  const fetchDropdownData = async () => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      const resItems = await axios.get('/api/final-production/items?per_page=100', config);
      const resHandlers = await axios.get('/api/final-production/handlers?per_page=100', config);
      
      if (resItems.data.success) {
        setDropdownItems(resItems.data.data.data || resItems.data.data || []);
      }
      if (resHandlers.data.success) {
        setDropdownHandlers(resHandlers.data.data.data || resHandlers.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching master dropdown data", err);
    }
  };

  // Centralized function to fetch paginated lists depending on active section, page index, and search query
  const fetchPaginatedData = async (tab, page = 1, search = '') => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const searchParam = search ? `&search=${encodeURIComponent(search)}` : '';

      if (tab === 'items') {
        const res = await axios.get(`/api/final-production/items?page=${page}${searchParam}`, config);
        if (res.data.success) {
          setItemsData({
            data: res.data.data.data || [],
            current_page: res.data.data.current_page || 1,
            last_page: res.data.data.last_page || 1
          });
        }
      } else if (tab === 'staff') {
        const res = await axios.get(`/api/final-production/handlers?page=${page}${searchParam}`, config);
        if (res.data.success) {
          setHandlersData({
            data: res.data.data.data || [],
            current_page: res.data.data.current_page || 1,
            last_page: res.data.data.last_page || 1
          });
        }
      } else {
        const res = await axios.get(`/api/final-production/intake-logs?page=${page}${searchParam}`, config);
        if (res.data.success) {
          setIntakeLogsData({
            data: res.data.data.data || [],
            current_page: res.data.data.current_page || 1,
            last_page: res.data.data.last_page || 1
          });
        }
      }
    } catch (err) {
      console.error(`Error fetching paginated data for ${tab}`, err);
    }
  };

  const showNotification = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  // Safe wrapper for triggering custom confirmation dialogs instead of window.confirm
  const triggerConfirmation = (title, messageText, actionCallback) => {
    setConfirmModal({
      isOpen: true,
      title: title,
      message: messageText,
      onConfirm: () => {
        actionCallback();
        setConfirmModal({ isOpen: false, title: '', message: '', onConfirm: null });
      }
    });
  };

  // Form Reset / Clear Methods
  const clearIntakeForm = () => {
    setIntakeForm(initialIntakeForm);
    setSelectedItem(null);
    setEditingIntakeId(null);
  };

  const clearItemForm = () => {
    setItemForm(initialItemForm);
    setEditingItemId(null);
  };

  const clearHandlerForm = () => {
    setHandlerForm(initialHandlerForm);
    setEditingHandlerId(null);
  };

  // Trigger when item selection changes in Intake Form
  const handleItemChange = (itemId) => {
    const item = dropdownItems.find(i => i.id === parseInt(itemId));
    setSelectedItem(item || null);
    setIntakeForm({
      ...intakeForm,
      final_item_id: itemId
    });
  };

  // Item Submit (Create & Update)
  const handleItemSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const cleanedItemForm = {
      ...itemForm,
      cost_price: itemForm.cost_price === '' ? null : itemForm.cost_price,
      selling_price: itemForm.selling_price === '' ? null : itemForm.selling_price,
      shelf_life: itemForm.shelf_life === '' ? null : itemForm.shelf_life,
    };
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      if (editingItemId) {
        const res = await axios.put(`/api/final-production/items/${editingItemId}`, cleanedItemForm, config);
        if (res.data.success) {
          showNotification('success', 'Item updated successfully!');
          setEditingItemId(null);
        }
      } else {
        const res = await axios.post('/api/final-production/items', cleanedItemForm, config);
        if (res.data.success) showNotification('success', 'Item registered successfully!');
      }

      setItemForm(initialItemForm);
      fetchDropdownData();
      fetchPaginatedData('items', itemsData.current_page, searchQuery);
    } catch (err) {
      showNotification('error', err.response?.data?.message || 'Action failed');
    } finally { setLoading(false); }
  };

  const startEditItem = (item) => {
    setEditingItemId(item.id);
    setItemForm({
      item_name: item.item_name,
      item_code: item.item_code,
      uom: item.uom || 'Pkt',
      cost_price: item.cost_price || '',
      selling_price: item.selling_price || '',
      shelf_life: item.shelf_life || ''
    });
  };

  const deleteItem = async (id) => {
    triggerConfirmation(
      "Confirm Deletion",
      "Are you sure you want to delete this item? This action cannot be undone.",
      async () => {
        try {
          const token = localStorage.getItem('token');
          const config = { headers: { Authorization: `Bearer ${token}` } };
          const res = await axios.delete(`/api/final-production/items/${id}`, config);
          if (res.data.success) {
            showNotification('success', 'Item removed successfully!');
            fetchDropdownData();
            fetchPaginatedData('items', 1, searchQuery);
          }
        } catch (err) {
          showNotification('error', err.response?.data?.message || 'Failed to delete item');
        }
      }
    );
  };

  // Handler Submit (Create & Update)
  const handleHandlerSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };

      if (editingHandlerId) {
        const res = await axios.put(`/api/final-production/handlers/${editingHandlerId}`, handlerForm, config);
        if (res.data.success) {
          showNotification('success', 'Handler updated successfully!');
          setEditingHandlerId(null);
        }
      } else {
        const res = await axios.post('/api/final-production/handlers', handlerForm, config);
        if (res.data.success) showNotification('success', 'Production handler added successfully!');
      }
      
      setHandlerForm(initialHandlerForm);
      fetchDropdownData();
      fetchPaginatedData('staff', handlersData.current_page, searchQuery);
    } catch (err) {
      showNotification('error', err.response?.data?.message || 'Action failed');
    } finally { setLoading(false); }
  };

  const startEditHandler = (handler) => {
    setEditingHandlerId(handler.id);
    setHandlerForm({
      handler_name: handler.handler_name,
      handler_code: handler.handler_code || '',
      phone: handler.phone || ''
    });
  };

  const toggleHandlerStatus = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await axios.patch(`/api/final-production/handlers/${id}/status`, {}, config);
      if (res.data.success) {
        showNotification('success', 'Status changed successfully!');
        fetchPaginatedData('staff', handlersData.current_page, searchQuery);
      }
    } catch (err) {
      showNotification('error', 'Failed to change status');
    }
  };

  const deleteHandler = async (id) => {
    triggerConfirmation(
      "Confirm Deletion",
      "Are you sure you want to delete this handler?",
      async () => {
        try {
          const token = localStorage.getItem('token');
          const config = { headers: { Authorization: `Bearer ${token}` } };
          const res = await axios.delete(`/api/final-production/handlers/${id}`, config);
          if (res.data.success) {
            showNotification('success', 'Handler removed successfully!');
            fetchDropdownData();
            fetchPaginatedData('staff', 1, searchQuery);
          }
        } catch (err) {
          showNotification('error', err.response?.data?.message || 'Failed to delete handler');
        }
      }
    );
  };

  // Intake Submit (Create & Update)
  const handleIntakeSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      if (editingIntakeId) {
        const res = await axios.put(`/api/final-production/intake/${editingIntakeId}`, intakeForm, config);
        if (res.data.success) {
          showNotification('success', 'Production entry updated successfully!');
          setEditingIntakeId(null);
        }
      } else {
        const res = await axios.post('/api/final-production/intake-store', intakeForm, config);
        if (res.data.success) showNotification('success', 'Production stock entry recorded!');
      }

      setIntakeForm(initialIntakeForm);
      setSelectedItem(null);
      fetchPaginatedData('intake', intakeLogsData.current_page, searchQuery);
    } catch (err) {
      showNotification('error', 'Failed to process production intake record');
    } finally { setLoading(false); }
  };

  const startEditIntake = (log) => {
    setEditingIntakeId(log.id);
    
    const formattedDate = log.created_at ? log.created_at.slice(0, 16).replace(' ', 'T') : getCurrentDateTimeString();
    
    const item = dropdownItems.find(i => i.id === log.final_item_id);
    setSelectedItem(item || null);

    setIntakeForm({
      final_item_id: log.final_item_id,
      handler_id: log.handler_id,
      quantity: log.quantity,
      created_at: formattedDate
    });
  };

  const deleteIntake = async (id) => {
    triggerConfirmation(
      "Confirm Deletion",
      "Are you sure you want to permanently delete this production log entry?",
      async () => {
        try {
          const token = localStorage.getItem('token');
          const config = { headers: { Authorization: `Bearer ${token}` } };
          const res = await axios.delete(`/api/final-production/intake/${id}`, config);
          if (res.data.success) {
            showNotification('success', 'Production log deleted successfully!');
            fetchPaginatedData('intake', 1, searchQuery);
          }
        } catch (err) {
          showNotification('error', err.response?.data?.message || 'Failed to remove production record');
        }
      }
    );
  };

  const getActiveList = () => {
    return activeTab === 'items' ? itemsData.data : activeTab === 'staff' ? handlersData.data : intakeLogsData.data;
  };

  const currentDataList = getActiveList();

  return (
    <div className="p-6 bg-slate-950 min-h-screen text-slate-200 font-sans antialiased selection:bg-indigo-500/30">
      
      {/* Header section */}
      <div className="mb-8 border-b border-slate-800/60 pb-5 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100 uppercase">
            Final Production Management
          </h1>
          <p className="text-xs text-slate-400 mt-1">Record final packaged inventory inputs and manage master identifiers.</p>
        </div>
      </div>

      {/* Persistent Toast Notification Popup (Fixed bottom-right to prevent scroll issues) */}
      {message.text && (
        <div className={`fixed bottom-5 right-5 z-50 p-4 rounded-xl text-xs font-semibold backdrop-blur-md shadow-2xl border flex items-center gap-3 animate-slide-up ${
          message.type === 'success' ? 'bg-slate-900/95 border-emerald-500/30 text-emerald-400 shadow-emerald-950/20' : 'bg-slate-900/95 border-rose-500/30 text-rose-400 shadow-rose-950/20'
        }`}>
          <div className={`w-2 h-2 rounded-full ${message.type === 'success' ? 'bg-emerald-400' : 'bg-rose-400'}`}></div>
          {message.text}
        </div>
      )}

      {/* Global Action Confirmation Modal Backdrop Container */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm p-6 shadow-2xl animate-scale-up">
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider mb-2">{confirmModal.title}</h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-6">{confirmModal.message}</p>
            <div className="flex gap-2 justify-end">
              <button 
                onClick={() => setConfirmModal({ isOpen: false, title: '', message: '', onConfirm: null })}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 transition-colors text-xs font-semibold text-slate-300 rounded-xl"
              >
                Cancel
              </button>
              <button 
                onClick={confirmModal.onConfirm}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 transition-colors text-xs font-semibold text-white rounded-xl shadow-md shadow-rose-900/20"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Control Layout - Navigation and Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div className="flex space-x-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800/80 w-fit">
          <button onClick={() => { setActiveTab('intake'); clearIntakeForm(); setSearchQuery(''); }} className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${activeTab === 'intake' ? 'bg-slate-800 text-slate-100 shadow-sm border border-slate-700/50' : 'text-slate-400 hover:text-slate-200'}`}>
            Production Intake Log
          </button>
          <button onClick={() => { setActiveTab('items'); clearItemForm(); setSearchQuery(''); }} className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${activeTab === 'items' ? 'bg-slate-800 text-slate-100 shadow-sm border border-slate-700/50' : 'text-slate-400 hover:text-slate-200'}`}>
            Add Final Item
          </button>
          <button onClick={() => { setActiveTab('staff'); clearHandlerForm(); setSearchQuery(''); }} className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${activeTab === 'staff' ? 'bg-slate-800 text-slate-100 shadow-sm border border-slate-700/50' : 'text-slate-400 hover:text-slate-200'}`}>
            Add Production Handlers
          </button>
        </div>

        <div className="w-full md:w-72">
          <input 
            type="text" 
            placeholder={
              activeTab === 'items' ? "Search by Code, Name..." :
              activeTab === 'staff' ? "Search by ID, Name, Phone..." :
              "Search by Date, Code, Name, Staff Code..."
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-slate-700 shadow-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT SIDE: DYNAMIC FORM CONTAINER */}
        <div className="lg:col-span-1 bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 shadow-xl">
          
          {/* TAB 1: PRODUCTION INTAKE FORM */}
          {activeTab === 'intake' && (
            <form onSubmit={handleIntakeSubmit} className="space-y-4">
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
                {editingIntakeId ? 'Update Production Record' : 'Record Daily Production'}
              </h2>
              
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Select Item</label>
                <select value={intakeForm.final_item_id} onChange={(e) => handleItemChange(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-slate-700" required>
                  <option value="">-- Choose Item --</option>
                  {dropdownItems.map(i => <option key={i.id} value={i.id}>{i.item_name} ({i.item_code})</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Production Date & Time</label>
                <input 
                  type="datetime-local" 
                  value={intakeForm.created_at} 
                  onChange={(e) => setIntakeForm({...intakeForm, created_at: e.target.value})} 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 font-mono focus:outline-none focus:border-slate-700" 
                  required 
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Production Handler (Staff)</label>
                <select value={intakeForm.handler_id} onChange={(e) => setIntakeForm({...intakeForm, handler_id: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-slate-700" required>
                  <option value="">-- Choose Person --</option>
                  {dropdownHandlers.map(h => h.is_active && <option key={h.id} value={h.id}>{h.handler_name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Quantity Packaged</label>
                <div className="relative flex items-center">
                  <input type="number" placeholder="e.g., 250" value={intakeForm.quantity} onChange={(e) => setIntakeForm({...intakeForm, quantity: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-slate-700 pr-16" required min="1" />
                  {selectedItem && (
                    <span className="absolute right-2 bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded-lg text-[10px] font-semibold tracking-wide uppercase">
                      {selectedItem.uom || 'Pkt'}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button type="submit" disabled={loading} className="flex-1 bg-indigo-600 hover:bg-indigo-700 font-semibold text-white text-xs py-2 rounded-xl transition-colors shadow-md shadow-indigo-950/40">
                  {loading ? 'Processing...' : editingIntakeId ? 'Update Record' : 'Add Stock'}
                </button>
                <button type="button" onClick={clearIntakeForm} className="bg-slate-800 hover:bg-slate-700 font-semibold text-xs px-3.5 rounded-xl text-slate-300 transition-colors">
                  {editingIntakeId ? 'Cancel' : 'Clear'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: REGISTER/EDIT FINAL ITEM FORM */}
          {activeTab === 'items' && (
            <form onSubmit={handleItemSubmit} className="space-y-4">
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
                {editingItemId ? 'Edit Production Item' : 'Register New Final Item'}
              </h2>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Item Name</label>
                <input type="text" placeholder="e.g. Potato Chips 50g" value={itemForm.item_name} onChange={(e) => setItemForm({...itemForm, item_name: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-slate-700" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Item Code</label>
                  <input type="text" placeholder="e.g. ITEM-001" value={itemForm.item_code} onChange={(e) => setItemForm({...itemForm, item_code: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-slate-700" required />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">UOM</label>
                  <input list="uom-options" placeholder="Select or Type UOM" value={itemForm.uom} onChange={(e) => setItemForm({...itemForm, uom: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-slate-700" required />
                  <datalist id="uom-options">
                    <option value="Pkt" /><option value="Bottle" /><option value="Box" /><option value="Kg" /><option value="G" /><option value="Pcs" />
                  </datalist>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Cost Price</label>
                  <input type="number" step="0.01" placeholder="0.00" value={itemForm.cost_price} onChange={(e) => setItemForm({...itemForm, cost_price: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-slate-700" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Selling Price</label>
                  <input type="number" step="0.01" placeholder="0.00" value={itemForm.selling_price} onChange={(e) => setItemForm({...itemForm, selling_price: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-slate-700" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Shelf Life</label>
                <input type="text" placeholder="e.g. 90 Days" value={itemForm.shelf_life} onChange={(e) => setItemForm({...itemForm, shelf_life: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-slate-700" />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" disabled={loading} className="flex-1 bg-indigo-600 hover:bg-indigo-700 font-semibold text-white text-xs py-2 rounded-xl transition-colors shadow-md shadow-indigo-950/40">
                  {loading ? 'Saving...' : editingItemId ? 'Update Product' : 'Save Product'}
                </button>
                <button type="button" onClick={clearItemForm} className="bg-slate-800 hover:bg-slate-700 font-semibold text-xs px-3.5 rounded-xl text-slate-300 transition-colors">
                  {editingItemId ? 'Cancel' : 'Clear'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: REGISTER PRODUCTION HANDLERS */}
          {activeTab === 'staff' && (
            <form onSubmit={handleHandlerSubmit} className="space-y-4">
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
                {editingHandlerId ? 'Edit Handler Information' : 'Register Production Handler'}
              </h2>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Full Name</label>
                <input type="text" placeholder="Worker Name" value={handlerForm.handler_name} onChange={(e) => setHandlerForm({...handlerForm, handler_name: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-slate-700" required />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Handler ID / Staff Code</label>
                <input type="text" placeholder="e.g. EMP-04" value={handlerForm.handler_code} onChange={(e) => setHandlerForm({...handlerForm, handler_code: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-slate-700" />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 ml-1 mb-1">Phone Number</label>
                <input type="text" placeholder="Contact number" value={handlerForm.phone} onChange={(e) => setHandlerForm({...handlerForm, phone: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-slate-700" />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" disabled={loading} className="flex-1 bg-indigo-600 hover:bg-indigo-700 font-semibold text-white text-xs py-2 rounded-xl transition-colors shadow-md shadow-indigo-950/40">
                  {loading ? 'Processing...' : editingHandlerId ? 'Update Personnel' : 'Add Personnel'}
                </button>
                <button type="button" onClick={clearHandlerForm} className="bg-slate-800 hover:bg-slate-700 font-semibold text-xs px-3.5 rounded-xl text-slate-300 transition-colors">
                  {editingHandlerId ? 'Cancel' : 'Clear'}
                </button>
              </div>
            </form>
          )}

        </div>

        {/* RIGHT SIDE: DATA TABLE CONTAINER */}
        <div className="lg:col-span-2 bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 shadow-xl flex flex-col h-[550px]">
          
          {activeTab === 'items' ? (
            <>
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Production Master Items</h2>
              <div className="overflow-y-auto flex-1 pr-1 border border-slate-800 rounded-xl bg-slate-950">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-slate-400 border-b border-slate-800 uppercase text-[9px] font-bold tracking-wider sticky top-0 z-10">
                      <th className="p-3">Item Code</th><th className="p-3">Item Name</th><th className="p-3">UOM</th><th className="p-3 text-right">Cost</th><th className="p-3 text-right">Selling</th><th className="p-3 text-center">Shelf Life</th><th className="p-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40">
                    {currentDataList.length === 0 ? (
                      <tr><td colSpan="7" className="text-center p-8 text-slate-500 font-medium">No items matched your query.</td></tr>
                    ) : (
                      currentDataList.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-900/60 transition-colors duration-150 text-slate-300">
                          <td className="p-3 font-mono font-semibold text-slate-400">{item.item_code}</td>
                          <td className="p-3 font-semibold text-slate-200">{item.item_name}</td>
                          <td className="p-3 text-slate-400"><span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-800 text-[11px]">{item.uom || 'Pkt'}</span></td>
                          <td className="p-3 text-right font-mono text-slate-400">{item.cost_price ? `Rs. ${parseFloat(item.cost_price).toFixed(2)}` : <span className="text-slate-600">N/A</span>}</td>
                          <td className="p-3 text-right font-mono font-semibold text-slate-200">{item.selling_price ? `Rs. ${parseFloat(item.selling_price).toFixed(2)}` : <span className="text-slate-600">N/A</span>}</td>
                          <td className="p-3 text-center text-slate-400">{item.shelf_life ? item.shelf_life : <span className="text-slate-600">-</span>}</td>
                          <td className="p-3 text-center space-x-2 whitespace-nowrap">
                            <button onClick={() => startEditItem(item)} className="text-indigo-400 hover:text-indigo-300 font-semibold text-[11px] transition-colors">Edit</button>
                            <span className="text-slate-800">|</span>
                            <button onClick={() => deleteItem(item.id)} className="text-rose-400 hover:text-rose-300 font-semibold text-[11px] transition-colors">Delete</button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {itemsData.last_page > 1 && (
                <div className="flex justify-end items-center space-x-2 mt-4 pt-2 border-t border-slate-800/40">
                  <button disabled={itemsData.current_page === 1} onClick={() => fetchPaginatedData('items', itemsData.current_page - 1, searchQuery)} className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-[11px] font-semibold text-slate-400 disabled:opacity-40 enabled:hover:text-slate-200 transition-all">Previous</button>
                  <span className="text-[11px] font-mono text-slate-500">Page {itemsData.current_page} of {itemsData.last_page}</span>
                  <button disabled={itemsData.current_page === itemsData.last_page} onClick={() => fetchPaginatedData('items', itemsData.current_page + 1, searchQuery)} className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-[11px] font-semibold text-slate-400 disabled:opacity-40 enabled:hover:text-slate-200 transition-all">Next</button>
                </div>
              )}
            </>
          ) : activeTab === 'staff' ? (
            <>
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Production Staff Personnel</h2>
              <div className="overflow-y-auto flex-1 pr-1 border border-slate-800 rounded-xl bg-slate-950">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-slate-400 border-b border-slate-800 uppercase text-[9px] font-bold tracking-wider sticky top-0 z-10">
                      <th className="p-3">ID / Code</th><th className="p-3">Handler Name</th><th className="p-3">Phone</th><th className="p-3 text-center">Status</th><th className="p-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40">
                    {currentDataList.length === 0 ? (
                      <tr><td colSpan="5" className="text-center p-8 text-slate-500 font-medium">No handlers matched your query.</td></tr>
                    ) : (
                      currentDataList.map((handler) => (
                        <tr key={handler.id} className="hover:bg-slate-900/60 transition-colors duration-150 text-slate-300">
                          <td className="p-3 font-mono text-slate-400">{handler.handler_code || `ID: ${handler.id}`}</td>
                          <td className="p-3 font-semibold text-slate-200">{handler.handler_name}</td>
                          <td className="p-3 text-slate-400">{handler.phone || <span className="text-slate-600">-</span>}</td>
                          <td className="p-3 text-center">
                            <button onClick={() => toggleHandlerStatus(handler.id)} className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider border transition-colors ${handler.is_active ? 'bg-slate-900 border-emerald-500/20 text-emerald-400 hover:bg-emerald-950/20' : 'bg-slate-900 border-rose-500/20 text-rose-400 hover:bg-rose-950/20'}`}>{handler.is_active ? 'Active' : 'Inactive'}</button>
                          </td>
                          <td className="p-3 text-center space-x-2">
                            <button onClick={() => startEditHandler(handler)} className="text-indigo-400 hover:text-indigo-300 font-semibold text-[11px] transition-colors">Edit</button>
                            <span className="text-slate-800">|</span>
                            <button onClick={() => deleteHandler(handler.id)} className="text-rose-400 hover:text-rose-300 font-semibold text-[11px] transition-colors">Delete</button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {handlersData.last_page > 1 && (
                <div className="flex justify-end items-center space-x-2 mt-4 pt-2 border-t border-slate-800/40">
                  <button disabled={handlersData.current_page === 1} onClick={() => fetchPaginatedData('staff', handlersData.current_page - 1, searchQuery)} className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-[11px] font-semibold text-slate-400 disabled:opacity-40 enabled:hover:text-slate-200 transition-all">Previous</button>
                  <span className="text-[11px] font-mono text-slate-500">Page {handlersData.current_page} of {handlersData.last_page}</span>
                  <button disabled={handlersData.current_page === handlersData.last_page} onClick={() => fetchPaginatedData('staff', handlersData.current_page + 1, searchQuery)} className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-[11px] font-semibold text-slate-400 disabled:opacity-40 enabled:hover:text-slate-200 transition-all">Next</button>
                </div>
              )}
            </>
          ) : (
            <>
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Stock Intake Master Log</h2>
              <div className="overflow-y-auto flex-1 pr-1 border border-slate-800 rounded-xl bg-slate-950">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-slate-400 border-b border-slate-800 uppercase text-[9px] font-bold tracking-wider sticky top-0 z-10">
                      <th className="p-3">Date & Time</th><th className="p-3">Item Details</th><th className="p-3">Handler Name</th><th className="p-3 text-right">Qty</th><th className="p-3 text-center">System User</th><th className="p-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40">
                    {currentDataList.length === 0 ? (
                      <tr><td colSpan="6" className="text-center p-8 text-slate-500 font-medium">No logs matched your query.</td></tr>
                    ) : (
                      currentDataList.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-900/60 transition-colors duration-150 text-slate-300">
                          <td className="p-3 font-mono text-[11px] text-slate-400">{new Date(log.created_at).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' })}</td>
                          <td className="p-3"><div className="font-semibold text-slate-200">{log.item?.item_name || 'N/A'}</div><div className="text-[10px] text-slate-500 font-mono font-semibold mt-0.5">{log.item?.item_code}</div></td>
                          <td className="p-3 font-medium text-slate-300">{log.handler?.handler_name || 'N/A'}</td>
                          <td className="p-3 text-right font-mono font-bold text-slate-100">{log.quantity} <span className="text-[10px] text-slate-500 font-medium font-sans ml-0.5">{log.item?.uom || 'Pkt'}</span></td>
                          <td className="p-3 text-center text-[11px]"><span className="bg-slate-900 px-2 py-0.5 rounded-full text-slate-400 border border-slate-800">{log.user?.name || 'Admin'}</span></td>
                          <td className="p-3 text-center space-x-2 whitespace-nowrap">
                            <button onClick={() => startEditIntake(log)} className="text-indigo-400 hover:text-indigo-300 font-semibold text-[11px] transition-colors">Edit</button>
                            <span className="text-slate-800">|</span>
                            <button onClick={() => deleteIntake(log.id)} className="text-rose-400 hover:text-rose-300 font-semibold text-[11px] transition-colors">Delete</button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {intakeLogsData.last_page > 1 && (
                <div className="flex justify-end items-center space-x-2 mt-4 pt-2 border-t border-slate-800/40">
                  <button disabled={intakeLogsData.current_page === 1} onClick={() => fetchPaginatedData('intake', intakeLogsData.current_page - 1, searchQuery)} className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-[11px] font-semibold text-slate-400 disabled:opacity-40 enabled:hover:text-slate-200 transition-all">Previous</button>
                  <span className="text-[11px] font-mono text-slate-500">Page {intakeLogsData.current_page} of {intakeLogsData.last_page}</span>
                  <button disabled={intakeLogsData.current_page === intakeLogsData.last_page} onClick={() => fetchPaginatedData('intake', intakeLogsData.current_page + 1, searchQuery)} className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-[11px] font-semibold text-slate-400 disabled:opacity-40 enabled:hover:text-slate-200 transition-all">Next</button>
                </div>
              )}
            </>
          )}
        </div>

      </div>
    </div>
  );
};

export default FinalProduction;