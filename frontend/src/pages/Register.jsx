import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from '../api/axios';
import { UserPlus, User, Mail, Lock, Loader2, UserCheck } from 'lucide-react';

/**
 * Register Component
 * Handles new user registration and provides navigation back to the login page.
 */
const Register = () => {
    const [formData, setFormData] = useState({ name: '', email: '', password: '', password_confirmation: '' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        if (formData.password !== formData.password_confirmation) {
            setError("Passwords do not match!");
            setLoading(false);
            return;
        }

        try {
            await axios.post('/register', formData);
            navigate('/login');
        } catch (err) {
            setError('Registration failed. Email might be already in use.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 font-sans">
            <div className="max-w-md w-full bg-slate-900 border border-white/10 rounded-[2.5rem] p-10 shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="text-center mb-10">
                    <div className="w-16 h-16 bg-emerald-600/20 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-emerald-500/30 shadow-lg shadow-emerald-500/10">
                        <UserPlus className="text-emerald-500" size={32} />
                    </div>
                    <h2 className="text-3xl font-black text-white tracking-tighter">Register Member</h2>
                    <p className="text-slate-500 mt-2 text-sm font-medium">Join the management network</p>
                </div>

                {error && (
                    <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest mb-6 text-center">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="relative group">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-emerald-500 transition-colors" size={18} />
                        <input 
                            type="text" 
                            required
                            placeholder="Full Name" 
                            className="w-full bg-slate-800/40 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-white outline-none focus:border-emerald-500/50 transition-all"
                            onChange={(e) => setFormData({...formData, name: e.target.value})}
                        />
                    </div>
                    
                    <div className="relative group">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-emerald-500 transition-colors" size={18} />
                        <input 
                            type="email" 
                            required
                            placeholder="Email Address" 
                            className="w-full bg-slate-800/40 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-white outline-none focus:border-emerald-500/50 transition-all"
                            onChange={(e) => setFormData({...formData, email: e.target.value})}
                        />
                    </div>

                    <div className="relative group">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-emerald-500 transition-colors" size={18} />
                        <input 
                            type="password" 
                            required
                            placeholder="Password" 
                            className="w-full bg-slate-800/40 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-white outline-none focus:border-emerald-500/50 transition-all"
                            onChange={(e) => setFormData({...formData, password: e.target.value})}
                        />
                    </div>

                    <div className="relative group">
                        <UserCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-emerald-500 transition-colors" size={18} />
                        <input 
                            type="password" 
                            required
                            placeholder="Confirm Password" 
                            className="w-full bg-slate-800/40 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-white outline-none focus:border-emerald-500/50 transition-all"
                            onChange={(e) => setFormData({...formData, password_confirmation: e.target.value})}
                        />
                    </div>

                    <button className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black py-4 rounded-2xl shadow-xl shadow-emerald-600/20 transition-all active:scale-[0.98] uppercase text-xs tracking-widest flex items-center justify-center gap-3 mt-4">
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <UserPlus size={20} />}
                        {loading ? 'Creating Account...' : 'Complete Registration'}
                    </button>
                </form>

                {/* Switch to Login */}
                <div className="mt-8 text-center border-t border-white/5 pt-8">
                    <p className="text-slate-500 text-sm font-medium">
                        Already registered? 
                        <Link to="/login" className="text-emerald-400 hover:text-emerald-300 font-bold ml-2 transition-colors">
                            Sign In Instead
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Register;