// ==================== START: ./components/MyOrdersModal.jsx ====================
import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Package, CheckCircle, Clock, X } from 'lucide-react';

export default function MyOrdersModal({ isOpen, onClose }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) fetchOrders();
  }, [isOpen]);

  const fetchOrders = async () => {
    try {
        const res = await api.get('/orders/my-purchases'); 
        setOrders(res.data);
    } catch (error) {
        console.error(error);
    }
  };

  const handleConfirm = async (orderId) => {
    if(!confirm("Do you confirm receipt of the item? Funds will be released to the seller.")) return;
    setLoading(true);
    try {
        await api.post(`/orders/${orderId}/confirm-receipt`);
        alert("Confirmed! Transaction completed.");
        fetchOrders();
    } catch (error) {
        alert("Error: " + error.response?.data?.detail);
    } finally {
        setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-xl w-full max-w-lg relative max-h-[80vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500"><X /></button>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><Package className="text-indigo-600"/> My Orders</h2>
        
        {orders.length === 0 ? <p className="text-gray-500">No orders yet.</p> : (
            <div className="space-y-3">
                {orders.map(order => (
                    <div key={order.id} className="border p-4 rounded-lg flex justify-between items-center bg-gray-50">
                        <div>
                            <p className="font-bold text-sm text-gray-800">{order.id}</p>
                            <p className="text-xs text-gray-500">{order.product_name} - {order.total_price_eth} ETH</p>
                            
                            {/* Status Indicator */}
                            <span className={`text-xs font-bold px-2 py-1 rounded mt-1 inline-block
                                ${order.status === 'completed' ? 'bg-green-100 text-green-700' : 
                                  order.status === 'shipped_pending_confirmation' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                {order.status === 'completed' ? 'Completed' : 
                                 order.status === 'shipped_pending_confirmation' ? 'Shipped (Pending Confirmation)' : 'Processing'}
                            </span>
                        </div>

                        {/* Action Button */}
                        {order.status === 'shipped_pending_confirmation' && (
                            <button 
                                onClick={() => handleConfirm(order.id)}
                                disabled={loading}
                                className="bg-green-600 hover:bg-green-700 text-white text-xs px-3 py-2 rounded-lg flex items-center gap-1"
                            >
                                <CheckCircle size={14}/> {loading ? '...' : 'Confirm Receipt'}
                            </button>
                        )}
                        {order.status === 'paid_locked' && (
                            <div className="text-xs text-gray-400 flex items-center gap-1">
                                <Clock size={14}/> Awaiting Shipment
                            </div>
                        )}
                    </div>
                ))}
            </div>
        )}
      </div>
    </div>
  );
}
// ==================== END: ./components/MyOrdersModal.jsx ====================