import React, { useState, useEffect } from 'react';
import axios from '../../api/axios';
import { 
    Search, Save, RotateCcw, Edit3, Trash2, PackagePlus, 
    Tag, Loader2, ChevronDown, ChevronUp, Box, 
    Calendar, Scale, AlertCircle 
} from 'lucide-react';
import toast from 'react-hot-toast';

const MaterialForm = () => {
    const [materials, setMaterials] = useState([]);
    const [brands, setBrands] = useState([]);
    const [loading, setLoading] = useState(false);
    const [editId, setEditId] = useState(null);
    const [isListOpen, setIsListOpen] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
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
            toast.error("Failed to fetch materials inventory");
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

    const filteredMaterials = materials.filter(m => m.category !== 'Intermediate');

    const handleEdit = (material) => {
        setEditId(material.id);
        setFormData({
            item_name: material.item_name,
            category: material.category,
            unit_of_measure: material.unit_of_measure,
            shelf_life: material.shelf_life || '',
            brand_id: material.brand_id || ''
        });
        toast('Editing mode enabled', { icon: '📝' });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDelete = async (id) => {
        toast((t) => (
            <div className="flex flex-col gap-3">
                <p className="text-sm font-medium text-black-900">Are you sure you want to delete?</p>
                <div className="flex gap-2">
                    <button
                        onClick={async () => {
                            toast.dismiss(t.id);
                            try {
                                await axios.delete(`/materials/${id}`);
                                toast.success("Material deleted successfully");
                                fetchMaterials();
                            } catch (error) {
                                toast.error(error.response?.data?.message || "Error deleting material");
                            }
                        }}
                        className="bg-red-500 text-white px-3 py-1 rounded text-xs"
                    >
                        Delete
                    </button>
                    <button onClick={() => toast.dismiss(t.id)} className="bg-gray-200 text-black px-3 py-1 rounded text-xs">
                        Cancel
                    </button>
                </div>
            </div>
        ), { duration: 5000 });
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
                toast.success("Material updated successfully!");
            } else {
                await axios.post('/materials', formData);
                toast.success("New material added to inventory!");
            }
            handleReset();
            fetchMaterials();
        } catch (error) {
            toast.error("Required fields missing or server error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full max-w-[1600px] mx-auto space-y-6 animate-in fade-in duration-500">
            {/* Header section with Stats or Title */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-100 flex items-center gap-3">
                        <Box className="text-purple-500" /> Raw Materials
                    </h1>
                    <p className="text-gray-400 text-sm">Manage your raw material inventory and specifications</p>
                </div>
            </div>

            {/* Form Section */}
            <div className="bg-[#1a1c2e]/60 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
                <div className="bg-gradient-to-r from-purple-600/10 to-transparent p-4 border-b border-white/5">
                    <div className="flex items-center gap-3 text-purple-400">
                        <PackagePlus size={20} />
                        <h2 className="font-bold text-gray-100">
                            {editId ? 'Modify Material Records' : 'Register New Material'}
                        </h2>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
                        {/* Item Name */}
                        <div className="space-y-2">
                            <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-400 ml-1">
                                <Box size={14} /> Item Name *
                            </label>
                            <input 
                                type="text" 
                                placeholder="Ex: Dried Chili" 
                                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 focus:border-purple-500/50 focus:ring-4 focus:ring-purple-500/10 outline-none text-gray-200 transition-all placeholder:text-gray-600" 
                                value={formData.item_name} 
                                onChange={e => setFormData({...formData, item_name: e.target.value})} 
                                required 
                            />
                        </div>

                        {/* Brand */}
                        <div className="space-y-2">
                            <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-400 ml-1">
                                <Tag size={14} /> Brand
                            </label>
                            <select 
                                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 focus:border-purple-500/50 outline-none transition-all text-gray-200 cursor-pointer appearance-none" 
                                value={formData.brand_id} 
                                onChange={e => setFormData({...formData, brand_id: e.target.value})}
                            >
                                <option value="" className="bg-[#1a1c2e]">Select Brand</option>
                                {brands.map(b => (
                                    <option key={b.id} value={b.id} className="bg-[#1a1c2e]">{b.brand_name}</option>
                                ))}
                            </select>
                        </div>
                        
                        {/* Category */}
                        <div className="space-y-2">
                            <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-400 ml-1">
                                <AlertCircle size={14} /> Category *
                            </label>
                            <select 
                                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 focus:border-purple-500/50 outline-none text-gray-200 transition-all cursor-pointer" 
                                value={formData.category} 
                                onChange={e => setFormData({...formData, category: e.target.value})} 
                                required
                            >
                                <option value="" className="bg-[#1a1c2e]">Select Category</option>
                                {['Raw Spices', 'Oils & Liquids', 'Packing Materials', 'Additives & Preservatives', 'Finished Goods', 'Others'].map(cat => (
                                    <option key={cat} value={cat} className="bg-[#1a1c2e]">{cat}</option>
                                ))}
                            </select>
                        </div>

                        {/* Unit */}
                        <div className="space-y-2">
                            <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-400 ml-1">
                                <Scale size={14} /> Unit *
                            </label>
                            <select 
                                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 focus:border-purple-500/50 outline-none text-gray-200 transition-all cursor-pointer" 
                                value={formData.unit_of_measure} 
                                onChange={e => setFormData({...formData, unit_of_measure: e.target.value})} 
                                required
                            >
                                <option value="" className="bg-[#1a1c2e]">Select Unit</option>
                                {['g', 'kg', 'L', 'ml'].map(uom => (
                                    <option key={uom} value={uom} className="bg-[#1a1c2e]">{uom}</option>
                                ))}
                            </select>
                        </div>

                        {/* Shelf Life */}
                        <div className="space-y-2">
                            <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-400 ml-1">
                                <Calendar size={14} /> Shelf Life
                            </label>
                            <input 
                                type="text" 
                                placeholder="Ex: 6 Months" 
                                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 focus:border-purple-500/50 outline-none text-gray-200 transition-all placeholder:text-gray-600" 
                                value={formData.shelf_life} 
                                onChange={e => setFormData({...formData, shelf_life: e.target.value})} 
                            />
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 mt-8">
                        <button 
                            type="submit" 
                            disabled={loading} 
                            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 text-white px-10 py-3.5 rounded-xl font-bold transition-all shadow-lg shadow-purple-500/20 active:scale-[0.98] disabled:opacity-50"
                        >
                            {loading ? <Loader2 className="animate-spin" size={20} /> : (editId ? <Edit3 size={20} /> : <Save size={20} />)}
                            {editId ? 'Update Record' : 'Save Material'}
                        </button>
                        <button 
                            type="button" 
                            onClick={handleReset} 
                            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-gray-300 px-10 py-3.5 rounded-xl font-bold border border-white/10 transition-all active:scale-[0.98]"
                        >
                            <RotateCcw size={20} /> Reset Form
                        </button>
                    </div>
                </form>
            </div>

            {/* Table/List Section */}
            <div className="bg-[#1a1c2e]/60 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
                <div 
                    className="p-5 flex justify-between items-center bg-white/5 border-b border-white/5 cursor-pointer md:cursor-default"
                    onClick={() => window.innerWidth < 768 && setIsListOpen(!isListOpen)}
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-500/20 rounded-lg text-purple-400">
                            <Box size={18} />
                        </div>
                        <h3 className="font-bold text-gray-200 uppercase tracking-widest text-xs">Material Inventory</h3>
                        <span className="md:hidden text-purple-400">
                            {isListOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                        </span>
                    </div>
                    
                    <div className="hidden md:block relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                        <input 
                            type="text" 
                            placeholder="Search by name..." 
                            className="bg-black/40 border border-white/10 rounded-full py-2.5 pl-10 pr-6 text-sm text-gray-200 focus:border-purple-500/50 focus:ring-4 focus:ring-purple-500/5 outline-none w-72 transition-all"
                            onChange={(e) => fetchMaterials(e.target.value)}
                        />
                    </div>
                </div>

                <div className={`${isListOpen ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0 md:max-h-none md:opacity-100'} overflow-hidden transition-all duration-500 ease-in-out`}>
                    {/* Mobile Search Bar */}
                    <div className="px-5 py-4 md:hidden border-b border-white/5 bg-black/20">
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                            <input 
                                type="text" 
                                placeholder="Search materials..." 
                                className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-gray-200 outline-none focus:border-purple-500/50"
                                onChange={(e) => fetchMaterials(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-white/5 text-gray-400 text-[11px] uppercase tracking-wider">
                                    <th className="px-6 py-4 font-semibold">Code</th>
                                    <th className="px-6 py-4 font-semibold">Material Detail</th>
                                    <th className="px-6 py-4 font-semibold text-center">Category</th>
                                    <th className="px-6 py-4 font-semibold text-center">Units</th>
                                    <th className="px-6 py-4 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {filteredMaterials.length > 0 ? filteredMaterials.map(m => (
                                    <tr key={m.id} className={`group hover:bg-white/5 transition-all ${editId === m.id ? 'bg-purple-500/10' : ''}`}>
                                        <td className="px-6 py-4">
                                            <span className="font-mono text-purple-400 bg-purple-500/5 px-2 py-1 rounded border border-purple-500/10">{m.item_code}</span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <span className="font-bold text-gray-100 group-hover:text-purple-400 transition-colors">{m.item_name}</span>
                                                <span className="text-xs text-gray-500 flex items-center gap-1 mt-1 italic">
                                                    <Tag size={10} /> {m.brand?.brand_name || 'Generic Brand'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className="px-3 py-1 rounded-full bg-black/40 border border-white/5 text-[10px] text-gray-300">
                                                {m.category}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className="text-sm text-purple-300 font-medium">{m.unit_of_measure}</span>
                                            {m.shelf_life && <span className="block text-[10px] text-gray-500 mt-1">{m.shelf_life}</span>}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex justify-end gap-2">
                                                <button onClick={() => handleEdit(m)} className="p-2.5 rounded-lg bg-white/5 text-gray-400 hover:text-purple-400 hover:bg-purple-500/10 transition-all" title="Edit">
                                                    <Edit3 size={16} />
                                                </button>
                                                <button onClick={() => handleDelete(m.id)} className="p-2.5 rounded-lg bg-white/5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all" title="Delete">
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-20 text-center">
                                            <div className="flex flex-col items-center gap-2 text-gray-500">
                                                <Box size={40} className="opacity-20" />
                                                <p className="italic">No matching materials found in inventory.</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Card List */}
                    <div className="md:hidden divide-y divide-white/5 bg-black/10">
                        {filteredMaterials.length > 0 ? filteredMaterials.map(m => (
                            <div key={m.id} className={`p-5 space-y-4 animate-in slide-in-from-right-4 duration-300 ${editId === m.id ? 'bg-purple-500/10 border-l-2 border-purple-500' : ''}`}>
                                <div className="flex justify-between items-start">
                                    <div className="space-y-1.5">
                                        <span className="text-[9px] font-mono font-bold text-purple-400 tracking-tighter uppercase px-1.5 py-0.5 bg-purple-500/10 rounded">
                                            {m.item_code}
                                        </span>
                                        <h4 className="text-base font-bold text-gray-100">{m.item_name}</h4>
                                        <div className="flex items-center gap-3">
                                            <p className="text-xs text-gray-400 italic flex items-center gap-1">
                                                <Tag size={12} className="text-purple-500" /> {m.brand?.brand_name || 'Generic'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button onClick={() => handleEdit(m)} className="bg-purple-500/20 p-2.5 rounded-xl text-purple-400 border border-purple-500/20 active:scale-90 transition-transform">
                                            <Edit3 size={18} />
                                        </button>
                                        <button onClick={() => handleDelete(m.id)} className="bg-red-500/20 p-2.5 rounded-xl text-red-400 border border-red-500/20 active:scale-90 transition-transform">
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-3 gap-2">
                                    <div className="bg-white/5 p-2 rounded-lg border border-white/5">
                                        <p className="text-[8px] uppercase text-gray-500 font-bold mb-0.5">Category</p>
                                        <p className="text-[11px] text-gray-200 truncate font-medium">{m.category}</p>
                                    </div>
                                    <div className="bg-white/5 p-2 rounded-lg border border-white/5">
                                        <p className="text-[8px] uppercase text-gray-500 font-bold mb-0.5">Unit</p>
                                        <p className="text-[11px] text-gray-200 font-medium">{m.unit_of_measure}</p>
                                    </div>
                                    <div className="bg-white/5 p-2 rounded-lg border border-white/5">
                                        <p className="text-[8px] uppercase text-gray-500 font-bold mb-0.5">Shelf Life</p>
                                        <p className="text-[11px] text-gray-200 truncate font-medium">{m.shelf_life || 'N/A'}</p>
                                    </div>
                                </div>
                            </div>
                        )) : (
                            <div className="p-20 text-center text-gray-600 italic text-sm">Empty Inventory</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MaterialForm;