import React, { useState, useEffect, useCallback } from 'react';
import axios from '../api/axios';
import { 
    BarChart3, TrendingUp, Wallet, ArrowUpRight, 
    Calendar, Download, Filter, Package, 
    Activity, MoveRight, User, Loader2, ChevronDown, ChevronUp,
    PieChart as PieIcon, LayoutDashboard, History
} from 'lucide-react';
import { 
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
    PieChart as RechartsPieChart, Pie, Cell, Legend 
} from 'recharts';

const Reports = () => {
    const [activeTab, setActiveTab] = useState('dashboard');
    const [reportData, setReportData] = useState({ summary: {}, by_category: [], valuation: [], detailed_costs: [] });
    const [stockData, setStockData] = useState([]);
    const [packingData, setPackingData] = useState([]);
    const [flowData, setFlowData] = useState([]);
    const [dateRange, setDateRange] = useState({ start: '', end: '' });
    const [loading, setLoading] = useState(false);
    const [isFilterOpen, setIsFilterOpen] = useState(false);

    const COLORS = ['#8b5cf6', '#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4', '#84cc16'];

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params = {};
            if (dateRange.start) params.start_date = dateRange.start;
            if (dateRange.end) params.end_date = dateRange.end;

            const results = await Promise.allSettled([
                axios.get('/reports/costs', { params }),
                axios.get('/reports/stocks', { params }),
                axios.get('/reports/traceability', { params }),
                axios.get('/reports/flow', { params })
            ]);
            
            if (results[0].status === 'fulfilled') setReportData(results[0].value.data);
            if (results[1].status === 'fulfilled') setStockData(results[1].value.data);
            if (results[2].status === 'fulfilled') setPackingData(results[2].value.data);
            if (results[3].status === 'fulfilled') setFlowData(results[3].value.data);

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
        <div className="w-full max-w-[1600px] mx-auto space-y-6 p-2 md:p-6 pb-20 text-gray-200">
            
            {/* Header Section */}
            <div className="bg-[#1a1c2e]/50 backdrop-blur-xl border border-white/10 p-5 md:p-8 rounded-3xl shadow-2xl overflow-hidden">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-purple-500/20 text-purple-400 rounded-2xl border border-white/5">
                            <BarChart3 size={28} />
                        </div>
                        <div>
                            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">Intelligence Reports</h1>
                            <p className="text-gray-400 text-xs md:text-sm mt-1">Data-driven insights for inventory & flow</p>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3">
                        <div className="flex flex-col sm:flex-row items-center gap-3 bg-black/40 p-2 rounded-2xl border border-white/5">
                            <div className="flex gap-2 w-full sm:w-auto border-white/10 sm:border-r sm:pr-4">
                                <button onClick={() => setQuickFilter(7)} className="flex-1 sm:flex-none px-4 py-2 text-[10px] font-black uppercase bg-white/5 rounded-xl hover:bg-purple-600 transition-all">7D</button>
                                <button onClick={() => setQuickFilter(30)} className="flex-1 sm:flex-none px-4 py-2 text-[10px] font-black uppercase bg-white/5 rounded-xl hover:bg-purple-600 transition-all">30D</button>
                            </div>
                            <div className="flex items-center gap-2 px-2">
                                <input type="date" value={dateRange.start} className="bg-transparent text-xs outline-none text-gray-300" onChange={(e) => setDateRange({...dateRange, start: e.target.value})} />
                                <span className="text-gray-600 text-xs">to</span>
                                <input type="date" value={dateRange.end} className="bg-transparent text-xs outline-none text-gray-300" onChange={(e) => setDateRange({...dateRange, end: e.target.value})} />
                            </div>
                            <button onClick={fetchData} className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-black text-[10px] uppercase flex items-center justify-center gap-2">
                                <Filter size={14} /> Update
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Summary Analytics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: 'Inventory Value', val: `Rs. ${reportData.summary?.total_inventory_value?.toLocaleString()}`, icon: Wallet, color: 'text-blue-400', bg: 'border-blue-500/20' },
                    { label: 'Period Spending', val: `Rs. ${reportData.summary?.total_spending?.toLocaleString()}`, icon: TrendingUp, color: 'text-emerald-400', bg: 'border-emerald-500/20' },
                    { label: 'Flow Transactions', val: flowData.length, icon: History, color: 'text-orange-400', bg: 'border-orange-500/20' },
                    { label: 'Packing Units', val: packingData.length, icon: Package, color: 'text-purple-400', bg: 'border-purple-500/20' }
                ].map((card, i) => (
                    <div key={i} className={`bg-[#1a1c2e]/50 backdrop-blur-xl border ${card.bg} p-6 rounded-3xl transition-all hover:translate-y-[-4px]`}>
                        <card.icon className={card.color} size={24} />
                        <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest mt-4">{card.label}</p>
                        <h2 className="text-xl md:text-2xl font-mono font-black mt-1 text-white">{card.val || 0}</h2>
                    </div>
                ))}
            </div>

            {/* Main Tabs */}
            <div className="flex gap-4 md:gap-8 border-b border-white/5 px-2 overflow-x-auto scrollbar-hide">
                {[
                    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
                    { id: 'costs', label: 'Purchases', icon: Wallet },
                    { id: 'inventory', label: 'Stocks', icon: Package },
                    { id: 'flow', label: 'Material Flow', icon: Activity },
                    { id: 'dist', label: 'Distribution', icon: MoveRight }
                ].map((tab) => (
                    <button 
                        key={tab.id} 
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2 pb-4 text-[10px] md:text-xs font-black tracking-widest uppercase transition-all whitespace-nowrap ${activeTab === tab.id ? 'text-purple-500 border-b-2 border-purple-500' : 'text-gray-500 hover:text-gray-300'}`}
                    >
                        <tab.icon size={14} /> {tab.label}
                    </button>
                ))}
            </div>

            {/* Content Area */}
            <div className="bg-[#1a1c2e]/40 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl min-h-[500px]">
                {loading ? (
                    <div className="flex flex-col items-center justify-center h-96 space-y-4">
                        <Loader2 className="w-12 h-12 text-purple-500 animate-spin" />
                        <p className="text-gray-500 font-black uppercase tracking-widest text-[10px]">Processing Data...</p>
                    </div>
                ) : (
                    <div className="p-4 md:p-8">
                        
                        {activeTab === 'dashboard' && (
                            <div className="flex flex-col gap-8"> {/* Changed from grid to flex-col for stacked view */}
                                
                                {/* Spending Chart */}
                                <div className="bg-black/20 p-6 rounded-3xl border border-white/5 w-full">
                                    <h3 className="text-sm font-black uppercase tracking-widest text-gray-400 mb-6 flex items-center gap-2">
                                        <div className="w-1 h-4 bg-purple-500"></div> Total Spending by Category
                                    </h3>
                                    <div className="h-[400px] min-h-[300px] w-full">
                                        <ResponsiveContainer width="99%" height="100%">
                                            <BarChart data={reportData.by_category || []} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                                                <XAxis dataKey="category" stroke="#6b7280" fontSize={10} tick={{fill: '#9ca3af'}} interval={0} />
                                                <YAxis stroke="#6b7280" fontSize={10} tick={{fill: '#9ca3af'}} />
                                                <Tooltip 
                                                    cursor={{fill: 'rgba(255,255,255,0.05)'}}
                                                    contentStyle={{backgroundColor: '#1a1c2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '12px'}} 
                                                />
                                                <Bar dataKey="total_spent" fill="#8b5cf6" radius={[6, 6, 0, 0]} barSize={50} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                {/* Pie Chart */}
                                <div className="bg-black/20 p-6 rounded-3xl border border-white/5 w-full">
                                    <h3 className="text-sm font-black uppercase tracking-widest text-gray-400 mb-6 flex items-center gap-2">
                                        <div className="w-1 h-4 bg-emerald-500"></div> Inventory Valuation Mix
                                    </h3>
                                    <div className="h-[400px] min-h-[300px] w-full">
                                        <ResponsiveContainer width="99%" height="100%">
                                            <RechartsPieChart>
                                                <Pie
                                                    data={reportData.by_category || []}
                                                    dataKey="total_spent"
                                                    nameKey="category"
                                                    innerRadius={80}
                                                    outerRadius={120}
                                                    paddingAngle={5}
                                                    stroke="none"
                                                >
                                                    {(reportData.by_category || []).map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                    ))}
                                                </Pie>
                                                <Tooltip 
                                                    contentStyle={{backgroundColor: '#1a1c2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '12px'}}
                                                />
                                                <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{fontSize: '11px', color: '#9ca3af'}} />
                                            </RechartsPieChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* --- MATERIAL FLOW TAB --- */}
                        {activeTab === 'flow' && (
                            <div className="space-y-6">
                                <div className="flex justify-between items-center">
                                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                        <div className="w-1.5 h-6 bg-orange-500 rounded-full"></div> Material Movement Log
                                    </h3>
                                    <button onClick={() => handleExport(flowData, 'Material_Flow')} className="px-4 py-2 bg-orange-500/10 text-orange-400 rounded-xl text-[10px] font-black uppercase border border-orange-500/20 hover:bg-orange-500 hover:text-white transition-all">
                                        Export CSV
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                                    <div className="bg-orange-500/5 p-5 rounded-2xl border border-orange-500/10">
                                        <p className="text-[10px] font-black uppercase text-orange-500/60">Stock In</p>
                                        <h4 className="text-2xl font-black text-orange-400">{flowData.filter(f => f.Transaction_Type === 'IN').length} <span className="text-xs">Events</span></h4>
                                    </div>
                                    <div className="bg-blue-500/5 p-5 rounded-2xl border border-blue-500/10">
                                        <p className="text-[10px] font-black uppercase text-blue-500/60">Stock Out</p>
                                        <h4 className="text-2xl font-black text-blue-400">{flowData.filter(f => f.Transaction_Type === 'OUT').length} <span className="text-xs">Events</span></h4>
                                    </div>
                                </div>
                                <div className="overflow-x-auto rounded-2xl border border-white/5">
                                    <table className="w-full text-left">
                                        <thead className="bg-white/5">
                                            <tr className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                                                <th className="p-5">Date</th>
                                                <th className="p-5">Material</th>
                                                <th className="p-5 text-center">Type</th>
                                                <th className="p-5 text-right">Quantity</th>
                                                <th className="p-5">Reference</th>
                                                <th className="p-5">Note</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5 bg-black/20 text-xs">
                                            {flowData.map((f, i) => (
                                                <tr key={i} className="hover:bg-white/[0.03]">
                                                    <td className="p-5 text-gray-400">{new Date(f.Date).toLocaleString()}</td>
                                                    <td className="p-5 font-bold text-white">{f.Material}</td>
                                                    <td className="p-5 text-center">
                                                        <span className={`px-2 py-1 rounded text-[9px] font-black ${f.Transaction_Type === 'IN' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                                                            {f.Transaction_Type}
                                                        </span>
                                                    </td>
                                                    <td className={`p-5 text-right font-bold ${f.Transaction_Type === 'IN' ? 'text-emerald-400' : 'text-red-400'}`}>
                                                        {f.Transaction_Type === 'IN' ? '+' : '-'}{f.Qty}
                                                    </td>
                                                    <td className="p-5 font-mono text-gray-500">{f.Reference}</td>
                                                    <td className="p-5 text-gray-500 italic">{f.Note}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* --- PURCHASES TAB --- */}
                        {activeTab === 'costs' && (
                             <div className="space-y-6">
                                <div className="flex justify-between items-center">
                                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                        <div className="w-1.5 h-6 bg-purple-500 rounded-full"></div> Purchase History
                                    </h3>
                                    <button onClick={() => handleExport(reportData.detailed_costs, 'Cost_Report')} className="px-4 py-2 bg-purple-500/10 text-purple-400 rounded-xl text-[10px] font-black border border-purple-500/20">CSV</button>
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
                                        <tbody className="divide-y divide-white/5 bg-black/20 text-xs">
                                            {reportData.detailed_costs?.map((c, i) => (
                                                <tr key={i} className="hover:bg-white/[0.03]">
                                                    <td className="p-5 font-mono text-gray-500">{c.BRN_No}</td>
                                                    <td className="p-5 text-gray-400">{new Date(c.Added_Date).toLocaleDateString()}</td>
                                                    <td className="p-5 font-bold text-gray-200">{c.Material_Name}</td>
                                                    <td className="p-5 text-right text-gray-300">{c.Qty} {c.UOM}</td>
                                                    <td className="p-5 text-right font-mono text-gray-500">Rs. {parseFloat(c.Unit_Price).toLocaleString()}</td>
                                                    <td className="p-5 text-right font-black text-emerald-400 font-mono">Rs. {parseFloat(c.Total_Cost).toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                             </div>
                        )}

                        {/* --- STOCKS TAB --- */}
                        {activeTab === 'inventory' && (
                             <div className="space-y-6">
                                <div className="flex justify-between items-center">
                                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                        <div className="w-1.5 h-6 bg-emerald-500 rounded-full"></div> Stock & Expiry Status
                                    </h3>
                                    <button onClick={() => handleExport(stockData, 'Stock_Report')} className="px-4 py-2 bg-emerald-500/10 text-emerald-400 rounded-xl text-[10px] font-black border border-emerald-500/20">CSV</button>
                                </div>
                                <div className="overflow-x-auto rounded-2xl border border-white/5">
                                    <table className="w-full text-left min-w-[800px]">
                                        <thead className="bg-white/5">
                                            <tr className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                                                <th className="p-5">Batch No</th>
                                                <th className="p-5">Added Date</th>
                                                <th className="p-5">Material</th>
                                                <th className="p-5">Expiry Date</th>
                                                <th className="p-5 text-right">Qty</th>
                                                <th className="p-5 text-right text-blue-400">Total Value</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5 bg-black/20 text-xs text-gray-300">
                                            {stockData.map((s, i) => (
                                                <tr key={i} className="hover:bg-white/[0.03]">
                                                    <td className="p-5 font-mono text-gray-500">{s.Batch_No}</td>
                                                    <td className="p-5 text-gray-500">{new Date(s.Added_Date).toLocaleDateString()}</td>
                                                    <td className="p-5 font-bold">{s.Material_Name}</td>
                                                    <td className="p-5 text-orange-400/80 font-bold">{s.Expire_Date || 'N/A'}</td>
                                                    <td className="p-5 text-right font-bold">{s.Qty} {s.UOM}</td>
                                                    <td className="p-5 text-right font-black text-blue-400">Rs. {parseFloat(s.Total_Cost).toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                             </div>
                        )}

                        {/* --- DISTRIBUTION TAB --- */}
                        {activeTab === 'dist' && (
                            <div className="space-y-6">
                                <div className="flex justify-between items-center">
                                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                        <div className="w-1.5 h-6 bg-indigo-500 rounded-full"></div> Distribution Report
                                    </h3>
                                    <button onClick={() => handleExport(packingData, 'Distribution_Report')} className="px-4 py-2 bg-indigo-500/10 text-indigo-400 rounded-xl text-[10px] font-black border border-indigo-500/20">CSV</button>
                                </div>
                                <div className="overflow-x-auto rounded-2xl border border-white/5">
                                    <table className="w-full text-left min-w-[900px]">
                                        <thead className="bg-white/5 text-[10px] uppercase font-black text-gray-500 tracking-widest">
                                            <tr>
                                                <th className="p-5">Date</th>
                                                <th className="p-5">Product</th>
                                                <th className="p-5">Batch Ref</th>
                                                <th className="p-5 text-right">Qty</th>
                                                <th className="p-5">Customer</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5 bg-black/20 text-xs">
                                            {packingData.map((f, i) => (
                                                <tr key={i} className="hover:bg-white/[0.03]">
                                                    <td className="p-5 text-gray-400">{new Date(f.Date).toLocaleDateString()}</td>
                                                    <td className="p-5 font-bold text-gray-200">{f.Product}</td>
                                                    <td className="p-5 font-mono text-gray-500">{f.Batch_Ref}</td>
                                                    <td className="p-5 text-right font-black text-indigo-400">{f.Qty}</td>
                                                    <td className="p-5">
                                                        <span className="bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full text-[10px] border border-emerald-500/10">
                                                            {f.Customer_Name || 'In Stock'}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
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