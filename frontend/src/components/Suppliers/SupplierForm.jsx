import React, { useState, useEffect, useCallback } from 'react';
import axios from '../../api/axios';
import { Search, Save, RotateCcw, Edit3, UserPlus, Loader2, Trash2, ChevronDown, ChevronUp, Users } from 'lucide-react';

const SupplierForm = () => {
    const [suppliers, setSuppliers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [editId, setEditId] = useState(null);
    const [showList, setShowList] = useState(true); // Mobile dropdown state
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
        // Mobile view ekedi list eka default collapse karala thiyanna puluwan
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

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this supplier permanently?')) {
            try {
                await axios.delete(`/suppliers/${id}`);
                alert('Supplier Deleted Successfully!');
                fetchSuppliers();
            } catch (err) {
                console.error('Error deleting supplier:', err);
                alert('Failed to delete supplier.');
            }
        }
    };

    const handleReset = () => {
        setEditId(null);
        setFormData({ supplier_name: '', address: '', contact_no: '', status: 'Active' });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.supplier_name || !formData.contact_no) {
            alert('Supplier Name and Contact Number are mandatory fields.');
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
                alert('Supplier Updated Successfully!');
            } else {
                await axios.post('/suppliers', dataToSave);
                alert('Supplier Saved Successfully!');
            }
            handleReset();
            fetchSuppliers();
        } catch (err) {
            if (err.response && err.response.status === 422) {
                const errors = Object.values(err.response.data.errors).flat().join('\n');
                alert(`Validation Error:\n${errors}`);
            } else {
                alert('Operation failed. Please check the information and try again.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6 p-2 md:p-4">
            {/* Form Section */}
            <div className="bg-white/5 backdrop-blur-lg border border-white/10 p-5 md:p-6 rounded-3xl shadow-xl">
                <div className="flex items-center gap-3 mb-6 text-blue-400">
                    <div className="p-2 bg-blue-500/10 rounded-lg">
                        <UserPlus size={22} />
                    </div>
                    <h2 className="text-xl font-bold text-gray-100">
                        {editId ? 'Edit Supplier' : 'Supplier Registration'}
                    </h2>
                </div>

                <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-400 ml-1">Supplier Name *</label>
                        <input type="text" placeholder="Ex: ABC Traders" className="w-full bg-gray-900/50 border border-white/10 rounded-xl p-3 focus:border-blue-500 outline-none transition-all text-white text-sm" 
                            value={formData.supplier_name} onChange={e => setFormData({...formData, supplier_name: e.target.value})} required />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-400 ml-1">Contact Number *</label>
                        <input type="text" placeholder="071XXXXXXX" className="w-full bg-gray-900/50 border border-white/10 rounded-xl p-3 focus:border-blue-500 outline-none transition-all text-white text-sm" 
                            value={formData.contact_no} onChange={e => setFormData({...formData, contact_no: e.target.value})} required />
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-400 ml-1">Status</label>
                        <select className="w-full bg-gray-900/50 border border-white/10 rounded-xl p-3 focus:border-blue-500 outline-none transition-all text-white text-sm" 
                            value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})}>
                            <option value="Active">Active</option>
                            <option value="Inactive">Inactive</option>
                        </select>
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-400 ml-1">Address</label>
                        <input type="text" placeholder="Colombo, Sri Lanka" className="w-full bg-gray-900/50 border border-white/10 rounded-xl p-3 focus:border-blue-500 outline-none transition-all text-white text-sm" 
                            value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
                    </div>

                    <div className="sm:col-span-2 lg:col-span-4 flex flex-col sm:flex-row gap-3 mt-4">
                        <button type="submit" disabled={loading} className="flex-1 sm:flex-none justify-center flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-blue-500/20 active:scale-95">
                            {loading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                            {editId ? 'Update Details' : 'Save Supplier'}
                        </button>
                        <button type="button" onClick={handleReset} className="flex-1 sm:flex-none justify-center flex items-center gap-2 bg-white/5 hover:bg-white/10 text-white px-6 py-3 rounded-xl font-bold transition-all border border-white/10 active:scale-95">
                            <RotateCcw size={18} /> Clear
                        </button>
                    </div>
                </form>
            </div>

            {/* List Section with Mobile Dropdown (Toggle) Logic */}
            <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-3xl overflow-hidden shadow-xl text-white">
                <div 
                    className="p-5 border-b border-white/10 flex justify-between items-center bg-white/5 cursor-pointer md:cursor-default"
                    onClick={() => window.innerWidth < 768 && setShowList(!showList)}
                >
                    <div className="flex items-center gap-2">
                        <Users size={20} className="text-blue-400" />
                        <h3 className="font-bold text-gray-200">Registered Suppliers</h3>
                        <span className="hidden sm:inline-block ml-2 text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full uppercase tracking-tighter font-bold">
                            {suppliers.length} Total
                        </span>
                    </div>
                    
                    {/* Toggle Icon for Mobile */}
                    <div className="md:hidden text-gray-400">
                        {showList ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
                    </div>
                </div>

                {/* Search & Table Wrapper - Hidden on Mobile when collapsed */}
                <div className={`${showList ? 'block' : 'hidden md:block'} transition-all`}>
                    <div className="p-4 bg-black/20">
                        <div className="relative w-full">
                            <Search className="absolute left-3 top-3 text-gray-500" size={18} />
                            <input 
                                type="text" 
                                placeholder="Search by name or code..." 
                                className="bg-gray-900/80 border border-white/10 rounded-2xl py-3 pl-11 pr-4 text-sm focus:border-blue-500 outline-none w-full transition-all text-white"
                                onChange={(e) => fetchSuppliers(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[700px]">
                            <thead className="bg-white/5 text-gray-400 text-[10px] uppercase tracking-widest font-bold">
                                <tr>
                                    <th className="p-4">Code</th>
                                    <th className="p-4">Supplier Name</th>
                                    <th className="p-4">Address</th>
                                    <th className="p-4">Contact</th>
                                    <th className="p-4 text-center">Status</th>
                                    <th className="p-4 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {suppliers.length > 0 ? suppliers.map(s => (
                                    <tr key={s.id} className="hover:bg-white/5 transition-colors group">
                                        <td className="p-4 font-mono text-blue-400 text-sm font-semibold">{s.supplier_code}</td>
                                        <td className="p-4 font-medium text-gray-200">{s.supplier_name}</td>
                                        <td className="p-4 text-xs text-gray-400 truncate max-w-[150px]">{s.address || '-'}</td>
                                        <td className="p-4 text-gray-400 text-sm font-medium">{s.contact_information}</td>
                                        <td className="p-4 text-center">
                                            <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                                                s.status 
                                                ? 'bg-green-500/10 text-green-400 border-green-500/20' 
                                                : 'bg-red-500/10 text-red-400 border-red-500/20'
                                            }`}>
                                                {s.status ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex justify-end gap-1 md:gap-2">
                                                <button 
                                                    onClick={() => handleEdit(s)} 
                                                    className="p-2.5 text-gray-400 hover:text-blue-400 hover:bg-blue-400/10 rounded-xl transition-all active:scale-125"
                                                    title="Edit"
                                                >
                                                    <Edit3 size={18} />
                                                </button>
                                                <button 
                                                    onClick={() => handleDelete(s.id)} 
                                                    className="p-2.5 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-xl transition-all active:scale-125"
                                                    title="Delete"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan="6" className="p-16 text-center text-gray-500 italic">No suppliers found matching your search.</td>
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