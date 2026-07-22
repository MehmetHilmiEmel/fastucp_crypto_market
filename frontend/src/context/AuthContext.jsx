import { createContext, useState, useEffect, useContext } from 'react';
import api from '../api/axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check LocalStorage for token on page refresh
    const token = localStorage.getItem('ucp_token');
    const savedRole = localStorage.getItem('ucp_role'); // Store the role as well for simplicity
    
    if (token) {
      setUser({ role: savedRole }); 
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    // Send request to backend

    const formData = new FormData();
    formData.append('username', email);
    formData.append('password', password);

    const res = await api.post('/auth/login', formData);
    
    // Decode token or use the role returned from backend
    
    const token = res.data.access_token;
    
    // Save token
    localStorage.setItem('ucp_token', token);
    
    // Simple decode operation (2nd part of JWT is the payload)
    const payload = JSON.parse(atob(token.split('.')[1]));
    localStorage.setItem('ucp_role', payload.role);

    setUser({ email: payload.sub, role: payload.role });
    return true;
  };

  const logout = () => {
    localStorage.removeItem('ucp_token');
    localStorage.removeItem('ucp_role');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);