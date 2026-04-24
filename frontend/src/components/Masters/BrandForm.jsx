import React, { useState, useEffect } from 'react';
import axios from '../../api/axios';
import { Tag, Save, Trash2 } from 'lucide-react';

const BrandForm = () => {
    const [brands, setBrands] = useState([]);
    const [brandName, setBrandName] = useState('');

    const fetchBrands = async () => {
        const res = await axios.get('/brands');
        setBrands(res.data);
    };

    useEffect(() => { fetchBrands(); }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await axios.post('/brands', { brand_name: brandName });
            setBrandName('');
            fetchBrands();
        } catch (err) { alert("Brand already exists or error!"); }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-1 md:p-0">
            {/* Form Section */}
            <div className="bg-white/5 backdrop-blur-lg border border-white/10 p-5 md:p-6 rounded-2xl h-fit">
                <div className="flex items-center gap-3 mb-6 text-green-400">
                    <Tag size={24} />
                    <h2 className="text-xl font-bold">Add New Brand</h2>
                </div>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input 
                        type="text" 
                        placeholder="Brand Name (Ex: Anchor, Prima)" 
                        className="w-full bg-gray-900/50 border border-white/10 rounded-xl p-3.5 md:p-3 outline-none focus:border-green-500 text-gray-200 transition-all"
                        value={brandName}
                        onChange={(e) => setBrandName(e.target.value)}
                        required
                    />
                    <button className="w-full bg-green-600 hover:bg-green-500 active:scale-[0.98] py-3.5 md:py-3 rounded-xl font-bold flex justify-center items-center gap-2 transition-all shadow-lg shadow-green-900/20">
                        <Save size={18} /> Save Brand
                    </button>
                </form>
            </div>

            {/* List Section */}
            <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-white/10 text-[10px] md:text-xs uppercase text-gray-400 tracking-wider">
                            <tr>
                                <th className="p-4">Brand Name</th>
                                <th className="p-4 text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {brands.length > 0 ? (
                                brands.map(b => (
                                    <tr key={b.id} className="hover:bg-white/5 transition-colors">
                                        <td className="p-4 font-medium text-gray-200">{b.brand_name}</td>
                                        <td className="p-4 text-center">
                                            <button 
                                                onClick={async () => { if(window.confirm("Delete this brand?")) { await axios.delete(`/brands/${b.id}`); fetchBrands(); } }} 
                                                className="text-red-400 hover:text-red-300 p-2 inline-block transition-transform active:scale-125"
                                                title="Delete Brand"
                                            >
                                                <Trash2 size={20} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="2" className="p-8 text-center text-gray-500 italic text-sm">
                                        No brands added yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default BrandForm;