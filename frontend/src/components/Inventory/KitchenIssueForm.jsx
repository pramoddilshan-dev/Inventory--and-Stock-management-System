import React, { useState, useEffect, useMemo, useCallback } from 'react';
import axios from '../../api/axios';
import { ChefHat, Send, Loader2, History, Trash2, Edit3, RotateCcw, ChevronDown, ChevronUp, Calendar, Hash, Layers } from 'lucide-react';
import toast from 'react-hot-toast';

const KitchenIssueForm = () => {
    const [availableStocks, setAvailableStocks] = useState([]);
    const [issueHistory, setIssueHistory] = useState([]);
    const [loading, setLoading] = useState(false);
    const [historyLoading, setHistoryLoading] = useState(true);
    const [editingId, setEditingId] = useState(null);
    const [expandedId, setExpandedId] = useState(null);
    const [formData, setFormData] = useState({
        issue_date: new Date().toISOString().split('T')[0],
        source_level: '',
        stock_id: '',
        quantity: ''
    });

    const fetchStocks = useCallback(async () => {
        try {
            const res = await axios.get('/stocks');
            setAvailableStocks(res.data);
        } catch (err) { 
            console.error('Error fetching stocks');
        }
    }, []);

    const fetchHistory = useCallback(async () => {
        setHistoryLoading(true);
        try {
            const res = await axios.get('/kitchen-issue');
            setIssueHistory(res.data);
        } catch (err) { 
            console.error('Error fetching history');
        } finally { 
            setHistoryLoading(false); 
        }
    }, []);

    useEffect(() => {
        fetchStocks();
        fetchHistory();
    }, [fetchStocks, fetchHistory]);

    const toggleExpand = (id) => {
        setExpandedId(expandedId === id ? null : id);
    };

    const handleReset = () => {
        setFormData({
            issue_date: new Date().toISOString().split('T')[0],
            source_level: '',
            stock_id: '',
            quantity: ''
        });
        setEditingId(null);
    };

    const filteredStocks = useMemo(() => {
        if (!formData.source_level) return [];
        return availableStocks.filter(s => 
            s.location === formData.source_level && parseFloat(s.quantity) > 0
        );
    }, [formData.source_level, availableStocks]);

    const selectedStockDetails = useMemo(() => {
        return availableStocks.find(s => s.id === parseInt(formData.stock_id));
    }, [formData.stock_id, availableStocks]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (selectedStockDetails && parseFloat(formData.quantity) > parseFloat(selectedStockDetails.quantity)) {
            toast.error(`Insufficient stock! Available: ${selectedStockDetails.quantity}`);
            return;
        }

        setLoading(true);
        const loadingToast = toast.loading(editingId ? 'Updating issue...' : 'Processing issue...');

        try {
            if (editingId) {
                await axios.put(`/kitchen-issue/${editingId}`, formData);
                toast.success('Issue Updated Successfully!', { id: loadingToast });
            } else {
                await axios.post('/kitchen-issue', formData);
                toast.success('Material Issued Successfully!', { id: loadingToast });
            }
            handleReset();
            await Promise.all([fetchStocks(), fetchHistory()]);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to process.', { id: loadingToast });
        } finally { 
            setLoading(false); 
        }
    };

    const handleEdit = (issue) => {
        const stock = availableStocks.find(s => s.batch_number === issue.batch_number && s.location === issue.source_level);
        
        setEditingId(issue.id);
        setFormData({
            issue_date: issue.issue_date,
            source_level: issue.source_level,
            stock_id: stock ? stock.id : '',
            quantity: issue.quantity
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        toast('Editing record mode active', { icon: '📝' });
    };

    const confirmDelete = (id) => {
        toast((t) => (
            <div className="flex flex-col gap-3">
                <span className="text-sm font-medium text-white">
                    Revert this issue and restore stock?
                </span>
                <div className="flex gap-2">
                    <button
                        onClick={() => {
                            toast.dismiss(t.id);
                            executeDelete(id);
                        }}
                        className="bg-red-600 text-black px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-red-700 transition-colors"
                    >
                        Yes, Delete
                    </button>
                    <button
                        onClick={() => toast.dismiss(t.id)}
                        className="bg-gray-100 text-black px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-gray-200 transition-colors"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        ), {
            duration: 5000,
            position: 'top-center',
            style: { borderRadius: '15px', background: '#1a1c2e', border: '1px solid rgba(255,255,255,0.1)' }
        });
    };

    const executeDelete = async (id) => {
        const delToast = toast.loading('Reverting issue...');
        try {
            const res = await axios.delete(`/kitchen-issue/${id}`);
            toast.success(res.data.message || 'Issue reverted successfully', { id: delToast });
            await Promise.all([fetchStocks(), fetchHistory()]);
        } catch (err) { 
            toast.error("Delete failed", { id: delToast }); 
        }
    };

    return (
        <div className="space-y-6 max-w-5xl transition-all px-2 md:px-0 pb-10">
            {/* Form Section */}
            <div className="bg-white/5 backdrop-blur-lg border border-white/10 p-5 md:p-8 rounded-[2rem] shadow-xl">
                <div className="flex items-center gap-3 mb-8 text-red-400 border-b border-white/5 pb-5">
                    <div className="p-2.5 bg-red-500/10 rounded-xl shadow-inner"><ChefHat size={22} /></div>
                    <h2 className="text-xl md:text-2xl font-bold text-gray-100 tracking-tight">
                        {editingId ? 'Edit Kitchen Issue' : 'Kitchen Material Issue'}
                    </h2>
                </div>

                <form onSubmit={handleSubmit} className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                        <div className="space-y-2">
                            <label className="text-[11px] uppercase tracking-widest font-bold text-gray-500 ml-1">Source Level</label>
                            <select 
                                className="w-full bg-black/40 border border-white/10 rounded-2xl p-3.5 focus:border-red-500 focus:ring-4 focus:ring-red-500/10 outline-none text-gray-200 appearance-none transition-all shadow-inner"
                                value={formData.source_level}
                                onChange={(e) => setFormData({...formData, source_level: e.target.value, stock_id: ''})}
                                required
                            >
                                <option value="" className="bg-gray-900">Select Level...</option>
                                <option value="Raw" className="bg-gray-800">Raw Material</option>
                                <option value="Intermediate" className="bg-gray-800">Intermediate</option>
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[11px] uppercase tracking-widest font-bold text-gray-500 ml-1">Select Batch</label>
                            <select 
                                className="w-full bg-black/40 border border-white/10 rounded-2xl p-3.5 focus:border-red-500 focus:ring-4 focus:ring-red-500/10 outline-none text-gray-200 appearance-none disabled:opacity-30 transition-all shadow-inner"
                                value={formData.stock_id}
                                onChange={(e) => setFormData({...formData, stock_id: e.target.value})}
                                disabled={!formData.source_level}
                                required
                            >
                                <option value="" className="bg-gray-900">Select Stock...</option>
                                {filteredStocks.map(s => (
                                    <option key={s.id} value={s.id} className="bg-gray-800">
                                        {s.raw_material?.item_name} - {s.batch_number} ({s.quantity} {s.raw_material?.uom})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[11px] uppercase tracking-widest font-bold text-gray-500 ml-1">Quantity</label>
                            <input 
                                type="number" step="0.001"
                                className="w-full bg-black/40 border border-white/10 rounded-2xl p-3.5 focus:border-red-500 focus:ring-4 focus:ring-red-500/10 outline-none text-gray-200 shadow-inner" 
                                value={formData.quantity}
                                placeholder="0.000"
                                onChange={e => setFormData({...formData, quantity: e.target.value})} 
                                required 
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-[11px] uppercase tracking-widest font-bold text-gray-500 ml-1">Issue Date</label>
                            <input 
                                type="date" 
                                className="w-full bg-black/40 border border-white/10 rounded-2xl p-3.5 focus:border-red-500 focus:ring-4 focus:ring-red-500/10 outline-none text-gray-200 shadow-inner" 
                                value={formData.issue_date} 
                                onChange={e => setFormData({...formData, issue_date: e.target.value})} 
                                required
                            />
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row justify-end gap-4 pt-4">
                        <button type="button" onClick={handleReset} className="order-2 sm:order-1 flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-white px-8 py-4 rounded-2xl font-bold border border-white/10 transition-all w-full sm:w-auto active:scale-95">
                            <RotateCcw size={18} /> {editingId ? 'Cancel' : 'Clear Form'}
                        </button>
                        <button 
                            type="submit" 
                            disabled={loading}
                            className="order-1 sm:order-2 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 disabled:bg-red-800/50 text-white px-12 py-4 rounded-2xl font-bold transition-all shadow-lg shadow-red-500/20 w-full sm:w-auto active:scale-95"
                        >
                            {loading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
                            {editingId ? 'Update Record' : 'Issue to Kitchen'}
                        </button>
                    </div>
                </form>
            </div>

            {/* History Section */}
            <div className="bg-white/5 border border-white/10 rounded-[2rem] overflow-hidden shadow-xl backdrop-blur-md">
                <div className="p-6 border-b border-white/5 bg-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/5 rounded-lg"><History size={18} className="text-gray-400" /></div>
                        <h3 className="font-bold text-gray-200 uppercase tracking-[0.2em] text-[10px]">Recent Issue History</h3>
                    </div>
                    {historyLoading && <Loader2 className="animate-spin text-red-500" size={16} />}
                </div>

                {/* Desktop View */}
                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="text-[10px] text-gray-500 uppercase bg-black/30 tracking-widest font-bold">
                            <tr>
                                <th className="p-5">Date</th>
                                <th className="p-5">Material</th>
                                <th className="p-5">Batch No</th>
                                <th className="p-5 text-center">Source</th>
                                <th className="p-5 text-right">Qty Issued</th>
                                <th className="p-5 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {issueHistory.length > 0 ? (
                                issueHistory.map((issue) => (
                                    <tr key={issue.id} className="text-sm hover:bg-white/5 transition-colors group">
                                        <td className="p-5 text-gray-400 font-mono text-xs">{issue.issue_date}</td>
                                        <td className="p-5 font-semibold text-gray-200">{issue.raw_material?.item_name}</td>
                                        <td className="p-5 text-xs text-red-400/80 font-mono">{issue.batch_number}</td>
                                        <td className="p-5 text-center">
                                            <span className="bg-white/5 border border-white/10 px-3 py-1 rounded-full text-[10px] text-gray-400 uppercase font-medium">
                                                {issue.source_level}
                                            </span>
                                        </td>
                                        <td className="p-5 text-right font-bold text-red-500 tabular-nums">
                                            -{parseFloat(issue.quantity).toFixed(3)}
                                        </td>
                                        <td className="p-5">
                                            <div className="flex justify-center gap-2">
                                                <button onClick={() => handleEdit(issue)} className="p-2.5 hover:bg-blue-500/20 text-blue-400 rounded-xl transition-all opacity-40 group-hover:opacity-100"><Edit3 size={16}/></button>
                                                <button onClick={() => confirmDelete(issue.id)} className="p-2.5 hover:bg-red-500/20 text-red-400 rounded-xl transition-all opacity-40 group-hover:opacity-100"><Trash2 size={16}/></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : !historyLoading && (
                                <tr><td colSpan="6" className="p-20 text-center text-gray-500 italic text-sm">No kitchen issues recorded yet.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Mobile View */}
                <div className="md:hidden divide-y divide-white/5">
                    {issueHistory.length > 0 ? (
                        issueHistory.map((issue) => {
                            const isExpanded = expandedId === issue.id;
                            return (
                                <div key={issue.id} className="flex flex-col transition-all">
                                    <div 
                                        className={`p-5 flex justify-between items-center transition-colors ${isExpanded ? 'bg-white/5' : 'active:bg-white/5'}`}
                                        onClick={() => toggleExpand(issue.id)}
                                    >
                                        <div className="flex-1">
                                            <h4 className="font-bold text-gray-200 text-base">{issue.raw_material?.item_name}</h4>
                                            <div className="flex items-center gap-2 mt-1.5">
                                                <Calendar size={12} className="text-gray-600" />
                                                <span className="text-[11px] text-gray-500 font-medium">{issue.issue_date}</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="text-right">
                                                <p className="text-lg font-black text-red-500">-{issue.quantity}</p>
                                                <p className="text-[9px] text-gray-500 uppercase font-extrabold tracking-widest">Quantity</p>
                                            </div>
                                            <div className={`p-1.5 rounded-lg transition-colors ${isExpanded ? 'bg-red-500/10 text-red-500' : 'text-gray-600'}`}>
                                                {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                            </div>
                                        </div>
                                    </div>

                                    {isExpanded && (
                                        <div className="p-5 bg-black/40 border-t border-white/5 space-y-6 animate-in fade-in zoom-in-95 duration-200">
                                            <div className="grid grid-cols-2 gap-6">
                                                <div className="space-y-2">
                                                    <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest flex items-center gap-2">
                                                        <Hash size={12}/> Batch
                                                    </p>
                                                    <p className="text-sm font-mono text-red-400 bg-red-500/5 p-2.5 rounded-xl border border-red-500/10 inline-block">
                                                        {issue.batch_number}
                                                    </p>
                                                </div>
                                                <div className="space-y-2 text-right">
                                                    <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest flex items-center justify-end gap-2">
                                                        <Layers size={12}/> Source Level
                                                    </p>
                                                    <p className="text-sm text-gray-300 font-medium">
                                                        {issue.source_level}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-end gap-3 pt-2">
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); handleEdit(issue); }}
                                                    className="flex-1 flex items-center justify-center gap-2 bg-blue-500/10 text-blue-400 px-5 py-3.5 rounded-2xl text-xs font-bold border border-blue-500/20 shadow-sm active:scale-95"
                                                >
                                                    <Edit3 size={16}/> Edit Record
                                                </button>
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); confirmDelete(issue.id); }}
                                                    className="flex-1 flex items-center justify-center gap-2 bg-red-500/10 text-red-400 px-5 py-3.5 rounded-2xl text-xs font-bold border border-red-500/20 shadow-sm active:scale-95"
                                                >
                                                    <Trash2 size={16}/> Delete
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    ) : !historyLoading && (
                        <div className="p-16 text-center text-gray-500 italic text-sm">No records found.</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default KitchenIssueForm;