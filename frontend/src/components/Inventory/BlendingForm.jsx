import React, { useState, useEffect } from 'react';
import axios from '../../api/axios';
import { Beaker, Save, RotateCcw, Loader2, AlertCircle, History, Trash2, Edit3, ChevronDown, ChevronUp, Calendar, Weight, Hash } from 'lucide-react';

const BlendingForm = () => {
    const [rawStocks, setRawStocks] = useState([]);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [error, setError] = useState(null);
    const [expandedId, setExpandedId] = useState(null); // Mobile view expand logic
    const [formData, setFormData] = useState({
        blending_date: new Date().toISOString().split('T')[0],
        raw_material_id: '',
        input_batch_number: '',
        input_weight: '',
        output_weight: ''
    });

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        try {
            const [stockRes, historyRes] = await Promise.all([
                axios.get('/stocks?location=Raw'),
                axios.get('/blending')
            ]);
            const allowed = stockRes.data.filter(s => ['Dal', 'Chili'].includes(s.raw_material.item_name));
            setRawStocks(allowed);
            setHistory(historyRes.data);
        } catch (err) { console.error('Data fetch failed'); }
    };

    const toggleExpand = (id) => {
        setExpandedId(expandedId === id ? null : id);
    };

    const handleReset = () => {
        setFormData({
            blending_date: new Date().toISOString().split('T')[0],
            raw_material_id: '',
            input_batch_number: '',
            input_weight: '',
            output_weight: ''
        });
        setEditingId(null);
        setError(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            if (editingId) {
                await axios.put(`/blending/${editingId}`, formData);
                alert('Record Updated Successfully!');
            } else {
                await axios.post('/blending', formData);
                alert('Blending Processed Successfully!');
            }
            handleReset();
            fetchInitialData();
        } catch (err) {
            setError(err.response?.data?.message || 'Transaction failed.');
        } finally { setLoading(false); }
    };

    const handleEdit = (record) => {
        setEditingId(record.id);
        setFormData({
            blending_date: record.blending_date,
            raw_material_id: record.raw_material_id,
            input_batch_number: record.input_batch_number,
            input_weight: record.input_weight,
            output_weight: record.output_weight
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure? This will revert the stock levels.")) return;
        try {
            const res = await axios.delete(`/blending/${id}`);
            alert(res.data.message || "Deleted successfully!");
            fetchInitialData();
        } catch (err) { alert("Delete failed"); }
    };

    return (
        <div className="space-y-8 max-w-6xl px-4 md:px-0 pb-10">
            {/* Form Section */}
            <div className="bg-white/5 backdrop-blur-lg border border-white/10 p-6 rounded-3xl shadow-xl">
                <div className="flex items-center gap-3 mb-6 text-orange-400 border-b border-white/5 pb-4">
                    <Beaker size={24} />
                    <h2 className="text-xl font-bold text-gray-100">
                        {editingId ? 'Edit Blending Entry' : 'Intermediate / Blending Entry'}
                    </h2>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-sm">
                        <AlertCircle size={18} /> {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-1 col-span-1 md:col-span-2">
                            <label className="text-xs text-gray-400 ml-1">Select Raw Stock (Dal/Chili) *</label>
                            <select 
                                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 focus:border-orange-500 outline-none transition-all text-gray-200 appearance-none"
                                value={rawStocks.find(s => s.batch_number === formData.input_batch_number)?.id || ''}
                                onChange={(e) => {
                                    const stock = rawStocks.find(s => s.id == e.target.value);
                                    if(stock) setFormData({...formData, raw_material_id: stock.raw_material_id, input_batch_number: stock.batch_number});
                                }}
                                required
                            >
                                <option value="" className="bg-gray-900">Select Batch...</option>
                                {rawStocks.map(s => (
                                    <option key={s.id} value={s.id} className="bg-gray-800">
                                        {s.raw_material.item_name} - {s.batch_number} ({s.quantity} kg)
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs text-gray-400 ml-1">Date *</label>
                            <input type="date" className="w-full bg-black/40 border border-white/10 rounded-xl p-3 focus:border-orange-500 text-gray-200 outline-none" value={formData.blending_date} onChange={e => setFormData({...formData, blending_date: e.target.value})} required />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs text-gray-400 ml-1">Input Weight (kg) *</label>
                            <input type="number" step="0.01" className="w-full bg-black/40 border border-white/10 rounded-xl p-3 focus:border-orange-500 text-gray-200 outline-none" value={formData.input_weight} onChange={e => setFormData({...formData, input_weight: e.target.value})} placeholder="0.00" required />
                        </div>

                        <div className="space-y-1 md:col-start-1 lg:col-start-4">
                            <label className="text-xs text-gray-400 ml-1">Output Weight (kg) *</label>
                            <input type="number" step="0.01" className="w-full bg-black/40 border border-white/10 rounded-xl p-3 focus:border-orange-500 text-gray-200 outline-none" value={formData.output_weight} onChange={e => setFormData({...formData, output_weight: e.target.value})} placeholder="0.00" required />
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                        <button type="submit" disabled={loading} className="flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-500 disabled:bg-orange-800 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-orange-500/20 w-full sm:w-auto">
                            {loading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />} 
                            {editingId ? 'Update Record' : 'Process Blending'}
                        </button>
                        <button type="button" onClick={handleReset} className="flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-white px-6 py-3 rounded-xl font-bold transition-all border border-white/10 w-full sm:w-auto">
                            <RotateCcw size={18} /> {editingId ? 'Cancel Edit' : 'Clear'}
                        </button>
                    </div>
                </form>
            </div>

            {/* History Table/Card Section */}
            <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden shadow-xl backdrop-blur-md">
                <div className="p-5 border-b border-white/5 flex items-center justify-between bg-white/5">
                    <div className="flex items-center gap-3">
                        <History size={20} className="text-blue-400" />
                        <h3 className="font-bold text-gray-200">Blending History</h3>
                    </div>
                    <span className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-1 rounded-md uppercase tracking-wider font-bold border border-blue-500/20">
                        {history.length} Records
                    </span>
                </div>

                {/* Desktop View Table */}
                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-black/20 text-[10px] uppercase tracking-widest text-gray-500">
                            <tr>
                                <th className="p-4">Date</th>
                                <th className="p-4">Material</th>
                                <th className="p-4">Input Batch</th>
                                <th className="p-4 text-right">Input (kg)</th>
                                <th className="p-4">Output Batch</th>
                                <th className="p-4 text-right">Output (kg)</th>
                                <th className="p-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {history.map((h) => (
                                <tr key={h.id} className="hover:bg-white/5 transition-colors text-sm group">
                                    <td className="p-4 text-gray-400">{h.blending_date}</td>
                                    <td className="p-4 font-medium text-gray-200">{h.raw_material?.item_name}</td>
                                    <td className="p-4 text-xs font-mono text-gray-500">{h.input_batch_number}</td>
                                    <td className="p-4 text-orange-400 font-mono text-right">{parseFloat(h.input_weight).toFixed(2)}</td>
                                    <td className="p-4 text-xs font-mono text-blue-400">{h.new_batch_number}</td>
                                    <td className="p-4 text-green-400 font-mono font-bold text-right">{parseFloat(h.output_weight).toFixed(2)}</td>
                                    <td className="p-4">
                                        <div className="flex justify-center gap-2">
                                            <button onClick={() => handleEdit(h)} className="p-2 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-all opacity-70 hover:opacity-100"><Edit3 size={16}/></button>
                                            <button onClick={() => handleDelete(h.id)} className="p-2 hover:bg-red-500/20 text-red-400 rounded-lg transition-all opacity-70 hover:opacity-100"><Trash2 size={16}/></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Mobile View Cards */}
                <div className="md:hidden divide-y divide-white/5">
                    {history.length === 0 ? (
                        <div className="p-10 text-center text-gray-500">No records found.</div>
                    ) : (
                        history.map((h) => {
                            const isExpanded = expandedId === h.id;
                            return (
                                <div key={h.id} className="flex flex-col transition-all">
                                    {/* Card Header */}
                                    <div 
                                        className="p-4 flex justify-between items-center bg-white/[0.02] active:bg-white/5"
                                        onClick={() => toggleExpand(h.id)}
                                    >
                                        <div className="flex-1">
                                            <h4 className="font-bold text-gray-200">{h.raw_material?.item_name}</h4>
                                            <div className="flex items-center gap-2 mt-1">
                                                <Calendar size={12} className="text-gray-600" />
                                                <span className="text-[11px] text-gray-500">{h.blending_date}</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="text-right">
                                                <p className="text-sm font-bold text-green-400">{h.output_weight} kg</p>
                                                <p className="text-[9px] text-gray-500 uppercase font-bold tracking-tighter">Output</p>
                                            </div>
                                            {isExpanded ? <ChevronUp size={18} className="text-orange-500" /> : <ChevronDown size={18} className="text-gray-600" />}
                                        </div>
                                    </div>

                                    {/* Expanded Details */}
                                    {isExpanded && (
                                        <div className="p-4 bg-black/30 border-t border-white/5 space-y-4 animate-in slide-in-from-top-2">
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-1">
                                                    <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest flex items-center gap-1">
                                                        <Hash size={10}/> Input Batch
                                                    </p>
                                                    <p className="text-xs font-mono text-gray-300 bg-white/5 p-1.5 rounded border border-white/5">
                                                        {h.input_batch_number}
                                                    </p>
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest flex items-center gap-1">
                                                        <Hash size={10}/> Output Batch
                                                    </p>
                                                    <p className="text-xs font-mono text-blue-400 bg-blue-500/5 p-1.5 rounded border border-blue-500/10">
                                                        {h.new_batch_number}
                                                    </p>
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest flex items-center gap-1">
                                                        <Weight size={10}/> Input Weight
                                                    </p>
                                                    <p className="text-xs font-bold text-orange-400">
                                                        {h.input_weight} kg
                                                    </p>
                                                </div>
                                                <div className="flex items-end justify-end gap-2">
                                                    <button 
                                                        onClick={(e) => { e.stopPropagation(); handleEdit(h); }}
                                                        className="flex items-center gap-1 bg-blue-500/10 text-blue-400 px-3 py-1.5 rounded-lg text-xs font-bold border border-blue-500/20"
                                                    >
                                                        <Edit3 size={14}/> Edit
                                                    </button>
                                                    <button 
                                                        onClick={(e) => { e.stopPropagation(); handleDelete(h.id); }}
                                                        className="flex items-center gap-1 bg-red-500/10 text-red-400 px-3 py-1.5 rounded-lg text-xs font-bold border border-red-500/20"
                                                    >
                                                        <Trash2 size={14}/> Del
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
};

export default BlendingForm;