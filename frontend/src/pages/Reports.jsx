import React, { useState, useEffect } from 'react';
import axios from '../api/axios';
import { 
    BarChart3, TrendingUp, Wallet, ArrowUpRight, 
    Calendar, Download, Filter, Package, 
    ChefHat, Activity, ClipboardList, Clock, ArrowRightLeft, FileSpreadsheet
} from 'lucide-react';

const Reports = () => {
    const [activeTab, setActiveTab] = useState('costs');
    const [reportData, setReportData] = useState({ summary: {}, by_category: [], valuation: [] });
    const [stockData, setStockData] = useState([]);
    const [traceabilityData, setTraceabilityData] = useState([]);
    const [dateRange, setDateRange] = useState({ start: '', end: '' });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [costRes, stockRes, flowRes] = await Promise.all([
                axios.get('/reports/costs', { params: { start_date: dateRange.start, end_date: dateRange.end } }),
                axios.get('/reports/stocks'),
                axios.get('/reports/traceability')
            ]);
            setReportData(costRes.data);
            setStockData(stockRes.data);
            setTraceabilityData(flowRes.data);
        } catch (err) {
            console.error("Pro-Report Error:", err);
        }
        setLoading(false);
    };

    const handleExport = (data, name) => {
        if (!data.length) return;
        const headers = Object.keys(data[0]);
        const csvContent = [
            headers.join(','),
            ...data.map(row => headers.map(h => `"${row[h] || 0}"`).join(','))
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

                <div className="flex items-center gap-3 bg-slate-800 p-2 rounded-2xl border border-white/5">
                    <div className="flex items-center px-3 border-r border-white/10">
                        <Calendar size={18} className="text-blue-400 mr-2" />
                        <input type="date" className="bg-transparent text-sm outline-none" onChange={(e) => setDateRange({...dateRange, start: e.target.value})} />
                        <span className="mx-2 text-slate-600">to</span>
                        <input type="date" className="bg-transparent text-sm outline-none" onChange={(e) => setDateRange({...dateRange, end: e.target.value})} />
                    </div>
                    <button onClick={fetchData} className="px-6 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 transition-all flex items-center gap-2">
                        <Filter size={18} /> Generate
                    </button>
                </div>
            </div>

            {/* Top Level Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-blue-600/20 to-transparent border border-blue-500/20 p-6 rounded-3xl">
                    <Wallet className="text-blue-400 mb-4" size={28} />
                    <p className="text-slate-400 text-sm font-semibold uppercase">Total Inventory Value</p>
                    <h2 className="text-3xl font-mono font-bold mt-1 text-white">Rs. {reportData.summary?.total_inventory_value?.toLocaleString()}</h2>
                </div>
                <div className="bg-gradient-to-br from-emerald-600/20 to-transparent border border-emerald-500/20 p-6 rounded-3xl">
                    <TrendingUp className="text-emerald-400 mb-4" size={28} />
                    <p className="text-slate-400 text-sm font-semibold uppercase">Period Spending</p>
                    <h2 className="text-3xl font-mono font-bold mt-1 text-white">Rs. {reportData.summary?.total_spending?.toLocaleString()}</h2>
                </div>
                <div className="bg-gradient-to-br from-purple-600/20 to-transparent border border-purple-500/20 p-6 rounded-3xl">
                    <Package className="text-purple-400 mb-4" size={28} />
                    <p className="text-slate-400 text-sm font-semibold uppercase">Active Categories</p>
                    <h2 className="text-3xl font-mono font-bold mt-1 text-white">{reportData.summary?.active_categories}</h2>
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
                        {tab}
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
                                    <h3 className="text-xl font-bold">Category Wise Investment</h3>
                                    <button onClick={() => handleExport(reportData.by_category, 'Category_Spending')} className="flex items-center gap-2 bg-slate-800 px-4 py-2 rounded-xl text-sm font-bold text-blue-400 hover:bg-slate-700">
                                        <FileSpreadsheet size={18} /> Export Sheet
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {reportData.by_category?.map((c, i) => (
                                        <div key={i} className="flex justify-between items-center p-5 bg-slate-800/40 rounded-2xl border border-white/5">
                                            <div>
                                                <p className="text-xs text-slate-500 uppercase font-bold">{c.category}</p>
                                                <p className="text-lg font-bold text-slate-200">{c.item_count} Materials</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xl font-mono font-bold text-emerald-400">Rs. {parseFloat(c.total_spent).toLocaleString()}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {activeTab === 'inventory' && (
                            <div className="space-y-6">
                                <div className="flex justify-between items-center">
                                    <h3 className="text-xl font-bold text-white">Detailed Stock Valuation</h3>
                                    <button onClick={() => handleExport(stockData, 'Inventory_Valuation_Report')} className="flex items-center gap-2 bg-emerald-600/20 px-5 py-2 rounded-xl text-sm font-bold text-emerald-400 hover:bg-emerald-600/30">
                                        <Download size={18} /> Download Excel Report
                                    </button>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="text-xs font-black text-slate-500 uppercase tracking-tighter border-b border-white/10">
                                                <th className="p-4">Material</th>
                                                <th className="p-4">Batch</th>
                                                <th className="p-4">Location</th>
                                                <th className="p-4 text-right">Qty</th>
                                                <th className="p-4 text-right">Unit Cost</th>
                                                <th className="p-4 text-right text-blue-400">Total Value</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5">
                                            {stockData.map((s, i) => (
                                                <tr key={i} className="hover:bg-white/5 transition-colors">
                                                    <td className="p-4 font-bold text-slate-200">{s.Material}</td>
                                                    <td className="p-4 font-mono text-xs text-slate-500">{s.Batch}</td>
                                                    <td className="p-4">
                                                        <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase ${s.Location === 'Raw' ? 'bg-blue-500/10 text-blue-400' : 'bg-orange-500/10 text-orange-400'}`}>
                                                            {s.Location}
                                                        </span>
                                                    </td>
                                                    <td className="p-4 text-right font-bold text-slate-300">{s.Qty} {s.UOM}</td>
                                                    <td className="p-4 text-right text-slate-400">Rs. {parseFloat(s.Unit_Price).toLocaleString()}</td>
                                                    <td className="p-4 text-right font-black text-blue-400">Rs. {parseFloat(s.Stock_Value).toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {activeTab === 'flow' && (
                            <div className="space-y-6 text-center py-10">
                                <Activity className="mx-auto text-blue-500 mb-4" size={48} />
                                <h3 className="text-xl font-bold">Traceability Report Ready</h3>
                                <button onClick={() => handleExport(traceabilityData, 'Traceability_Flow')} className="bg-blue-600 px-8 py-3 rounded-2xl font-bold hover:scale-105 transition-transform">
                                    Download Material Flow (Excel)
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default Reports;