import React, { useState, useEffect } from 'react';
import axios from '../api/axios';
import { 
    UserPlus, Edit2, Trash2, ShieldCheck, ShieldAlert, 
    Loader2, X, Eye, EyeOff, Lock, User, Mail, ChevronDown, ChevronUp,
    Notebook
} from 'lucide-react';
import toast from 'react-hot-toast';

const UserManagement = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [showPassSection, setShowPassSection] = useState(false); // Toggle for password change fields
    
    // Visibility states for password fields
    const [showPass, setShowPass] = useState(false);
    const [showConfirmPass, setShowConfirmPass] = useState(false);
    const [showCurrentPass, setShowCurrentPass] = useState(false);

    const [currentUser, setCurrentUser] = useState({ 
        id: '', name: '', email: '', current_password: '', password: '', password_confirmation: '', status: 1 
    });

    const HIDDEN_EMAIL = 'admin@theanzwer.com';

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const res = await axios.get('/users');
            const dataArray = Array.isArray(res.data) ? res.data : (res.data.data || []);
            // Double layer filtering for safety
            const filtered = dataArray.filter(u => u.email !== HIDDEN_EMAIL);
            setUsers(filtered);
        } catch (error) {
            toast.error("Failed to load users!");
        } finally {
            setLoading(false);
        }
    };

    const toggleStatus = async (user) => {
        const newStatus = user.status === 1 ? 0 : 1;
        const loadId = toast.loading('Updating status...');
        try {
            await axios.put(`/users/${user.id}/status`, { status: newStatus });
            setUsers(users.map(u => u.id === user.id ? { ...u, status: newStatus } : u));
            toast.success(`User ${newStatus ? 'Activated' : 'Deactivated'}`, { id: loadId });
        } catch (error) {
            toast.error("Failed to update status", { id: loadId });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Validation for password confirmation during registration
        if (!editMode && currentUser.password !== currentUser.password_confirmation) {
            return toast.error("Passwords do not match!");
        }

        // Validation for password confirmation during update
        if (editMode && showPassSection && currentUser.password !== currentUser.password_confirmation) {
            return toast.error("New passwords do not match!");
        }

        const loadId = toast.loading(editMode ? 'Updating user...' : 'Registering user...');

        try {
            if (editMode) {
                await axios.put(`/users/${currentUser.id}`, currentUser);
                toast.success('User details updated successfully!', { id: loadId });
            } else {
                await axios.post('/register', currentUser);
                toast.success('User account created!', { id: loadId });
            }
            
            setShowModal(false);
            fetchUsers();
        } catch (error) {
            const msg = error.response?.data?.message || 'Operation failed!';
            toast.error(msg, { id: loadId });
        }
    };

    const handleDelete = async (id) => {
        toast((t) => (
            <span className="flex flex-col gap-3">
                <b className="text-sm">Delete this user permanently?</b>
                <div className="flex gap-2">
                    <button 
                        onClick={async () => {
                            toast.dismiss(t.id);
                            const loadId = toast.loading('Deleting...');
                            try {
                                await axios.delete(`/users/${id}`);
                                fetchUsers();
                                toast.success('User removed!', { id: loadId });
                            } catch (error) {
                                toast.error('Failed to delete.', { id: loadId });
                            }
                        }}
                        className="bg-red-500 text-white px-3 py-1 rounded-lg text-xs"
                    >
                        Confirm
                    </button>
                    <button onClick={() => toast.dismiss(t.id)} className="bg-gray-200 px-3 py-1 rounded-lg text-xs text-black">Cancel</button>
                </div>
            </span>
        ), { duration: 5000 });
    };

    const openModal = (user = null) => {
        if (user) {
            setEditMode(true);
            setCurrentUser({ ...user, current_password: '', password: '', password_confirmation: '' });
        } else {
            setEditMode(false);
            setCurrentUser({ id: '', name: '', email: '', current_password: '', password: '', password_confirmation: '', status: 1 });
        }
        setShowPassSection(false);
        setShowModal(true);
    };

    if (loading) {
        return (
            <div className="h-96 flex flex-col items-center justify-center text-gray-400">
                <Loader2 className="animate-spin mb-2" size={40} />
                <p className="animate-pulse font-medium italic">Synchronizing Database...</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-10 px-2 sm:px-0">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white/5 p-4 sm:p-6 rounded-2xl border border-white/10 backdrop-blur-md gap-4">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
                        <ShieldCheck className="text-blue-500" /> User Directory
                    </h2>
                    <p className="text-gray-400 text-xs sm:text-sm">Manage system permissions and status</p>
                </div>
                <button 
                    onClick={() => openModal()}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-5 py-3 rounded-xl transition-all font-bold text-xs tracking-wider shadow-lg"
                >
                    <UserPlus size={18} /> Add New Member
                </button>
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block bg-white/5 rounded-2xl border border-white/10 overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-white/5 text-gray-400 text-[10px] uppercase tracking-widest font-bold">
                        <tr>
                            <th className="p-5">Member</th>
                            <th className="p-5">Username or Email</th>
                            <th className="p-5">Status</th>
                            <th className="p-5 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-sm text-gray-300">
                        {users.map(user => (
                            <tr key={user.id} className="hover:bg-white/5 transition-colors">
                                <td className="p-5">
                                    <div className="flex items-center gap-4">
                                        <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-bold text-white">
                                            {user.name?.charAt(0)}
                                        </div>
                                        <span className="font-medium text-white">{user.name}</span>
                                    </div>
                                </td>
                                <td className="p-5 text-gray-400">{user.email}</td>
                                <td className="p-5">
                                    <button 
                                        onClick={() => toggleStatus(user)}
                                        className={`group relative flex items-center gap-2 px-4 py-1.5 rounded-xl text-[10px] font-bold uppercase transition-all duration-300 shadow-sm hover:shadow-md active:scale-95 border ${
                                            user.status === 1 
                                            ? 'bg-green-500/20 text-green-400 border-green-500/30 hover:bg-green-500/30' 
                                            : 'bg-red-500/20 text-red-400 border-red-500/30 hover:bg-red-500/30'
                                        }`}
                                    >
                                        <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${user.status === 1 ? 'bg-green-400' : 'bg-red-400'}`}></div>
                                        {user.status === 1 ? 'Active' : 'Disabled'}
                                        <div className="absolute inset-0 rounded-xl bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                    </button>
                                </td>
                                <td className="p-5 text-right space-x-2">
                                    <button onClick={() => openModal(user)} className="p-2 text-blue-400 hover:bg-blue-400/10 rounded-lg transition-all"><Edit2 size={16} /></button>
                                    <button onClick={() => handleDelete(user.id)} className="p-2 text-red-400 hover:bg-red-400/10 rounded-lg transition-all"><Trash2 size={16} /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Mobile Layout */}
            <div className="md:hidden space-y-4">
                {users.map(user => (
                    <div key={user.id} className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4">
                        <div className="flex justify-between items-start">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center font-bold text-white">{user.name?.charAt(0)}</div>
                                <div>
                                    <h4 className="text-white font-bold">{user.name}</h4>
                                    <p className="text-gray-500 text-xs">{user.email}</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => toggleStatus(user)} 
                                className={`px-4 py-1.5 rounded-xl text-[10px] font-bold uppercase transition-all active:scale-95 border ${
                                    user.status === 1 
                                    ? 'bg-green-500/20 text-green-400 border-green-500/30' 
                                    : 'bg-red-500/20 text-red-400 border-red-500/30'
                                }`}
                            >
                                {user.status === 1 ? 'Active' : 'Disabled'}
                            </button>
                        </div>
                        <div className="flex gap-2 pt-2 border-t border-white/5">
                            <button onClick={() => openModal(user)} className="flex-1 flex justify-center items-center gap-2 py-2.5 bg-blue-500/10 text-blue-400 rounded-xl text-xs font-bold uppercase"><Edit2 size={14} /> Edit</button>
                            <button onClick={() => handleDelete(user.id)} className="flex-1 flex justify-center items-center gap-2 py-2.5 bg-red-500/10 text-red-400 rounded-xl text-xs font-bold uppercase"><Trash2 size={14} /> Delete</button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                    <div className="bg-slate-900 border border-white/10 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden overflow-y-auto max-h-[90vh]">
                        <div className="p-6 border-b border-white/10 flex justify-between items-center sticky top-0 bg-slate-900 z-10">
                            <h3 className="text-lg font-bold text-white">{editMode ? 'Update Member Profile' : 'Register New Member'}</h3>
                            <button onClick={() => setShowModal(false)} className="p-2 text-gray-400 hover:text-white bg-white/5 rounded-full"><X size={20} /></button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            {/* Basic Info */}
                            <div className="space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold uppercase text-gray-500 ml-1">Full Name</label>
                                    <div className="relative">
                                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                                        <input type="text" required className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white focus:ring-2 focus:ring-blue-500/50 outline-none transition-all" value={currentUser.name} onChange={(e) => setCurrentUser({...currentUser, name: e.target.value})} />
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold uppercase text-gray-500 ml-1">Username or Email</label>
                                    <div className="relative">
                                        <Notebook className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                                        <input type="text" required className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white focus:ring-2 focus:ring-blue-500/50 outline-none transition-all" value={currentUser.email} onChange={(e) => setCurrentUser({...currentUser, email: e.target.value})} />
                                    </div>
                                </div>
                            </div>

                            {/* Current Password Verification - Mandatory for Updates */}
                            {editMode && (
                                <div className="space-y-1 pt-2">
                                    <label className="text-[10px] font-bold uppercase text-amber-500 ml-1">Admin Verification (Required)</label>
                                    <div className="relative">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-500/50" size={16} />
                                        <input 
                                            type={showCurrentPass ? "text" : "password"} 
                                            required
                                            className="w-full bg-amber-500/5 border border-amber-500/20 rounded-xl pl-12 pr-12 py-3 text-white outline-none focus:border-amber-500/50 transition-all"
                                            placeholder="Enter your current password"
                                            value={currentUser.current_password}
                                            onChange={(e) => setCurrentUser({...currentUser, current_password: e.target.value})}
                                        />
                                        <button type="button" onClick={() => setShowCurrentPass(!showCurrentPass)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                                            {showCurrentPass ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Password Section */}
                            <div className="space-y-4 pt-2 border-t border-white/5">
                                {editMode ? (
                                    <button 
                                        type="button"
                                        onClick={() => setShowPassSection(!showPassSection)}
                                        className="flex items-center gap-2 text-blue-400 text-xs font-bold uppercase ml-1"
                                    >
                                        {showPassSection ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
                                        {showPassSection ? 'Cancel Password Change' : 'Change Password'}
                                    </button>
                                ) : (
                                    <p className="text-[10px] font-bold uppercase text-gray-500 ml-1">Set Account Password</p>
                                )}

                                {(showPassSection || !editMode) && (
                                    <>
                                        <div className="space-y-1">
                                            <div className="relative">
                                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                                                <input 
                                                    type={showPass ? "text" : "password"} 
                                                    required={!editMode || showPassSection}
                                                    placeholder={editMode ? "New Password" : "Password"}
                                                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-12 py-3 text-white focus:ring-2 focus:ring-blue-500/50 outline-none" 
                                                    value={currentUser.password}
                                                    onChange={(e) => setCurrentUser({...currentUser, password: e.target.value})} 
                                                />
                                                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                                                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="space-y-1">
                                            <div className="relative">
                                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                                                <input 
                                                    type={showConfirmPass ? "text" : "password"} 
                                                    required={!editMode || showPassSection}
                                                    placeholder="Confirm Password"
                                                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-12 py-3 text-white focus:ring-2 focus:ring-blue-500/50 outline-none" 
                                                    value={currentUser.password_confirmation}
                                                    onChange={(e) => setCurrentUser({...currentUser, password_confirmation: e.target.value})} 
                                                />
                                                <button type="button" onClick={() => setShowConfirmPass(!showConfirmPass)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                                                    {showConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>

                            <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl transition-all uppercase tracking-widest text-xs shadow-xl mt-4">
                                {editMode ? 'Save Changes' : 'Complete Registration'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UserManagement;