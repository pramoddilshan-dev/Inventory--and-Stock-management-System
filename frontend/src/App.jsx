import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from './layouts/AdminLayout';
import { AuthProvider, useAuth } from './context/AuthContext';

// Import Toaster and toast
import { Toaster } from 'react-hot-toast';

// Import pages
import Dashboard from './pages/Dashboard';
import Reports from './pages/Reports';
import Login from './pages/Login';
// import Register from './pages/Register';

// Import components
import BrandForm from './components/Masters/BrandForm';
import SupplierForm from './components/Suppliers/SupplierForm';
import MaterialForm from './components/Materials/MaterialForm';
import BrnForm from './components/Inventory/BrnForm';
import StockList from './components/Inventory/StockList';
import BlendingForm from './components/Inventory/BlendingForm';
import KitchenIssueForm from './components/Inventory/KitchenIssueForm';
import PackingForm from './components/Production/PackingForm';
import CustomerForm from './components/Customers/CustomerForm';
import UserManagement from './pages/UserManagement';
// --- ADDED NEW FINAL PRODUCTION COMPONENT IMPORT ---
import FinalProduction from './components/Production/FinalProduction';
// --- ADDED NEW DISTRIBUTION COMPONENT IMPORT ---
import Distribution from './components/Production/Distribution';

const ProtectedRoute = ({ children }) => {
    const { user, loading } = useAuth();
    
    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
                <div className="animate-pulse font-semibold">Loading Session...</div>
            </div>
        );
    }
    
    if (!user) {
        return <Navigate to="/login" replace />;
    }
    
    return children;
};

function AppContent() {
    return (
        <Routes>
            {/* Public Authentication Routes */}
            <Route path="/login" element={<Login />} />
            {/* <Route path="/register" element={<Register />} /> */}

            {/* Authenticated Admin Routes */}
            <Route 
                path="/" 
                element={
                    <ProtectedRoute>
                        <AdminLayout />
                    </ProtectedRoute>
                }
            >
                <Route index element={<Dashboard />} />
                
                <Route path="brands" element={<BrandForm />} /> 
                <Route path="suppliers" element={<SupplierForm />} />


                <Route path="customers" element={<CustomerForm />} />
                
                <Route path="materials" element={<MaterialForm />} />
                
                <Route path="brn" element={<BrnForm />} />
                <Route path="stock/raw" element={<StockList />} />
                
                <Route path="stock/intermediate" element={<BlendingForm />} />
                <Route path="kitchen" element={<KitchenIssueForm />} />
                
                <Route path="packing" element={<PackingForm />} />
                <Route path="production/final" element={<FinalProduction />} />
                <Route path="distribution" element={<Distribution />} />
                <Route path="reports" element={<Reports />} />

                <Route path="users" element={<UserManagement />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

function App() {
    return (
        <BrowserRouter>
            <AuthProvider> 
                <AppContent />
                
                {/* Notification Toaster Configuration */}
                <Toaster
                    position="top-right"
                    reverseOrder={false}
                    gutter={8}
                    toastOptions={{
                        duration: 4000,
                        style: {
                            background: '#0f172a', // Slate 900
                            color: '#f8fafc',      // Slate 50
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            backdropFilter: 'blur(10px)',
                            borderRadius: '12px',
                            padding: '12px 16px',
                        },
                        success: {
                            iconTheme: {
                                primary: '#10b981', // Emerald 500
                                secondary: '#fff',
                            },
                        },
                        error: {
                            iconTheme: {
                                primary: '#ef4444', // Red 500
                                secondary: '#fff',
                            },
                        },
                    }}
                />
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;