import React, { useState, useEffect } from 'react';
import axios from '../../api/axios';
import { Database, Search, AlertCircle, TrendingUp, Filter, Package, ShieldAlert, DollarSign, Hash, ChevronDown, ChevronUp } from 'lucide-react';

const StockList = () => {
    const [stocks, setStocks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [locationFilter, setLocationFilter] = useState('All');
    // Mobile view eke accordion logic ekata
    const [expandedId, setExpandedId] = useState(null);

    useEffect(() => {
        fetchStocks();
    }, []);

    const fetchStocks = async () => {
        try {
            const res = await axios.get('/stocks');
            setStocks(res.data);
        } catch (err) {
            console.error('Error loading inventory:', err);
        } finally {
            setLoading(false);
        }
    };

    const toggleExpand = (id) => {
        setExpandedId(expandedId === id ? null : id);
    };

    const filteredStocks = stocks.filter(s => {
        const matchesSearch = s.raw_material.item_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            s.batch_number.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesLocation = locationFilter === 'All' || s.location === locationFilter;
        return matchesSearch && matchesLocation;
    });

    const getExpiryStatus = (date) => {
        if (!date) return { label: 'No Expiry', class: 'text-gray-500 bg-gray-500/5 border-gray-500/10' };
        const today = new Date();
        const expiry = new Date(date);
        const diffDays = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));

        if (diffDays < 0) return { label: 'Expired', class: 'text-red-500 bg-red-500/10 border-red-500/20' };
        if (diffDays <= 14) return { label: `${diffDays} Days Left`, class: 'text-orange-400 bg-orange-400/10 border-orange-400/20' };
        return { label: date, class: 'text-green-400 bg-green-500/10 border-green-500/20' };
    };

    const totalValue = filteredStocks.reduce((acc, s) => acc + (parseFloat(s.quantity) * parseFloat(s.unit_cost)), 0);
    const lowStockCount = filteredStocks.filter(s => parseFloat(s.quantity) < 10).length;

    return (
        <div className="space-y-6 animate-in fade-in duration-500 pb-10 px-4 md:px-0">
            {/* Summary Dashboard Area - Responsive Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-white/5 border border-white/10 p-5 rounded-2xl flex items-center gap-4 shadow-lg backdrop-blur-md">
                    <div className="p-3 bg-blue-500/20 rounded-xl text-blue-400"><Package size={24} /></div>
                    <div>
                        <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Total Batches</p>
                        <h4 className="text-xl font-bold text-gray-100">{filteredStocks.length}</h4>
                    </div>
                </div>
                <div className="bg-white/5 border border-white/10 p-5 rounded-2xl flex items-center gap-4 shadow-lg backdrop-blur-md">
                    <div className="p-3 bg-green-500/20 rounded-xl text-green-400"><DollarSign size={24} /></div>
                    <div>
                        <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Inventory Value</p>
                        <h4 className="text-xl font-bold text-gray-100">Rs. {totalValue.toLocaleString(undefined, {minimumFractionDigits: 2})}</h4>
                    </div>
                </div>
                <div className="bg-white/5 border border-white/10 p-5 rounded-2xl flex items-center gap-4 shadow-lg backdrop-blur-md sm:col-span-2 lg:col-span-1">
                    <div className="p-3 bg-orange-500/20 rounded-xl text-orange-400"><ShieldAlert size={24} /></div>
                    <div>
                        <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Low Stock Alerts</p>
                        <h4 className="text-xl font-bold text-gray-100">{lowStockCount} Items</h4>
                    </div>
                </div>
            </div>

            {/* Header & Advanced Filtering */}
            <div className="bg-white/5 p-6 rounded-3xl border border-white/10 flex flex-col lg:flex-row justify-between items-center gap-4 shadow-xl">
                <div className="flex items-center gap-3 text-purple-400 self-start lg:self-center">
                    <div className="p-2 bg-purple-500/10 rounded-lg"><Database size={24} /></div>
                    <div>
                        <h2 className="text-xl font-bold text-gray-100 tracking-tight">Stock Inventory</h2>
                        <p className="text-[10px] text-gray-500 uppercase tracking-widest">Global Batch Management</p>
                    </div>
                </div>
                
                <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
                    <div className="relative w-full sm:flex-1 md:w-80">
                        <Search className="absolute left-3 top-2.5 text-gray-500" size={16} />
                        <input 
                            type="text" 
                            placeholder="Search materials..." 
                            className="w-full bg-black/40 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:border-purple-500 outline-none transition-all text-white placeholder:text-gray-600"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="relative w-full sm:w-auto">
                        <Filter className="absolute left-3 top-2.5 text-gray-500" size={16} />
                        <select 
                            className="w-full bg-black/40 border border-white/10 rounded-xl py-2.5 pl-10 pr-10 text-sm focus:border-purple-500 outline-none appearance-none text-white cursor-pointer min-w-[180px]"
                            value={locationFilter}
                            onChange={(e) => setLocationFilter(e.target.value)}
                        >
                            <option value="All">All Locations</option>
                            <option value="Raw">Raw Store</option>
                            <option value="Intermediate">Intermediate</option>
                            <option value="Kitchen">Kitchen Store</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Table Section - Desktop & Card Section - Mobile */}
            <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
                {/* Desktop Table View (Visible on md and up) */}
                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-white/10 text-gray-400 text-[10px] uppercase tracking-[0.15em]">
                            <tr>
                                <th className="p-5 font-bold">Material Description</th>
                                <th className="p-5 font-bold">Batch Reference</th>
                                <th className="p-5 font-bold text-center">Location</th>
                                <th className="p-5 font-bold text-right">Unit Value</th>
                                <th className="p-5 font-bold text-right">Stock Level</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-sm">
                            {loading ? (
                                <tr><td colSpan="5" className="p-20 text-center text-gray-500 font-medium">Loading inventory data...</td></tr>
                            ) : filteredStocks.length === 0 ? (
                                <tr><td colSpan="5" className="p-20 text-center text-gray-500 font-medium">No matching stock records found.</td></tr>
                            ) : (
                                filteredStocks.map(stock => {
                                    const expiry = getExpiryStatus(stock.expiry_date);
                                    return (
                                        <tr key={stock.id} className="hover:bg-white/5 transition-all group border-l-2 border-transparent hover:border-purple-500">
                                            <td className="p-5">
                                                <div className="font-bold text-gray-200 group-hover:text-purple-400 transition-colors">
                                                    {stock.raw_material.item_name}
                                                </div>
                                                <div className="text-[10px] text-gray-500 font-mono flex items-center gap-2 mt-1">
                                                    <span className="bg-white/5 px-1.5 py-0.5 rounded border border-white/10 tracking-wider">
                                                        {stock.raw_material.item_code}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="p-5">
                                                <div className="flex flex-col gap-2">
                                                    <div className="flex items-center gap-2">
                                                        <Hash size={12} className="text-gray-600" />
                                                        <span className="font-mono text-[11px] text-blue-300 font-medium">
                                                            {stock.batch_number}
                                                        </span>
                                                    </div>
                                                    <div className={`flex items-center gap-1.5 text-[9px] font-bold px-2 py-0.5 rounded-full border w-fit uppercase tracking-tighter ${expiry.class}`}>
                                                        <AlertCircle size={10} />
                                                        {expiry.label}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-5 text-center">
                                                <span className="text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-sm">
                                                    {stock.location}
                                                </span>
                                            </td>
                                            <td className="p-5 text-right">
                                                <div className="text-green-400 font-mono font-medium">
                                                    Rs. {parseFloat(stock.unit_cost || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}
                                                </div>
                                                <div className="text-[9px] text-gray-500 uppercase mt-0.5">per {stock.raw_material.unit_of_measure}</div>
                                            </td>
                                            <td className="p-5 text-right">
                                                <div className={`text-lg font-bold ${parseFloat(stock.quantity) < 10 ? 'text-orange-400' : 'text-white'}`}>
                                                    {parseFloat(stock.quantity).toFixed(3)}
                                                </div>
                                                <div className="text-[10px] text-gray-500 font-normal uppercase tracking-tighter">
                                                    {stock.raw_material.unit_of_measure} Available
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Mobile Card View (Visible below md) */}
                <div className="md:hidden divide-y divide-white/5">
                    {loading ? (
                        <div className="p-10 text-center text-gray-500">Loading...</div>
                    ) : filteredStocks.length === 0 ? (
                        <div className="p-10 text-center text-gray-500">No records found.</div>
                    ) : (
                        filteredStocks.map(stock => {
                            const expiry = getExpiryStatus(stock.expiry_date);
                            const isExpanded = expandedId === stock.id;
                            return (
                                <div key={stock.id} className="flex flex-col border-l-4 border-transparent active:border-purple-500 transition-all">
                                    {/* Card Header (Visible) */}
                                    <div 
                                        className="p-4 flex justify-between items-center cursor-pointer bg-white/[0.02]"
                                        onClick={() => toggleExpand(stock.id)}
                                    >
                                        <div className="flex-1">
                                            <h3 className="font-bold text-gray-200">{stock.raw_material.item_name}</h3>
                                            <p className="text-[10px] text-gray-500 font-mono">{stock.raw_material.item_code}</p>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="text-right">
                                                <p className={`text-sm font-bold ${parseFloat(stock.quantity) < 10 ? 'text-orange-400' : 'text-white'}`}>
                                                    {parseFloat(stock.quantity).toFixed(2)} {stock.raw_material.unit_of_measure}
                                                </p>
                                                <p className="text-[9px] text-gray-500 uppercase">Available</p>
                                            </div>
                                            {isExpanded ? <ChevronUp size={18} className="text-purple-500" /> : <ChevronDown size={18} className="text-gray-600" />}
                                        </div>
                                    </div>

                                    {/* Card Content (Dropdown logic) */}
                                    {isExpanded && (
                                        <div className="p-4 bg-black/20 border-t border-white/5 space-y-4 animate-in slide-in-from-top-2 duration-200">
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest mb-1">Batch Number</p>
                                                    <div className="flex items-center gap-2 text-blue-300 font-mono text-xs">
                                                        <Hash size={12} /> {stock.batch_number}
                                                    </div>
                                                </div>
                                                <div>
                                                    <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest mb-1">Location</p>
                                                    <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase">
                                                        {stock.location}
                                                    </span>
                                                </div>
                                                <div>
                                                    <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest mb-1">Unit Cost</p>
                                                    <p className="text-green-400 font-mono text-xs font-bold">Rs. {parseFloat(stock.unit_cost).toFixed(2)}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest mb-1">Expiry Status</p>
                                                    <div className={`flex items-center gap-1.5 text-[9px] font-bold px-2 py-0.5 rounded-full border w-fit uppercase ${expiry.class}`}>
                                                        <AlertCircle size={10} /> {expiry.label}
                                                    </div>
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

export default StockList;