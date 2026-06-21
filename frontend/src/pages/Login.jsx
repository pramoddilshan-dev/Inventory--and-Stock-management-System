import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, Loader2, LogIn, Eye, EyeOff, ArrowLeft, RefreshCcw } from 'lucide-react';
import logo from '../assets/image.png'; // Importing the brand logo
import axios from '../api/axios'; // Assuming axios is configured

/**
 * Login Component
 * Handles user authentication and password recovery for Wasantha Products.
 */
const Login = () => {
    // Standard Login States
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPass, setShowPass] = useState(false);
    
    // Forgot Password States
    const [isForgotMode, setIsForgotMode] = useState(false);
    const [resetData, setResetData] = useState({ email: '', password: '', password_confirmation: '' });
    const [resetStatus, setResetStatus] = useState({ loading: false, message: '', isError: false });
    
    // Visibility states for reset form
    const [showResetPass, setShowResetPass] = useState(false);
    const [showConfirmPass, setShowConfirmPass] = useState(false);

    const { login } = useAuth();

    /**
     * Handles the standard login process
     */
    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await login(email, password);
        } catch (err) {
            setError('Invalid credentials. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    /**
     * Handles password reset logic
     */
    // const handleResetPassword = async (e) => {
    //     e.preventDefault();
    //     setResetStatus({ loading: true, message: '', isError: false });

    //     if (resetData.password !== resetData.password_confirmation) {
    //         setResetStatus({ loading: false, message: 'Passwords do not match!', isError: true });
    //         return;
    //     }

    //     try {
    //         await axios.post('/reset-password-direct', resetData);
    //         setResetStatus({ loading: false, message: 'Password updated successfully! You can login now.', isError: false });
    //         setTimeout(() => setIsForgotMode(false), 2000);
    //     } catch (err) {
    //         setResetStatus({ 
    //             loading: false, 
    //             message: err.response?.data?.message || 'Email not found or reset failed.', 
    //             isError: true 
    //         });
    //     }
    // };

    return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 font-sans">
            <div className="max-w-md w-full bg-slate-900 border border-white/10 rounded-[2.5rem] p-10 shadow-2xl animate-in fade-in zoom-in duration-500">
                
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

                {!isForgotMode ? (
                    <>
                        {/* Login View */}
                        <div className="flex items-center gap-3 mb-8 border-l-4 border-blue-600 pl-4">
                            <h3 className="text-xl font-bold text-white uppercase tracking-wider">System Login</h3>
                        </div>

                        {error && (
                            <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-4 rounded-2xl text-xs mb-6 text-center font-bold uppercase tracking-widest animate-shake">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase ml-1 tracking-[0.2em]">Username</label>
                                <div className="relative group">
                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-500 transition-colors" size={20} />
                                    <input 
                                        type="text" 
                                        required
                                        className="w-full bg-slate-800/40 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-white outline-none focus:border-blue-500/50 focus:bg-slate-800/80 transition-all duration-300"
                                        placeholder="Username or Email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-500 uppercase ml-1 tracking-[0.2em]">Security Key</label>
                                <div className="relative group">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-500 transition-colors" size={20} />
                                    <input 
                                        type={showPass ? "text" : "password"} 
                                        required
                                        className="w-full bg-slate-800/40 border border-white/5 rounded-2xl py-4 pl-12 pr-12 text-white outline-none focus:border-blue-500/50 focus:bg-slate-800/80 transition-all duration-300"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                    <button 
                                        type="button"
                                        onClick={() => setShowPass(!showPass)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                                    >
                                        {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>

                            {/* <div className="flex justify-end">
                                <button 
                                    type="button"
                                    onClick={() => setIsForgotMode(true)}
                                    className="text-xs font-bold text-slate-500 hover:text-blue-400 transition-colors uppercase tracking-widest"
                                >
                                    Forgot Password?
                                </button>
                            </div> */}

                            <button 
                                disabled={loading}
                                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-600/20 transition-all flex items-center justify-center gap-3 disabled:opacity-50 active:scale-[0.98] uppercase text-xs tracking-widest"
                            >
                                {loading ? <Loader2 className="animate-spin" size={20} /> : <LogIn size={20} />}
                                {loading ? 'Verifying...' : 'Authorize Entry'}
                            </button>
                        </form>
                    </>
                ) : (
                    <>
                        {/* //Forgot Password View
                        <div className="flex items-center gap-3 mb-8 border-l-4 border-orange-500 pl-4">
                            <h3 className="text-xl font-bold text-white uppercase tracking-wider">Reset Key</h3>
                        </div>

                        {resetStatus.message && (
                            <div className={`${resetStatus.isError ? 'bg-red-500/10 border-red-500 text-red-400' : 'bg-emerald-500/10 border-emerald-500 text-emerald-400'} border p-4 rounded-2xl text-xs mb-6 text-center font-bold uppercase tracking-widest`}>
                                {resetStatus.message}
                            </div>
                        )} */}

                        <form onSubmit={handleResetPassword} className="space-y-4">
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-orange-500 transition-colors" size={18} />
                                <input 
                                    type="email" 
                                    required
                                    placeholder="Registered Email" 
                                    className="w-full bg-slate-800/40 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-white outline-none focus:border-orange-500/50 transition-all"
                                    onChange={(e) => setResetData({...resetData, email: e.target.value})}
                                />
                            </div>
                            <div className="relative group">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-orange-500 transition-colors" size={18} />
                                <input 
                                    type={showResetPass ? "text" : "password"} 
                                    required
                                    placeholder="New Password" 
                                    className="w-full bg-slate-800/40 border border-white/5 rounded-2xl py-4 pl-12 pr-12 text-white outline-none focus:border-orange-500/50 transition-all"
                                    onChange={(e) => setResetData({...resetData, password: e.target.value})}
                                />
                                <button 
                                    type="button"
                                    onClick={() => setShowResetPass(!showResetPass)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                                >
                                    {showResetPass ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                            <div className="relative group">
                                <RefreshCcw className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-orange-500 transition-colors" size={18} />
                                <input 
                                    type={showConfirmPass ? "text" : "password"} 
                                    required
                                    placeholder="Confirm New Password" 
                                    className="w-full bg-slate-800/40 border border-white/5 rounded-2xl py-4 pl-12 pr-12 text-white outline-none focus:border-orange-500/50 transition-all"
                                    onChange={(e) => setResetData({...resetData, password_confirmation: e.target.value})}
                                />
                                <button 
                                    type="button"
                                    onClick={() => setShowConfirmPass(!showConfirmPass)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                                >
                                    {showConfirmPass ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>

                            <button 
                                disabled={resetStatus.loading}
                                className="w-full bg-orange-600 hover:bg-orange-500 text-white font-black py-4 rounded-2xl shadow-xl shadow-orange-600/20 transition-all flex items-center justify-center gap-3 disabled:opacity-50 active:scale-[0.98] uppercase text-xs tracking-widest"
                            >
                                {resetStatus.loading ? <Loader2 className="animate-spin" size={20} /> : <RefreshCcw size={20} />}
                                {resetStatus.loading ? 'Updating...' : 'Update Password'}
                            </button>

                            <button 
                                type="button"
                                onClick={() => setIsForgotMode(false)}
                                className="w-full text-slate-500 hover:text-white font-bold py-2 transition-colors flex items-center justify-center gap-2 text-xs uppercase tracking-widest"
                            >
                                <ArrowLeft size={16} /> Back to Login
                            </button>
                        </form>
                    </>
                )}

                {/* Switch to Register */}
                {/* <div className="mt-8 text-center border-t border-white/5 pt-8">
                    <p className="text-slate-500 text-sm font-medium">
                        New to the system? 
                        <Link to="/register" className="text-blue-400 hover:text-blue-300 font-bold ml-2 transition-colors">
                            Create Account
                        </Link>
                    </p>
                </div> */}
            </div>
        </div>
    );
};

export default Login;