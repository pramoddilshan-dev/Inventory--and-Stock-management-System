import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from './layouts/AdminLayout';
import { AuthProvider, useAuth } from './context/AuthContext'; 

// Import pages
import Dashboard from './pages/Dashboard';
import Reports from './pages/Reports';
import Login from './pages/Login';
import Register from './pages/Register';

// Import components
import BrandForm from './components/Masters/BrandForm';
import SupplierForm from './components/Suppliers/SupplierForm';
import MaterialForm from './components/Materials/MaterialForm';
import BrnForm from './components/Inventory/BrnForm';
import StockList from './components/Inventory/StockList';
import BlendingForm from './components/Inventory/BlendingForm';
import KitchenIssueForm from './components/Inventory/KitchenIssueForm';
import PackingForm from './components/Production/PackingForm';

/**
 * ProtectedRoute Wrapper
 * Ensures that only authenticated users can access the nested routes.
 * Redirects unauthenticated users to the login page.
 */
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
            <Route path="/register" element={<Register />} />

            {/* Authenticated Admin Routes */}
            <Route 
                path="/" 
                element={
                    <ProtectedRoute>
                        <AdminLayout />
                    </ProtectedRoute>
                }
            >
                {/* Default Dashboard Route */}
                <Route index element={<Dashboard />} />
                
                {/* Master Data Routes */}
                <Route path="brands" element={<BrandForm />} /> 
                <Route path="suppliers" element={<SupplierForm />} />
                <Route path="materials" element={<MaterialForm />} />
                
                {/* Inventory Management Routes */}
                <Route path="brn" element={<BrnForm />} />
                <Route path="stock/raw" element={<StockList />} />
                <Route path="stock/intermediate" element={<BlendingForm />} />
                <Route path="kitchen" element={<KitchenIssueForm />} />
                
                {/* Production & Reporting Routes */}
                <Route path="packing" element={<PackingForm />} />
                <Route path="reports" element={<Reports />} />
            </Route>

            {/* Fallback for undefined routes */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

/**
 * Main Application Component
 * Wrapped with BrowserRouter and AuthProvider to provide routing and auth context.
 */
function App() {
    return (
        <BrowserRouter>
            <AuthProvider> 
                <AppContent />
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;