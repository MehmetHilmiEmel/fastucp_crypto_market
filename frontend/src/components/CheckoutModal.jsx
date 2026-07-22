// ==================== START: ./components/CheckoutModal.jsx ====================
import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESS, CONTRACT_ABI } from '../utils/contract';
import api from '../api/axios';
import { X, CreditCard, CheckCircle, Loader2, AlertCircle } from 'lucide-react';

export default function CheckoutModal({ onSuccess }) {
  const { cart, totalEth, isCheckoutOpen, setIsCheckoutOpen, clearCart } = useCart();
  const { user } = useAuth();
  
  const [status, setStatus] = useState('idle'); 
  const [statusMsg, setStatusMsg] = useState('');

  if (!isCheckoutOpen) return null;

  const handleUCPCheckout = async () => {
    if (cart.length === 0) return alert("Cart is empty!");
    if (!window.ethereum) return alert("Please install MetaMask!");

    setStatus('processing');

    try {
      setStatusMsg('Creating order session...');
      
      // --- STEP 1: BACKEND SESSION CREATION ---
      const sessionPayload = {
          currency: "ETH", 
          buyer: {
              email: user?.email || "guest@example.com",
              first_name: "UCP",
              last_name: "User"
          },
          line_items: cart.map(item => ({
              quantity: parseInt(item.quantity, 10), 
              item: { 
                  id: String(item.id), 
                  title: String(item.name), 
                  price: parseFloat(item.price_eth), 
                  image_url: item.image_url || "",
                  img_url: item.image_url || "" 
              }
          })),
          payment: {
              instruments: [] 
          }
      };

      console.log("Payload Sent:", JSON.stringify(sessionPayload, null, 2));

      // Send Request
      const sessionRes = await api.post('/checkout-sessions', sessionPayload);
      const sessionId = sessionRes.data.id;
      console.log("✅ UCP Session ID Received:", sessionId);

      // --- STEP 2: BLOCKCHAIN PAYMENT ---
      setStatusMsg('Opening MetaMask wallet...');

      // Provider and Signer setup
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      
      // Contract Connection
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      // Seller address (For demo, using first item's seller or default)
      const sellerAddress = cart[0].seller_wallet || "0x724b1FBA3D8475304ec59142c3eC4ba992401483";
      
      // Convert Price to Wei
      const priceInWei = ethers.parseEther(totalEth.toFixed(18));

      console.log("----- DEBUG -----");
      console.log("Contract Address:", CONTRACT_ADDRESS);
      console.log("Sent Wei:", priceInWei.toString());
      console.log("Session ID:", sessionId);
      console.log("-----------------");

      setStatusMsg('Signing payment on blockchain...');
      
      // 1. Function name: createOrder 
      // 2. gasLimit: 500000 
      const tx = await contract.createOrder(sessionId, sellerAddress, { 
          value: priceInWei,
          gasLimit: 500000 
      });
      
      setStatusMsg('Waiting for Blockchain confirmation... (Please wait)');
      
      // Wait for transaction
      await tx.wait(); 
      console.log("✅ TX Hash:", tx.hash);

      // --- STEP 3: COMPLETE ORDER (Backend Notification) ---
      setStatusMsg('Sending payment proof to server...');

      const completePayload = {
        payment: {
            instruments: [
                {
                    type: "tokenized_card",
                    credential: {
                        type: "token",
                        token: tx.hash 
                    }
                }
            ]
        }
      };

      await api.post(`/checkout-sessions/${sessionId}/complete`, completePayload);

      // --- SUCCESS ---
      setStatus('success');
      setStatusMsg('Order Confirmed!');
      
      setTimeout(() => {
        clearCart();
        setIsCheckoutOpen(false);
        setStatus('idle');
        if (onSuccess) onSuccess(); 
      }, 3000);

    } catch (error) {
      console.error("❌ TRANSACTION ERROR:", error);
      setStatus('error');

      // Show error message
      if (error.response && error.response.data && error.response.data.detail) {
          // Backend Validation Error
          const firstError = error.response.data.detail[0];
          setStatusMsg(`Data Error: ${firstError.loc.join(" -> ")} : ${firstError.msg}`);
      } else if (error.code === 'ACTION_REJECTED') {
          // MetaMask Rejected
          setStatusMsg('Transaction rejected by user.');
      } else if (error.reason) {
          // Blockchain Revert Error
          setStatusMsg('Blockchain Error: ' + error.reason);
      } else {
          // General Error
          const msg = error.response?.data?.detail || error.message || "Unknown error";
          setStatusMsg('Error: ' + msg);
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="bg-white p-6 rounded-2xl w-full max-w-md shadow-2xl relative border border-gray-100">
        
        {status !== 'processing' && (
            <button onClick={() => setIsCheckoutOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-800 transition">
            <X size={20} />
            </button>
        )}

        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 text-gray-800">
          <CreditCard className="text-indigo-600" /> UCP Checkout
        </h2>

        {/* Cart Summary */}
        <div className="bg-gray-50 rounded-xl p-4 mb-4 border border-gray-100 max-h-48 overflow-y-auto custom-scrollbar">
          {cart.map((item, i) => (
            <div key={i} className="flex justify-between py-2 text-sm border-b border-gray-200 last:border-0">
              <div className="flex flex-col">
                  <span className="font-medium text-gray-700">{item.name}</span>
                  <span className="text-xs text-gray-400">Qty: {item.quantity}</span>
              </div>
              <span className="font-bold text-gray-900">{(item.price_eth * item.quantity).toFixed(4)} ETH</span>
            </div>
          ))}
        </div>
        
        <div className="flex justify-between items-center text-lg font-bold mb-6 px-2">
          <span className="text-gray-600">Total:</span>
          <span className="text-indigo-600 text-xl">{totalEth.toFixed(4)} ETH</span>
        </div>

        {/* --- STATUS MESSAGES --- */}
        {status === 'processing' && (
          <div className="bg-yellow-50 text-yellow-800 p-4 rounded-xl mb-4 text-sm flex items-center gap-3 border border-yellow-100">
            <Loader2 className="animate-spin text-yellow-600" size={20}/> 
            <span className="font-medium">{statusMsg}</span>
          </div>
        )}
        
        {status === 'error' && (
          <div className="bg-red-50 text-red-800 p-4 rounded-xl mb-4 text-sm flex items-start gap-3 border border-red-100">
            <AlertCircle className="text-red-600 shrink-0" size={20}/>
            <span className="font-medium break-all">{statusMsg}</span>
          </div>
        )}
        
        {status === 'success' && (
          <div className="bg-green-50 text-green-800 p-4 rounded-xl mb-4 text-sm flex items-center gap-3 border border-green-100">
            <CheckCircle className="text-green-600" size={20}/> 
            <span className="font-bold">{statusMsg}</span>
          </div>
        )}

        <button 
          onClick={handleUCPCheckout}
          disabled={status === 'processing' || status === 'success'}
          className={`w-full py-3.5 rounded-xl text-white font-bold transition-all shadow-lg active:scale-95
            ${status === 'processing' 
                ? 'bg-gray-400 cursor-not-allowed shadow-none' 
                : 'bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 shadow-indigo-200'}
          `}
        >
          {status === 'processing' ? 'Processing...' : '🦊 Secure Pay'}
        </button>

        <p className="text-center text-[10px] text-gray-400 mt-4">
            Powered by FastUCP & Ethereum Sepolia
        </p>
      </div>
    </div>
  );
}
// ==================== END: ./components/CheckoutModal.jsx ====================