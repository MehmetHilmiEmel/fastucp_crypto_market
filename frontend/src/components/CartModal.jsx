// ==================== START: ./components/CartModal.jsx ====================
import { useCart } from '../context/CartContext';
import { X, Trash2, Plus, Minus } from 'lucide-react';

export default function CartModal() {
  const { cart, isCartModalOpen, setIsCartModalOpen, addToCart, decreaseQuantity, removeFromCart, totalEth } = useCart();

  if (!isCartModalOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-xl w-96 shadow-2xl relative">
        <button onClick={() => setIsCartModalOpen(false)} className="absolute top-4 right-4 text-gray-500 hover:text-black">
          <X size={20} />
        </button>

        <h2 className="text-xl font-bold mb-4">🛒 My Cart</h2>

        {cart.length === 0 ? (
          <p className="text-gray-500 text-center py-4">Your cart is empty.</p>
        ) : (
          <div className="max-h-60 overflow-y-auto space-y-3 mb-4">
            {cart.map((item) => (
              <div key={item.id} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg border">
                <div className="flex-1">
                  <p className="font-bold text-sm text-gray-800">{item.name}</p>
                  <p className="text-xs text-indigo-600 font-bold">{item.price_eth} ETH</p>
                </div>
                
                {/* Qty Control */}
                <div className="flex items-center gap-2 bg-white border rounded px-1">
                  <button onClick={() => decreaseQuantity(item.id)} className="p-1 hover:bg-gray-100 rounded"><Minus size={14}/></button>
                  <span className="text-sm font-bold w-4 text-center">{item.quantity}</span>
                  <button onClick={() => addToCart(item)} className="p-1 hover:bg-gray-100 rounded"><Plus size={14}/></button>
                </div>

                <button onClick={() => removeFromCart(item.id)} className="ml-2 text-red-500 hover:text-red-700">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-between text-lg font-bold mb-6 border-t pt-2">
            <span>Total:</span>
            <span className="text-indigo-600">{totalEth.toFixed(4)} ETH</span>
        </div>

        <button 
          onClick={() => setIsCartModalOpen(false)} 
          className="w-full bg-gray-800 text-white py-2 rounded-lg hover:bg-gray-900"
        >
          Close & Continue
        </button>
      </div>
    </div>
  );
}
// ==================== END: ./components/CartModal.jsx ====================