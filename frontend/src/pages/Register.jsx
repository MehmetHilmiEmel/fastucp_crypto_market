// ==================== START: ./pages/Register.jsx ====================
import { useState } from 'react';
import api from '../api/axios';
import { useNavigate, Link } from 'react-router-dom';
import { LayoutDashboard, Lock, Mail, ArrowRight, User, Wallet } from 'lucide-react';

export default function Register() {
  const [formData, setFormData] = useState({
    email: '', password: '', role: 'buyer', wallet_address: ''
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Format payload for backend
      const payload = {
        ...formData,
        wallet_address: formData.role === 'seller' ? formData.wallet_address : null
      };
      
      await api.post('/auth/register', payload);
      alert('Registration Successful! You can login now.');
      navigate('/login');
    } catch (error) {
      alert('Error: ' + (error.response?.data?.detail || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-indigo-900 via-purple-800 to-indigo-900">
      {/* Noise Texture Overlay */}
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>

      <div className="bg-white/10 backdrop-blur-lg border border-white/20 p-8 rounded-3xl shadow-2xl w-full max-w-md relative z-10 animate-fade-in">
        
        {/* Header Section */}
        <div className="text-center mb-8">
          <div className="bg-white/20 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-inner">
            <LayoutDashboard className="text-white w-8 h-8" />
          </div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Create Account</h2>
          <p className="text-indigo-200 text-sm mt-2">Join the UCP Crypto Store family</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          
          {/* Email Input */}
          <div className="relative">
            <Mail className="absolute left-3 top-3 text-indigo-300 w-5 h-5" />
            <input 
              type="email" 
              placeholder="Email Address" 
              required
              className="w-full bg-black/20 border border-indigo-500/30 rounded-xl py-3 pl-10 pr-4 text-white placeholder-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition"
              onChange={(e) => setFormData({...formData, email: e.target.value})}
            />
          </div>

          {/* Password Input */}
          <div className="relative">
            <Lock className="absolute left-3 top-3 text-indigo-300 w-5 h-5" />
            <input 
              type="password" 
              placeholder="Password" 
              required
              className="w-full bg-black/20 border border-indigo-500/30 rounded-xl py-3 pl-10 pr-4 text-white placeholder-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition"
              onChange={(e) => setFormData({...formData, password: e.target.value})}
            />
          </div>

          {/* Role Selection */}
          <div className="relative">
            <User className="absolute left-3 top-3 text-indigo-300 w-5 h-5" />
            <select 
              className="w-full bg-black/20 border border-indigo-500/30 rounded-xl py-3 pl-10 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-indigo-400 transition appearance-none cursor-pointer"
              value={formData.role}
              onChange={(e) => setFormData({...formData, role: e.target.value})}
            >
              <option value="buyer" className="text-black">Buyer</option>
              <option value="seller" className="text-black">Seller</option>
            </select>
            {/* Custom Arrow for Select */}
            <div className="absolute right-3 top-3 pointer-events-none">
              <svg className="w-5 h-5 text-indigo-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
            </div>
          </div>

          {/* Wallet Address (Only for Seller) */}
          {formData.role === 'seller' && (
            <div className="relative animate-fade-in">
              <Wallet className="absolute left-3 top-3 text-indigo-300 w-5 h-5" />
              <input 
                type="text" 
                required 
                placeholder="ETH Wallet Address (0x...)" 
                className="w-full bg-black/20 border border-indigo-500/30 rounded-xl py-3 pl-10 pr-4 text-white placeholder-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition"
                onChange={(e) => setFormData({...formData, wallet_address: e.target.value})}
              />
              <p className="text-xs text-indigo-200 mt-1 ml-1">Required to receive payments.</p>
            </div>
          )}

          {/* Submit Button */}
          <button type="submit" disabled={loading} className="w-full bg-indigo-500 hover:bg-indigo-400 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-indigo-500/30 transition-all active:scale-95 flex justify-center items-center gap-2">
            {loading ? 'Registering...' : <>Register <ArrowRight size={18} /></>}
          </button>
        </form>

        <p className="mt-8 text-center text-indigo-200 text-sm">
          Already a member? <Link to="/login" className="text-white font-bold hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
}
// ==================== END: ./pages/Register.jsx ====================