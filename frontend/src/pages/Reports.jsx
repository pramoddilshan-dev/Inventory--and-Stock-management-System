import React, { useState, useEffect, useCallback } from 'react';
import axios from '../api/axios';
import { 
    BarChart3, TrendingUp, Wallet, ArrowUpRight, 
    Calendar, Download, Filter, Package, 
    ChefHat, Activity, ClipboardList, Clock, ArrowRightLeft, FileSpreadsheet, MoveRight
} from 'lucide-react';

const Reports = () => {
    const [activeTab, setActiveTab] = useState('costs');
    const [reportData, setReportData] = useState({ summary: {}, by_category: [], valuation: [], detailed_costs: [] });
    const [stockData, setStockData] = useState([]);
    const [traceabilityData, setTraceabilityData] = useState([]);
    const [dateRange, setDateRange] = useState({ start: '', end: '' });
    const [loading, setLoading] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params = {};
            if (dateRange.start) params.start_date = dateRange.start;
            if (dateRange.end) params.end_date = dateRange.end;

            const [costRes, stockRes, flowRes] = await Promise.all([
                axios.get('/reports/costs', { params }),
                axios.get('/reports/stocks', { params }),
                axios.get('/reports/traceability')
            ]);
            
            setReportData(costRes.data);
            setStockData(stockRes.data);
            setTraceabilityData(flowRes.data);
        } catch (err) {
            console.error("Pro-Report Error:", err);
        } finally {
            setLoading(false);
        }
    }, [dateRange]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const setQuickFilter = (days) => {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - days);
        setDateRange({
            start: start.toISOString().split('T')[0],
            end: end.toISOString().split('T')[0]
        });
    };

    const handleExport = (data, name) => {
        if (!data || !data.length) return;
        const headers = Object.keys(data[0]);
        const csvContent = [
            headers.join(','),
            ...data.map(row => headers.map(h => `"${row[h] || ''}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `${name}_${new Date().toLocaleDateString()}.csv`);
        link.click();
    };

    return (
        <div className="max-w-7xl mx-auto p-6 space-y-8 bg-slate-950 min-h-screen text-slate-200">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-900 border border-white/10 p-8 rounded-3xl shadow-2xl">
                <div>
                    <h1 className="text-3xl font-extrabold text-white tracking-tight">Management Reports</h1>
                    <p className="text-slate-400 mt-1">Detailed inventory valuation and costing analytics</p>
                </div>

                <div className="flex items-center gap-3 bg-slate-800 p-2 rounded-2xl border border-white/5 flex-wrap">
                    <div className="flex gap-2 mr-2 border-r border-white/10 pr-4">
                        <button onClick={() => setQuickFilter(7)} className="px-3 py-1.5 text-xs font-bold bg-slate-700 rounded-lg hover:bg-blue-500 hover:text-white transition-colors">Weekly</button>
                        <button onClick={() => setQuickFilter(30)} className="px-3 py-1.5 text-xs font-bold bg-slate-700 rounded-lg hover:bg-blue-500 hover:text-white transition-colors">Monthly</button>
                    </div>
                    <div className="flex items-center px-2">
                        <Calendar size={18} className="text-blue-400 mr-2" />
                        <input type="date" value={dateRange.start} className="bg-transparent text-sm outline-none text-slate-300" onChange={(e) => setDateRange({...dateRange, start: e.target.value})} />
                        <span className="mx-2 text-slate-600">to</span>
                        <input type="date" value={dateRange.end} className="bg-transparent text-sm outline-none text-slate-300" onChange={(e) => setDateRange({...dateRange, end: e.target.value})} />
                    </div>
                    <button onClick={fetchData} className="px-6 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 transition-all flex items-center gap-2">
                        <Filter size={18} /> Apply
                    </button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-blue-600/20 to-transparent border border-blue-500/20 p-6 rounded-3xl">
                    <Wallet className="text-blue-400 mb-4" size={28} />
                    <p className="text-slate-400 text-sm font-semibold uppercase">Total Inventory Value</p>
                    <h2 className="text-3xl font-mono font-bold mt-1 text-white">
                        Rs. {reportData.summary?.total_inventory_value?.toLocaleString() || 0}
                    </h2>
                </div>
                <div className="bg-gradient-to-br from-emerald-600/20 to-transparent border border-emerald-500/20 p-6 rounded-3xl">
                    <TrendingUp className="text-emerald-400 mb-4" size={28} />
                    <p className="text-slate-400 text-sm font-semibold uppercase">Period Spending</p>
                    <h2 className="text-3xl font-mono font-bold mt-1 text-white">
                        Rs. {reportData.summary?.total_spending?.toLocaleString() || 0}
                    </h2>
                </div>
                <div className="bg-gradient-to-br from-purple-600/20 to-transparent border border-purple-500/20 p-6 rounded-3xl">
                    <Package className="text-purple-400 mb-4" size={28} />
                    <p className="text-slate-400 text-sm font-semibold uppercase">Active Categories</p>
                    <h2 className="text-3xl font-mono font-bold mt-1 text-white">
                        {reportData.summary?.active_categories || 0}
                    </h2>
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-8 border-b border-white/5">
                {['costs', 'inventory', 'flow'].map((tab) => (
                    <button 
                        key={tab} 
                        onClick={() => setActiveTab(tab)}
                        className={`pb-4 text-sm font-black tracking-widest uppercase transition-all ${activeTab === tab ? 'text-blue-500 border-b-4 border-blue-500' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        {tab === 'flow' ? 'Material Journey' : tab}
                    </button>
                ))}
            </div>

            {/* Content Area */}
            <div className="bg-slate-900/50 border border-white/5 rounded-3xl p-6 shadow-xl">
                {loading ? (
                    <div className="flex flex-col items-center justify-center h-64 space-y-4">
                        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-slate-500 font-bold animate-pulse">Analyzing Data...</p>
                    </div>
                ) : (
                    <>
                        {activeTab === 'costs' && (
                            <div className="space-y-8">
                                <div className="flex justify-between items-center">
                                    <h3 className="text-xl font-bold">Detailed Material Cost Report</h3>
                                    <button onClick={() => handleExport(reportData.detailed_costs, 'Detailed_Costs_Report')} className="flex items-center gap-2 bg-blue-600/20 px-5 py-2 rounded-xl text-sm font-bold text-blue-400 hover:bg-blue-600/30">
                                        <Download size={18} /> Download Costs CSV
                                    </button>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="text-xs font-black text-slate-500 uppercase tracking-tighter border-b border-white/10">
                                                <th className="p-4">BRN No</th>
                                                <th className="p-4">Added Date</th>
                                                <th className="p-4">Material</th>
                                                <th className="p-4 text-right">Qty</th>
                                                <th className="p-4 text-right">Unit Price</th>
                                                <th className="p-4 text-right text-emerald-400">Total Cost</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5">
                                            {reportData.detailed_costs?.map((c, i) => (
                                                <tr key={i} className="hover:bg-white/5 transition-colors">
                                                    <td className="p-4 font-mono text-xs text-slate-400">{c.BRN_No}</td>
                                                    <td className="p-4 text-sm text-slate-300">{new Date(c.Added_Date).toLocaleDateString()}</td>
                                                    <td className="p-4 font-bold text-slate-200">{c.Material_Name}</td>
                                                    <td className="p-4 text-right font-bold text-slate-300">{c.Qty} {c.UOM}</td>
                                                    <td className="p-4 text-right text-slate-400">Rs. {parseFloat(c.Unit_Price).toLocaleString()}</td>
                                                    <td className="p-4 text-right font-black text-emerald-400">Rs. {parseFloat(c.Total_Cost).toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {activeTab === 'inventory' && (
                            <div className="space-y-6">
                                <div className="flex justify-between items-center">
                                    <h3 className="text-xl font-bold text-white">Detailed Stock & Expiry Report</h3>
                                    <button onClick={() => handleExport(stockData, 'Material_Stock_Report')} className="flex items-center gap-2 bg-emerald-600/20 px-5 py-2 rounded-xl text-sm font-bold text-emerald-400 hover:bg-emerald-600/30">
                                        <Download size={18} /> Download Stock CSV
                                    </button>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="text-xs font-black text-slate-500 uppercase tracking-tighter border-b border-white/10">
                                                <th className="p-4">Batch No</th>
                                                <th className="p-4">Added Date</th>
                                                <th className="p-4">Material</th>
                                                <th className="p-4">Expiry Date</th>
                                                <th className="p-4">Location</th>
                                                <th className="p-4 text-right">Qty</th>
                                                <th className="p-4 text-right text-blue-400">Cost</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5">
                                            {stockData.map((s, i) => (
                                                <tr key={i} className="hover:bg-white/5 transition-colors">
                                                    <td className="p-4 font-mono text-xs text-slate-400">{s.Batch_No}</td>
                                                    <td className="p-4 text-sm text-slate-300">{new Date(s.Added_Date).toLocaleDateString()}</td>
                                                    <td className="p-4 font-bold text-slate-200">{s.Material_Name}</td>
                                                    <td className="p-4 text-sm text-orange-400">{s.Expire_Date ? new Date(s.Expire_Date).toLocaleDateString() : 'N/A'}</td>
                                                    <td className="p-4">
                                                        <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase ${s.Location === 'Raw' ? 'bg-blue-500/10 text-blue-400' : 'bg-orange-500/10 text-orange-400'}`}>
                                                            {s.Location}
                                                        </span>
                                                    </td>
                                                    <td className="p-4 text-right font-bold text-slate-300">{s.Qty} {s.UOM}</td>
                                                    <td className="p-4 text-right font-black text-blue-400">Rs. {parseFloat(s.Total_Cost).toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {activeTab === 'flow' && (
                            <div className="space-y-6">
                                <div className="flex justify-between items-center">
                                    <h3 className="text-xl font-bold flex items-center gap-2">
                                        <Activity className="text-blue-400" /> Material Flow & Traceability
                                    </h3>
                                    <button onClick={() => handleExport(traceabilityData, 'Traceability_Flow')} className="flex items-center gap-2 bg-blue-600/20 px-5 py-2 rounded-xl text-sm font-bold text-blue-400 hover:bg-blue-600/30">
                                        <Download size={18} /> Download Flow CSV
                                    </button>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="text-xs font-black text-slate-500 uppercase tracking-tighter border-b border-white/10">
                                                <th className="p-4">Date</th>
                                                <th className="p-4">Material</th>
                                                <th className="p-4 text-center">Flow Path</th>
                                                <th className="p-4">In Batch</th>
                                                <th className="p-4">Out Batch / Target</th>
                                                <th className="p-4 text-right">Quantity</th>
                                                <th className="p-4 text-right text-blue-400">Value (LKR)</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5">
                                            {traceabilityData.map((f, i) => (
                                                <tr key={i} className="hover:bg-white/5 transition-colors">
                                                    <td className="p-4 text-sm text-slate-400">{new Date(f.Date).toLocaleDateString()}</td>
                                                    <td className="p-4 font-bold text-slate-200">{f.Material}</td>
                                                    <td className="p-4">
                                                        <div className="flex flex-col items-center">
                                                            <span className="text-[10px] font-black text-blue-500 uppercase">{f.Flow_Type}</span>
                                                            <MoveRight size={14} className="text-slate-600" />
                                                        </div>
                                                    </td>
                                                    <td className="p-4 font-mono text-xs text-slate-400">{f.In_Batch}</td>
                                                    <td className="p-4">
                                                        <span className={`font-mono text-xs ${f.Out_Batch === 'KITCHEN' ? 'text-orange-400 font-bold' : 'text-slate-400'}`}>
                                                            {f.Out_Batch}
                                                        </span>
                                                    </td>
                                                    <td className="p-4 text-right font-bold">{f.Qty}</td>
                                                    <td className="p-4 text-right font-black text-blue-400">
                                                        {f.Total_Value ? `Rs. ${parseFloat(f.Total_Value).toLocaleString()}` : 'N/A'}
                                                    </td>
                                                </tr>
                                            ))}
                                            {!traceabilityData.length && (
                                                <tr><td colSpan="7" className="p-10 text-center text-slate-500 font-bold">No material movements recorded yet.</td></tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default Reports;