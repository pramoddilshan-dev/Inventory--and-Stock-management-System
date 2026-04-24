import React, { useState, useEffect } from 'react';
import axios from '../../api/axios';
import { Plus, Trash2, Save, Printer, ClipboardList, Hash, Search, Loader2, Edit3, XCircle, CheckCircle2, ChevronDown, ChevronUp, Package, Calendar } from 'lucide-react';

const BrnForm = () => {
    const [suppliers, setSuppliers] = useState([]);
    const [materials, setMaterials] = useState([]);
    const [brnHistory, setBrnHistory] = useState([]);
    const [loading, setLoading] = useState(false);
    const [tempBrnCode, setTempBrnCode] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [editingRowIndex, setEditingRowIndex] = useState(null);
    const [isListOpen, setIsListOpen] = useState(true); // Control mobile dropdown
    
    const [header, setHeader] = useState({
        supplier_id: '',
        purchase_date: new Date().toISOString().split('T')[0]
    });
    
    const [items, setItems] = useState([]);
    const [currentItem, setCurrentItem] = useState({
        raw_material_id: '', batch_number: '', quantity: '', purchase_price: '', expiry_date: ''
    });

    const fetchData = async () => {
        try {
            const [suppRes, matRes, brnRes] = await Promise.all([
                axios.get('/suppliers'),
                axios.get('/materials'),
                axios.get('/brn')
            ]);
            setSuppliers(suppRes.data.filter(s => Number(s.status) === 1));
            setMaterials(matRes.data);
            setBrnHistory(brnRes.data);
        } catch (error) { console.error(error); }
    };

    useEffect(() => {
        fetchData();
        generatePreviewCode();
    }, []);

    const generatePreviewCode = () => {
        const datePart = new Date().toISOString().split('T')[0].replace(/-/g, '');
        setTempBrnCode(`BRN-${datePart}-XXXX`);
    };

    const addItemToTable = () => {
        const { raw_material_id, quantity, purchase_price, batch_number } = currentItem;
        if (!raw_material_id || !batch_number || !quantity || !purchase_price) {
            return alert("Fill all required fields.");
        }

        const material = materials.find(m => m.id == raw_material_id);
        const newItem = { ...currentItem, item_name: material.item_name };

        if (editingRowIndex !== null) {
            const updatedItems = [...items];
            updatedItems[editingRowIndex] = newItem;
            setItems(updatedItems);
            setEditingRowIndex(null);
        } else {
            setItems([...items, newItem]);
        }
        
        setCurrentItem({ raw_material_id: '', batch_number: '', quantity: '', purchase_price: '', expiry_date: '' });
    };

    const editRow = (index) => {
        setEditingRowIndex(index);
        setCurrentItem(items[index]);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const editBRN = (brn) => {
        setEditingId(brn.id);
        setTempBrnCode(brn.brn_code);
        setHeader({ supplier_id: brn.supplier_id, purchase_date: brn.purchase_date });
        
        const formattedItems = brn.items.map(item => ({
            raw_material_id: item.raw_material_id,
            batch_number: item.batch_number,
            quantity: item.quantity,
            purchase_price: item.purchase_price,
            expiry_date: item.expiry_date || '',
            item_name: item.raw_material?.item_name || 'Unknown'
        }));
        setItems(formattedItems);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditingRowIndex(null);
        setItems([]);
        setHeader({ supplier_id: '', purchase_date: new Date().toISOString().split('T')[0] });
        generatePreviewCode();
    };

    const submitBRN = async () => {
        if (!header.supplier_id || items.length === 0) return alert("Validation failed.");
        setLoading(true);
        try {
            const data = { ...header, items };
            if (editingId) await axios.put(`/brn/${editingId}`, data);
            else await axios.post('/brn', data);
            
            alert("Success!");
            cancelEdit();
            fetchData();
        } catch (error) { alert("Failed to save."); }
        finally { setLoading(false); }
    };

    const handlePrint = (brn) => {
        const printContent = `
            <div style="font-family: sans-serif; padding: 40px; color: #333;">
                <div style="text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px;">
                    <h1 style="margin: 0;">BATCH RECEIPT NOTE</h1>
                    <p style="margin: 5px 0;">Code: ${brn.brn_code}</p>
                </div>
                <div style="display: flex; justify-content: space-between; margin-top: 30px;">
                    <div>
                        <strong>Supplier:</strong> ${brn.supplier?.supplier_name}<br/>
                        <strong>Date:</strong> ${brn.purchase_date}
                    </div>
                </div>
                <table style="width: 100%; border-collapse: collapse; margin-top: 30px;">
                    <thead>
                        <tr style="background: #f4f4f4;">
                            <th style="border: 1px solid #ddd; padding: 12px; text-align: left;">Item Name</th>
                            <th style="border: 1px solid #ddd; padding: 12px; text-align: left;">Batch</th>
                            <th style="border: 1px solid #ddd; padding: 12px; text-align: center;">Qty</th>
                            <th style="border: 1px solid #ddd; padding: 12px; text-align: right;">Price</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${brn.items.map(i => `
                            <tr>
                                <td style="border: 1px solid #ddd; padding: 10px;">${i.raw_material?.item_name}</td>
                                <td style="border: 1px solid #ddd; padding: 10px;">${i.batch_number}</td>
                                <td style="border: 1px solid #ddd; padding: 10px; text-align: center;">${i.quantity}</td>
                                <td style="border: 1px solid #ddd; padding: 10px; text-align: right;">${i.purchase_price}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                <div style="margin-top: 50px; display: flex; justify-content: space-between;">
                    <div style="border-top: 1px solid #333; width: 200px; text-align: center; padding-top: 5px;">Prepared By</div>
                    <div style="border-top: 1px solid #333; width: 200px; text-align: center; padding-top: 5px;">Authorized By</div>
                </div>
            </div>
        `;
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`<html><head><title>Print BRN</title></head><body>${printContent}</body></html>`);
        printWindow.document.close();
        printWindow.print();
    };

    return (
        <div className="space-y-6 pb-20">
            {/* Header Form */}
            <div className={`bg-[#1a1c2e]/50 backdrop-blur-xl border ${editingId ? 'border-orange-500/30' : 'border-white/10'} p-5 sm:p-6 rounded-2xl shadow-2xl`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <div className="flex items-center gap-3 text-blue-400">
                        <div className="bg-blue-500/20 p-2 rounded-lg">
                            <ClipboardList size={22} />
                        </div>
                        <h2 className="text-lg sm:text-xl font-bold text-gray-100 leading-none">
                            {editingId ? 'Edit BRN Record' : 'New Batch Receipt'}
                        </h2>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-3">
                        <div className="flex items-center gap-2 bg-black/40 px-3 py-2 rounded-xl border border-white/5">
                            <Hash size={14} className="text-gray-500" />
                            <span className="text-xs font-mono text-blue-400 font-bold">{tempBrnCode}</span>
                        </div>
                        {editingId && (
                            <button onClick={cancelEdit} className="text-[10px] uppercase tracking-wider bg-red-500/10 text-red-400 px-3 py-2 rounded-xl border border-red-500/20 hover:bg-red-500/20 transition-all flex items-center gap-1 font-bold">
                                <XCircle size={14} /> Cancel
                            </button>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
                    <div className="space-y-1.5">
                        <label className="text-[11px] uppercase tracking-wider text-gray-400 ml-1 font-bold">Select Supplier</label>
                        <select className="w-full bg-black/30 border border-white/10 rounded-xl p-3 text-gray-200 outline-none focus:border-blue-500/50 transition-all" value={header.supplier_id} onChange={e => setHeader({...header, supplier_id: e.target.value})}>
                            <option value="" className="bg-[#1a1c2e]">Choose a supplier...</option>
                            {suppliers.map(s => <option key={s.id} value={s.id} className="bg-[#1a1c2e]">{s.supplier_name}</option>)}
                        </select>
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-[11px] uppercase tracking-wider text-gray-400 ml-1 font-bold">Receipt Date</label>
                        <input type="date" className="w-full bg-black/30 border border-white/10 rounded-xl p-3 text-gray-200 outline-none focus:border-blue-500/50 transition-all" value={header.purchase_date} onChange={e => setHeader({...header, purchase_date: e.target.value})} />
                    </div>
                </div>

                {/* Add Item Panel */}
                <div className="bg-white/5 p-4 sm:p-5 rounded-2xl border border-white/5 shadow-inner">
                    <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                        <Package size={14} /> Add Materials
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                        <div className="lg:col-span-1 space-y-1.5">
                            <label className="text-[10px] text-gray-500 uppercase font-bold ml-1">Material</label>
                            <select className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-gray-200" value={currentItem.raw_material_id} onChange={e => setCurrentItem({...currentItem, raw_material_id: e.target.value})}>
                                <option value="" className="bg-[#1a1c2e]">Select Item</option>
                                {materials.map(m => <option key={m.id} value={m.id} className="bg-[#1a1c2e]">{m.item_name}</option>)}
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] text-gray-500 uppercase font-bold ml-1">Batch #</label>
                            <input type="text" placeholder="Batch ID" className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-gray-200 placeholder:text-gray-700" value={currentItem.batch_number} onChange={e => setCurrentItem({...currentItem, batch_number: e.target.value})} />
                        </div>
                        <div className="grid grid-cols-2 gap-3 lg:contents">
                            <div className="space-y-1.5">
                                <label className="text-[10px] text-gray-500 uppercase font-bold ml-1">Qty</label>
                                <input type="number" placeholder="0.00" className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-gray-200 placeholder:text-gray-700" value={currentItem.quantity} onChange={e => setCurrentItem({...currentItem, quantity: e.target.value})} />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] text-gray-500 uppercase font-bold ml-1">Price</label>
                                <input type="number" placeholder="0.00" className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-gray-200 placeholder:text-gray-700" value={currentItem.purchase_price} onChange={e => setCurrentItem({...currentItem, purchase_price: e.target.value})} />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] text-gray-500 uppercase font-bold ml-1">Expiry</label>
                            <input type="date" className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-gray-200" value={currentItem.expiry_date} onChange={e => setCurrentItem({...currentItem, expiry_date: e.target.value})} />
                        </div>
                        <button onClick={addItemToTable} className={`w-full lg:w-auto p-3.5 rounded-xl font-bold flex justify-center items-center gap-2 transition-all shadow-lg active:scale-95 ${editingRowIndex !== null ? 'bg-orange-600 shadow-orange-900/20' : 'bg-blue-600 hover:bg-blue-500 shadow-blue-900/20'}`}>
                            {editingRowIndex !== null ? <CheckCircle2 size={18}/> : <Plus size={18} />} 
                            <span className="lg:hidden">{editingRowIndex !== null ? 'Update Item' : 'Add to List'}</span>
                        </button>
                    </div>
                </div>

                {/* Selected Items List */}
                {items.length > 0 && (
                    <div className="mt-8 border-t border-white/10 pt-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Items in this batch ({items.length})</h3>
                        </div>
                        
                        {/* Desktop Item Table */}
                        <div className="hidden md:block overflow-x-auto rounded-xl border border-white/5">
                            <table className="w-full text-left text-sm text-gray-300">
                                <thead className="bg-white/5 text-gray-500 text-[10px] uppercase tracking-wider">
                                    <tr>
                                        <th className="p-4">Material Name</th>
                                        <th className="p-4">Batch ID</th>
                                        <th className="p-4 text-center">Quantity</th>
                                        <th className="p-4 text-right">Unit Price</th>
                                        <th className="p-4 text-center">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {items.map((item, idx) => (
                                        <tr key={idx} className={`hover:bg-white/5 transition-colors ${editingRowIndex === idx ? 'bg-orange-500/10' : ''}`}>
                                            <td className="p-4 font-medium text-gray-100">{item.item_name}</td>
                                            <td className="p-4 font-mono text-xs text-blue-400">{item.batch_number}</td>
                                            <td className="p-4 text-center font-bold">{Number(item.quantity).toFixed(2)}</td>
                                            <td className="p-4 text-right">{Number(item.purchase_price).toFixed(2)} LKR</td>
                                            <td className="p-4">
                                                <div className="flex items-center justify-center gap-4">
                                                    <button onClick={() => editRow(idx)} className="text-gray-500 hover:text-orange-400 transition-all hover:scale-110"><Edit3 size={16} /></button>
                                                    <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-gray-500 hover:text-red-400 transition-all hover:scale-110"><Trash2 size={16} /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Item Cards */}
                        <div className="md:hidden space-y-3">
                            {items.map((item, idx) => (
                                <div key={idx} className={`p-4 rounded-2xl border ${editingRowIndex === idx ? 'border-orange-500/50 bg-orange-500/5' : 'border-white/5 bg-black/20'} space-y-3`}>
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h5 className="font-bold text-gray-200">{item.item_name}</h5>
                                            <span className="text-[10px] font-mono text-blue-400">{item.batch_number}</span>
                                        </div>
                                        <div className="flex gap-2">
                                            <button onClick={() => editRow(idx)} className="p-2 text-orange-400 bg-orange-400/10 rounded-lg"><Edit3 size={16} /></button>
                                            <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="p-2 text-red-400 bg-red-400/10 rounded-lg"><Trash2 size={16} /></button>
                                        </div>
                                    </div>
                                    <div className="flex justify-between text-xs bg-white/5 p-2 rounded-lg">
                                        <span className="text-gray-400">Qty: <b className="text-gray-200">{Number(item.quantity).toFixed(2)}</b></span>
                                        <span className="text-gray-400">Price: <b className="text-gray-200">{Number(item.purchase_price).toFixed(2)}</b></span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-6 flex justify-end">
                            <button onClick={submitBRN} disabled={loading} className={`w-full sm:w-auto ${editingId ? 'bg-orange-600' : 'bg-green-600'} hover:opacity-90 px-10 py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-xl active:scale-95`}>
                                {loading ? <Loader2 className="animate-spin" /> : <Save size={20} />} 
                                {editingId ? 'Update BRN Record' : 'Finalize & Save'}
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* History Table Section */}
            <div className="bg-[#1a1c2e]/50 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-2xl transition-all">
                <div 
                    className="p-5 flex justify-between items-center bg-white/5 cursor-pointer md:cursor-default"
                    onClick={() => window.innerWidth < 768 && setIsListOpen(!isListOpen)}
                >
                    <h3 className="font-bold text-gray-200 flex items-center gap-3 text-sm sm:text-base uppercase tracking-widest">
                        <Search size={18} className="text-blue-400" /> Recent BRN History
                    </h3>
                    <div className="md:hidden text-gray-500">
                        {isListOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </div>
                </div>

                <div className={`${isListOpen ? 'max-h-[2000px]' : 'max-h-0 md:max-h-none'} overflow-hidden transition-all duration-500 ease-in-out`}>
                    {/* Desktop View */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-white/5 text-gray-500 uppercase text-[10px] tracking-widest">
                                <tr>
                                    <th className="p-4">BRN Code</th>
                                    <th className="p-4">Supplier</th>
                                    <th className="p-4">Date</th>
                                    <th className="p-4 text-center">Items</th>
                                    <th className="p-4 text-center">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {brnHistory.map((brn) => (
                                    <tr key={brn.id} className="hover:bg-blue-500/5 transition-colors group">
                                        <td className="p-4 font-mono text-blue-400 font-bold">{brn.brn_code}</td>
                                        <td className="p-4 text-gray-200">{brn.supplier?.supplier_name || 'N/A'}</td>
                                        <td className="p-4 text-gray-400">{brn.purchase_date}</td>
                                        <td className="p-4 text-center">
                                            <span className="bg-white/5 px-3 py-1 rounded-full text-xs font-bold text-gray-300 border border-white/5">
                                                {brn.items?.length || 0}
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex justify-center gap-1">
                                                <button onClick={() => editBRN(brn)} className="p-2 text-gray-500 hover:text-orange-400 transition-all hover:scale-110" title="Edit"><Edit3 size={18} /></button>
                                                <button onClick={() => handlePrint(brn)} className="p-2 text-gray-500 hover:text-blue-400 transition-all hover:scale-110" title="Print"><Printer size={18} /></button>
                                                <button onClick={() => { if(window.confirm("Delete this record?")) axios.delete(`/brn/${brn.id}`).then(fetchData) }} className="p-2 text-gray-500 hover:text-red-400 transition-all hover:scale-110" title="Delete"><Trash2 size={18} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Card History */}
                    <div className="md:hidden divide-y divide-white/5">
                        {brnHistory.map((brn) => (
                            <div key={brn.id} className="p-5 space-y-4">
                                <div className="flex justify-between items-center">
                                    <span className="text-xs font-mono text-blue-400 font-bold bg-blue-500/10 px-2 py-1 rounded">{brn.brn_code}</span>
                                    <div className="flex gap-1">
                                        <button onClick={() => editBRN(brn)} className="p-2 text-orange-400"><Edit3 size={18} /></button>
                                        <button onClick={() => handlePrint(brn)} className="p-2 text-blue-400"><Printer size={18} /></button>
                                        <button onClick={() => { if(window.confirm("Delete record?")) axios.delete(`/brn/${brn.id}`).then(fetchData) }} className="p-2 text-red-400"><Trash2 size={18} /></button>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                    <div className="text-gray-400 flex items-center gap-1"><Package size={12}/> {brn.supplier?.supplier_name || 'N/A'}</div>
                                    <div className="text-gray-400 flex items-center gap-1 justify-end"><Calendar size={12}/> {brn.purchase_date}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BrnForm;