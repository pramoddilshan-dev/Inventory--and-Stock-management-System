import React, { useState, useEffect } from 'react';
import axios from 'axios';
import * as XLSX from 'xlsx'; // Excel library eka
import { 
    FiTrendingUp, FiBox, FiActivity, FiPackage, 
    FiFilter, FiPrinter, FiDownload, FiCalendar 
} from 'react-icons/fi';

const Reports = () => {
    const [activeTab, setActiveTab] = useState('costs'); 
    const [reportData, setReportData] = useState([]);
    const [loading, setLoading] = useState(false);
    
    const today = new Date().toISOString().split('T')[0];
    const [filters, setFilters] = useState({
        start_date: today,
        end_date: today
    });

    const fetchReportData = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token'); 
            const endpoint = activeTab === 'packing' ? 'packing-report' : activeTab;
            
            // FIXED: Path eka '/api/reports/...' widiyata wenas kala
            const response = await axios.get(`/api/reports/${endpoint}`, { 
                params: {
                    start_date: filters.start_date,
                    end_date: filters.end_date
                },
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            // Mchan ena data array ekakda kiyala check karanawa crash wena eka nawaththanna
            if (response.data && Array.isArray(response.data)) {
                setReportData(response.data);
            } else {
                setReportData([]);
            }
        } catch (error) {
            console.error("Mchan meka thama error eka:", error.response);
            setReportData([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReportData();
    }, [activeTab]);

    const handleFilterChange = (e) => {
        setFilters({ ...filters, [e.target.name]: e.target.value });
    };

    const downloadExcel = () => {
        if (!Array.isArray(reportData) || reportData.length === 0) return alert("Download karanna data nane mchan!");
        
        const worksheet = XLSX.utils.json_to_sheet(reportData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
        
        const fileName = `Report_${activeTab}_${filters.start_date}_to_${filters.end_date}.xlsx`;
        XLSX.writeFile(workbook, fileName);
    };

    const renderTable = () => {
        if (loading) return (
            <div className="flex flex-col items-center justify-center p-20 space-y-4">
                <div className="w-12 h-12 border-4 border-slate-300 border-t-blue-600 rounded-full animate-spin"></div>
                <p className="text-slate-400 font-medium animate-pulse uppercase tracking-widest text-xs">Fetching Data...</p>
            </div>
        );
        
        if (!Array.isArray(reportData) || reportData.length === 0) {
            return (
                <div className="p-20 text-center bg-slate-800/20 rounded-3xl border-2 border-dashed border-slate-700">
                    <div className="bg-slate-700/50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                        <FiBox className="text-slate-500 text-2xl" />
                    </div>
                    <p className="text-slate-400 font-medium italic">No data available for the selected date range.</p>
                </div>
            );
        }

        return (
            <div className="overflow-x-auto rounded-xl border border-slate-700/50 shadow-2xl printable-area">
                <table className="min-w-full bg-slate-800/40 backdrop-blur-md">
                    <thead className="bg-slate-900/80 text-slate-300 text-[11px] uppercase tracking-[0.15em] font-bold">
                        <tr>
                            {activeTab === 'costs' && (
                                <>
                                    <th className="py-5 px-6 text-left">Date</th>
                                    <th className="py-5 px-6 text-left">Supplier</th>
                                    <th className="py-5 px-6 text-left">Material</th>
                                    <th className="py-5 px-6 text-right">Qty</th>
                                    <th className="py-5 px-6 text-right">Total (LKR)</th>
                                </>
                            )}
                            {activeTab === 'stocks' && (
                                <>
                                    <th className="py-5 px-6 text-left">Material Name</th>
                                    <th className="py-5 px-6 text-left">Location</th>
                                    <th className="py-5 px-6 text-right">Available Qty</th>
                                    <th className="py-5 px-6 text-right">Avg Unit Cost</th>
                                </>
                            )}
                            {activeTab === 'traceability' && (
                                <>
                                    <th className="py-5 px-6 text-left">Date</th>
                                    <th className="py-5 px-6 text-left">Material</th>
                                    <th className="py-5 px-6 text-left">Batch No</th>
                                    <th className="py-5 px-6 text-left">Process Activity</th>
                                    <th className="py-5 px-6 text-right">Qty</th>
                                </>
                            )}
                            {activeTab === 'packing' && (
                                <>
                                    <th className="py-5 px-6 text-left">Date</th>
                                    <th className="py-5 px-6 text-left">Product</th>
                                    <th className="py-5 px-6 text-left">Batch Ref</th>
                                    <th className="py-5 px-6 text-left">Pack Size</th>
                                    <th className="py-5 px-6 text-right">Qty Packed</th>
                                </>
                            )}
                        </tr>
                    </thead>
                    <tbody className="text-slate-300 text-sm divide-y divide-slate-700/50">
                        {reportData.map((item, index) => (
                            <tr key={index} className="hover:bg-blue-600/10 transition-all duration-200">
                                {activeTab === 'costs' && (
                                    <>
                                        <td className="py-4 px-6">{item.purchase_date || item.date}</td>
                                        <td className="py-4 px-6 font-semibold text-white">{item.supplier_name || 'N/A'}</td>
                                        <td className="py-4 px-6 text-slate-400">{item.material_name}</td>
                                        <td className="py-4 px-6 text-right">{item.quantity}</td>
                                        <td className="py-4 px-6 text-right font-bold text-blue-400 font-mono">
                                            {parseFloat(item.total_cost || 0).toLocaleString()}
                                        </td>
                                    </>
                                )}
                                {activeTab === 'stocks' && (
                                    <>
                                        <td className="py-4 px-6 font-bold text-white">{item.item_name}</td>
                                        <td className="py-4 px-6 italic text-slate-400">{item.location}</td>
                                        <td className="py-4 px-6 text-right font-semibold text-emerald-400 font-mono">{item.total_qty}</td>
                                        <td className="py-4 px-6 text-right text-slate-400 font-mono">{parseFloat(item.avg_unit_cost || 0).toFixed(2)}</td>
                                    </>
                                )}
                                {activeTab === 'traceability' && (
                                    <>
                                        <td className="py-4 px-6 text-slate-400">{item.date}</td>
                                        <td className="py-4 px-6 font-semibold text-white">{item.material_name}</td>
                                        <td className="py-4 px-6"><span className="bg-slate-700 text-blue-300 text-[10px] px-2 py-1 rounded font-mono">{item.batch_number}</span></td>
                                        <td className="py-4 px-6"><span className="text-[10px] font-bold text-orange-500 uppercase px-2 py-1 bg-orange-500/10 rounded">{item.activity}</span></td>
                                        <td className="py-4 px-6 text-right font-bold text-white">{item.quantity}</td>
                                    </>
                                )}
                                {activeTab === 'packing' && (
                                    <>
                                        <td className="py-4 px-6">{item.date}</td>
                                        <td className="py-4 px-6 font-semibold text-white">{item.product_name}</td>
                                        <td className="py-4 px-6 font-mono text-blue-400">{item.batch_reference}</td>
                                        <td className="py-4 px-6 italic text-slate-400">{item.pack_size}</td>
                                        <td className="py-4 px-6 text-right font-black text-white">{item.quantity_packed}</td>
                                    </>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
                <style>{`
                    @media print {
                        body * { visibility: hidden; background: white !important; color: black !important; }
                        .printable-area, .printable-area * { visibility: visible; }
                        .printable-area { position: absolute; left: 0; top: 0; width: 100%; }
                        table { border: 1px solid #ddd; width: 100%; border-collapse: collapse; }
                        th, td { border: 1px solid #ddd; padding: 8px; color: black !important; }
                        .no-print { display: none !important; }
                    }
                `}</style>
            </div>
        );
    };

    return (
        <div className="p-8 bg-slate-900 min-h-screen text-slate-200">
            <div className="max-w-7xl mx-auto space-y-8">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-4xl font-bold tracking-tight text-white font-sans">
                            Management <span className="text-blue-500 font-light">Reports</span>
                        </h1>
                        <p className="text-slate-500 text-[11px] mt-1 uppercase tracking-[0.3em] font-bold flex items-center gap-2">
                            <FiActivity className="text-blue-500" /> Analytics & Batch Traceability
                        </p>
                    </div>
                    <div className="flex gap-3 no-print">
                        <button onClick={() => window.print()} className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-bold py-3 px-6 rounded-xl transition-all text-xs border border-slate-700 shadow-xl">
                            <FiPrinter /> PRINT PDF
                        </button>
                        <button onClick={downloadExcel} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl transition-all text-xs shadow-lg shadow-blue-900/20">
                            <FiDownload /> EXPORT EXCEL
                        </button>
                    </div>
                </div>

                <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-[2rem] overflow-hidden shadow-2xl">
                    <div className="p-8 grid grid-cols-1 md:grid-cols-4 gap-6 items-end bg-slate-800/30 no-print">
                        <div className="space-y-2">
                            <label className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                                <FiCalendar className="text-blue-500" /> Start Date
                            </label>
                            <input type="date" name="start_date" value={filters.start_date} onChange={handleFilterChange} 
                                className="w-full bg-slate-900 border-slate-700 border rounded-2xl p-3.5 text-sm text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all shadow-inner" />
                        </div>
                        <div className="space-y-2">
                            <label className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                                <FiCalendar className="text-blue-500" /> End Date
                            </label>
                            <input type="date" name="end_date" value={filters.end_date} onChange={handleFilterChange} 
                                className="w-full bg-slate-900 border-slate-700 border rounded-2xl p-3.5 text-sm text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all shadow-inner" />
                        </div>
                        <div className="md:col-span-2">
                            <button onClick={fetchReportData} className="w-full md:w-auto float-right bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-black py-4 px-16 rounded-2xl shadow-xl shadow-blue-900/40 transition-all active:scale-95 text-xs tracking-widest flex items-center justify-center gap-2">
                                <FiFilter /> RUN ANALYTICS
                            </button>
                        </div>
                    </div>

                    <div className="flex bg-slate-900/50 px-8 border-y border-slate-700/50 overflow-x-auto no-scrollbar no-print">
                        {[
                            { id: 'costs', label: 'Costing', icon: <FiTrendingUp /> },
                            { id: 'stocks', label: 'Inventory', icon: <FiBox /> },
                            { id: 'traceability', label: 'Flow', icon: <FiActivity /> },
                            { id: 'packing', label: 'Packing', icon: <FiPackage /> }
                        ].map(tab => (
                            <button 
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 py-6 px-10 text-[10px] font-black tracking-widest transition-all border-b-2 whitespace-nowrap ${
                                    activeTab === tab.id 
                                    ? 'border-blue-500 text-blue-500 bg-blue-500/5' 
                                    : 'border-transparent text-slate-500 hover:text-slate-300'
                                }`}
                            >
                                <span className="text-lg">{tab.icon}</span>
                                {tab.label.toUpperCase()}
                            </button>
                        ))}
                    </div>

                    <div className="p-8 min-h-[500px]">
                        {renderTable()}
                    </div>
                </div>

                <div className="text-center pb-10 no-print">
                    <p className="text-slate-600 text-[10px] font-medium tracking-[0.2em] uppercase">
                        Real-time data synchronization with Enterprise Resource Planning (ERP) System
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Reports;