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
            axios.get('/user')
                .then(res => setUser(res.data))
                .catch(() => localStorage.removeItem('token'))
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    const login = async (email, password) => {
    try {
        console.log("Attempting to login with:", email); // Debugging
        
        // මම මෙතන direct axios නෙමෙයි ඔයාගේ instance එක පාවිච්චි කරනවා
        const res = await axios.post('/login', { email, password });
        
        console.log("Response received:", res.data); // Debugging

        if (res.data.access_token) {
            localStorage.setItem('token', res.data.access_token);
            setUser(res.data.user);
            console.log("Login Successful! Redirecting...");
            navigate('/'); // Dashboard එකට හරි reports වලට හරි යවන්න
        } else {
            console.error("Token not found in response");
        }
    } catch (err) {
        console.error("Login Error:", err.response?.data || err.message);
        throw err; // මේක throw කරාම තමයි Login.jsx එකේ error message එක පෙන්වන්නේ
    }
};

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