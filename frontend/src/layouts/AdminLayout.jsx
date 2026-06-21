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
    const [isSidebarOpen, setIsSidebarOpen] = useState(false); // State for mobile sidebar visibility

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
        // --- ADDED NEW FINAL PRODUCTION ROUTE ---
        { name: 'Final Production', path: '/production/final', icon: <Factory size={20} /> },
        { name: 'Distribution', path: '/distribution', icon: <Truck size={20} /> },
        { name: 'Reports', path: '/reports', icon: <BarChart3 size={20} /> },
        // Added User Management for Admin access
        { name: 'User Management', path: '/users', icon: <Settings size={20} /> },
    ];

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/login');
        } catch (error) {
            console.error("Logout process failed:", error);
        }
    };

    // Handler to toggle mobile sidebar visibility
    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    return (
        <div className="flex h-screen w-full bg-gradient-to-br from-gray-900 via-gray-800 to-black text-gray-100 overflow-hidden font-sans">
            
            {/* Mobile Overlay */}
            {isSidebarOpen && (
                <div 
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden" 
                    onClick={toggleSidebar}
                ></div>
            )}

            {/* Sidebar Navigation */}
            <aside className={`
                fixed inset-y-0 left-0 z-50 w-64 flex flex-col bg-slate-900 lg:bg-white/10 backdrop-blur-md border-r border-white/10 shadow-2xl transition-transform duration-300 ease-in-out
                ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} 
                lg:translate-x-0 lg:static lg:inset-0
            `}>
                <div className="p-6 border-b border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-3 justify-center flex-1">
                        <img 
                            src={logoImg} 
                            alt="Company Logo" 
                            className="w-8 h-8 rounded-full object-cover border border-white/30"
                        />
                        <h1 className="text-sm font-bold tracking-tight text-white leading-tight text-center">
                            Wasantha <br />
                            <span className="text-[10px] tracking-[0.2em] uppercase text-gray-400">Products</span> 
                        </h1>
                    </div>
                    <button onClick={toggleSidebar} className="lg:hidden text-gray-400 hover:text-white">
                        <X size={24} />
                    </button>
                </div>

                <nav className="flex-1 overflow-y-auto py-4 custom-scrollbar">
                    <ul className="space-y-2 px-4">
                        {navItems.map((item) => (
                            <li key={item.name}>
                                <NavLink 
                                    to={item.path}
                                    onClick={() => setIsSidebarOpen(false)}
                                    className={({ isActive }) => 
                                        `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                                            isActive 
                                            ? 'bg-blue-500/30 text-blue-300 border border-blue-400/30 shadow-[0_0_15px_rgba(59,130,246,0.2)]' 
                                            : 'hover:bg-white/10 text-gray-400 hover:text-gray-100'
                                        }`
                                    }
                                >
                                    {item.icon}
                                    <span className="font-medium">{item.name}</span>
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </nav>
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Header Navigation */}
                <header className="h-16 flex items-center justify-between px-4 lg:px-8 bg-white/5 backdrop-blur-md border-b border-white/10 z-10">
                    <div className="flex items-center gap-4">
                        <button 
                            onClick={toggleSidebar}
                            className="p-2 lg:hidden text-gray-400 hover:bg-white/10 rounded-lg transition-colors"
                        >
                            <Menu size={24} />
                        </button>
                        <h2 className="text-sm lg:text-xl font-semibold text-gray-200 uppercase tracking-wide truncate">
                            Stock Management System
                        </h2>
                    </div>

                    <div className="flex items-center gap-3 lg:gap-6">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-sm font-black shadow-lg border border-white/20 uppercase">
                                {user?.name?.charAt(0) || 'A'}
                            </div>
                            <div className="hidden sm:flex flex-col">
                                <span className="font-bold text-xs text-white leading-none">{user?.name || 'Admin User'}</span>
                                <span className="text-[9px] text-blue-400 font-bold uppercase tracking-tighter opacity-70">Verified Admin</span>
                            </div>
                        </div>
                        <button 
                            onClick={handleLogout}
                            className="flex items-center gap-2 text-gray-400 hover:text-red-400 transition-all group"
                        >
                            <LogOut size={18} className="group-hover:-translate-x-1 transition-transform" />
                            <span className="hidden md:inline text-sm font-bold uppercase tracking-widest text-[10px]">Logout</span>
                        </button>
                    </div>
                </header>

                <main className="flex-1 overflow-y-auto flex flex-col scroll-smooth">
                    <div className="flex-1 p-4 lg:p-6">
                        <div className="max-w-7xl mx-auto">
                            {/* Nested routes are rendered here */}
                            <Outlet /> 
                        </div>
                    </div>
                    {/* Persistent Footer component */}
                    <Footer /> 
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;