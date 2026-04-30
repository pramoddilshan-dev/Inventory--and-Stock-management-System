import React, { useState, useEffect, useCallback } from 'react';
import axios from '../../api/axios';
import { 
    Box, PackageCheck, ListFilter, Info, Loader2, History, 
    Trash2, Edit3, Save, ChevronDown, ChevronUp, Calendar, 
    Hash, Scale, User, XCircle, CheckCircle2 
} from 'lucide-react';
// React Hot Toast import kala
import toast, { Toaster } from 'react-hot-toast';

const PackingForm = () => {
    const [loading, setLoading] = useState(false);
    const [historyLoading, setHistoryLoading] = useState(true);
    const [packingHistory, setPackingHistory] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [isListOpen, setIsListOpen] = useState(true); // Mobile view list toggle
    const [formData, setFormData] = useState({
        customer_id: '',
        packing_date: new Date().toISOString().split('T')[0],
        product_name: '',
        pack_size: '',
        number_of_packs: '',
        batch_reference: ''
    });

    const fetchData = useCallback(async () => {
        setHistoryLoading(true);
        try {
            const [historyRes, customersRes] = await Promise.all([
                axios.get('/packing'),
                axios.get('/customers')
            ]);
            setPackingHistory(historyRes.data);
            setCustomers(customersRes.data);
        } catch (err) {
            console.error('Error fetching data:', err);
            toast.error("Failed to fetch history data");
        } finally {
            setHistoryLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleReset = () => {
        setFormData({
            customer_id: '',
            packing_date: new Date().toISOString().split('T')[0],
            product_name: '',
            pack_size: '',
            number_of_packs: '',
            batch_reference: ''
        });
        setEditingId(null);
    };

    const handleEdit = (item) => {
        setEditingId(item.id);
        setFormData({
            customer_id: item.customer_id || '',
            packing_date: item.packing_date,
            product_name: item.product_name,
            pack_size: item.pack_size,
            number_of_packs: item.quantity_packed,
            batch_reference: item.batch_reference
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        toast("Loaded record for editing", { icon: '📝' });
    };

    const handleDelete = async (id) => {
        // SupplierForm style confirmation toast
        toast((t) => (
            <div className="flex flex-col gap-3">
                <p className="text-sm font-medium text-gray-200">Are you sure you want to delete this record?</p>
                <div className="flex gap-2">
                    <button 
                        onClick={async () => {
                            toast.dismiss(t.id);
                            try {
                                await axios.delete(`/packing/${id}`);
                                toast.success("Deleted Successfully!");
                                await fetchData();
                            } catch (err) {
                                toast.error("Delete failed.");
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

    const handleSubmit = async (e) => {
        e.preventDefault();
        const loadingToast = toast.loading(editingId ? "Updating record..." : "Saving record...");
        setLoading(true);
        try {
            const dataToSubmit = {
                customer_id: formData.customer_id || null,
                product_name: formData.product_name,
                batch_reference: formData.batch_reference,
                pack_size: formData.pack_size,
                quantity_packed: parseInt(formData.number_of_packs),
                packing_date: formData.packing_date
            };

            if (editingId) {
                await axios.put(`/packing/${editingId}`, dataToSubmit);
                toast.success("Updated Successfully!", { id: loadingToast });
            } else {
                await axios.post('/packing', dataToSubmit);
                toast.success("Saved Successfully!", { id: loadingToast });
            }

            handleReset();
            await fetchData();
        } catch (error) {
            toast.error("Error: " + (error.response?.data?.message || "Check fields."), { id: loadingToast });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full max-w-[1600px] mx-auto space-y-6 p-2 md:p-6 pb-20">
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

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
                {/* Main Form Section */}
                <div className={`lg:col-span-2 bg-[#1a1c2e]/50 backdrop-blur-xl border ${editingId ? 'border-amber-500/30' : 'border-white/10'} p-5 md:p-8 rounded-3xl shadow-2xl relative overflow-hidden`}>
                    {editingId && (
                        <div className="absolute top-0 right-0">
                            <div className="bg-amber-500 text-black text-[10px] font-bold px-4 py-1 rounded-bl-xl uppercase tracking-widest font-mono">Editing</div>
                        </div>
                    )}
                    
                    <div className="flex items-center gap-4 mb-8 border-b border-white/5 pb-6">
                        <div className={`p-3 rounded-2xl ${editingId ? 'bg-amber-500/20 text-amber-400' : 'bg-purple-500/20 text-purple-400'} border border-white/5`}>
                            <Box size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
                                {editingId ? 'Edit Packing Record' : 'Packing Management'}
                            </h2>
                            <p className="text-gray-400 text-xs md:text-sm">Record and track finished product packing</p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                                <User size={14} className="text-purple-500"/> Customer Selection
                            </label>
                            <select 
                                className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 focus:border-purple-500/50 outline-none text-gray-200 transition-all appearance-none cursor-pointer"
                                value={formData.customer_id}
                                onChange={e => setFormData({...formData, customer_id: e.target.value})}
                            >
                                <option value="" className="bg-[#1a1c2e]">General Stock (No Customer)</option>
                                {customers.map(c => (
                                    <option key={c.id} value={c.id} className="bg-[#1a1c2e]">
                                        {c.name} ({c.customer_code})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-widest ml-1">Product Name *</label>
                            <input 
                                type="text" 
                                placeholder="Enter product name (e.g. Ring Murukku)" 
                                className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 focus:border-purple-500/50 outline-none text-gray-200 transition-all placeholder:text-gray-700 font-medium" 
                                value={formData.product_name} 
                                onChange={e => setFormData({...formData, product_name: e.target.value})} 
                                required 
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-[11px] font-bold text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2"><Scale size={13}/> Pack Size *</label>
                                <input type="text" placeholder="e.g. 100g" className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 focus:border-purple-500/50 outline-none text-gray-200" value={formData.pack_size} onChange={e => setFormData({...formData, pack_size: e.target.value})} required />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[11px] font-bold text-gray-400 uppercase tracking-widest ml-1">Number of Packs *</label>
                                <input type="number" placeholder="0" className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 focus:border-purple-500/50 outline-none text-gray-200" value={formData.number_of_packs} onChange={e => setFormData({...formData, number_of_packs: e.target.value})} required />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-[11px] font-bold text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2"><Hash size={13}/> Batch Reference *</label>
                                <input type="text" placeholder="B-000" className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 focus:border-purple-500/50 outline-none text-gray-200 font-mono" value={formData.batch_reference} onChange={e => setFormData({...formData, batch_reference: e.target.value})} required />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[11px] font-bold text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2"><Calendar size={13}/> Packing Date *</label>
                                <input type="date" className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 focus:border-purple-500/50 outline-none text-gray-200" value={formData.packing_date} onChange={e => setFormData({...formData, packing_date: e.target.value})} required />
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-4 pt-4">
                            <button type="submit" disabled={loading} className={`flex-1 ${editingId ? 'bg-amber-600' : 'bg-gradient-to-r from-purple-600 to-indigo-600'} hover:opacity-90 py-4 rounded-2xl font-black uppercase tracking-widest flex justify-center items-center gap-3 text-white transition-all shadow-xl active:scale-95 disabled:opacity-50`}>
                                {loading ? <Loader2 className="animate-spin" size={20} /> : <PackageCheck size={20} />}
                                {editingId ? 'Update Record' : 'Record Packing'}
                            </button>
                            {editingId && (
                                <button type="button" onClick={handleReset} className="sm:flex-none px-8 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-bold border border-white/10 transition-all">
                                    Cancel
                                </button>
                            )}
                        </div>
                    </form>
                </div>

                {/* Status Sidebar */}
                <div className="space-y-6">
                    <div className="bg-[#1a1c2e]/50 backdrop-blur-xl border border-white/10 p-6 rounded-3xl shadow-xl">
                        <div className="flex items-center gap-2 mb-6 text-gray-200 border-b border-white/5 pb-4">
                            <span className="p-2 bg-purple-500/10 rounded-xl text-purple-400"><ListFilter size={18} /></span>
                            <h3 className="font-bold text-xs tracking-[0.2em] uppercase">Inventory Status</h3>
                        </div>
                        <div className="space-y-4">
                            <div className="bg-black/40 p-4 rounded-2xl border border-white/5 flex justify-between items-center transition-all hover:bg-black/60">
                                <span className="text-sm text-gray-400 font-medium tracking-wide">Available Stock</span>
                                <span className="text-emerald-400 font-mono text-[10px] font-black bg-emerald-400/10 px-3 py-1.5 rounded-full border border-emerald-400/20 uppercase tracking-tighter">Live</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* History Section */}
            <div className="bg-[#1a1c2e]/50 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
                <div 
                    className="p-6 border-b border-white/5 bg-white/5 flex items-center justify-between cursor-pointer md:cursor-default"
                    onClick={() => window.innerWidth < 768 && setIsListOpen(!isListOpen)}
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-indigo-500/10 rounded-xl text-indigo-400"><History size={18} /></div>
                        <h3 className="text-xs md:text-sm font-bold text-white uppercase tracking-[0.2em]">Packing Logs History</h3>
                    </div>
                    <div className="flex items-center gap-4">
                        {historyLoading && <Loader2 className="animate-spin text-purple-500" size={18} />}
                        <div className="md:hidden text-gray-500">
                            {isListOpen ? <ChevronUp size={20}/> : <ChevronDown size={20}/>}
                        </div>
                    </div>
                </div>

                <div className={`${isListOpen ? 'block' : 'hidden md:block'} transition-all`}>
                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-separate border-spacing-y-2 px-4 pb-4">
                            <thead className="text-[10px] text-gray-500 uppercase tracking-[0.2em] font-black">
                                <tr>
                                    <th className="p-5">Date</th>
                                    <th className="p-5">Customer</th>
                                    <th className="p-5">Product Details</th>
                                    <th className="p-5">Batch Ref</th>
                                    <th className="p-5 text-right">Qty</th>
                                    <th className="p-5 text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {packingHistory.map((item) => (
                                    <tr key={item.id} className="group hover:bg-white/[0.03] transition-all">
                                        <td className="p-5 text-gray-400 font-mono text-xs border-y border-l border-white/5 rounded-l-2xl">{item.packing_date}</td>
                                        <td className="p-5 border-y border-white/5">
                                            {item.customer ? (
                                                <div className="flex flex-col">
                                                    <span className="text-blue-400 font-bold text-sm">{item.customer.name}</span>
                                                    <span className="text-[10px] text-gray-600 font-mono">{item.customer.customer_code}</span>
                                                </div>
                                            ) : (
                                                <span className="text-gray-600 italic text-xs bg-gray-500/5 px-3 py-1 rounded-full border border-white/5">General Stock</span>
                                            )}
                                        </td>
                                        <td className="p-5 border-y border-white/5">
                                            <div className="flex flex-col">
                                                <span className="font-bold text-gray-200">{item.product_name}</span>
                                                <span className="text-[10px] text-gray-500">{item.pack_size} packs</span>
                                            </div>
                                        </td>
                                        <td className="p-5 border-y border-white/5">
                                            <span className="bg-purple-500/10 text-purple-400 px-3 py-1 rounded-lg text-[10px] border border-purple-500/20 font-black font-mono">
                                                {item.batch_reference}
                                            </span>
                                        </td>
                                        <td className="p-5 text-right border-y border-white/5">
                                            <span className="text-lg font-black text-white">{item.quantity_packed}</span>
                                        </td>
                                        <td className="p-5 border-y border-r border-white/5 rounded-r-2xl text-center">
                                            <div className="flex justify-center gap-2">
                                                <button onClick={() => handleEdit(item)} className="p-2.5 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-xl transition-all active:scale-90"><Edit3 size={18}/></button>
                                                <button onClick={() => handleDelete(item.id)} className="p-2.5 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white rounded-xl transition-all active:scale-90"><Trash2 size={18}/></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Card View */}
                    <div className="md:hidden p-4 space-y-4">
                        {packingHistory.map((item) => (
                            <div key={item.id} className="bg-black/40 border border-white/5 rounded-3xl p-5 space-y-4">
                                <div className="flex justify-between items-start">
                                    <div className="space-y-1">
                                        <span className="text-[10px] font-mono text-gray-500">{item.packing_date}</span>
                                        <h4 className="font-bold text-gray-100">{item.product_name}</h4>
                                        <div className="text-xs text-blue-400 font-medium">{item.customer?.name || "General Stock"}</div>
                                    </div>
                                    <span className="bg-purple-500/10 text-purple-400 px-3 py-1 rounded-lg text-[10px] border border-purple-500/20 font-black">{item.batch_reference}</span>
                                </div>
                                <div className="flex justify-between items-center bg-white/5 p-3 rounded-2xl">
                                    <span className="text-xs text-gray-400 uppercase tracking-widest font-bold">Quantity</span>
                                    <span className="text-lg font-black text-white">{item.quantity_packed}</span>
                                </div>
                                <div className="flex gap-3">
                                    <button onClick={() => handleEdit(item)} className="flex-1 py-3 bg-blue-500/10 text-blue-400 rounded-xl flex justify-center border border-blue-500/20"><Edit3 size={18}/></button>
                                    <button onClick={() => handleDelete(item.id)} className="flex-1 py-3 bg-rose-500/10 text-rose-400 rounded-xl flex justify-center border border-rose-500/20"><Trash2 size={18}/></button>
                                </div>
                            </div>
                        ))}
                    </div>
                    
                    {packingHistory.length === 0 && !historyLoading && (
                        <div className="p-20 text-center text-gray-600 italic">No records found.</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PackingForm;