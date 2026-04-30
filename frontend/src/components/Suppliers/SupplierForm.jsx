import React, { useState, useEffect, useCallback } from 'react';
import axios from '../../api/axios';
import { Search, Save, RotateCcw, Edit3, UserPlus, Loader2, Trash2, ChevronDown, ChevronUp, Users, AlertCircle, MapPin, Phone } from 'lucide-react';
import toast from 'react-hot-toast';

const SupplierForm = () => {
    const [suppliers, setSuppliers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [editId, setEditId] = useState(null);
    const [showList, setShowList] = useState(true); 
    const [formData, setFormData] = useState({
        supplier_name: '', 
        address: '', 
        contact_no: '', 
        status: 'Active'
    });

    const fetchSuppliers = useCallback(async (search = '') => {
        try {
            const res = await axios.get(`/suppliers?search=${search}`);
            setSuppliers(res.data);
        } catch (err) {
            console.error('Error fetching suppliers:', err);
        }
    }, []);

    useEffect(() => { 
        fetchSuppliers(); 
        if (window.innerWidth < 768) setShowList(false);
    }, [fetchSuppliers]);

    const handleEdit = (supplier) => {
        setEditId(supplier.id);
        setFormData({
            supplier_name: supplier.supplier_name,
            address: supplier.address || '',
            contact_no: supplier.contact_information,
            status: supplier.status ? 'Active' : 'Inactive'
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Custom Toast Confirmation Logic
    const confirmDelete = (id, name) => {
        toast((t) => (
            <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2 text-slate-200 font-medium">
                    <AlertCircle size={18} className="text-red-400" />
                    <span>Delete <b>{name}</b> permanently?</span>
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
            style: { minWidth: '300px' }
        });
    };

    const handleDelete = async (id) => {
        try {
            await axios.delete(`/suppliers/${id}`);
            toast.success('Supplier Deleted Successfully!');
            fetchSuppliers();
        } catch (err) {
            console.error('Error deleting supplier:', err);
            toast.error('Failed to delete supplier.');
        }
    };

    const handleReset = () => {
        setEditId(null);
        setFormData({ supplier_name: '', address: '', contact_no: '', status: 'Active' });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.supplier_name || !formData.contact_no) {
            toast.error('Supplier Name and Contact Number are mandatory.');
            return;
        }

        setLoading(true);
        const dataToSave = {
            supplier_name: formData.supplier_name,
            address: formData.address,
            contact_information: formData.contact_no,
            status: formData.status
        };

        try {
            if (editId) {
                await axios.put(`/suppliers/${editId}`, dataToSave);
                toast.success('Supplier Updated Successfully!');
            } else {
                await axios.post('/suppliers', dataToSave);
                toast.success('Supplier Saved Successfully!');
            }
            handleReset();
            fetchSuppliers();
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
        <div className="space-y-6 p-2 md:p-6 lg:p-0">
            {/* Form Section */}
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-5 md:p-8 rounded-[2rem] shadow-2xl transition-all">
                <div className="flex items-center gap-3 mb-8 text-blue-400">
                    <div className="p-2.5 bg-blue-500/10 rounded-xl border border-blue-500/20">
                        <UserPlus size={24} />
                    </div>
                    <div>
                        <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
                            {editId ? 'Update Supplier' : 'Supplier Registry'}
                        </h2>
                        <p className="text-[10px] uppercase tracking-[0.2em] text-gray-500 font-bold">Business Partners</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="space-y-2">
                        <label className="text-[11px] font-bold text-gray-400 uppercase ml-1 tracking-wider">Supplier Name *</label>
                        <input type="text" placeholder="Ex: ABC Traders" className="w-full bg-slate-900/50 border border-white/10 rounded-2xl p-4 focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all text-white text-sm placeholder:text-gray-600 shadow-inner" 
                            value={formData.supplier_name} onChange={e => setFormData({...formData, supplier_name: e.target.value})} required />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[11px] font-bold text-gray-400 uppercase ml-1 tracking-wider">Contact Number *</label>
                        <div className="relative">
                            <Phone className="absolute left-4 top-4 text-gray-600" size={16} />
                            <input type="text" placeholder="071XXXXXXX" className="w-full bg-slate-900/50 border border-white/10 rounded-2xl p-4 pl-11 focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all text-white text-sm placeholder:text-gray-600 shadow-inner" 
                                value={formData.contact_no} onChange={e => setFormData({...formData, contact_no: e.target.value})} required />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label className="text-[11px] font-bold text-gray-400 uppercase ml-1 tracking-wider">Operational Status</label>
                        <select className="w-full bg-slate-900/50 border border-white/10 rounded-2xl p-4 focus:border-blue-500/50 outline-none transition-all text-white text-sm cursor-pointer appearance-none shadow-inner" 
                            value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})}>
                            <option value="Active" className="bg-slate-900">Active</option>
                            <option value="Inactive" className="bg-slate-900">Inactive</option>
                        </select>
                    </div>
                    <div className="space-y-2">
                        <label className="text-[11px] font-bold text-gray-400 uppercase ml-1 tracking-wider">Location / Address</label>
                        <div className="relative">
                            <MapPin className="absolute left-4 top-4 text-gray-600" size={16} />
                            <input type="text" placeholder="Colombo, Sri Lanka" className="w-full bg-slate-900/50 border border-white/10 rounded-2xl p-4 pl-11 focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all text-white text-sm placeholder:text-gray-600 shadow-inner" 
                                value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
                        </div>
                    </div>

                    <div className="sm:col-span-2 lg:col-span-4 flex flex-col sm:flex-row gap-3 mt-4 pt-4 border-t border-white/5">
                        <button type="submit" disabled={loading} className="flex-1 sm:flex-none justify-center flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white px-10 py-4 rounded-2xl font-black transition-all shadow-xl shadow-blue-500/20 active:scale-95 uppercase text-xs tracking-widest">
                            {loading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                            {editId ? 'Update Profile' : 'Register Supplier'}
                        </button>
                        <button type="button" onClick={handleReset} className="flex-1 sm:flex-none justify-center flex items-center gap-2 bg-white/5 hover:bg-white/10 text-white px-8 py-4 rounded-2xl font-bold transition-all border border-white/10 active:scale-95 uppercase text-xs tracking-widest">
                            <RotateCcw size={18} /> Clear Fields
                        </button>
                    </div>
                </form>
            </div>

            {/* List Section */}
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl text-white transition-all">
                <div 
                    className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5 cursor-pointer md:cursor-default active:bg-white/[0.08]"
                    onClick={() => window.innerWidth < 768 && setShowList(!showList)}
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/10 rounded-lg">
                            <Users size={20} className="text-blue-400" />
                        </div>
                        <div>
                            <h3 className="font-bold text-gray-100">Registered Suppliers</h3>
                            <p className="text-[10px] text-gray-500 font-medium">Database Management</p>
                        </div>
                        <span className="hidden sm:flex ml-4 text-[10px] bg-blue-500/20 text-blue-400 px-3 py-1 rounded-full uppercase tracking-widest font-black border border-blue-500/20">
                            {suppliers.length} Total
                        </span>
                    </div>
                    
                    <div className="md:hidden text-gray-400 p-2 bg-white/5 rounded-full">
                        {showList ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </div>
                </div>

                <div className={`${showList ? 'block' : 'hidden md:block'} transition-all duration-300 animate-in fade-in slide-in-from-top-2`}>
                    <div className="p-5 bg-black/20">
                        <div className="relative w-full group">
                            <Search className="absolute left-4 top-4 text-gray-500 group-focus-within:text-blue-400 transition-colors" size={20} />
                            <input 
                                type="text" 
                                placeholder="Quick search by name, code or contact..." 
                                className="bg-gray-900/80 border border-white/10 rounded-[1.25rem] py-4 pl-12 pr-4 text-sm focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/5 outline-none w-full transition-all text-white placeholder:text-gray-600 shadow-inner"
                                onChange={(e) => fetchSuppliers(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto custom-scrollbar">
                        <table className="w-full text-left border-collapse min-w-[800px]">
                            <thead className="bg-white/5 text-gray-500 text-[10px] uppercase tracking-[0.15em] font-black">
                                <tr>
                                    <th className="p-5 pl-8">Code</th>
                                    <th className="p-5">Supplier Entity</th>
                                    <th className="p-5">Address</th>
                                    <th className="p-5">Contact Info</th>
                                    <th className="p-5 text-center">Status</th>
                                    <th className="p-5 text-right pr-8">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {suppliers.length > 0 ? suppliers.map(s => (
                                    <tr key={s.id} className="hover:bg-white/[0.03] transition-colors group">
                                        <td className="p-5 pl-8">
                                            <span className="font-mono text-blue-400 text-xs font-bold bg-blue-400/10 px-2 py-1 rounded-md">{s.supplier_code}</span>
                                        </td>
                                        <td className="p-5">
                                            <div className="font-bold text-gray-200">{s.supplier_name}</div>
                                        </td>
                                        <td className="p-5">
                                            <div className="flex items-center gap-2 text-xs text-gray-400 max-w-[180px]">
                                                <MapPin size={12} className="shrink-0 opacity-50" />
                                                <span className="truncate">{s.address || 'No Address'}</span>
                                            </div>
                                        </td>
                                        <td className="p-5">
                                            <div className="flex items-center gap-2 text-gray-300 text-sm font-semibold">
                                                <Phone size={12} className="text-blue-500 opacity-70" />
                                                {s.contact_information}
                                            </div>
                                        </td>
                                        <td className="p-5 text-center">
                                            <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
                                                s.status 
                                                ? 'bg-green-500/10 text-green-400 border-green-500/20 shadow-lg shadow-green-500/5' 
                                                : 'bg-red-500/10 text-red-400 border-red-500/20 opacity-60'
                                            }`}>
                                                {s.status ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td className="p-5 text-right pr-8">
                                            <div className="flex justify-end gap-2">
                                                <button 
                                                    onClick={() => handleEdit(s)} 
                                                    className="p-3 text-gray-400 hover:text-blue-400 hover:bg-blue-400/10 rounded-2xl transition-all active:scale-90 border border-transparent hover:border-blue-400/20 shadow-lg"
                                                    title="Edit Supplier"
                                                >
                                                    <Edit3 size={18} />
                                                </button>
                                                <button 
                                                    onClick={() => confirmDelete(s.id, s.supplier_name)} 
                                                    className="p-3 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-2xl transition-all active:scale-90 border border-transparent hover:border-red-400/20 shadow-lg"
                                                    title="Delete Supplier"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan="6" className="p-20 text-center">
                                            <div className="flex flex-col items-center gap-3 opacity-30">
                                                <Users size={48} />
                                                <p className="text-sm font-medium italic">No suppliers found in the database.</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SupplierForm;