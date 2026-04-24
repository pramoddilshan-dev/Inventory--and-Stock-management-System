import React, { useState, useEffect } from 'react';
import axios from '../../api/axios';
import { Search, Save, RotateCcw, Edit3, Trash2, PackagePlus, Tag, Loader2, ChevronDown, ChevronUp } from 'lucide-react';

const MaterialForm = () => {
    const [materials, setMaterials] = useState([]);
    const [brands, setBrands] = useState([]);
    const [loading, setLoading] = useState(false);
    const [editId, setEditId] = useState(null);
    const [isListOpen, setIsListOpen] = useState(true);
    const [formData, setFormData] = useState({
        item_name: '', 
        category: '', 
        unit_of_measure: '', 
        shelf_life: '', 
        brand_id: '' 
    });

    const fetchMaterials = async (search = '') => {
        try {
            const res = await axios.get(`/materials?search=${search}`);
            setMaterials(res.data);
        } catch (error) {
            console.error("Error fetching materials:", error);
        }
    };

    const fetchBrands = async () => {
        try {
            const res = await axios.get('/brands');
            setBrands(res.data);
        } catch (error) {
            console.error("Error fetching brands:", error);
        }
    };

    useEffect(() => { 
        fetchMaterials(); 
        fetchBrands();
    }, []);

    const handleEdit = (material) => {
        setEditId(material.id);
        setFormData({
            item_name: material.item_name,
            category: material.category,
            unit_of_measure: material.unit_of_measure,
            shelf_life: material.shelf_life || '',
            brand_id: material.brand_id || ''
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDelete = async (id) => {
        if (window.confirm("Are you sure you want to delete this material?")) {
            try {
                await axios.delete(`/materials/${id}`);
                alert("Material Deleted Successfully!");
                fetchMaterials();
            } catch (error) {
                const errorMsg = error.response?.data?.message || "Error deleting material.";
                alert(errorMsg);
            }
        }
    };

    const handleReset = () => {
        setEditId(null);
        setFormData({ item_name: '', category: '', unit_of_measure: '', shelf_life: '', brand_id: '' });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (editId) {
                await axios.put(`/materials/${editId}`, formData);
                alert("Material Updated Successfully!");
            } else {
                await axios.post('/materials', formData);
                alert("Material Saved Successfully!");
            }
            handleReset();
            fetchMaterials();
        } catch (error) {
            console.error(error);
            alert("Error saving material. Please check all required fields.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full space-y-4 sm:space-y-6">
            {/* Form Section */}
            <div className="bg-[#1a1c2e]/50 backdrop-blur-xl border border-white/10 p-5 sm:p-6 rounded-2xl shadow-2xl">
                <div className="flex items-center gap-3 mb-6 text-purple-400">
                    <PackagePlus size={24} />
                    <h2 className="text-lg sm:text-xl font-bold text-gray-100">
                        {editId ? 'Edit Raw Material' : 'Raw Material Master'}
                    </h2>
                </div>

                <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
                    <div className="space-y-1.5">
                        <label className="text-[11px] uppercase tracking-wider text-gray-400 ml-1">Item Name *</label>
                        <input 
                            type="text" 
                            placeholder="Ex: Dried Chili" 
                            className="w-full bg-black/30 border border-white/10 rounded-xl p-3 focus:border-purple-500/50 focus:ring-2 focus:ring-purple-500/20 outline-none text-gray-200 transition-all placeholder:text-gray-600" 
                            value={formData.item_name} 
                            onChange={e => setFormData({...formData, item_name: e.target.value})} 
                            required 
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[11px] uppercase tracking-wider text-gray-400 ml-1">Brand</label>
                        <select 
                            className="w-full bg-black/30 border border-white/10 rounded-xl p-3 focus:border-purple-500/50 outline-none transition-all text-gray-200" 
                            value={formData.brand_id} 
                            onChange={e => setFormData({...formData, brand_id: e.target.value})}
                        >
                            <option value="" className="bg-[#1a1c2e]">Select Brand</option>
                            {brands.map(b => (
                                <option key={b.id} value={b.id} className="bg-[#1a1c2e]">{b.brand_name}</option>
                            ))}
                        </select>
                    </div>
                    
                    <div className="space-y-1.5">
                        <label className="text-[11px] uppercase tracking-wider text-gray-400 ml-1">Category *</label>
                        <select 
                            className="w-full bg-black/30 border border-white/10 rounded-xl p-3 focus:border-purple-500/50 outline-none text-gray-200 transition-all" 
                            value={formData.category} 
                            onChange={e => setFormData({...formData, category: e.target.value})} 
                            required
                        >
                            <option value="" className="bg-[#1a1c2e]">Select Category</option>
                            {['Dal', 'Chili', 'Gas', 'Firewood', 'Oil', 'Other'].map(cat => <option key={cat} value={cat} className="bg-[#1a1c2e]">{cat}</option>)}
                        </select>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[11px] uppercase tracking-wider text-gray-400 ml-1">Unit *</label>
                        <select 
                            className="w-full bg-black/30 border border-white/10 rounded-xl p-3 focus:border-purple-500/50 outline-none text-gray-200 transition-all" 
                            value={formData.unit_of_measure} 
                            onChange={e => setFormData({...formData, unit_of_measure: e.target.value})} 
                            required
                        >
                            <option value="" className="bg-[#1a1c2e]">Select Unit</option>
                            {['g', 'kg', 'L', 'ml'].map(uom => <option key={uom} value={uom} className="bg-[#1a1c2e]">{uom}</option>)}
                        </select>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[11px] uppercase tracking-wider text-gray-400 ml-1">Shelf Life</label>
                        <input 
                            type="text" 
                            placeholder="Ex: 6 Months" 
                            className="w-full bg-black/30 border border-white/10 rounded-xl p-3 focus:border-purple-500/50 outline-none text-gray-200 transition-all placeholder:text-gray-600" 
                            value={formData.shelf_life} 
                            onChange={e => setFormData({...formData, shelf_life: e.target.value})} 
                        />
                    </div>

                    <div className="sm:col-span-2 lg:col-span-3 xl:col-span-5 flex flex-wrap gap-3 pt-2">
                        <button type="submit" disabled={loading} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-purple-500/25 active:scale-95 disabled:opacity-50">
                            {loading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                            {editId ? 'Update Material' : 'Save Material'}
                        </button>
                        <button 
                            type="button" 
                            onClick={handleReset} 
                            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-gray-300 px-8 py-3 rounded-xl font-bold border border-white/10 transition-all active:scale-95"
                        >
                            <RotateCcw size={18} /> Clear
                        </button>
                    </div>
                </form>
            </div>

            {/* Table/List Section */}
            <div className="bg-[#1a1c2e]/50 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                <div 
                    className="p-5 flex justify-between items-center bg-white/5 cursor-pointer md:cursor-default select-none"
                    onClick={() => window.innerWidth < 768 && setIsListOpen(!isListOpen)}
                >
                    <div className="flex items-center gap-2">
                        <h3 className="font-bold text-gray-200 uppercase tracking-widest text-xs sm:text-sm">Material Inventory List</h3>
                        <span className="md:hidden text-purple-400">
                            {isListOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                        </span>
                    </div>
                    
                    <div className="hidden md:block relative">
                        <Search className="absolute left-3 top-2.5 text-gray-500" size={16} />
                        <input 
                            type="text" 
                            placeholder="Search item..." 
                            className="bg-black/40 border border-white/10 rounded-full py-2 pl-9 pr-4 text-sm text-gray-200 focus:border-purple-500/50 outline-none w-64 transition-all"
                            onChange={(e) => fetchMaterials(e.target.value)}
                        />
                    </div>
                </div>

                <div className={`${isListOpen ? 'max-h-[2000px]' : 'max-h-0 md:max-h-none'} overflow-hidden transition-all duration-500 ease-in-out`}>
                    {/* Mobile Search Bar */}
                    <div className="px-5 pb-4 md:hidden">
                        <div className="relative">
                            <Search className="absolute left-3 top-3 text-gray-500" size={18} />
                            <input 
                                type="text" 
                                placeholder="Search materials..." 
                                className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-11 pr-4 text-gray-200 focus:border-purple-500/50 outline-none"
                                onChange={(e) => fetchMaterials(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-white/5 text-gray-400 text-[10px] uppercase tracking-[0.2em]">
                                <tr>
                                    <th className="p-4 font-semibold">Item Code</th>
                                    <th className="p-4 font-semibold">Name</th>
                                    <th className="p-4 font-semibold">Brand</th>
                                    <th className="p-4 font-semibold">Category</th>
                                    <th className="p-4 font-semibold text-center">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5 text-sm text-gray-300 font-light">
                                {materials.length > 0 ? materials.map(m => (
                                    <tr key={m.id} className={`hover:bg-purple-500/5 transition-colors ${editId === m.id ? 'bg-purple-500/10' : ''}`}>
                                        <td className="p-4 font-mono text-purple-400">{m.item_code}</td>
                                        <td className="p-4 font-medium text-gray-100">{m.item_name}</td>
                                        <td className="p-4">
                                            <span className="flex items-center gap-1.5 text-gray-400 italic">
                                                <Tag size={12} className="text-purple-500/50" /> {m.brand?.brand_name || 'Generic'}
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <span className="bg-white/5 px-3 py-1 rounded-lg border border-white/5 text-[11px] uppercase">{m.category}</span>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex justify-center gap-3">
                                                <button onClick={() => handleEdit(m)} className="text-gray-500 hover:text-purple-400 transition-all hover:scale-110" title="Edit">
                                                    <Edit3 size={18} />
                                                </button>
                                                <button onClick={() => handleDelete(m.id)} className="text-gray-500 hover:text-red-400 transition-all hover:scale-110" title="Delete">
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan="5" className="p-10 text-center text-gray-500 italic tracking-widest">No materials found.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Card List */}
                    <div className="md:hidden border-t border-white/5 divide-y divide-white/5">
                        {materials.length > 0 ? materials.map(m => (
                            <div key={m.id} className={`p-5 space-y-4 ${editId === m.id ? 'bg-purple-500/10' : ''}`}>
                                <div className="flex justify-between items-start">
                                    <div className="space-y-1">
                                        <span className="text-[10px] font-mono text-purple-500/70 bg-purple-500/10 px-2 py-0.5 rounded">{m.item_code}</span>
                                        <h4 className="text-lg font-bold text-gray-100 leading-tight">{m.item_name}</h4>
                                        <p className="text-sm text-gray-400 italic flex items-center gap-1">
                                            <Tag size={12} /> {m.brand?.brand_name || 'Generic'}
                                        </p>
                                    </div>
                                    <div className="flex gap-2">
                                        <button onClick={() => handleEdit(m)} className="bg-white/5 p-3 rounded-xl text-purple-400 border border-white/10 active:scale-90 transition-transform">
                                            <Edit3 size={20} />
                                        </button>
                                        <button onClick={() => handleDelete(m.id)} className="bg-white/5 p-3 rounded-xl text-red-400 border border-white/10 active:scale-90 transition-transform">
                                            <Trash2 size={20} />
                                        </button>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-4 bg-black/20 p-3 rounded-xl border border-white/5">
                                    <div className="space-y-0.5">
                                        <p className="text-[9px] uppercase tracking-tighter text-gray-500 font-bold">Category</p>
                                        <p className="text-xs text-gray-200">{m.category}</p>
                                    </div>
                                    <div className="space-y-0.5 text-right">
                                        <p className="text-[9px] uppercase tracking-tighter text-gray-500 font-bold">Measure / Life</p>
                                        <p className="text-xs text-gray-200">{m.unit_of_measure} | {m.shelf_life || '-'}</p>
                                    </div>
                                </div>
                            </div>
                        )) : (
                            <div className="p-10 text-center text-gray-500 italic">No materials found.</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MaterialForm;