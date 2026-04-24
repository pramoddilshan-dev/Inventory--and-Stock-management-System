import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../api/axios';
import * as XLSX from 'xlsx'; // Requirement: npm install xlsx
import { 
    LayoutDashboard, Package, Users, AlertTriangle, 
    TrendingUp, Activity, CheckCircle2, ArrowRightCircle, Plus, Clipboard, Download
} from 'lucide-react';

const Dashboard = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState({
        total_materials: 0,
        total_suppliers: 0,
        low_stock_items: [],
        recent_activities: []
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const res = await axios.get('/dashboard-stats');
                setStats(res.data);
            } catch (err) {
                console.error("Error fetching dashboard data:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchDashboardData();
    }, []);

    /**
     * Generates and downloads an Excel report of low stock items
     */
    const downloadExcelReport = () => {
        if (!stats.low_stock_items || stats.low_stock_items.length === 0) {
            alert("No critical stock data available to export.");
            return;
        }

        const worksheet = XLSX.utils.json_to_sheet(stats.low_stock_items);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Critical Inventory");
        
        // Export the file
        XLSX.writeFile(workbook, `Inventory_Report_${new Date().toLocaleDateString()}.xlsx`);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen lg:h-full">
                <div className="relative">
                    <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[8px] font-black text-blue-400 uppercase tracking-tighter">Sync</div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6 md:space-y-10 pb-24 md:pb-10 px-2 md:px-0 max-w-[1600px] mx-auto animate-in fade-in duration-700">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 bg-white/5 p-6 md:p-10 rounded-[2.5rem] border border-white/10 backdrop-blur-xl relative overflow-hidden group">
                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-blue-500/20 rounded-xl text-blue-400 border border-blue-500/20">
                            <LayoutDashboard size={20} />
                        </div>
                        <span className="text-[10px] font-black text-blue-500 uppercase tracking-[0.3em]">Control Center</span>
                    </div>
                    <h1 className="text-3xl md:text-5xl font-black text-gray-100 tracking-tighter">
                        System Overview
                    </h1>
                    <p className="text-gray-500 mt-3 text-sm md:text-base font-medium max-w-md">
                        Real-time inventory intelligence and operational metrics for your enterprise.
                    </p>
                </div>
                <div className="absolute -right-20 -top-20 w-64 h-64 bg-blue-600/10 rounded-full blur-[80px] group-hover:bg-blue-600/20 transition-all duration-1000"></div>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                <StatCard 
                    title="Total Materials" 
                    value={stats.total_materials} 
                    icon={<Package />} 
                    color="text-blue-400"
                    bg="bg-blue-400/10"
                    trend="+12% this month"
                />
                <StatCard 
                    title="Active Suppliers" 
                    value={stats.total_suppliers} 
                    icon={<Users />} 
                    color="text-purple-400"
                    bg="bg-purple-400/10"
                    trend="Verified Partners"
                />
                <StatCard 
                    title="Low Stock Alerts" 
                    value={stats.low_stock_items?.length || 0} 
                    icon={<AlertTriangle />} 
                    color="text-orange-400"
                    bg="bg-orange-400/10"
                    trend="Priority Action"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
                {/* Critical Alerts Table */}
                <div className="lg:col-span-2 bg-white/5 backdrop-blur-md border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col">
                    <div className="p-6 md:p-8 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-red-500/20 rounded-2xl text-red-400 shadow-inner">
                                <Activity size={24} />
                            </div>
                            <div>
                                <h2 className="text-xl font-black text-gray-100 tracking-tight">Critical Alerts</h2>
                                <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">Inventory depletion tracking</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 bg-black/40 px-4 py-2 rounded-2xl border border-white/5">
                            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                            <span className="text-[10px] text-red-400 uppercase font-black tracking-widest">Live Monitoring</span>
                        </div>
                    </div>
                    
                    <div className="overflow-x-auto">
                        <table className="w-full text-left min-w-[500px]">
                            <thead className="bg-black/20 text-gray-500 uppercase text-[9px] font-black tracking-[0.2em]">
                                <tr>
                                    <th className="p-6">Material Specification</th>
                                    <th className="p-6">Threshold Status</th>
                                    <th className="p-6 text-right">Available Unit</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {stats.low_stock_items && stats.low_stock_items.length > 0 ? (
                                    stats.low_stock_items.map((item, i) => (
                                        <tr key={i} className="group hover:bg-white/5 transition-all">
                                            <td className="p-6">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-2 h-2 rounded-full bg-red-500/40"></div>
                                                    <span className="font-bold text-gray-200 group-hover:text-blue-400 transition-colors">{item.item_name}</span>
                                                </div>
                                            </td>
                                            <td className="p-6">
                                                <div className="flex items-center gap-2">
                                                    <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden max-w-[100px]">
                                                        <div className="h-full bg-red-500 w-1/3"></div>
                                                    </div>
                                                    <span className="text-[10px] font-bold text-red-500 uppercase">Critical</span>
                                                </div>
                                            </td>
                                            <td className="p-6 text-right">
                                                <span className="font-mono font-black text-white bg-red-500/10 px-3 py-1 rounded-lg border border-red-500/20">{item.quantity} {item.unit}</span>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="3" className="p-20 text-center">
                                            <div className="flex flex-col items-center gap-4 opacity-30">
                                                <CheckCircle2 size={64} className="text-green-500" />
                                                <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">All stock levels are optimal</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Side Actions Column */}
                <div className="space-y-6">
                    {/* Instant Report / Excel Export */}
                    <div 
                        onClick={downloadExcelReport}
                        className="bg-gradient-to-br from-blue-600 to-blue-800 p-8 rounded-[2.5rem] shadow-xl shadow-blue-900/20 relative overflow-hidden group active:scale-[0.98] transition-transform cursor-pointer"
                    >
                        <div className="relative z-10 text-white">
                            <h3 className="text-2xl font-black tracking-tighter mb-2">Instant Report</h3>
                            <p className="text-blue-100 text-xs font-medium mb-6 opacity-80">Export comprehensive inventory analytics to Excel.</p>
                            <div className="flex items-center gap-2 font-black text-[10px] uppercase tracking-widest bg-white/20 w-fit px-4 py-2 rounded-xl backdrop-blur-md group-hover:bg-white/30 transition-colors">
                                Download Excel <Download size={14} />
                            </div>
                        </div>
                        <Clipboard className="absolute -right-4 -bottom-4 text-white/10 w-32 h-32 rotate-12 group-hover:rotate-0 transition-transform duration-500" />
                    </div>

                    {/* Quick Operations with Navigation */}
                    <div className="bg-white/5 backdrop-blur-md border border-white/10 p-6 md:p-8 rounded-[2.5rem] shadow-xl">
                        <div className="flex items-center gap-3 mb-8">
                            <div className="p-2 bg-green-500/20 rounded-xl text-green-400">
                                <Plus size={20} />
                            </div>
                            <h2 className="text-xl font-black text-gray-100 tracking-tight">Quick Operations</h2>
                        </div>
                        <div className="grid grid-cols-1 gap-3">
                            <QuickActionBtn 
                                onClick={() => navigate('/brn')}
                                label="New BRN" sub="Billing & Receiving" color="border-blue-500/20 hover:bg-blue-500/10 text-blue-400" 
                            />
                            <QuickActionBtn 
                                onClick={() => navigate('/kitchen')}
                                label="Issue Stock" sub="Transfer to Kitchen" color="border-red-500/20 hover:bg-red-500/10 text-red-400" 
                            />
                            <QuickActionBtn 
                                onClick={() => navigate('/suppliers')}
                                label="Add Supplier" sub="Partner Registration" color="border-purple-500/20 hover:bg-purple-500/10 text-purple-400" 
                            />
                            <QuickActionBtn 
                                onClick={() => navigate('/reports')}
                                label="View Reports" sub="Financial Insights" color="border-green-500/20 hover:bg-green-500/10 text-green-400" 
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Reusable Stat Card Component
const StatCard = ({ title, value, icon, color, bg, trend }) => (
    <div className="bg-white/5 backdrop-blur-md border border-white/10 p-6 md:p-8 rounded-[2.5rem] flex flex-col group hover:border-white/20 transition-all shadow-xl hover:-translate-y-1 duration-300">
        <div className="flex justify-between items-start mb-6">
            <div className={`p-4 rounded-2xl ${bg} ${color} group-hover:scale-110 transition-transform duration-500 border border-white/5 shadow-inner`}>
                {React.cloneElement(icon, { size: 28 })}
            </div>
            <div className="text-right">
                <span className="text-[10px] font-black text-gray-600 uppercase tracking-widest group-hover:text-gray-400 transition-colors">Stats</span>
            </div>
        </div>
        <div>
            <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-1">{title}</p>
            <div className="flex items-baseline gap-2">
                <p className="text-4xl md:text-5xl font-black text-white tracking-tighter">{value}</p>
            </div>
            <p className={`text-[10px] font-medium mt-4 ${color} opacity-70 group-hover:opacity-100 transition-opacity flex items-center gap-1`}>
                <TrendingUp size={12} /> {trend}
            </p>
        </div>
    </div>
);

// Reusable Quick Action Button Component
const QuickActionBtn = ({ label, sub, color, onClick }) => (
    <button 
        onClick={onClick}
        className={`flex items-center justify-between p-4 rounded-2xl border ${color} transition-all active:scale-95 group text-left shadow-sm w-full`}
    >
        <div>
            <p className="text-sm font-black uppercase tracking-tighter">{label}</p>
            <p className="text-[9px] font-medium opacity-50 uppercase tracking-widest">{sub}</p>
        </div>
        <ArrowRightCircle size={18} className="opacity-0 group-hover:opacity-100 -translate-x-4 group-hover:translate-x-0 transition-all" />
    </button>
);

export default Dashboard;