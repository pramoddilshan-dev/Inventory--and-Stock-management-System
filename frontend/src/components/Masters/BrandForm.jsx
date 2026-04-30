import React, { useState, useEffect } from 'react';
import axios from '../../api/axios';
import { Tag, Save, Trash2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const BrandForm = () => {
    const [brands, setBrands] = useState([]);
    const [brandName, setBrandName] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetchBrands = async () => {
        try {
            const res = await axios.get('/brands');
            setBrands(res.data);
        } catch (err) {
            console.error("Error fetching brands", err);
        }
    };

    useEffect(() => { fetchBrands(); }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await axios.post('/brands', { brand_name: brandName });
            toast.success(`${brandName} added successfully!`);
            setBrandName('');
            fetchBrands();
        } catch (err) {
            toast.error(err.response?.data?.message || "Brand already exists or error!");
        } finally {
            setIsSubmitting(false);
        }
    };

    // Custom Toast Confirmation Logic
    const confirmDelete = (id, name) => {
        toast((t) => (
            <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2 text-slate-200 font-medium">
                    <AlertCircle size={18} className="text-red-400" />
                    <span>Delete <b>{name}</b>?</span>
                </div>
                <div className="flex gap-2 justify-end">
                    <button
                        onClick={() => toast.dismiss(t.id)}
                        className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={() => {
                            toast.dismiss(t.id);
                            handleDelete(id, name);
                        }}
                        className="px-3 py-1.5 text-xs bg-red-600 hover:bg-red-500 rounded-lg transition-colors font-bold"
                    >
                        Delete
                    </button>
                </div>
            </div>
        ), {
            duration: 6000,
            position: 'top-center',
            style: {
                minWidth: '250px',
            }
        });
    };

    const handleDelete = async (id, name) => {
        try {
            await axios.delete(`/brands/${id}`);
            toast.success(`${name} deleted!`);
            fetchBrands();
        } catch (err) {
            toast.error("Could not delete brand.");
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-2 md:p-0">
            {/* Form Section */}
            <div className="lg:col-span-4 space-y-6">
                <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-3xl shadow-2xl">
                    <div className="flex items-center gap-3 mb-6 text-green-400">
                        <div className="p-2 bg-green-500/10 rounded-lg">
                            <Tag size={22} />
                        </div>
                        <h2 className="text-xl font-bold tracking-tight">Add New Brand</h2>
                    </div>
                    
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-xs font-medium text-gray-400 mb-1.5 ml-1">Brand Identity</label>
                            <input 
                                type="text" 
                                placeholder="Ex: Anchor, Prima" 
                                className="w-full bg-slate-900/50 border border-white/10 rounded-2xl p-4 md:p-3.5 outline-none focus:border-green-500/50 focus:ring-4 focus:ring-green-500/5 text-gray-200 transition-all placeholder:text-gray-600"
                                value={brandName}
                                onChange={(e) => setBrandName(e.target.value)}
                                required
                            />
                        </div>
                        
                        <button 
                            disabled={isSubmitting}
                            className="w-full bg-green-600 hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] py-4 md:py-3.5 rounded-2xl font-bold flex justify-center items-center gap-2 transition-all shadow-lg shadow-green-900/30 text-white"
                        >
                            <Save size={18} />
                            {isSubmitting ? 'Saving...' : 'Save Brand'}
                        </button>
                    </form>
                </div>
            </div>

            {/* List Section */}
            <div className="lg:col-span-8">
                <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl h-full">
                    <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/5">
                        <h3 className="font-bold text-gray-300">Registered Brands</h3>
                        <span className="text-xs bg-white/10 px-3 py-1 rounded-full text-gray-400">
                            Total: {brands.length}
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-white/5 text-[10px] md:text-xs uppercase text-gray-400 tracking-widest">
                                <tr>
                                    <th className="p-5 font-semibold">Brand Name</th>
                                    <th className="p-5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {brands.length > 0 ? (
                                    brands.map(b => (
                                        <tr key={b.id} className="group hover:bg-white/[0.02] transition-colors">
                                            <td className="p-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-500/20 to-emerald-500/20 flex items-center justify-center text-green-400 text-xs font-bold border border-green-500/10">
                                                        {b.brand_name.charAt(0).toUpperCase()}
                                                    </div>
                                                    <span className="font-medium text-gray-200">{b.brand_name}</span>
                                                </div>
                                            </td>
                                            <td className="p-5 text-right">
                                                <button 
                                                    onClick={() => confirmDelete(b.id, b.brand_name)} 
                                                    className="opacity-100 lg:opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 hover:bg-red-500/10 p-2.5 rounded-xl inline-block transition-all active:scale-90"
                                                    title="Delete Brand"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="2" className="p-12 text-center">
                                            <div className="flex flex-col items-center gap-2 opacity-40">
                                                <Tag size={40} className="text-gray-500" />
                                                <p className="text-sm italic">No brands found in the system.</p>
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

export default BrandForm;