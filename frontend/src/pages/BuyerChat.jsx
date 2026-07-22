// ==================== START: ./pages/BuyerChat.jsx ====================
import { useState, useEffect, useRef } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import CheckoutModal from '../components/CheckoutModal';
import MyOrdersModal from '../components/MyOrdersModal';
import CartModal from '../components/CartModal';
import { Send, ShoppingCart, Bot, LogOut, Package, CreditCard, Edit3, MoreVertical, Sparkles } from 'lucide-react';

export default function BuyerChat() {
  const { logout } = useAuth();
  const { addToCart: contextAddToCart, setIsCheckoutOpen, setIsCartModalOpen } = useCart();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([{ role: 'ai', content: 'Hello! I am your UCP Assistant. What are you looking for today? (e.g., "Red shirt")' }]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const messagesEndRef = useRef(null);
  
  // Logic Functions
  const scrollToBottom = () => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); };
  useEffect(scrollToBottom, [messages]);
  const handleSend = async (e) => { e.preventDefault(); if (!input.trim()) return; const userMsg = { role: 'user', content: input }; setMessages(prev => [...prev, userMsg]); setInput(''); setIsLoading(true); try { const res = await api.post('/agent/chat', { message: userMsg.content }); setMessages(prev => [...prev, { role: 'ai', content: res.data.reply, products: res.data.products }]); } catch (e) { setMessages(prev => [...prev, { role: 'ai', content: 'Error connecting to AI.' }]); } finally { setIsLoading(false); } };
  const handleAddToCart = (product) => { contextAddToCart(product); setMessages(prev => [...prev, { role: 'system', content: `✅ "${product.name}" added to cart.`, buttons: [{ label: "Edit Cart", action: "open_cart_modal", icon: <Edit3 size={14}/> }, { label: "Checkout", action: "start_checkout", icon: <CreditCard size={14}/> }] }]); };
  const handleAction = (action) => { if (action === "open_cart_modal") setIsCartModalOpen(true); else if (action === "start_checkout") { setMessages(prev => [...prev, { role: 'user', content: 'I want to checkout.' }]); setTimeout(() => { setMessages(prev => [...prev, { role: 'ai', content: 'Delivery details received.\n📍 Address: Default Registered Address\n\nSelect payment method:', buttons: [{ label: "🦊 Pay with MetaMask", action: "pay_with_metamask", icon: <CreditCard size={14}/> }] }]); }, 600); } else if (action === "pay_with_metamask") setIsCheckoutOpen(true); };

const handlePaymentSuccess = () => {
    setMessages(prev => [...prev, {
        role: 'system',
        content: '✅ PAYMENT CONFIRMED!\n\nOrder sent to seller and funds locked in Smart Contract. \n\n📦 Status: Preparing...',
        buttons: [
            { label: "View Orders", action: "view_orders", icon: <Package size={14}/> }
        ]
    }]);
  };


  return (
    <div className="flex flex-col h-screen bg-[#F0F2F5] font-sans">
      
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md border-b border-gray-200 px-6 py-4 flex justify-between items-center sticky top-0 z-30">
        <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white shadow-lg">
                <Bot size={24} />
            </div>
            <div>
                <h1 className="font-bold text-gray-800 text-lg leading-tight">UCP AI Assistant</h1>
                <p className="text-xs text-green-500 font-bold flex items-center gap-1"><span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span> Online</p>
            </div>
        </div>
        <div className="flex gap-2">
            <button onClick={() => setIsOrdersOpen(true)} className="bg-white border hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-full flex gap-2 items-center text-sm font-medium transition shadow-sm">
                <Package size={16}/> My Orders
            </button>
            <button onClick={logout} className="p-2 text-gray-400 hover:text-red-500 transition bg-gray-100 rounded-full"><LogOut size={20}/></button>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
            
            {msg.role !== 'user' && msg.role !== 'system' && (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex-shrink-0 flex items-center justify-center text-white mr-2 mt-1 shadow-sm">
                    <Sparkles size={14} />
                </div>
            )}

            <div className={`max-w-[85%] sm:max-w-[70%] p-4 shadow-sm relative ${
              msg.role === 'user' 
                ? 'bg-indigo-600 text-white rounded-2xl rounded-tr-none' 
                : msg.role === 'system'
                ? 'bg-gray-200/60 backdrop-blur text-gray-600 text-sm rounded-xl mx-auto border border-gray-200 w-full text-center'
                : 'bg-white text-gray-800 rounded-2xl rounded-tl-none border border-gray-100'
            }`}>
              <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
              
              {/* PRODUCT CARD (IN CHAT) */}
              {msg.products && msg.products.length > 0 && (
                <div className="mt-4 flex flex-col gap-3">
                  {msg.products.map(p => (
                    <div key={p.id} className="bg-white p-3 rounded-xl border border-gray-100 flex gap-4 items-center shadow-sm hover:shadow-md transition-shadow group">
                      <div className="w-16 h-16 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                        <img src={p.image_url} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-gray-900 truncate">{p.name}</h4>
                          <p className="text-xs text-gray-500 line-clamp-1">{p.description}</p>
                          <p className="text-sm text-indigo-600 font-bold mt-1">{p.price_eth} ETH</p>
                      </div>
                      <button onClick={() => handleAddToCart(p)} className="bg-indigo-100 text-indigo-700 hover:bg-indigo-600 hover:text-white p-3 rounded-full transition-colors shadow-sm">
                        <ShoppingCart size={18}/>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* BUTTONS */}
              {msg.buttons && (
                  <div className={`mt-4 flex flex-wrap gap-2 ${msg.role === 'system' ? 'justify-center' : ''}`}>
                      {msg.buttons.map((btn, i) => (
                          <button key={i} onClick={() => handleAction(btn.action)} className="flex items-center gap-2 px-5 py-2.5 bg-white border border-indigo-100 text-indigo-700 rounded-xl text-xs font-bold shadow-sm hover:shadow-md hover:bg-indigo-50 transition transform hover:-translate-y-0.5">
                              {btn.icon} {btn.label}
                          </button>
                      ))}
                  </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
            <div className="flex justify-start">
                 <div className="bg-white px-4 py-3 rounded-2xl rounded-tl-none border border-gray-100 shadow-sm flex gap-1 items-center">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-75"></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-150"></span>
                 </div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* INPUT AREA */}
      <div className="bg-white p-4 border-t border-gray-200">
        <form onSubmit={handleSend} className="max-w-4xl mx-auto flex gap-3 items-center bg-gray-100 px-2 py-2 rounded-full border border-transparent focus-within:border-indigo-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-100 transition-all">
            <button type="button" className="p-2 text-gray-400 hover:text-indigo-500 transition"><MoreVertical size={20}/></button>
            <input 
                className="flex-1 bg-transparent border-none focus:ring-0 text-gray-700 placeholder-gray-400 px-2"
                placeholder="Search for a product..." 
                value={input} 
                onChange={(e) => setInput(e.target.value)} 
            />
            <button type="submit" disabled={isLoading} className="bg-indigo-600 text-white p-3 rounded-full hover:bg-indigo-700 disabled:bg-gray-400 shadow-lg shadow-indigo-200 transition-transform active:scale-95">
                <Send size={20} className={isLoading ? 'opacity-50' : 'ml-0.5'} />
            </button>
        </form>
        <p className="text-center text-[10px] text-gray-400 mt-2">AI Agent may produce inaccurate information.</p>
      </div>

      {/* MODALS */}
<CheckoutModal onSuccess={handlePaymentSuccess} />
  
  <MyOrdersModal isOpen={isOrdersOpen} onClose={() => setIsOrdersOpen(false)} />
  <CartModal />
    </div>
  );
}
// ==================== END: ./pages/BuyerChat.jsx ====================