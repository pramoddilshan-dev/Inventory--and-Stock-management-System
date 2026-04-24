import React, { useState, useEffect, useCallback } from 'react';
import axios from '../../api/axios';
import { Box, PackageCheck, ListFilter, Info, Loader2, History, Trash2, Edit3, RotateCcw, Save, ChevronDown, ChevronUp, Calendar, Hash, Scale } from 'lucide-react';

const PackingForm = () => {
    const [loading, setLoading] = useState(false);
    const [historyLoading, setHistoryLoading] = useState(true);
    const [packingHistory, setPackingHistory] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [expandedId, setExpandedId] = useState(null); // Mobile dropdown logic
    const [formData, setFormData] = useState({
        packing_date: new Date().toISOString().split('T')[0],
        product_name: '',
        pack_size: '',
        number_of_packs: '',
        batch_reference: ''
    });

    const fetchHistory = useCallback(async () => {
        setHistoryLoading(true);
        try {
            const res = await axios.get('/packing');
            setPackingHistory(res.data);
        } catch (err) {
            console.error('Error fetching packing history:', err);
        } finally {
            setHistoryLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchHistory();
    }, [fetchHistory]);

    const toggleExpand = (id) => {
        setExpandedId(expandedId === id ? null : id);
    };

    const handleReset = () => {
        setFormData({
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
            packing_date: item.packing_date,
            product_name: item.product_name,
            pack_size: item.pack_size,
            number_of_packs: item.quantity_packed,
            batch_reference: item.batch_reference
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this packing record?")) return;
        try {
            const res = await axios.delete(`/packing/${id}`);
            alert(res.data.message || "Deleted Successfully!");
            await fetchHistory();
        } catch (err) {
            alert("Delete failed. Please try again.");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (Number(formData.number_of_packs) <= 0) {
            alert("Pack count must be greater than zero.");
            return;
        }

        setLoading(true);
        try {
            const dataToSubmit = {
                product_name: formData.product_name,
                batch_reference: formData.batch_reference,
                pack_size: formData.pack_size,
                quantity_packed: parseInt(formData.number_of_packs),
                packing_date: formData.packing_date
            };

            if (editingId) {
                await axios.put(`/packing/${editingId}`, dataToSubmit);
                alert("Packing Record Updated Successfully!");
            } else {
                await axios.post('/packing', dataToSubmit);
                alert("Packing Record Saved Successfully!");
            }

            handleReset();
            await fetchHistory();
        } catch (error) {
            const errorMsg = error.response?.data?.message || "Check all required fields and try again.";
            alert("Error: " + errorMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6 md:space-y-8 p-2 md:p-4 max-w-6xl mx-auto pb-12">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
                {/* Main Form Section */}
                <div className="lg:col-span-2 bg-white/5 backdrop-blur-lg border border-white/10 p-5 md:p-6 rounded-3xl shadow-xl">
                    <div className="flex items-center gap-3 mb-6 text-purple-400 border-b border-white/5 pb-4">
                        <div className="p-2 bg-purple-500/10 rounded-lg"><Box size={22} /></div>
                        <h2 className="text-xl font-bold text-gray-100">
                            {editingId ? 'Edit Packing Record' : 'Packing Management'}
                        </h2>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="space-y-1">
                            <label className="text-xs text-gray-400 ml-1 font-medium uppercase tracking-wider">Product Name *</label>
                            <input 
                                type="text" 
                                placeholder="e.g. Ring Murukku" 
                                className="w-full bg-black/40 border border-white/10 rounded-2xl p-3.5 focus:border-purple-500 outline-none text-gray-200 transition-all placeholder:text-gray-700" 
                                value={formData.product_name} 
                                onChange={e => setFormData({...formData, product_name: e.target.value})} 
                                required 
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-1">
                                <label className="text-xs text-gray-400 ml-1 font-medium uppercase tracking-wider">Pack Size (Weight/Vol) *</label>
                                <input 
                                    type="text" 
                                    placeholder="e.g. 50g or 100ml" 
                                    className="w-full bg-black/40 border border-white/10 rounded-2xl p-3.5 focus:border-purple-500 outline-none text-gray-200 placeholder:text-gray-700" 
                                    value={formData.pack_size} 
                                    onChange={e => setFormData({...formData, pack_size: e.target.value})} 
                                    required 
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs text-gray-400 ml-1 font-medium uppercase tracking-wider">No. of Packs *</label>
                                <input 
                                    type="number" 
                                    placeholder="0" 
                                    className="w-full bg-black/40 border border-white/10 rounded-2xl p-3.5 focus:border-purple-500 outline-none text-gray-200" 
                                    value={formData.number_of_packs} 
                                    onChange={e => setFormData({...formData, number_of_packs: e.target.value})} 
                                    min="1"
                                    required 
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-1">
                                <label className="text-xs text-gray-400 ml-1 font-medium uppercase tracking-wider">Batch Reference *</label>
                                <input 
                                    type="text" 
                                    placeholder="e.g. B-2026-001" 
                                    className="w-full bg-black/40 border border-white/10 rounded-2xl p-3.5 focus:border-purple-500 outline-none text-gray-200 placeholder:text-gray-700" 
                                    value={formData.batch_reference} 
                                    onChange={e => setFormData({...formData, batch_reference: e.target.value})} 
                                    required 
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs text-gray-400 ml-1 font-medium uppercase tracking-wider">Packing Date *</label>
                                <input 
                                    type="date" 
                                    className="w-full bg-black/40 border border-white/10 rounded-2xl p-3.5 focus:border-purple-500 outline-none text-gray-200" 
                                    value={formData.packing_date} 
                                    onChange={e => setFormData({...formData, packing_date: e.target.value})} 
                                    required 
                                />
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 mt-6">
                            <button 
                                type="submit" 
                                disabled={loading}
                                className="flex-1 order-1 sm:order-2 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-800/50 py-4 rounded-2xl font-bold flex justify-center items-center gap-2 transition-all shadow-lg shadow-purple-500/20 text-white"
                            >
                                {loading ? <Loader2 className="animate-spin" size={20} /> : (editingId ? <Save size={20} /> : <PackageCheck size={20} />)}
                                {editingId ? 'Update Record' : 'Record Packing'}
                            </button>
                            {editingId && (
                                <button 
                                    type="button" 
                                    onClick={handleReset}
                                    className="flex-1 order-2 sm:order-1 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-bold border border-white/10 transition-all"
                                >
                                    Cancel
                                </button>
                            )}
                        </div>
                    </form>
                </div>

                {/* Sidebar Summary Section */}
                <div className="bg-white/5 backdrop-blur-lg border border-white/10 p-6 rounded-3xl shadow-xl h-fit">
                    <div className="flex items-center gap-2 mb-6 text-gray-200 border-b border-white/5 pb-4">
                        <span className="p-1.5 bg-gray-500/10 rounded-md text-gray-400"><ListFilter size={18} /></span>
                        <h3 className="font-bold text-sm tracking-widest uppercase">Inventory Status</h3>
                    </div>
                    
                    <div className="space-y-3">
                        <div className="bg-black/20 p-4 rounded-2xl border border-white/5 flex justify-between items-center hover:bg-white/5 transition-all group cursor-default">
                            <span className="text-sm text-gray-400 font-medium">Raw Items</span>
                            <span className="text-green-400 font-mono text-[9px] font-bold bg-green-400/10 px-2.5 py-1 rounded-full tracking-wider border border-green-400/20">STOCKED</span>
                        </div>
                        <div className="bg-black/20 p-4 rounded-2xl border border-white/5 flex justify-between items-center hover:bg-white/5 transition-all group cursor-default">
                            <span className="text-sm text-gray-400 font-medium">Intermediate</span>
                            <span className="text-orange-400 font-mono text-[9px] font-bold bg-orange-400/10 px-2.5 py-1 rounded-full tracking-wider border border-orange-400/20">IN-PROCESS</span>
                        </div>
                    </div>

                    <div className="mt-8 p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl flex gap-3">
                        <Info size={18} className="text-blue-400 shrink-0" />
                        <p className="text-[11px] text-gray-500 leading-relaxed italic">
                            Packing records track the final conversion of bulk materials into retail units with batch traceability.
                        </p>
                    </div>
                </div>
            </div>

            {/* History Table Section */}
            <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden shadow-xl backdrop-blur-md">
                <div className="p-5 border-b border-white/5 bg-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-purple-500/10 rounded-md text-purple-400"><History size={16} /></div>
                        <h3 className="text-xs font-bold text-gray-200 uppercase tracking-widest">Packing History</h3>
                    </div>
                    {historyLoading && <Loader2 className="animate-spin text-purple-500" size={16} />}
                </div>

                {/* Desktop View Table */}
                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="text-[10px] text-gray-500 uppercase bg-black/40 tracking-widest font-bold">
                            <tr>
                                <th className="p-5">Date</th>
                                <th className="p-5">Product</th>
                                <th className="p-5">Batch Ref</th>
                                <th className="p-5">Size</th>
                                <th className="p-5 text-right">Qty Packed</th>
                                <th className="p-5 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {packingHistory.length > 0 ? (
                                packingHistory.map((item) => (
                                    <tr key={item.id} className="text-sm hover:bg-white/5 transition-colors group">
                                        <td className="p-5 text-gray-400 font-mono text-xs">{item.packing_date}</td>
                                        <td className="p-5 font-medium text-gray-200">{item.product_name}</td>
                                        <td className="p-5">
                                            <span className="bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded text-[10px] border border-purple-500/20 font-mono tracking-tighter">
                                                {item.batch_reference}
                                            </span>
                                        </td>
                                        <td className="p-5 text-gray-500 text-xs">{item.pack_size}</td>
                                        <td className="p-5 text-right font-bold text-purple-400 group-hover:text-purple-300">
                                            {item.quantity_packed} <span className="text-[10px] text-gray-600 font-normal ml-1">Pks</span>
                                        </td>
                                        <td className="p-5">
                                            <div className="flex justify-center gap-2">
                                                <button onClick={() => handleEdit(item)} className="p-2 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-all opacity-60 group-hover:opacity-100"><Edit3 size={16}/></button>
                                                <button onClick={() => handleDelete(item.id)} className="p-2 hover:bg-red-500/20 text-red-400 rounded-lg transition-all opacity-60 group-hover:opacity-100"><Trash2 size={16}/></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : !historyLoading && (
                                <tr><td colSpan="6" className="p-12 text-center text-gray-500 italic text-xs uppercase tracking-widest">No records found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Mobile View Cards (Dropdown style) */}
                <div className="md:hidden divide-y divide-white/5">
                    {packingHistory.length > 0 ? (
                        packingHistory.map((item) => {
                            const isExpanded = expandedId === item.id;
                            return (
                                <div key={item.id} className="flex flex-col transition-all">
                                    <div 
                                        className="p-4 flex justify-between items-center active:bg-white/5"
                                        onClick={() => toggleExpand(item.id)}
                                    >
                                        <div className="flex-1">
                                            <h4 className="font-bold text-gray-200 text-sm">{item.product_name}</h4>
                                            <div className="flex items-center gap-2 mt-1">
                                                <Calendar size={12} className="text-gray-600" />
                                                <span className="text-[11px] text-gray-500">{item.packing_date}</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="text-right">
                                                <p className="text-sm font-bold text-purple-400">{item.quantity_packed} Pks</p>
                                                <p className="text-[9px] text-gray-600 font-bold uppercase tracking-tighter">{item.pack_size}</p>
                                            </div>
                                            {isExpanded ? <ChevronUp size={18} className="text-purple-500" /> : <ChevronDown size={18} className="text-gray-700" />}
                                        </div>
                                    </div>

                                    {isExpanded && (
                                        <div className="p-4 bg-black/40 border-t border-white/5 space-y-4 animate-in slide-in-from-top-2">
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-1">
                                                    <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest flex items-center gap-1">
                                                        <Hash size={10}/> Batch Reference
                                                    </p>
                                                    <p className="text-xs font-mono text-purple-400 bg-purple-500/5 p-1.5 rounded border border-purple-500/10 inline-block">
                                                        {item.batch_reference}
                                                    </p>
                                                </div>
                                                <div className="space-y-1 text-right">
                                                    <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest flex items-center justify-end gap-1">
                                                        <Scale size={10}/> Pack Size
                                                    </p>
                                                    <p className="text-xs text-gray-400">
                                                        {item.pack_size}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-end gap-3 pt-2">
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); handleEdit(item); }}
                                                    className="flex items-center gap-2 bg-blue-500/10 text-blue-400 px-5 py-2.5 rounded-xl text-xs font-bold border border-blue-500/20"
                                                >
                                                    <Edit3 size={14}/> Edit
                                                </button>
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); handleDelete(item.id); }}
                                                    className="flex items-center gap-2 bg-red-500/10 text-red-400 px-5 py-2.5 rounded-xl text-xs font-bold border border-red-500/20"
                                                >
                                                    <Trash2 size={14}/> Delete
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    ) : !historyLoading && (
                        <div className="p-10 text-center text-gray-600 italic text-xs tracking-widest">No records found.</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PackingForm;