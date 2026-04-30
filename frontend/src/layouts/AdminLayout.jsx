import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
    LayoutDashboard, Users, Package, FileText, 
    Database, Beaker, ChefHat, Box, BarChart3, LogOut, Tag 
} from 'lucide-react';
import logoImg from '../assets/image.jpeg';

const AdminLayout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const navItems = [
        { name: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} /> },
        { name: 'Brands', path: '/brands', icon: <Tag size={20} /> },
        { name: 'Suppliers', path: '/suppliers', icon: <Users size={20} /> },
        { name: 'Customers', path: '/customers', icon: <Users size={20} /> }, 
        { name: 'Raw Materials', path: '/materials', icon: <Package size={20} /> },
        { name: 'BRN Entry', path: '/brn', icon: <FileText size={20} /> },
        { name: 'Raw Stock', path: '/stock/raw', icon: <Database size={20} /> },
        // Intermediate and Kitchen are hidden but codes are preserved below
        /* { name: 'Intermediate', path: '/stock/intermediate', icon: <Beaker size={20} /> },
        { name: 'Kitchen', path: '/kitchen', icon: <ChefHat size={20} /> }, 
        */
        { name: 'Packing', path: '/packing', icon: <Box size={20} /> },
        { name: 'Reports', path: '/reports', icon: <BarChart3 size={20} /> },
    ];

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/login');
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    return (
        <div className="flex h-screen w-full bg-gradient-to-br from-gray-900 via-gray-800 to-black text-gray-100 overflow-hidden font-sans">
            <aside className="w-64 flex flex-col bg-white/10 backdrop-blur-md border-r border-white/10 shadow-2xl">
                <div className="p-6 border-b border-white/10">
                    <div className="flex items-center gap-3 justify-center">
                        <img 
                            src={logoImg} 
                            alt="Logo" 
                            className="w-8 h-8 rounded-full object-cover border border-white/20"
                        />
                        <h1 className="text-sm font-bold tracking-tight text-white leading-tight text-center">
                            The Anzwer <br />
                            <span className="text-[10px] tracking-[0.2em] uppercase text-gray-400">IT Solutions</span>
                        </h1>
                    </div>
                </div>

                <nav className="flex-1 overflow-y-auto py-4 custom-scrollbar">
                    <ul className="space-y-2 px-4">
                        {navItems.map((item) => (
                            <li key={item.name}>
                                <NavLink 
                                    to={item.path}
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

            <div className="flex-1 flex flex-col min-w-0">
                <header className="h-16 flex items-center justify-between px-8 bg-white/5 backdrop-blur-md border-b border-white/10 z-10">
                    <h2 className="text-xl font-semibold text-gray-200 uppercase tracking-wide">Stock Management System</h2>
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-sm font-black shadow-lg border border-white/20 uppercase">
                                {user?.name?.charAt(0) || 'A'}
                            </div>
                            <div className="flex flex-col">
                                <span className="font-bold text-xs text-white leading-none">{user?.name || 'Admin User'}</span>
                                <span className="text-[9px] text-blue-400 font-bold uppercase tracking-tighter opacity-70">Verified Admin</span>
                            </div>
                        </div>
                        <button 
                            onClick={handleLogout}
                            className="flex items-center gap-2 text-gray-400 hover:text-red-400 transition-all group"
                        >
                            <LogOut size={18} className="group-hover:-translate-x-1 transition-transform" />
                            <span className="text-sm font-bold uppercase tracking-widest text-[10px]">Logout</span>
                        </button>
                    </div>
                </header>

                <main className="flex-1 overflow-y-auto p-6 scroll-smooth">
                    <div className="max-w-7xl mx-auto h-full">
                        <Outlet /> 
                    </div>
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;