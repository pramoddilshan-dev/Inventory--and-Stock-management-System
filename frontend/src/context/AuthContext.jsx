import React, { createContext, useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../api/axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            // Appended /api to resolve route mapping in the production environment
            axios.get('/api/user')
                .then(res => setUser(res.data))
                .catch(() => localStorage.removeItem('token'))
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    /**
     * Handles user authentication via email and password
     * @param {string} email 
     * @param {string} password 
     */
    const login = async (email, password) => {
        try {
            console.log("Attempting to login with:", email); // Debugging
            
            // Route updated to /api/login to communicate with the Laravel API routing standard
            const res = await axios.post('/api/login', { email, password });
            
            console.log("Response received:", res.data); // Debugging

            if (res.data.access_token) {
                localStorage.setItem('token', res.data.access_token);
                setUser(res.data.user);
                console.log("Login Successful! Redirecting...");
                navigate('/'); // Redirect user to dashboard/home page
            } else {
                console.error("Token not found in response");
            }
        } catch (err) {
            console.error("Login Error:", err.response?.data || err.message);
            throw err; // Throws error to display appropriate messages inside the login component
        }
    };

    /**
     * Handles user logout actions and unsets authentication token
     */
    const logout = () => {
        localStorage.removeItem('token');
        setUser(null);
        navigate('/login');
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);