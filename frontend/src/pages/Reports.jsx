import React, { useState, useEffect, useCallback } from 'react';
import axios from '../api/axios';
import { 
    BarChart3, TrendingUp, Wallet, ArrowUpRight, 
    Calendar, Download, Filter, Package, 
    Activity, MoveRight, User, Loader2, ChevronDown, ChevronUp
} from 'lucide-react';

const Reports = () => {
    const [activeTab, setActiveTab] = useState('costs');
    const [reportData, setReportData] = useState({ summary: {}, by_category: [], valuation: [], detailed_costs: [] });
    const [stockData, setStockData] = useState([]);
    const [packingData, setPackingData] = useState([]);
    const [dateRange, setDateRange] = useState({ start: '', end: '' });
    const [loading, setLoading] = useState(false);
    const [isFilterOpen, setIsFilterOpen] = useState(false); // For mobile filter toggle

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params = {};
            if (dateRange.start) params.start_date = dateRange.start;
            if (dateRange.end) params.end_date = dateRange.end;

            const [costRes, stockRes, flowRes] = await Promise.all([
                axios.get('/reports/costs', { params }),
                axios.get('/reports/stocks', { params }),
                axios.get('/reports/traceability', { params })
            ]);
            
            setReportData(costRes.data);
            setStockData(stockRes.data);
            setPackingData(flowRes.data);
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
        <div className="w-full max-w-[1600px] mx-auto space-y-6 p-2 md:p-6 pb-20">
            
            {/* Header Section */}
            <div className="bg-[#1a1c2e]/50 backdrop-blur-xl border border-white/10 p-5 md:p-8 rounded-3xl shadow-2xl overflow-hidden relative">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-purple-500/20 text-purple-400 rounded-2xl border border-white/5">
                            <BarChart3 size={28} />
                        </div>
                        <div>
                            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">Management Reports</h1>
                            <p className="text-gray-400 text-xs md:text-sm mt-1">Inventory valuation and distribution analytics</p>
                        </div>
                    </div>

                    {/* Filter Controls - Responsive */}
                    <div className="flex flex-col gap-3">
                        <div className="lg:hidden">
                             <button 
                                onClick={() => setIsFilterOpen(!isFilterOpen)}
                                className="w-full flex items-center justify-between bg-white/5 p-3 rounded-xl text-sm font-bold text-gray-300 border border-white/10"
                             >
                                <span className="flex items-center gap-2"><Filter size={16}/> Date Filters</span>
                                {isFilterOpen ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}
                             </button>
                        </div>

                        <div className={`${isFilterOpen ? 'flex' : 'hidden'} lg:flex flex-col sm:flex-row items-center gap-3 bg-black/40 p-2 rounded-2xl border border-white/5`}>
                            <div className="flex gap-2 w-full sm:w-auto border-b sm:border-b-0 sm:border-r border-white/10 pb-2 sm:pb-0 sm:pr-4">
                                <button onClick={() => setQuickFilter(7)} className="flex-1 sm:flex-none px-4 py-2 text-[10px] font-black uppercase bg-white/5 rounded-xl hover:bg-purple-600 hover:text-white transition-all">Weekly</button>
                                <button onClick={() => setQuickFilter(30)} className="flex-1 sm:flex-none px-4 py-2 text-[10px] font-black uppercase bg-white/5 rounded-xl hover:bg-purple-600 hover:text-white transition-all">Monthly</button>
                            </div>
                            <div className="flex items-center gap-2 px-2 w-full sm:w-auto justify-between sm:justify-start">
                                <Calendar size={16} className="text-purple-400 hidden sm:block" />
                                <input type="date" value={dateRange.start} className="bg-transparent text-xs outline-none text-gray-300 w-full sm:w-auto" onChange={(e) => setDateRange({...dateRange, start: e.target.value})} />
                                <span className="text-gray-600 text-xs">to</span>
                                <input type="date" value={dateRange.end} className="bg-transparent text-xs outline-none text-gray-300 w-full sm:w-auto" onChange={(e) => setDateRange({...dateRange, end: e.target.value})} />
                            </div>
                            <button onClick={fetchData} className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:opacity-90 transition-all flex items-center justify-center gap-2 shadow-lg">
                                <Filter size={14} /> Apply
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Summary Cards - Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="bg-[#1a1c2e]/50 backdrop-blur-xl border border-blue-500/20 p-6 rounded-3xl relative overflow-hidden group transition-all hover:translate-y-[-4px]">
                    <div className="absolute -right-4 -top-4 bg-blue-500/10 w-24 h-24 rounded-full blur-3xl group-hover:bg-blue-500/20 transition-all"></div>
                    <Wallet className="text-blue-400 mb-4" size={28} />
                    <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em]">Total Inventory Value</p>
                    <h2 className="text-2xl md:text-3xl font-mono font-black mt-2 text-white">
                        Rs. {reportData.summary?.total_inventory_value?.toLocaleString() || 0}
                    </h2>
                </div>
                
                <div className="bg-[#1a1c2e]/50 backdrop-blur-xl border border-emerald-500/20 p-6 rounded-3xl relative overflow-hidden group transition-all hover:translate-y-[-4px]">
                    <div className="absolute -right-4 -top-4 bg-emerald-500/10 w-24 h-24 rounded-full blur-3xl group-hover:bg-emerald-500/20 transition-all"></div>
                    <TrendingUp className="text-emerald-400 mb-4" size={28} />
                    <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em]">Period Spending</p>
                    <h2 className="text-2xl md:text-3xl font-mono font-black mt-2 text-white">
                        Rs. {reportData.summary?.total_spending?.toLocaleString() || 0}
                    </h2>
                </div>

                <div className="bg-[#1a1c2e]/50 backdrop-blur-xl border border-purple-500/20 p-6 rounded-3xl relative overflow-hidden group transition-all hover:translate-y-[-4px] sm:col-span-2 lg:col-span-1">
                    <div className="absolute -right-4 -top-4 bg-purple-500/10 w-24 h-24 rounded-full blur-3xl group-hover:bg-purple-500/20 transition-all"></div>
                    <Package className="text-purple-400 mb-4" size={28} />
                    <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em]">Packing Records</p>
                    <h2 className="text-2xl md:text-3xl font-mono font-black mt-2 text-white">
                        {packingData.length || 0}
                    </h2>
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-4 md:gap-8 border-b border-white/5 px-2 overflow-x-auto scrollbar-hide">
                {['costs', 'inventory', 'flow'].map((tab) => (
                    <button 
                        key={tab} 
                        onClick={() => setActiveTab(tab)}
                        className={`pb-4 text-[10px] md:text-xs font-black tracking-widest uppercase transition-all whitespace-nowrap ${activeTab === tab ? 'text-purple-500 border-b-2 border-purple-500' : 'text-gray-500 hover:text-gray-300'}`}
                    >
                        {tab === 'flow' ? 'Packing & Distribution' : tab}
                    </button>
                ))}
            </div>

            {/* Content Area */}
            <div className="bg-[#1a1c2e]/40 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl min-h-[400px]">
                {loading ? (
                    <div className="flex flex-col items-center justify-center h-96 space-y-4">
                        <Loader2 className="w-12 h-12 text-purple-500 animate-spin" />
                        <p className="text-gray-500 font-black uppercase tracking-widest text-[10px] animate-pulse">Analyzing System Data...</p>
                    </div>
                ) : (
                    <div className="p-4 md:p-8">
                        {activeTab === 'costs' && (
                            <div className="space-y-6">
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                        <div className="w-1.5 h-6 bg-purple-500 rounded-full"></div>
                                        Detailed Material Cost Report
                                    </h3>
                                    <button onClick={() => handleExport(reportData.detailed_costs, 'Detailed_Costs_Report')} className="w-full md:w-auto flex items-center justify-center gap-2 bg-purple-500/10 border border-purple-500/20 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-purple-400 hover:bg-purple-500 hover:text-white transition-all shadow-lg shadow-purple-500/5">
                                        <Download size={16} /> Download Costs CSV
                                    </button>
                                </div>
                                <div className="overflow-x-auto rounded-2xl border border-white/5">
                                    <table className="w-full text-left min-w-[800px]">
                                        <thead className="bg-white/5">
                                            <tr className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                                                <th className="p-5">BRN No</th>
                                                <th className="p-5">Added Date</th>
                                                <th className="p-5">Material</th>
                                                <th className="p-5 text-right">Qty</th>
                                                <th className="p-5 text-right">Unit Price</th>
                                                <th className="p-5 text-right text-emerald-400">Total Cost</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5 bg-black/20">
                                            {reportData.detailed_costs?.map((c, i) => (
                                                <tr key={i} className="hover:bg-white/[0.03] transition-colors group">
                                                    <td className="p-5 font-mono text-xs text-gray-500">{c.BRN_No}</td>
                                                    <td className="p-5 text-xs text-gray-400">{new Date(c.Added_Date).toLocaleDateString()}</td>
                                                    <td className="p-5 font-bold text-gray-200">{c.Material_Name}</td>
                                                    <td className="p-5 text-right font-bold text-gray-300">{c.Qty} <span className="text-[10px] text-gray-600 uppercase font-black">{c.UOM}</span></td>
                                                    <td className="p-5 text-right text-xs text-gray-400 font-mono">Rs. {parseFloat(c.Unit_Price).toLocaleString()}</td>
                                                    <td className="p-5 text-right font-black text-emerald-400 font-mono">Rs. {parseFloat(c.Total_Cost).toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {activeTab === 'inventory' && (
                            <div className="space-y-6">
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                        <div className="w-1.5 h-6 bg-emerald-500 rounded-full"></div>
                                        Detailed Stock & Expiry Report
                                    </h3>
                                    <button onClick={() => handleExport(stockData, 'Material_Stock_Report')} className="w-full md:w-auto flex items-center justify-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-emerald-400 hover:bg-emerald-500 hover:text-white transition-all shadow-lg shadow-emerald-500/5">
                                        <Download size={16} /> Download Stock CSV
                                    </button>
                                </div>
                                <div className="overflow-x-auto rounded-2xl border border-white/5">
                                    <table className="w-full text-left min-w-[800px]">
                                        <thead className="bg-white/5">
                                            <tr className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                                                <th className="p-5">Batch No</th>
                                                <th className="p-5">Added Date</th>
                                                <th className="p-5">Material</th>
                                                <th className="p-5">Expiry Date</th>
                                                <th className="p-5">Location</th>
                                                <th className="p-5 text-right">Qty</th>
                                                <th className="p-5 text-right text-blue-400">Cost</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5 bg-black/20">
                                            {stockData.map((s, i) => (
                                                <tr key={i} className="hover:bg-white/[0.03] transition-colors group">
                                                    <td className="p-5 font-mono text-xs text-gray-500">{s.Batch_No}</td>
                                                    <td className="p-5 text-xs text-gray-400">{new Date(s.Added_Date).toLocaleDateString()}</td>
                                                    <td className="p-5 font-bold text-gray-200">{s.Material_Name}</td>
                                                    <td className="p-5 text-xs font-bold text-orange-400/80">{s.Expire_Date ? new Date(s.Expire_Date).toLocaleDateString() : 'N/A'}</td>
                                                    <td className="p-5">
                                                        <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-tighter ${s.Location === 'Raw' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-orange-500/10 text-orange-400 border border-orange-500/20'}`}>
                                                            {s.Location}
                                                        </span>
                                                    </td>
                                                    <td className="p-5 text-right font-bold text-gray-300">{s.Qty} <span className="text-[10px] text-gray-600 uppercase font-black">{s.UOM}</span></td>
                                                    <td className="p-5 text-right font-black text-blue-400 font-mono">Rs. {parseFloat(s.Total_Cost).toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {activeTab === 'flow' && (
                            <div className="space-y-6">
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                        <div className="w-1.5 h-6 bg-indigo-500 rounded-full"></div>
                                        Packing & Customer Distribution
                                    </h3>
                                    <button onClick={() => handleExport(packingData, 'Packing_Distribution_Report')} className="w-full md:w-auto flex items-center justify-center gap-2 bg-indigo-500/10 border border-indigo-500/20 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-indigo-400 hover:bg-indigo-500 hover:text-white transition-all shadow-lg shadow-indigo-500/5">
                                        <Download size={16} /> Download Packing CSV
                                    </button>
                                </div>
                                <div className="overflow-x-auto rounded-2xl border border-white/5">
                                    <table className="w-full text-left min-w-[900px]">
                                        <thead className="bg-white/5">
                                            <tr className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                                                <th className="p-5">Packing Date</th>
                                                <th className="p-5">Product Name</th>
                                                <th className="p-5">Batch Ref</th>
                                                <th className="p-5">Pack Size</th>
                                                <th className="p-5 text-right">Quantity</th>
                                                <th className="p-5">Target Customer</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5 bg-black/20">
                                            {packingData.map((f, i) => (
                                                <tr key={i} className="hover:bg-white/[0.03] transition-colors group">
                                                    <td className="p-5 text-xs text-gray-400">{new Date(f.Date).toLocaleDateString()}</td>
                                                    <td className="p-5 font-bold text-gray-200">{f.Product}</td>
                                                    <td className="p-5 font-mono text-[10px] text-gray-500">{f.Batch_Ref}</td>
                                                    <td className="p-5 text-xs text-gray-400">{f.Pack_Size}</td>
                                                    <td className="p-5 text-right font-black text-indigo-400">{f.Qty}</td>
                                                    <td className="p-5">
                                                        <div className="flex items-center gap-2 bg-emerald-500/5 border border-emerald-500/10 px-3 py-1 rounded-full w-fit">
                                                            <User size={12} className="text-emerald-500/50" />
                                                            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-tight">
                                                                {f.Customer_Name || 'General Stock'}
                                                            </span>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                            {!packingData.length && (
                                                <tr><td colSpan="6" className="p-20 text-center text-gray-600 font-bold uppercase tracking-widest text-[10px] italic">No packing records found for this period.</td></tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Reports;