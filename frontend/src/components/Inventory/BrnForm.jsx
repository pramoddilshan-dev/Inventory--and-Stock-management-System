import React, { useState, useEffect } from 'react';
import axios from '../../api/axios';
import { 
    Plus, Trash2, Save, Printer, ClipboardList, Hash, Search, 
    Loader2, Edit3, XCircle, CheckCircle2, ChevronDown, ChevronUp, 
    Package, Calendar, AlertCircle, X, ShoppingCart
} from 'lucide-react';
// React Hot Toast import kala
import toast, { Toaster } from 'react-hot-toast';

const BrnForm = () => {
    const [suppliers, setSuppliers] = useState([]);
    const [materials, setMaterials] = useState([]);
    const [brnHistory, setBrnHistory] = useState([]);
    const [loading, setLoading] = useState(false);
    const [tempBrnCode, setTempBrnCode] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [editingRowIndex, setEditingRowIndex] = useState(null);
    const [isListOpen, setIsListOpen] = useState(true);
    
    const [header, setHeader] = useState({
        supplier_id: '',
        purchase_date: new Date().toISOString().split('T')[0]
    });
    
    const [items, setItems] = useState([]);
    const [currentItem, setCurrentItem] = useState({
        raw_material_id: '', batch_number: '', quantity: '', purchase_price: '', expiry_date: ''
    });

    const fetchData = async () => {
        try {
            const [suppRes, matRes, brnRes] = await Promise.all([
                axios.get('/suppliers'),
                axios.get('/materials'),
                axios.get('/brn')
            ]);
            setSuppliers(suppRes.data.filter(s => Number(s.status) === 1));
            setMaterials(matRes.data);
            setBrnHistory(brnRes.data);
        } catch (error) { 
            console.error(error);
            toast.error("Failed to fetch data from server");
        }
    };

    useEffect(() => {
        fetchData();
        generatePreviewCode();
    }, []);

    const generatePreviewCode = () => {
        const datePart = new Date().toISOString().split('T')[0].replace(/-/g, '');
        setTempBrnCode(`BRN-${datePart}-XXXX`);
    };

    const addItemToTable = () => {
        const { raw_material_id, quantity, purchase_price, batch_number } = currentItem;
        if (!raw_material_id || !batch_number || !quantity || !purchase_price) {
            return toast.error("Please fill all required item fields.");
        }

        const material = materials.find(m => m.id == raw_material_id);
        const newItem = { ...currentItem, item_name: material.item_name };

        if (editingRowIndex !== null) {
            const updatedItems = [...items];
            updatedItems[editingRowIndex] = newItem;
            setItems(updatedItems);
            setEditingRowIndex(null);
            toast.success("Item updated in list");
        } else {
            setItems([...items, newItem]);
            toast.success("Item added to list");
        }
        
        setCurrentItem({ raw_material_id: '', batch_number: '', quantity: '', purchase_price: '', expiry_date: '' });
    };

    const editRow = (index) => {
        setEditingRowIndex(index);
        setCurrentItem(items[index]);
        window.scrollTo({ top: 100, behavior: 'smooth' });
    };

    const editBRN = (brn) => {
        setEditingId(brn.id);
        setTempBrnCode(brn.brn_code);
        setHeader({ supplier_id: brn.supplier_id, purchase_date: brn.purchase_date });
        
        const formattedItems = brn.items.map(item => ({
            raw_material_id: item.raw_material_id,
            batch_number: item.batch_number,
            quantity: item.quantity,
            purchase_price: item.purchase_price,
            expiry_date: item.expiry_date || '',
            item_name: item.raw_material?.item_name || 'Unknown'
        }));
        setItems(formattedItems);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        toast("Loaded BRN for editing", { icon: '📝' });
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditingRowIndex(null);
        setItems([]);
        setHeader({ supplier_id: '', purchase_date: new Date().toISOString().split('T')[0] });
        generatePreviewCode();
    };

    const submitBRN = async () => {
        if (!header.supplier_id || items.length === 0) {
            return toast.error("Supplier and at least one item are required.");
        }
        
        const loadingToast = toast.loading(editingId ? "Updating BRN..." : "Saving BRN...");
        setLoading(true);
        try {
            const data = { ...header, items };
            if (editingId) {
                await axios.put(`/brn/${editingId}`, data);
                toast.success("BRN updated successfully!", { id: loadingToast });
            } else {
                await axios.post('/brn', data);
                toast.success("BRN saved successfully!", { id: loadingToast });
            }
            cancelEdit();
            fetchData();
        } catch (error) { 
            toast.error("Failed to save BRN record.", { id: loadingToast }); 
        } finally { 
            setLoading(false); 
        }
    };

    const handleDeleteRecord = async (id) => {
        toast((t) => (
            <div className="flex flex-col gap-3">
                <p className="text-sm font-medium text-gray-200">Are you sure you want to delete this record?</p>
                <div className="flex gap-2">
                    <button 
                        onClick={async () => {
                            toast.dismiss(t.id);
                            try {
                                await axios.delete(`/brn/${id}`);
                                toast.success("Record deleted successfully");
                                fetchData();
                            } catch (error) {
                                toast.error("Could not delete record");
                            }
                        }}
                        className="bg-red-500 text-white px-3 py-1 rounded-lg text-xs font-bold"
                    >
                        Delete
                    </button>
                    <button 
                        onClick={() => toast.dismiss(t.id)}
                        className="bg-gray-700 text-gray-300 px-3 py-1 rounded-lg text-xs"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        ), {
            duration: 5000,
            style: { background: '#1a1c2e', border: '1px solid rgba(255,255,255,0.1)' }
        });
    };

    const handlePrint = (brn) => {
        // Print logic remains unchanged...
        const printContent = `
            <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #333;">
                <div style="text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px;">
                    <h1 style="margin: 0; letter-spacing: 2px;">BATCH RECEIPT NOTE</h1>
                    <p style="margin: 5px 0; color: #666;">Official Inventory Document</p>
                    <p style="margin: 5px 0; font-weight: bold;">Code: ${brn.brn_code}</p>
                </div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 40px;">
                    <div>
                        <p style="margin: 0; font-size: 12px; color: #888; text-transform: uppercase;">Supplier</p>
                        <strong style="font-size: 18px;">${brn.supplier?.supplier_name}</strong>
                    </div>
                    <div style="text-align: right;">
                        <p style="margin: 0; font-size: 12px; color: #888; text-transform: uppercase;">Receipt Date</p>
                        <strong style="font-size: 18px;">${brn.purchase_date}</strong>
                    </div>
                </div>
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="background: #f8f9fa;">
                            <th style="border-bottom: 2px solid #dee2e6; padding: 12px; text-align: left;">Item Name</th>
                            <th style="border-bottom: 2px solid #dee2e6; padding: 12px; text-align: left;">Batch</th>
                            <th style="border-bottom: 2px solid #dee2e6; padding: 12px; text-align: center;">Qty</th>
                            <th style="border-bottom: 2px solid #dee2e6; padding: 12px; text-align: right;">Price (LKR)</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${brn.items.map(i => `
                            <tr>
                                <td style="border-bottom: 1px solid #eee; padding: 12px;">${i.raw_material?.item_name}</td>
                                <td style="border-bottom: 1px solid #eee; padding: 12px; font-family: monospace;">${i.batch_number}</td>
                                <td style="border-bottom: 1px solid #eee; padding: 12px; text-align: center;">${i.quantity}</td>
                                <td style="border-bottom: 1px solid #eee; padding: 12px; text-align: right;">${Number(i.purchase_price).toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`<html><head><title>Print BRN - ${brn.brn_code}</title></head><body>${printContent}</body></html>`);
        printWindow.document.close();
        printWindow.print();
    };

    return (
        <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-20">
            {/* React Hot Toaster */}
            <Toaster position="top-right" reverseOrder={false} toastOptions={{
                style: {
                    background: '#1a1c2e',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '16px',
                    backdropFilter: 'blur(10px)'
                }
            }} />

            {/* Main Entry Form */}
            <div className={`bg-[#1a1c2e]/50 backdrop-blur-xl border ${editingId ? 'border-amber-500/30' : 'border-white/10'} p-6 rounded-3xl shadow-2xl relative overflow-hidden`}>
                {editingId && (
                    <div className="absolute top-0 right-0">
                        <div className="bg-amber-500 text-black text-[10px] font-bold px-4 py-1 rounded-bl-xl uppercase tracking-widest">Editing Mode</div>
                    </div>
                )}
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-2xl border ${editingId ? 'bg-amber-500/20 text-amber-400 border-amber-500/20' : 'bg-blue-500/20 text-blue-400 border-blue-500/20'}`}>
                            <ClipboardList size={28} />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-white tracking-tight">
                                {editingId ? 'Update BRN Record' : 'Batch Receipt Note'}
                            </h2>
                            <p className="text-gray-400 text-sm">Create and manage goods receiving records</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 bg-black/40 px-4 py-2.5 rounded-2xl border border-white/5">
                            <Hash size={16} className="text-gray-500" />
                            <span className="text-sm font-mono text-blue-400 font-bold">{tempBrnCode}</span>
                        </div>
                        {editingId && (
                            <button onClick={cancelEdit} className="p-2.5 bg-rose-500/10 text-rose-400 rounded-xl border border-rose-500/20 hover:bg-rose-500/20 transition-all shadow-lg active:scale-95" title="Cancel Edit">
                                <XCircle size={20} />
                            </button>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div className="space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-[0.1em] text-gray-400 ml-1">Supplier *</label>
                        <select 
                            className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-gray-200 outline-none focus:border-blue-500/50 transition-all appearance-none cursor-pointer" 
                            value={header.supplier_id} 
                            onChange={e => setHeader({...header, supplier_id: e.target.value})}
                        >
                            <option value="" className="bg-[#1a1c2e]">Select Supplier</option>
                            {suppliers.map(s => <option key={s.id} value={s.id} className="bg-[#1a1c2e]">{s.supplier_name}</option>)}
                        </select>
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-[0.1em] text-gray-400 ml-1">Receipt Date *</label>
                        <div className="relative">
                            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                            <input 
                                type="date" 
                                className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 pl-12 text-gray-200 outline-none focus:border-blue-500/50 transition-all" 
                                value={header.purchase_date} 
                                onChange={e => setHeader({...header, purchase_date: e.target.value})} 
                            />
                        </div>
                    </div>
                </div>

                <div className="bg-white/[0.03] p-5 sm:p-6 rounded-3xl border border-white/5">
                    <div className="flex items-center gap-2 mb-6">
                        <div className="w-1.5 h-5 bg-blue-500 rounded-full"></div>
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                             Add Materials to Batch
                        </h4>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 items-end">
                        <div className="lg:col-span-1 space-y-2">
                            <label className="text-[10px] text-gray-500 uppercase font-bold ml-1">Material</label>
                            <select 
                                className="w-full bg-black/40 border border-white/10 rounded-xl p-3.5 text-sm text-gray-200 appearance-none outline-none focus:border-blue-500/40" 
                                value={currentItem.raw_material_id} 
                                onChange={e => setCurrentItem({...currentItem, raw_material_id: e.target.value})}
                            >
                                <option value="" className="bg-[#1a1c2e]">Select Material</option>
                                {materials.map(m => <option key={m.id} value={m.id} className="bg-[#1a1c2e]">{m.item_name}</option>)}
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] text-gray-500 uppercase font-bold ml-1">Batch #</label>
                            <input type="text" placeholder="ID-000" className="w-full bg-black/40 border border-white/10 rounded-xl p-3.5 text-sm text-gray-200 placeholder:text-gray-800 outline-none focus:border-blue-500/40" value={currentItem.batch_number} onChange={e => setCurrentItem({...currentItem, batch_number: e.target.value})} />
                        </div>
                        <div className="grid grid-cols-2 gap-3 lg:contents">
                            <div className="space-y-2">
                                <label className="text-[10px] text-gray-500 uppercase font-bold ml-1">Quantity</label>
                                <input type="number" placeholder="0.00" className="w-full bg-black/40 border border-white/10 rounded-xl p-3.5 text-sm text-gray-200 outline-none focus:border-blue-500/40" value={currentItem.quantity} onChange={e => setCurrentItem({...currentItem, quantity: e.target.value})} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] text-gray-500 uppercase font-bold ml-1">Price (LKR)</label>
                                <input type="number" placeholder="0.00" className="w-full bg-black/40 border border-white/10 rounded-xl p-3.5 text-sm text-gray-200 outline-none focus:border-blue-500/40" value={currentItem.purchase_price} onChange={e => setCurrentItem({...currentItem, purchase_price: e.target.value})} />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] text-gray-500 uppercase font-bold ml-1">Expiry Date</label>
                            <input type="date" className="w-full bg-black/40 border border-white/10 rounded-xl p-3.5 text-sm text-gray-200 outline-none focus:border-blue-500/40" value={currentItem.expiry_date} onChange={e => setCurrentItem({...currentItem, expiry_date: e.target.value})} />
                        </div>
                        
                        <button 
                            onClick={addItemToTable} 
                            className={`w-full lg:w-auto p-4 rounded-xl font-bold flex justify-center items-center gap-2 transition-all shadow-xl active:scale-95 ${
                                editingRowIndex !== null 
                                ? 'bg-amber-600 text-white' 
                                : 'bg-blue-600 hover:bg-blue-500 text-white'
                            }`}
                        >
                            {editingRowIndex !== null ? <CheckCircle2 size={20}/> : <Plus size={20} />} 
                        </button>
                    </div>
                </div>

                {items.length > 0 && (
                    <div className="mt-10">
                        <div className="flex justify-between items-center mb-5 px-1">
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-[0.2em] flex items-center gap-2">
                                <ShoppingCart size={14} className="text-blue-500" /> Items Summary ({items.length})
                            </h3>
                        </div>
                        
                        <div className="hidden md:block overflow-x-auto rounded-3xl border border-white/5 bg-black/20">
                            <table className="w-full text-left text-sm text-gray-300">
                                <thead className="bg-white/[0.02] text-gray-500 text-[10px] uppercase tracking-wider">
                                    <tr>
                                        <th className="p-5">Material</th>
                                        <th className="p-5">Batch ID</th>
                                        <th className="p-5 text-center">Quantity</th>
                                        <th className="p-5 text-right">Unit Price</th>
                                        <th className="p-5 text-center">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {items.map((item, idx) => (
                                        <tr key={idx} className={`group transition-colors ${editingRowIndex === idx ? 'bg-blue-500/10' : 'hover:bg-white/[0.02]'}`}>
                                            <td className="p-5 font-semibold text-gray-100">{item.item_name}</td>
                                            <td className="p-5 font-mono text-xs text-blue-400/80">{item.batch_number}</td>
                                            <td className="p-5 text-center font-bold text-gray-200">{Number(item.quantity).toFixed(2)}</td>
                                            <td className="p-5 text-right font-medium">{Number(item.purchase_price).toLocaleString()} LKR</td>
                                            <td className="p-5">
                                                <div className="flex items-center justify-center gap-3">
                                                    <button onClick={() => editRow(idx)} className="p-2 text-gray-500 hover:text-blue-400 rounded-lg"><Edit3 size={16} /></button>
                                                    <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="p-2 text-gray-500 hover:text-rose-400 rounded-lg"><Trash2 size={16} /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="md:hidden space-y-4">
                            {items.map((item, idx) => (
                                <div key={idx} className={`p-5 rounded-3xl border ${editingRowIndex === idx ? 'border-blue-500/50 bg-blue-500/5' : 'border-white/5 bg-black/40'}`}>
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="space-y-1">
                                            <h5 className="font-bold text-gray-100">{item.item_name}</h5>
                                            <span className="text-[10px] font-mono text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-lg border border-blue-500/20">{item.batch_number}</span>
                                        </div>
                                        <div className="flex gap-2">
                                            <button onClick={() => editRow(idx)} className="p-3 text-blue-400 bg-blue-400/10 rounded-2xl"><Edit3 size={18} /></button>
                                            <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="p-3 text-rose-400 bg-rose-400/10 rounded-2xl"><Trash2 size={18} /></button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-8 flex justify-end">
                            <button 
                                onClick={submitBRN} 
                                disabled={loading} 
                                className={`w-full sm:w-auto px-12 py-4 rounded-2xl font-black text-white uppercase tracking-widest flex items-center justify-center gap-3 transition-all shadow-2xl active:scale-95 disabled:opacity-50 ${
                                    editingId ? 'bg-amber-600' : 'bg-gradient-to-r from-blue-600 to-indigo-600'
                                }`}
                            >
                                {loading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />} 
                                {editingId ? 'Update BRN Record' : 'Save & Finalize'}
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <div className="bg-[#1a1c2e]/50 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
                <div 
                    className="p-6 flex justify-between items-center bg-white/5 cursor-pointer md:cursor-default"
                    onClick={() => window.innerWidth < 768 && setIsListOpen(!isListOpen)}
                >
                    <div className="flex items-center gap-4">
                        <div className="w-2 h-8 bg-blue-500 rounded-full"></div>
                        <h3 className="font-bold text-white uppercase tracking-[0.2em] text-sm">BRN Logs History</h3>
                    </div>
                </div>

                <div className={`${isListOpen ? 'block' : 'hidden md:block'} p-6 pt-0`}>
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left text-sm border-separate border-spacing-y-3">
                            <thead className="text-gray-500 uppercase text-[10px] tracking-widest">
                                <tr>
                                    <th className="px-5 py-2 font-bold">BRN Code</th>
                                    <th className="px-5 py-2 font-bold">Supplier</th>
                                    <th className="px-5 py-2 font-bold">Date</th>
                                    <th className="px-5 py-2 text-center font-bold">Items Count</th>
                                    <th className="px-5 py-2 text-center font-bold">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {brnHistory.map((brn) => (
                                    <tr key={brn.id} className="group transition-all hover:bg-white/[0.03]">
                                        <td className="px-5 py-5 rounded-l-2xl border-y border-l border-white/5">
                                            <span className="font-mono text-blue-400 font-black bg-blue-500/10 px-3 py-1 rounded-lg border border-blue-500/20">{brn.brn_code}</span>
                                        </td>
                                        <td className="px-5 py-5 border-y border-white/5 text-gray-200 font-semibold">{brn.supplier?.supplier_name || 'N/A'}</td>
                                        <td className="px-5 py-5 border-y border-white/5 text-gray-400 font-mono text-xs italic">{brn.purchase_date}</td>
                                        <td className="px-5 py-5 border-y border-white/5 text-center">
                                            <span className="bg-white/5 px-4 py-1 rounded-full text-[11px] font-black text-gray-400 border border-white/5">
                                                {brn.items?.length || 0} ITEMS
                                            </span>
                                        </td>
                                        <td className="px-5 py-5 rounded-r-2xl border-y border-r border-white/5 text-center">
                                            <div className="flex justify-center gap-2">
                                                <button onClick={() => editBRN(brn)} className="p-2.5 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-xl transition-all shadow-sm active:scale-90" title="Edit"><Edit3 size={18} /></button>
                                                <button onClick={() => handlePrint(brn)} className="p-2.5 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500 hover:text-white rounded-xl transition-all shadow-sm active:scale-90" title="Print"><Printer size={18} /></button>
                                                <button onClick={() => handleDeleteRecord(brn.id)} className="p-2.5 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white rounded-xl transition-all shadow-sm active:scale-90" title="Delete"><Trash2 size={18} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BrnForm;