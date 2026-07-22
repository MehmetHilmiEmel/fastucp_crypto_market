
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import SellerDashboard from './pages/SellerDashboard';
import BuyerChat from './pages/BuyerChat';
import { CartProvider } from './context/CartContext';

const BuyerDashboard = () => {
    const { logout } = useAuth();
    return <div className="p-10"><h1>Buyer Chat Screen (Coming Soon...)</h1><button onClick={logout} className="bg-red-500 text-white p-2 rounded">Logout</button></div>;
};


const RoleBasedRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" />;


  return user.role === 'seller' ? <SellerDashboard /> : <BuyerChat />;
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          {/* Main Route: Checks Role */}
          <Route path="/" element={<RoleBasedRedirect />} />
        </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;