// ==================== START: ./components/ProductCard.jsx ====================
import React from 'react';
import { Tag } from 'lucide-react';

export default function ProductCard({ product }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
      <div className="h-48 overflow-hidden bg-slate-100 relative">
        <img 
          src={product.image_url || "https://placehold.co/400"} 
          alt={product.name} 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-3 right-3 bg-white/90 backdrop-blur px-2 py-1 rounded-lg text-xs font-bold text-slate-700 shadow-sm">
            {product.price_eth} ETH
        </div>
      </div>
      <div className="p-5">
        <h3 className="text-lg font-bold text-slate-800">{product.name}</h3>
        <p className="mt-2 text-slate-500 text-sm line-clamp-2 leading-relaxed">
          {product.description}
        </p>
        <div className="mt-4 flex items-center text-xs font-medium text-emerald-600 bg-emerald-50 w-fit px-2 py-1 rounded">
          <Tag size={14} className="mr-1" />
          <span>In Stock</span>
        </div>
      </div>
    </div>
  );
}
// ==================== END: ./components/ProductCard.jsx ====================