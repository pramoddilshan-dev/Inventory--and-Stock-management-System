import React, { useState, useEffect, useCallback } from 'react';
import axios from '../../api/axios';
import { Search, Save, RotateCcw, Edit3, UserPlus, Loader2, Trash2, ChevronDown, ChevronUp, Users, AlertCircle, MapPin, Phone, Mail } from 'lucide-react';
import toast from 'react-hot-toast';

const CustomerForm = () => {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [editId, setEditId] = useState(null);
    const [showList, setShowList] = useState(true);
    const [formData, setFormData] = useState({
        name: '', 
        address: '', 
        phone: '', 
        email: '',
        status: 'Active'
    });

    const fetchCustomers = useCallback(async (search = '') => {
        try {
            const res = await axios.get(`/customers?search=${search}`);
            setCustomers(res.data);
        } catch (err) {
            console.error('Error fetching customers:', err);
        }
    }, []);

    useEffect(() => { 
        fetchCustomers(); 
        if (window.innerWidth < 768) setShowList(false);
    }, [fetchCustomers]);

    const handleEdit = (customer) => {
        setEditId(customer.id);
        setFormData({
            name: customer.name,
            address: customer.address || '',
            phone: customer.phone || '',
            email: customer.email || '',
            status: customer.status === 'Active' || customer.status === 1 ? 'Active' : 'Inactive'
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Custom Toast Confirmation Logic (Matching Supplier Design)
    const confirmDelete = (id, name) => {
        toast((t) => (
            <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2 text-slate-200 font-medium">
                    <AlertCircle size={18} className="text-red-400" />
                    <span>Delete customer <b>{name}</b>?</span>
                </div>
                <div className="flex gap-2 justify-end">
                    <button
                        onClick={() => toast.dismiss(t.id)}
                        className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors text-white"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={() => {
                            toast.dismiss(t.id);
                            handleDelete(id);
                        }}
                        className="px-3 py-1.5 text-xs bg-red-600 hover:bg-red-500 rounded-lg transition-colors font-bold text-white"
                    >
                        Delete
                    </button>
                </div>
            </div>
        ), {
            duration: 5000,
            position: 'top-center',
            style: { 
                minWidth: '300px',
                background: '#0f172a',
                border: '1px solid rgba(255,255,255,0.1)'
            }
        });
    };

    const handleDelete = async (id) => {
        try {
            await axios.delete(`/customers/${id}`);
            toast.success('Customer Deleted Successfully!');
            fetchCustomers();
        } catch (err) {
            console.error('Error deleting customer:', err);
            toast.error('Failed to delete customer.');
        }
    };

    const handleReset = () => {
        setEditId(null);
        setFormData({ name: '', address: '', phone: '', email: '', status: 'Active' });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.name || !formData.phone) {
            toast.error('Name and Phone Number are required.');
            return;
        }

        setLoading(true);
        try {
            if (editId) {
                await axios.put(`/customers/${editId}`, formData);
                toast.success('Customer Updated Successfully!');
            } else {
                await axios.post('/customers', formData);
                toast.success('Customer Saved Successfully!');
            }
            handleReset();
            fetchCustomers();
        } catch (err) {
            if (err.response && err.response.status === 422) {
                const errors = Object.values(err.response.data.errors).flat().join('\n');
                toast.error(`Validation Error: ${errors}`);
            } else {
                toast.error('Operation failed. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-7xl mx-auto space-y-6 p-3 md:p-6 animate-in fade-in duration-500">
            
            {/* Form Section */}
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-5 md:p-8 rounded-[2rem] shadow-2xl">
                <div className="flex items-center gap-4 mb-8 text-purple-400">
                    <div className="p-3 bg-purple-500/20 rounded-2xl border border-purple-500/20">
                        <UserPlus size={24} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-gray-100 tracking-tight">
                            {editId ? 'Update Profile' : 'Customer Registry'}
                        </h2>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-[0.2em]">Individual Accounts</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="space-y-2">
                        <label className="text-[11px] font-bold text-gray-400 uppercase ml-1 tracking-wider">Full Name *</label>
                        <input type="text" placeholder="Ex: Kamal Perera" className="w-full bg-slate-900/50 border border-white/10 rounded-2xl p-4 focus:border-purple-500/50 focus:ring-4 focus:ring-purple-500/5 outline-none transition-all text-white text-sm placeholder:text-gray-600 shadow-inner" 
                            value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[11px] font-bold text-gray-400 uppercase ml-1 tracking-wider">Phone Number *</label>
                        <div className="relative">
                            <Phone className="absolute left-4 top-4 text-gray-600" size={16} />
                            <input type="text" placeholder="07XXXXXXXX" className="w-full bg-slate-900/50 border border-white/10 rounded-2xl p-4 pl-11 focus:border-purple-500/50 focus:ring-4 focus:ring-purple-500/5 outline-none transition-all text-white text-sm placeholder:text-gray-600 shadow-inner" 
                                value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} required />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label className="text-[11px] font-bold text-gray-400 uppercase ml-1 tracking-wider">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-4 text-gray-600" size={16} />
                            <input type="email" placeholder="example@mail.com" className="w-full bg-slate-900/50 border border-white/10 rounded-2xl p-4 pl-11 focus:border-purple-500/50 focus:ring-4 focus:ring-purple-500/5 outline-none transition-all text-white text-sm placeholder:text-gray-600 shadow-inner" 
                                value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label className="text-[11px] font-bold text-gray-400 uppercase ml-1 tracking-wider">Status</label>
                        <div className="relative">
                            <select className="w-full bg-slate-900/50 border border-white/10 rounded-2xl p-4 focus:border-purple-500/50 outline-none transition-all text-white text-sm appearance-none cursor-pointer shadow-inner" 
                                value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})}>
                                <option value="Active" className="bg-slate-900">Active</option>
                                <option value="Inactive" className="bg-slate-900">Inactive</option>
                            </select>
                            <ChevronDown className="absolute right-4 top-4 text-gray-500 pointer-events-none" size={16} />
                        </div>
                    </div>
                    <div className="md:col-span-2 lg:col-span-4 space-y-2">
                        <label className="text-[11px] font-bold text-gray-400 uppercase ml-1 tracking-wider">Residential Address</label>
                        <div className="relative">
                            <MapPin className="absolute left-4 top-4 text-gray-600" size={16} />
                            <input type="text" placeholder="Street Address, City" className="w-full bg-slate-900/50 border border-white/10 rounded-2xl p-4 pl-11 focus:border-purple-500/50 focus:ring-4 focus:ring-purple-500/5 outline-none transition-all text-white text-sm placeholder:text-gray-600 shadow-inner" 
                                value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
                        </div>
                    </div>

                    <div className="md:col-span-2 lg:col-span-4 flex flex-col sm:flex-row gap-4 mt-4 pt-4 border-t border-white/5">
                        <button type="submit" disabled={loading} className="flex-1 sm:flex-none justify-center flex items-center gap-3 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-800 text-white px-10 py-4 rounded-2xl font-black transition-all shadow-xl shadow-purple-600/20 active:scale-95 uppercase text-xs tracking-widest">
                            {loading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                            {editId ? 'Update Customer' : 'Register Customer'}
                        </button>
                        <button type="button" onClick={handleReset} className="flex-1 sm:flex-none justify-center flex items-center gap-3 bg-white/5 hover:bg-white/10 text-white px-8 py-4 rounded-2xl font-bold transition-all border border-white/10 active:scale-95 uppercase text-xs tracking-widest">
                            <RotateCcw size={18} /> Clear Fields
                        </button>
                    </div>
                </form>
            </div>

            {/* List Section */}
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl text-white transition-all">
                <div 
                    className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5 cursor-pointer md:cursor-default"
                    onClick={() => window.innerWidth < 768 && setShowList(!showList)}
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-500/10 rounded-lg">
                            <Users size={20} className="text-purple-400" />
                        </div>
                        <div>
                            <h3 className="font-bold text-gray-100 text-lg">Customer Directory</h3>
                            <p className="text-[10px] text-gray-500 font-medium">Database Management</p>
                        </div>
                        <span className="hidden sm:flex ml-3 text-[10px] bg-purple-500/20 text-purple-400 px-3 py-1 rounded-full uppercase font-black border border-purple-500/20 tracking-widest">
                            {customers.length} Total
                        </span>
                    </div>
                    <div className="md:hidden text-gray-400 p-2 bg-white/5 rounded-full">
                        {showList ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </div>
                </div>

                <div className={`${showList ? 'block' : 'hidden md:block'} transition-all`}>
                    <div className="p-5 bg-black/20">
                        <div className="relative w-full group">
                            <Search className="absolute left-4 top-4 text-gray-500 group-focus-within:text-purple-400 transition-colors" size={20} />
                            <input 
                                type="text" 
                                placeholder="Search by name, code or contact..." 
                                className="bg-gray-900/80 border border-white/10 rounded-[1.25rem] py-4 pl-12 pr-4 text-sm focus:border-purple-500/50 focus:ring-4 focus:ring-purple-500/5 outline-none w-full transition-all text-white placeholder:text-gray-600 shadow-inner"
                                onChange={(e) => fetchCustomers(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Desktop Table View */}
                    <div className="hidden md:block overflow-x-auto custom-scrollbar">
                        <table className="w-full text-left border-collapse min-w-[800px]">
                            <thead className="bg-white/5 text-gray-500 text-[10px] uppercase tracking-[0.15em] font-black">
                                <tr>
                                    <th className="p-5 pl-8">Code</th>
                                    <th className="p-5">Name</th>
                                    <th className="p-5">Contact</th>
                                    <th className="p-5 text-center">Status</th>
                                    <th className="p-5 text-right pr-8">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {customers.length > 0 ? customers.map(c => (
                                    <tr key={c.id} className="hover:bg-white/[0.03] transition-colors group">
                                        <td className="p-5 pl-8">
                                            <span className="font-mono text-purple-400 text-xs font-bold bg-purple-400/10 px-2 py-1 rounded-md">{c.customer_code}</span>
                                        </td>
                                        <td className="p-5">
                                            <div className="font-bold text-gray-200">{c.name}</div>
                                            <div className="text-[11px] text-gray-500 flex items-center gap-1 mt-1 truncate max-w-[200px]">
                                                <MapPin size={10} className="shrink-0 opacity-50" /> {c.address || 'No Address'}
                                            </div>
                                        </td>
                                        <td className="p-5">
                                            <div className="text-sm text-gray-300 font-semibold flex items-center gap-2">
                                                <Phone size={12} className="text-purple-500 opacity-70" /> {c.phone}
                                            </div>
                                            {c.email && (
                                                <div className="text-[11px] text-gray-500 flex items-center gap-2 mt-1">
                                                    <Mail size={12} className="opacity-50" /> {c.email}
                                                </div>
                                            )}
                                        </td>
                                        <td className="p-5 text-center">
                                            <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
                                                c.status === 'Active' || c.status === 1 
                                                ? 'bg-green-500/10 text-green-400 border-green-500/20 shadow-lg shadow-green-500/5' 
                                                : 'bg-red-500/10 text-red-400 border-red-500/20 opacity-60'
                                            }`}>
                                                {c.status}
                                            </span>
                                        </td>
                                        <td className="p-5 text-right pr-8">
                                            <div className="flex justify-end gap-2">
                                                <button onClick={() => handleEdit(c)} className="p-3 text-gray-400 hover:text-purple-400 hover:bg-purple-400/10 rounded-2xl transition-all active:scale-90 border border-transparent hover:border-purple-400/20 shadow-lg"><Edit3 size={18} /></button>
                                                <button onClick={() => confirmDelete(c.id, c.name)} className="p-3 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-2xl transition-all active:scale-90 border border-transparent hover:border-red-400/20 shadow-lg"><Trash2 size={18} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan="5" className="p-20 text-center text-gray-500 italic">No customers found in database.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile View */}
                    <div className="md:hidden p-4 space-y-4">
                        {customers.length > 0 ? customers.map(c => (
                            <div key={c.id} className="bg-white/5 rounded-[2rem] p-6 space-y-4 border border-white/10 shadow-lg">
                                <div className="flex justify-between items-start">
                                    <div className="max-w-[70%]">
                                        <div className="text-[10px] font-mono text-purple-400 font-bold mb-1 uppercase tracking-tighter">{c.customer_code}</div>
                                        <h4 className="font-bold text-gray-100 text-lg leading-tight">{c.name}</h4>
                                    </div>
                                    <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase border ${
                                        c.status === 'Active' || c.status === 1 
                                        ? 'bg-green-500/10 text-green-400 border-green-500/20' 
                                        : 'bg-red-500/10 text-red-400 border-red-500/20'
                                    }`}>
                                        {c.status}
                                    </span>
                                </div>
                                <div className="space-y-2 text-sm text-gray-400 font-medium">
                                    <div className="flex items-center gap-3"><Phone size={16} className="text-purple-500 shrink-0" /> {c.phone}</div>
                                    <div className="flex items-start gap-3"><MapPin size={16} className="text-purple-500 shrink-0 mt-0.5" /> <span className="line-clamp-2">{c.address || '-'}</span></div>
                                </div>
                                <div className="flex gap-3 pt-2">
                                    <button onClick={() => handleEdit(c)} className="flex-1 py-4 bg-purple-600 text-white rounded-2xl font-bold flex justify-center items-center gap-2 text-xs active:scale-95 transition-all shadow-lg shadow-purple-600/20">
                                        <Edit3 size={16} /> Edit
                                    </button>
                                    <button onClick={() => confirmDelete(c.id, c.name)} className="flex-1 py-4 bg-white/5 text-gray-300 rounded-2xl font-bold flex justify-center items-center gap-2 text-xs active:scale-95 transition-all border border-white/10">
                                        <Trash2 size={16} /> Delete
                                    </button>
                                </div>
                            </div>
                        )) : (
                            <div className="p-10 text-center text-gray-500 italic">No records found.</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CustomerForm;