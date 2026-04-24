import React, { useState, useEffect, useMemo, useCallback } from 'react';
import axios from '../../api/axios';
import { ChefHat, Send, Loader2, AlertCircle, History, Trash2, Edit3, RotateCcw, ChevronDown, ChevronUp, Calendar, Hash, Layers } from 'lucide-react';

const KitchenIssueForm = () => {
    const [availableStocks, setAvailableStocks] = useState([]);
    const [issueHistory, setIssueHistory] = useState([]);
    const [loading, setLoading] = useState(false);
    const [historyLoading, setHistoryLoading] = useState(true);
    const [editingId, setEditingId] = useState(null);
    const [expandedId, setExpandedId] = useState(null); // Mobile expansion logic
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
        } catch (err) { console.error('Error fetching stocks'); }
    }, []);

    const fetchHistory = useCallback(async () => {
        setHistoryLoading(true);
        try {
            const res = await axios.get('/kitchen-issue');
            setIssueHistory(res.data);
        } catch (err) { console.error('Error fetching history'); }
        finally { setHistoryLoading(false); }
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
            alert(`Insufficient stock! Available: ${selectedStockDetails.quantity}`);
            return;
        }

        setLoading(true);
        try {
            if (editingId) {
                await axios.put(`/kitchen-issue/${editingId}`, formData);
                alert('Issue Updated Successfully!');
            } else {
                await axios.post('/kitchen-issue', formData);
                alert('Material Issued Successfully!');
            }
            handleReset();
            await Promise.all([fetchStocks(), fetchHistory()]);
        } catch (err) {
            alert('Error: ' + (err.response?.data?.message || 'Failed to process.'));
        } finally { setLoading(false); }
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
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Revert this issue and restore stock?")) return;
        try {
            const res = await axios.delete(`/kitchen-issue/${id}`);
            alert(res.data.message);
            await Promise.all([fetchStocks(), fetchHistory()]);
        } catch (err) { alert("Delete failed"); }
    };

    return (
        <div className="space-y-6 max-w-5xl transition-all px-4 md:px-0 pb-10">
            {/* Form Section */}
            <div className="bg-white/5 backdrop-blur-lg border border-white/10 p-6 rounded-3xl shadow-xl">
                <div className="flex items-center gap-3 mb-6 text-red-400 border-b border-white/5 pb-4">
                    <div className="p-2 bg-red-500/10 rounded-lg"><ChefHat size={20} /></div>
                    <h2 className="text-xl font-bold text-gray-100">
                        {editingId ? 'Edit Kitchen Issue' : 'Kitchen Material Issue'}
                    </h2>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-1">
                            <label className="text-xs text-gray-400 ml-1">Source Level *</label>
                            <select 
                                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 focus:border-red-500 outline-none text-gray-200 appearance-none transition-all"
                                value={formData.source_level}
                                onChange={(e) => setFormData({...formData, source_level: e.target.value, stock_id: ''})}
                                required
                            >
                                <option value="" className="bg-gray-900">Select Level...</option>
                                <option value="Raw" className="bg-gray-800">Raw Material</option>
                                <option value="Intermediate" className="bg-gray-800">Intermediate (Blended)</option>
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs text-gray-400 ml-1">Select Batch *</label>
                            <select 
                                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 focus:border-red-500 outline-none text-gray-200 appearance-none disabled:opacity-30 transition-all"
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

                        <div className="space-y-1">
                            <label className="text-xs text-gray-400 ml-1">Quantity *</label>
                            <input 
                                type="number" step="0.001"
                                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 focus:border-red-500 outline-none text-gray-200" 
                                value={formData.quantity}
                                placeholder="0.000"
                                onChange={e => setFormData({...formData, quantity: e.target.value})} 
                                required 
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs text-gray-400 ml-1">Issue Date *</label>
                            <input 
                                type="date" 
                                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 focus:border-red-500 outline-none text-gray-200" 
                                value={formData.issue_date} 
                                onChange={e => setFormData({...formData, issue_date: e.target.value})} 
                                required
                            />
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2">
                        <button type="button" onClick={handleReset} className="order-2 sm:order-1 flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-white px-6 py-3 rounded-xl font-bold border border-white/10 transition-all w-full sm:w-auto">
                            <RotateCcw size={18} /> {editingId ? 'Cancel' : 'Clear'}
                        </button>
                        <button 
                            type="submit" 
                            disabled={loading}
                            className="order-1 sm:order-2 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 disabled:bg-red-800/50 text-white px-10 py-3 rounded-xl font-bold transition-all shadow-lg shadow-red-500/20 w-full sm:w-auto"
                        >
                            {loading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
                            {editingId ? 'Update Issue' : 'Issue to Kitchen'}
                        </button>
                    </div>
                </form>
            </div>

            {/* History Section */}
            <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden shadow-xl backdrop-blur-md">
                <div className="p-5 border-b border-white/5 bg-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <History size={18} className="text-gray-400" />
                        <h3 className="font-bold text-gray-200 uppercase tracking-widest text-xs">Issue History</h3>
                    </div>
                    {historyLoading && <Loader2 className="animate-spin text-red-500" size={16} />}
                </div>

                {/* Desktop View Table */}
                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="text-[10px] text-gray-500 uppercase bg-black/30 tracking-widest font-bold">
                            <tr>
                                <th className="p-4">Date</th>
                                <th className="p-4">Material</th>
                                <th className="p-4">Batch</th>
                                <th className="p-4 text-center">Source</th>
                                <th className="p-4 text-right">Qty</th>
                                <th className="p-4 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {issueHistory.length > 0 ? (
                                issueHistory.map((issue) => (
                                    <tr key={issue.id} className="text-sm hover:bg-white/5 transition-colors group">
                                        <td className="p-4 text-gray-400 font-mono text-xs">{issue.issue_date}</td>
                                        <td className="p-4 font-medium text-gray-200">{issue.raw_material?.item_name}</td>
                                        <td className="p-4 text-xs text-red-400/80 font-mono">{issue.batch_number}</td>
                                        <td className="p-4 text-center text-[10px]"><span className="bg-white/5 px-2 py-1 rounded text-gray-400">{issue.source_level}</span></td>
                                        <td className="p-4 text-right font-bold text-red-500">-{parseFloat(issue.quantity).toFixed(3)}</td>
                                        <td className="p-4">
                                            <div className="flex justify-center gap-2">
                                                <button onClick={() => handleEdit(issue)} className="p-2 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-all opacity-60 group-hover:opacity-100"><Edit3 size={16}/></button>
                                                <button onClick={() => handleDelete(issue.id)} className="p-2 hover:bg-red-500/20 text-red-400 rounded-lg transition-all opacity-60 group-hover:opacity-100"><Trash2 size={16}/></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : !historyLoading && (
                                <tr><td colSpan="6" className="p-10 text-center text-gray-500 italic">No records found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Mobile View Cards */}
                <div className="md:hidden divide-y divide-white/5">
                    {issueHistory.length > 0 ? (
                        issueHistory.map((issue) => {
                            const isExpanded = expandedId === issue.id;
                            return (
                                <div key={issue.id} className="flex flex-col transition-all">
                                    <div 
                                        className="p-4 flex justify-between items-center active:bg-white/5"
                                        onClick={() => toggleExpand(issue.id)}
                                    >
                                        <div className="flex-1">
                                            <h4 className="font-bold text-gray-200">{issue.raw_material?.item_name}</h4>
                                            <div className="flex items-center gap-2 mt-1">
                                                <Calendar size={12} className="text-gray-600" />
                                                <span className="text-[11px] text-gray-500">{issue.issue_date}</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="text-right">
                                                <p className="text-sm font-bold text-red-500">-{issue.quantity}</p>
                                                <p className="text-[9px] text-gray-500 uppercase font-bold tracking-tighter">Issued</p>
                                            </div>
                                            {isExpanded ? <ChevronUp size={18} className="text-red-500" /> : <ChevronDown size={18} className="text-gray-600" />}
                                        </div>
                                    </div>

                                    {isExpanded && (
                                        <div className="p-4 bg-black/30 border-t border-white/5 space-y-4 animate-in slide-in-from-top-2">
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-1">
                                                    <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest flex items-center gap-1">
                                                        <Hash size={10}/> Batch Number
                                                    </p>
                                                    <p className="text-xs font-mono text-red-400 bg-red-500/5 p-1.5 rounded border border-red-500/10 inline-block">
                                                        {issue.batch_number}
                                                    </p>
                                                </div>
                                                <div className="space-y-1 text-right">
                                                    <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest flex items-center justify-end gap-1">
                                                        <Layers size={10}/> Source
                                                    </p>
                                                    <p className="text-xs text-gray-400">
                                                        {issue.source_level}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-end gap-3 pt-2">
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); handleEdit(issue); }}
                                                    className="flex items-center gap-2 bg-blue-500/10 text-blue-400 px-4 py-2 rounded-xl text-xs font-bold border border-blue-500/20 shadow-sm"
                                                >
                                                    <Edit3 size={14}/> Edit
                                                </button>
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); handleDelete(issue.id); }}
                                                    className="flex items-center gap-2 bg-red-500/10 text-red-400 px-4 py-2 rounded-xl text-xs font-bold border border-red-500/20 shadow-sm"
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
                        <div className="p-10 text-center text-gray-500 italic text-sm">No records found.</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default KitchenIssueForm;