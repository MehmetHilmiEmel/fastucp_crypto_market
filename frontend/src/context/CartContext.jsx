import { createContext, useState, useContext } from 'react';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isCartModalOpen, setIsCartModalOpen] = useState(false); // New Modal State

  // Add Product (Increase quantity if exists)
  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        // If exists, increase quantity
        return prev.map(item => 
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      } else {
        // If not, add new (quantity: 1)
        return [...prev, { ...product, quantity: 1 }];
      }
    });
    // If we want to open the cart modal automatically: setIsCartModalOpen(true);
  };

  // Decrease Quantity / Remove
  const decreaseQuantity = (productId) => {
    setCart(prev => prev.map(item => {
      if (item.id === productId) {
        return { ...item, quantity: item.quantity - 1 };
      }
      return item;
    }).filter(item => item.quantity > 0)); // Remove if 0
  };

  const removeFromCart = (productId) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const clearCart = () => setCart([]);

  // Total Amount (Quantity * Price)
  const totalEth = cart.reduce((sum, item) => sum + (item.price_eth * item.quantity), 0);

  return (
    <CartContext.Provider value={{ 
      cart, addToCart, decreaseQuantity, removeFromCart, clearCart, 
      totalEth, 
      isCheckoutOpen, setIsCheckoutOpen,
      isCartModalOpen, setIsCartModalOpen 
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);