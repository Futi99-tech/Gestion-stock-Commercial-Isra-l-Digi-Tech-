import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Movement, Product } from '../types';
import { ArrowDownLeft, ArrowUpRight, History, Search, Printer, FileDown } from 'lucide-react';
import { motion } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { generatePDF } from '../lib/pdfUtils';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Movements() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [products, setProducts] = useState<Record<string, Product>>({});
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'movements'), orderBy('timestamp', 'desc'), limit(50));
    const unsubMovements = onSnapshot(q, (snapshot) => {
      setMovements(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Movement)));
    });

    const unsubProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
      const prodMap: Record<string, Product> = {};
      snapshot.docs.forEach(doc => {
        prodMap[doc.id] = { id: doc.id, ...doc.data() } as Product;
      });
      setProducts(prodMap);
    });

    return () => {
      unsubMovements();
      unsubProducts();
    };
  }, []);

  const filteredMovements = movements.filter(m => 
    products[m.productId]?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.reason.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Historique des mouvements</h2>
          <p className="text-gray-500">Suivi détaillé des entrées et sorties de stock</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => generatePDF('main-content', 'Historique_Mouvements')}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-gray-700 border border-gray-200 rounded-xl font-semibold hover:bg-gray-50 transition-all shadow-sm no-print"
          >
            <FileDown size={20} />
            PDF
          </button>
          <button 
            onClick={() => window.print()}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-gray-700 border border-gray-200 rounded-xl font-semibold hover:bg-gray-50 transition-all shadow-sm no-print"
          >
            <Printer size={20} />
            Imprimer
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200 bg-gray-50/50">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Rechercher par produit ou raison..." 
              className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-6 py-4">Date & Heure</th>
                <th className="px-6 py-4">Produit</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Quantité</th>
                <th className="px-6 py-4">Raison</th>
                <th className="px-6 py-4">Utilisateur</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredMovements.map(m => (
                <tr key={m.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {m.timestamp?.toDate().toLocaleString('fr-FR')}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-gray-900">
                      {products[m.productId]?.name || "Produit supprimé"}
                    </div>
                    <div className="text-xs text-gray-400">{products[m.productId]?.sku}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className={cn(
                      "inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold uppercase",
                      m.type === 'IN' ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                    )}>
                      {m.type === 'IN' ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}
                      {m.type === 'IN' ? 'Entrée' : 'Sortie'}
                    </div>
                  </td>
                  <td className="px-6 py-4 font-bold text-gray-900">
                    {m.quantity}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {m.reason}
                  </td>
                  <td className="px-6 py-4 text-xs text-gray-400">
                    ID: {m.userId.slice(0, 8)}...
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredMovements.length === 0 && (
            <div className="p-12 text-center">
              <History className="w-12 h-12 text-gray-200 mx-auto mb-4" />
              <p className="text-gray-500">Aucun mouvement enregistré</p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
