import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from '../api/axios';
import { UserPlus, User, Mail, Lock, Loader2, UserCheck, Eye, EyeOff } from 'lucide-react';
import logo from '../assets/image.png'; // Importing the brand logo

/**
 * Register Component
 * Handles new user registration for Wasantha Products with UI consistent with the dashboard.
 */
const Register = () => {
    const [formData, setFormData] = useState({ name: '', email: '', password: '', password_confirmation: '' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showPass, setShowPass] = useState(false); // State for password visibility
    const [showConfirmPass, setShowConfirmPass] = useState(false); // State for confirm password visibility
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
                
                {/* Brand Logo & Title */}
                <div className="text-center mb-8">
                    <div className="mb-4 flex justify-center">
                        <img 
                            src={logo} 
                            alt="Wasantha Products Logo" 
                            className="h-20 w-auto object-contain drop-shadow-[0_0_15px_rgba(59,130,246,0.5)]" 
                        />
                    </div>
                    <h2 className="text-3xl font-black text-white tracking-tighter">Wasantha Products</h2>
                    <p className="text-slate-500 mt-1 text-sm font-medium italic">Inventory System</p>
                </div>

                {/* Section Header */}
                <div className="flex items-center gap-3 mb-8 border-l-4 border-blue-600 pl-4">
                    <h3 className="text-xl font-bold text-white uppercase tracking-wider">Register Member</h3>
                </div>

                {error && (
                    <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest mb-6 text-center">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Full Name Input */}
                    <div className="relative group">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                        <input 
                            type="text" 
                            required
                            placeholder="Full Name" 
                            className="w-full bg-slate-800/40 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-white outline-none focus:border-blue-500/50 transition-all"
                            onChange={(e) => setFormData({...formData, name: e.target.value})}
                        />
                    </div>
                    
                    {/* Email Input */}
                    <div className="relative group">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                        <input 
                            type="email" 
                            required
                            placeholder="Email Address" 
                            className="w-full bg-slate-800/40 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-white outline-none focus:border-blue-500/50 transition-all"
                            onChange={(e) => setFormData({...formData, email: e.target.value})}
                        />
                    </div>

                    {/* Password Input with Visibility Toggle */}
                    <div className="relative group">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                        <input 
                            type={showPass ? "text" : "password"} 
                            required
                            placeholder="Password" 
                            className="w-full bg-slate-800/40 border border-white/5 rounded-2xl py-4 pl-12 pr-12 text-white outline-none focus:border-blue-500/50 transition-all"
                            onChange={(e) => setFormData({...formData, password: e.target.value})}
                        />
                        <button 
                            type="button"
                            onClick={() => setShowPass(!showPass)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                        >
                            {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    </div>

                    {/* Confirm Password Input with Visibility Toggle */}
                    <div className="relative group">
                        <UserCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                        <input 
                            type={showConfirmPass ? "text" : "password"} 
                            required
                            placeholder="Confirm Password" 
                            className="w-full bg-slate-800/40 border border-white/5 rounded-2xl py-4 pl-12 pr-12 text-white outline-none focus:border-blue-500/50 transition-all"
                            onChange={(e) => setFormData({...formData, password_confirmation: e.target.value})}
                        />
                        <button 
                            type="button"
                            onClick={() => setShowConfirmPass(!showConfirmPass)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                        >
                            {showConfirmPass ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    </div>

                    {/* Submit Button */}
                    <button className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-600/20 transition-all active:scale-[0.98] uppercase text-[10px] tracking-widest flex items-center justify-center gap-3 mt-4">
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <UserPlus size={20} />}
                        {loading ? 'Creating Account...' : 'Complete Registration'}
                    </button>
                </form>

                {/* Switch to Login */}
                <div className="mt-8 text-center border-t border-white/5 pt-8">
                    <p className="text-slate-500 text-sm font-medium">
                        Already registered? 
                        <Link to="/login" className="text-blue-400 hover:text-blue-300 font-bold ml-2 transition-colors">
                            Sign In Instead
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Register;