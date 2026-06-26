import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
    LayoutDashboard, Users, Package, FileText, 
    Database, Beaker, ChefHat, Box, BarChart3, LogOut, Tag,
    Menu, X, Settings, Factory, Truck
} from 'lucide-react';
import logoImg from '../assets/image.png';
import Footer from '../components/Footer'; 

const AdminLayout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    
    // State management for mobile responsive sidebar visibility drawer
    const [isSidebarOpen, setIsSidebarOpen] = useState(false); 

    // Core navigation matrix mapping corresponding to the system routes hierarchy
    const navItems = [
        { name: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} /> },
        { name: 'Brands', path: '/brands', icon: <Tag size={20} /> },
        { name: 'Suppliers', path: '/suppliers', icon: <Users size={20} /> },
        { name: 'Customers', path: '/customers', icon: <Users size={20} /> }, 
        { name: 'Raw Materials', path: '/materials', icon: <Package size={20} /> },
        { name: 'BRN Entry', path: '/brn', icon: <FileText size={20} /> },
        { name: 'Raw Stock', path: '/stock/raw', icon: <Database size={20} /> },
        { name: 'Intermediate', path: '/stock/intermediate', icon: <Beaker size={20} /> },
        { name: 'Kitchen', path: '/kitchen', icon: <ChefHat size={20} /> }, 
        { name: 'Packing', path: '/packing', icon: <Box size={20} /> },
        { name: 'Final Production', path: '/production/final', icon: <Factory size={20} /> },
        { name: 'Distribution', path: '/distribution', icon: <Truck size={20} /> },
        { name: 'Reports', path: '/reports', icon: <BarChart3 size={20} /> },
        { name: 'User Management', path: '/users', icon: <Settings size={20} /> },
    ];

    // Handles executing security context sign-outs safely
    const handleLogout = async () => {
        try {
            await logout();
            navigate('/login');
        } catch (error) {
            console.error("Logout process failed:", error);
        }
    };

    // Toggle navigation drawer view parameters on narrow responsive screens
    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    return (
        <div className="flex h-screen w-full bg-slate-950 text-slate-100 overflow-hidden font-sans">
            
            {/* Mobile Sidebar Overlay with backdrop blurring filters */}
            {isSidebarOpen && (
                <div 
                    className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 lg:hidden" 
                    onClick={toggleSidebar}
                ></div>
            )}

            {/* Premium Sidebar Navigation Component Layout */}
            <aside className={`
                fixed inset-y-0 left-0 z-50 w-64 flex flex-col bg-slate-900 border-r border-slate-800/80 lg:bg-slate-900/40 backdrop-blur-xl shadow-2xl transition-transform duration-300 ease-in-out
                ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} 
                lg:translate-x-0 lg:static lg:inset-0
            `}>
                {/* Sidebar Header Brand Identity Panel */}
                <div className="p-6 border-b border-indigo-900/40 flex items-center justify-between">
                    <div className="flex items-center gap-3 justify-center flex-1">
                        <img 
                            src={logoImg} 
                            alt="Company Logo" 
                            className="w-8 h-8 rounded-full object-cover border border-indigo-500/30"
                        />
                        <h1 className="text-sm font-black tracking-wide bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent leading-tight text-center">
                            Wasantha <br />
                            <span className="text-[9px] tracking-[0.25em] uppercase text-slate-400 font-bold block mt-0.5">Products</span> 
                        </h1>
                    </div>
                    <button onClick={toggleSidebar} className="lg:hidden text-slate-400 hover:text-slate-200 transition-colors">
                        <X size={22} />
                    </button>
                </div>

                {/* Primary Navigation Item List */}
                <nav className="flex-1 overflow-y-auto py-4 custom-scrollbar">
                    <ul className="space-y-1.5 px-4">
                        {navItems.map((item) => (
                            <li key={item.name}>
                                <NavLink 
                                    to={item.path}
                                    onClick={() => setIsSidebarOpen(false)}
                                    className={({ isActive }) => 
                                        `flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 border ${
                                            isActive 
                                            ? 'bg-indigo-600/20 text-indigo-400 border-indigo-500/30 shadow-[0_0_15px_rgba(99,102,241,0.15)]' 
                                            : 'hover:bg-slate-800/60 text-slate-400 hover:text-slate-200 border-transparent'
                                        }`
                                    }
                                >
                                    {item.icon}
                                    <span className="tracking-wide font-semibold">{item.name}</span>
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </nav>
            </aside>

            {/* Main Application Window Block Frame Wrapper */}
            <div className="flex-1 flex flex-col min-w-0">
                
                {/* Global Application Top Floating Header Bar */}
                <header className="h-16 flex items-center justify-between px-4 lg:px-8 bg-slate-900/40 backdrop-blur-xl border-b border-indigo-900/40 z-10">
                    <div className="flex items-center gap-4">
                        <button 
                            onClick={toggleSidebar}
                            className="p-2 lg:hidden text-slate-400 hover:bg-slate-800/80 rounded-xl transition-colors"
                        >
                            <Menu size={22} />
                        </button>
                        <h2 className="text-xs lg:text-sm font-black text-slate-200 uppercase tracking-wider truncate">
                            Stock Management System
                        </h2>
                    </div>

                    {/* Authenticated Account Profile Control Set */}
                    <div className="flex items-center gap-4 lg:gap-6">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-xs font-black shadow-lg shadow-indigo-600/20 border border-indigo-400/20 uppercase text-white">
                                {user?.name?.charAt(0) || 'A'}
                            </div>
                            <div className="hidden sm:flex flex-col">
                                <span className="font-bold text-xs text-slate-200 leading-none">{user?.name || 'Admin User'}</span>
                                <span className="text-[9px] text-purple-400 font-black uppercase tracking-wider opacity-90 mt-1">Verified Admin</span>
                            </div>
                        </div>
                        
                        {/* Session Sign Out Trigger Button */}
                        <button 
                            onClick={handleLogout}
                            className="flex items-center gap-2 text-slate-400 hover:text-rose-400 transition-all group border border-transparent hover:border-rose-500/20 bg-transparent hover:bg-rose-500/5 px-3 py-1.5 rounded-xl"
                        >
                            <LogOut size={16} className="group-hover:-translate-x-0.5 transition-transform" />
                            <span className="hidden md:inline font-black uppercase tracking-widest text-[9px]">Logout</span>
                        </button>
                    </div>
                </header>

                {/* Sub-Route Dynamic Workspace Target Frame */}
                <main className="flex-1 overflow-y-auto flex flex-col scroll-smooth custom-scrollbar">
                    <div className="flex-1 p-4 lg:p-6">
                        <div className="max-w-7xl mx-auto w-full">
                            {/* Sub-route rendering pipeline viewport placeholder injection node */}
                            <Outlet /> 
                        </div>
                    </div>
                    
                    {/* Sticky Layout Footer Base Segment */}
                    <Footer /> 
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;