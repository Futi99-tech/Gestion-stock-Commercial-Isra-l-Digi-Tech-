import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, updateDoc, doc, Timestamp, serverTimestamp, deleteDoc, writeBatch } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Product, UserProfile, Category, Supplier, MovementType } from '../types';
import { Plus, Search, AlertTriangle, Settings, X, ArrowDownLeft, ArrowUpRight, Printer, FileDown, Trash2, Archive, CheckSquare, Square } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { generatePDF } from '../lib/pdfUtils';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Inventory({ profile }: { profile: UserProfile | null }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  
  // Form states
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: '',
    price: 0,
    quantity: 0,
    minStockLevel: 5,
    supplierId: '',
    description: ''
  });

  const [movementData, setMovementData] = useState({
    type: 'IN' as MovementType,
    quantity: 1,
    reason: ''
  });

  useEffect(() => {
    const unsubProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
    });
    const unsubCats = onSnapshot(collection(db, 'categories'), (snapshot) => {
      setCategories(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category)));
    });
    const unsubSupps = onSnapshot(collection(db, 'suppliers'), (snapshot) => {
      setSuppliers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Supplier)));
    });
    return () => {
      unsubProducts();
      unsubCats();
      unsubSupps();
    };
  }, []);

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'products'), {
        ...formData,
        updatedAt: serverTimestamp()
      });
      setIsModalOpen(false);
      setFormData({ name: '', sku: '', category: '', price: 0, quantity: 0, minStockLevel: 5, supplierId: '', description: '' });
    } catch (error) {
      console.error("Error adding product:", error);
    }
  };

  const handleMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !auth.currentUser) return;

    const newQuantity = movementData.type === 'IN' 
      ? selectedProduct.quantity + movementData.quantity 
      : selectedProduct.quantity - movementData.quantity;

    if (newQuantity < 0) {
      alert("Stock insuffisant !");
      return;
    }

    try {
      // 1. Log movement
      await addDoc(collection(db, 'movements'), {
        productId: selectedProduct.id,
        type: movementData.type,
        quantity: movementData.quantity,
        reason: movementData.reason,
        timestamp: serverTimestamp(),
        userId: auth.currentUser.uid
      });

      // 2. Update product quantity
      await updateDoc(doc(db, 'products', selectedProduct.id), {
        quantity: newQuantity,
        updatedAt: serverTimestamp()
      });

      setIsMovementModalOpen(false);
      setMovementData({ type: 'IN', quantity: 1, reason: '' });
    } catch (error) {
      console.error("Error processing movement:", error);
    }
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         p.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesArchive = showArchived ? p.isArchived : !p.isArchived;
    return matchesSearch && matchesArchive;
  });

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredProducts.map(p => p.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    if (!confirm(`Supprimer définitivement ${selectedIds.length} produits ?`)) return;
    try {
      const batch = writeBatch(db);
      selectedIds.forEach(id => {
        batch.delete(doc(db, 'products', id));
      });
      await batch.commit();
      setSelectedIds([]);
    } catch (error) {
      console.error("Error bulk deleting:", error);
    }
  };

  const handleBulkArchive = async (archive: boolean) => {
    try {
      const batch = writeBatch(db);
      selectedIds.forEach(id => {
        batch.update(doc(db, 'products', id), { isArchived: archive });
      });
      await batch.commit();
      setSelectedIds([]);
    } catch (error) {
      console.error("Error bulk archiving:", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Inventaire</h2>
          <p className="text-gray-500">Gérez vos produits et niveaux de stock</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => generatePDF('main-content', 'Inventaire_Stock')}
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
          {profile?.role === 'admin' && (
            <button 
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 no-print"
            >
              <Plus size={20} />
              Ajouter un produit
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200 bg-gray-50/50 flex flex-col md:flex-row justify-between gap-4 no-print">
          <div className="flex items-center gap-4 flex-1">
            <div className="relative max-w-md w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Rechercher par nom ou SKU..." 
                className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button 
              onClick={() => setShowArchived(!showArchived)}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-medium transition-colors border",
                showArchived ? "bg-amber-50 border-amber-200 text-amber-700" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
              )}
            >
              {showArchived ? "Voir Actifs" : "Voir Archivés"}
            </button>
          </div>

          <AnimatePresence>
            {selectedIds.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex items-center gap-2 bg-blue-50 px-4 py-2 rounded-xl border border-blue-100"
              >
                <span className="text-sm font-bold text-blue-700 mr-2">{selectedIds.length} sélectionné(s)</span>
                <button 
                  onClick={() => handleBulkArchive(!showArchived)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-white text-amber-600 border border-amber-200 rounded-lg text-xs font-bold hover:bg-amber-50 transition-colors"
                >
                  <Archive size={14} />
                  {showArchived ? "Désarchiver" : "Archiver"}
                </button>
                {profile?.role === 'admin' && (
                  <button 
                    onClick={handleBulkDelete}
                    className="flex items-center gap-1 px-3 py-1.5 bg-white text-red-600 border border-red-200 rounded-lg text-xs font-bold hover:bg-red-50 transition-colors"
                  >
                    <Trash2 size={14} />
                    Supprimer
                  </button>
                )}
                <button 
                  onClick={() => setSelectedIds([])}
                  className="p-1.5 text-gray-400 hover:text-gray-600"
                >
                  <X size={16} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-6 py-4 w-10 no-print">
                  <button onClick={toggleSelectAll} className="text-gray-400 hover:text-blue-600 transition-colors">
                    {selectedIds.length === filteredProducts.length && filteredProducts.length > 0 ? <CheckSquare size={20} /> : <Square size={20} />}
                  </button>
                </th>
                <th className="px-6 py-4">Produit</th>
                <th className="px-6 py-4">SKU</th>
                <th className="px-6 py-4">Catégorie</th>
                <th className="px-6 py-4">Prix</th>
                <th className="px-6 py-4">Stock</th>
                <th className="px-6 py-4">Statut</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredProducts.map(p => (
                <tr key={p.id} className={cn(
                  "hover:bg-gray-50 transition-colors group",
                  selectedIds.includes(p.id) && "bg-blue-50/50"
                )}>
                  <td className="px-6 py-4 no-print">
                    <button onClick={() => toggleSelect(p.id)} className={cn(
                      "transition-colors",
                      selectedIds.includes(p.id) ? "text-blue-600" : "text-gray-300 hover:text-gray-400"
                    )}>
                      {selectedIds.includes(p.id) ? <CheckSquare size={20} /> : <Square size={20} />}
                    </button>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-gray-900">{p.name}</div>
                    <div className="text-xs text-gray-400 truncate max-w-[200px]">{p.description}</div>
                  </td>
                  <td className="px-6 py-4 text-sm font-mono text-gray-500">{p.sku}</td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 bg-gray-100 text-gray-600 text-[10px] font-bold rounded uppercase">
                      {categories.find(c => c.id === p.category)?.name || p.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-medium text-gray-900">{p.price.toLocaleString()} FC</td>
                  <td className="px-6 py-4">
                    <div className={cn(
                      "font-bold",
                      p.quantity <= p.minStockLevel ? "text-red-600" : "text-gray-900"
                    )}>
                      {p.quantity}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {p.quantity <= p.minStockLevel ? (
                      <span className="flex items-center gap-1 text-red-600 text-xs font-bold">
                        <AlertTriangle size={14} />
                        FAIBLE
                      </span>
                    ) : (
                      <span className="text-emerald-600 text-xs font-bold">EN STOCK</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button 
                        onClick={() => { setSelectedProduct(p); setIsMovementModalOpen(true); }}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Mouvement de stock"
                      >
                        <ArrowDownLeft size={18} />
                      </button>
                      {profile?.role === 'admin' && (
                        <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg transition-colors">
                          <Settings size={18} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Product Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-gray-200 flex justify-between items-center bg-gray-50">
                <h3 className="text-xl font-bold text-gray-900">Nouveau Produit</h3>
                <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={handleAddProduct} className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700">Nom du produit</label>
                  <input 
                    required
                    type="text" 
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700">SKU / Code</label>
                  <input 
                    required
                    type="text" 
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.sku}
                    onChange={e => setFormData({...formData, sku: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700">Catégorie</label>
                  <select 
                    required
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.category}
                    onChange={e => setFormData({...formData, category: e.target.value})}
                  >
                    <option value="">Sélectionner</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700">Prix unitaire (FC)</label>
                  <input 
                    required
                    type="number" 
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.price}
                    onChange={e => setFormData({...formData, price: Number(e.target.value)})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700">Quantité initiale</label>
                  <input 
                    required
                    type="number" 
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.quantity}
                    onChange={e => setFormData({...formData, quantity: Number(e.target.value)})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700">Seuil d'alerte</label>
                  <input 
                    required
                    type="number" 
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.minStockLevel}
                    onChange={e => setFormData({...formData, minStockLevel: Number(e.target.value)})}
                  />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <label className="text-sm font-semibold text-gray-700">Description</label>
                  <textarea 
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 h-24"
                    value={formData.description}
                    onChange={e => setFormData({...formData, description: e.target.value})}
                  ></textarea>
                </div>
                <div className="md:col-span-2 flex justify-end gap-4 pt-4">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-6 py-2 text-gray-600 font-semibold hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    Annuler
                  </button>
                  <button 
                    type="submit"
                    className="px-6 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-100"
                  >
                    Enregistrer le produit
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Movement Modal */}
      <AnimatePresence>
        {isMovementModalOpen && selectedProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
            >
              <div className="p-6 border-b border-gray-200 flex justify-between items-center bg-gray-50">
                <h3 className="text-xl font-bold text-gray-900">Mouvement de Stock</h3>
                <button onClick={() => setIsMovementModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={handleMovement} className="p-6 space-y-6">
                <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                  <p className="text-sm text-blue-600 font-semibold">Produit sélectionné</p>
                  <p className="text-lg font-bold text-blue-900">{selectedProduct.name}</p>
                  <p className="text-sm text-blue-700">Stock actuel : {selectedProduct.quantity}</p>
                </div>

                <div className="flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setMovementData({...movementData, type: 'IN'})}
                    className={cn(
                      "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border-2 transition-all",
                      movementData.type === 'IN' ? "bg-emerald-50 border-emerald-500 text-emerald-700" : "border-gray-100 text-gray-500"
                    )}
                  >
                    <ArrowDownLeft size={20} />
                    Entrée
                  </button>
                  <button 
                    type="button"
                    onClick={() => setMovementData({...movementData, type: 'OUT'})}
                    className={cn(
                      "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border-2 transition-all",
                      movementData.type === 'OUT' ? "bg-red-50 border-red-500 text-red-700" : "border-gray-100 text-gray-500"
                    )}
                  >
                    <ArrowUpRight size={20} />
                    Sortie
                  </button>
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700">Quantité</label>
                  <input 
                    required
                    type="number" 
                    min="1"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={movementData.quantity}
                    onChange={e => setMovementData({...movementData, quantity: Number(e.target.value)})}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700">Raison / Commentaire</label>
                  <input 
                    required
                    type="text" 
                    placeholder="Ex: Réapprovisionnement, Vente client..."
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={movementData.reason}
                    onChange={e => setMovementData({...movementData, reason: e.target.value})}
                  />
                </div>

                <button 
                  type="submit"
                  className={cn(
                    "w-full py-3 text-white font-bold rounded-xl shadow-lg transition-all",
                    movementData.type === 'IN' ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-100" : "bg-red-600 hover:bg-red-700 shadow-red-100"
                  )}
                >
                  Confirmer le mouvement
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
