// ==================== START: ./pages/SellerDashboard.jsx ====================
import { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import { Plus, Package, LogOut, Truck, Radio,UploadCloud, CheckCircle, Clock, LayoutGrid, ShoppingBag, TrendingUp } from 'lucide-react';

export default function SellerDashboard() {
  const { user, logout } = useAuth();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [newItem, setNewItem] = useState({ name: '', description: '', price_eth: '', image_url: '' });
  
  const [imageFile, setImageFile] = useState(null); 
  const [previewUrl, setPreviewUrl] = useState(null); 

  useEffect(() => { fetchMyProducts(); fetchMySales(); }, []);
  const fetchMyProducts = async () => { try { const res = await api.get('/products/my-products'); setProducts(res.data); } catch (e) {} };
  const fetchMySales = async () => { try { const res = await api.get('/orders/my-sales'); setOrders(res.data); } catch (e) {} };
  
  // Logic Functions
const handleAddItem = async (e) => {
  e.preventDefault();

  if (!imageFile) {
      alert("Please select an image!");
      return;
  }

  const formData = new FormData();
  formData.append("name", newItem.name);
  formData.append("description", newItem.description);
  formData.append("price_eth", parseFloat(newItem.price_eth)); 
    
    // Add file object
    formData.append("image", imageFile);

  try {
    await api.post('/products/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' } 
    });

    alert('Product added successfully!');
    setIsFormOpen(false);
    // Clear states
    setNewItem({ name: '', description: '', price_eth: '', image_url: '' });
    setImageFile(null);
    setPreviewUrl(null);
    fetchMyProducts();
  } catch (error) {
    console.error("Product add error:", error.response?.data);
        alert('Error: ' + JSON.stringify(error.response?.data?.detail || error.message));
  }
};
const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
        setImageFile(file);
        setPreviewUrl(URL.createObjectURL(file)); 
    }
};
  const handleDeliver = async (id) => { if(!confirm('Confirm?')) return; await api.post(`/orders/${id}/ship`); fetchMySales(); };
  const triggerOracle = async (id) => { alert('Oracle running...'); const res = await api.post(`/orders/${id}/check-tracking-oracle`); if(res.data.action === 'FUNDS_RELEASED') { alert('Confirmed'); fetchMySales(); } };

  const handleRefund = async (id) => {
    if(!confirm('Do you want to cancel the order and refund the buyer?')) return;
    try {
        await api.post(`/orders/${id}/refund`);
        alert("Refund initiated!");
        fetchMySales();
    } catch (error) {
        alert("Error: " + (error.response?.data?.detail || error.message));
    }
};
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      
      {/* 1. Navbar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-30 px-8 py-4 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-lg shadow-indigo-200 shadow-md">
            <LayoutGrid className="text-white w-5 h-5" />
          </div>
          <span className="font-bold text-gray-800 text-lg">Seller<span className="text-indigo-600">Pro</span></span>
        </div>
        <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-gray-700">{user?.email}</p>
                <p className="text-xs text-gray-400">Verified Merchant</p>
            </div>
            <button onClick={logout} className="bg-red-50 text-red-600 p-2 rounded-lg hover:bg-red-100 transition"><LogOut size={20}/></button>
        </div>
      </nav>

      <div className="flex-1 max-w-7xl w-full mx-auto p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN (2/3) - PRODUCTS */}
        <div className="lg:col-span-2 space-y-6">
            
            {/* Stats Card */}
            <div className="bg-indigo-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden flex justify-between items-center">
                <div className="relative z-10">
                    <h2 className="text-2xl font-bold mb-1">Store Summary</h2>
                    <p className="text-indigo-200 text-sm">Your sales performance and active products.</p>
                    <div className="flex gap-6 mt-6">
                        <div>
                            <p className="text-xs text-indigo-300 font-bold uppercase">Total Products</p>
                            <p className="text-2xl font-bold">{products.length}</p>
                        </div>
                        <div>
                            <p className="text-xs text-indigo-300 font-bold uppercase">Active Orders</p>
                            <p className="text-2xl font-bold">{orders.length}</p>
                        </div>
                    </div>
                </div>
                <div className="absolute right-0 bottom-0 opacity-10"><TrendingUp size={150}/></div>
            </div>

            {/* Product List Header + Button */}
            <div className="flex justify-between items-end">
                <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2"><ShoppingBag className="text-indigo-600"/> Product Catalog</h3>
                <button onClick={() => setIsFormOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-full shadow-lg shadow-indigo-200 transition active:scale-95 flex items-center gap-2 font-bold text-sm">
                    <Plus size={16}/> New Product
                </button>
            </div>

            {/* Form */}
            {isFormOpen && (
                <div className="bg-white p-6 rounded-2xl shadow-lg border border-indigo-100 animate-fade-in">
                    <h4 className="font-bold text-lg mb-4 text-gray-800">Product Information</h4>
                    <form onSubmit={handleAddItem} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <input placeholder="Product Name" className="bg-gray-50 border p-3 rounded-xl w-full focus:ring-2 focus:ring-indigo-500 outline-none" value={newItem.name} onChange={e => setNewItem({...newItem, name: e.target.value})} />
                            <input placeholder="Price (ETH)" type="number" step="0.0001" className="bg-gray-50 border p-3 rounded-xl w-full focus:ring-2 focus:ring-indigo-500 outline-none" value={newItem.price_eth} onChange={e => setNewItem({...newItem, price_eth: e.target.value})} />
                        </div>

                        <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition cursor-pointer relative">
                                <input 
                                    type="file" 
                                    accept="image/*" 
                                    onChange={handleFileChange} 
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                                {previewUrl ? (
                                    <div className="relative h-32 w-full">
                                        <img src={previewUrl} className="h-full w-full object-contain rounded-lg" />
                                        <p className="text-xs text-gray-400 mt-1">Click to change</p>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-4 text-gray-500">
                                        <UploadCloud className="mb-2" size={32} />
                                        <p className="text-sm font-bold">Select or Drag Image</p>
                                        <p className="text-xs">PNG, JPG, GIF (Max 5MB)</p>
                                    </div>
                                )}
                            </div>
                        
                        <textarea placeholder="Description" className="bg-gray-50 border p-3 rounded-xl w-full h-24 focus:ring-2 focus:ring-indigo-500 outline-none" value={newItem.description} onChange={e => setNewItem({...newItem, description: e.target.value})} />
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setIsFormOpen(false)} className="text-gray-500 hover:bg-gray-100 px-4 py-2 rounded-lg">Cancel</button>
                            <button type="submit" className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-bold">Save</button>
                        </div>
                    </form>
                </div>
            )}

            {/* Product Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {products.map(product => <ProductCard key={product.id} product={product} />)}
            </div>
        </div>

        {/* RIGHT COLUMN (1/3) - ORDERS (STICKY) */}
        <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-100 sticky top-28">
                <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2 border-b pb-4">
                    <Truck className="text-orange-500"/> Order Flow
                </h3>
                
                <div className="space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar">
                    {orders.length === 0 && <p className="text-center text-gray-400 py-10">No pending orders.</p>}
                    
                    {orders.map(order => (
                        <div key={order.id} className="bg-gray-50 p-4 rounded-xl border border-gray-200 hover:border-indigo-300 transition group relative overflow-hidden">
                            {/* Decorative Line */}
                            <div className={`absolute left-0 top-0 bottom-0 w-1 ${order.status === 'completed' ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                            
                            <div className="flex justify-between items-start mb-2 pl-2">
                                <div>
                                    <p className="font-bold text-gray-800 text-sm">{order.product_json}</p>
                                    <p className="text-[10px] text-gray-400 font-mono">{order.id.substring(0, 15)}...</p>
                                </div>
                                <span className="bg-white border text-indigo-600 text-xs font-bold px-2 py-1 rounded-md shadow-sm">{order.total_price_eth} ETH</span>
                            </div>

                            {/* STATUS BUTTONS */}
                            <div className="mt-3 pl-2">
                                {order.status === 'paid_locked' && (
                                    <div className="flex gap-2">
                                        <button onClick={() => handleDeliver(order.id)} className="flex-1 bg-orange-500 hover:bg-orange-600 text-white py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 shadow-md transition">
                                            <Package size={14}/> Ship It
                                        </button>

                                        <button onClick={() => handleRefund(order.id)} className="bg-red-100 hover:bg-red-200 text-red-600 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center transition" title="Cancel & Refund">
                                            <LogOut size={14}/>
                                        </button>
                                    </div>
                                )}
                                {order.status === 'refunded' && (
                                    <div className="bg-red-100 text-red-700 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2">
                                        <LogOut size={14}/> Refunded
                                    </div>
                                )}
                                {order.status === 'shipped_pending_confirmation' && (
                                    <button onClick={() => triggerOracle(order.id)} className="w-full bg-purple-600 hover:bg-purple-700 text-white py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 shadow-md transition animate-pulse">
                                        <Radio size={14}/> Oracle Check
                                    </button>
                                )}
                                {(order.status === 'completed' || order.status === 'shipped_released') && (
                                    <div className="bg-green-100 text-green-700 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2">
                                        <CheckCircle size={14}/> Completed
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
}
// ==================== END: ./pages/SellerDashboard.jsx ====================