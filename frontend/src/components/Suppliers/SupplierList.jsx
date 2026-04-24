import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';

const SupplierList = ({ suppliers, onEdit, onDelete }) => {
    return (
        <div className="bg-white/5 backdrop-blur-lg border border-white/10 p-6 rounded-2xl shadow-xl mt-8">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-100">Registered Suppliers</h2>
                <div className="relative">
                    <input 
                        type="text" 
                        placeholder="Search code or name..." 
                        className="bg-gray-900/50 border border-white/10 rounded-xl px-4 py-2 text-sm focus:border-purple-500 outline-none text-gray-200 w-64"
                    />
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead>
                        <tr className="text-gray-400 uppercase text-[10px] tracking-widest border-b border-white/5">
                            <th className="px-4 py-4 font-semibold">Code</th>
                            <th className="px-4 py-4 font-semibold">Supplier Name</th>
                            <th className="px-4 py-4 font-semibold">Address</th>
                            <th className="px-4 py-4 font-semibold">Contact</th>
                            <th className="px-4 py-4 font-semibold text-center">Status</th>
                            <th className="px-4 py-4 font-semibold text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {suppliers.map((supplier) => (
                            <tr key={supplier.id} className="hover:bg-white/5 transition-colors group">
                                <td className="px-4 py-4">
                                    <span className="text-blue-400 font-mono text-xs font-bold bg-blue-400/10 px-2 py-1 rounded">
                                        {supplier.supplier_code}
                                    </span>
                                </td>
                                <td className="px-4 py-4 text-sm font-medium text-gray-100">
                                    {supplier.supplier_name}
                                </td>
                                <td className="px-4 py-4 text-xs text-gray-400">
                                    {supplier.address || 'N/A'}
                                </td>
                                <td className="px-4 py-4 text-sm font-mono text-gray-300">
                                    {supplier.contact_information}
                                </td>
                                <td className="px-4 py-4 text-center">
                                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                        supplier.status 
                                        ? 'bg-green-500/10 text-green-400 border border-green-500/20' 
                                        : 'bg-red-500/10 text-red-400 border border-red-500/20'
                                    }`}>
                                        {supplier.status ? 'Active' : 'Inactive'}
                                    </span>
                                </td>
                                <td className="px-4 py-4 text-right">
                                    <div className="flex justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                                        <button 
                                            onClick={() => onEdit(supplier)}
                                            className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-blue-400 transition-all"
                                            title="Edit"
                                        >
                                            <Pencil size={18} />
                                        </button>
                                        <button 
                                            onClick={() => {
                                                if(window.confirm('Delete this supplier permanently?')) {
                                                    onDelete(supplier.id);
                                                }
                                            }}
                                            className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-red-400 transition-all"
                                            title="Delete"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default SupplierList;