import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, deleteDoc, doc, writeBatch } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Category, UserProfile } from '../types';
import { Plus, Tag, Trash2, X, Printer, FileDown, Archive, CheckSquare, Square } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { generatePDF } from '../lib/pdfUtils';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Categories({ profile }: { profile: UserProfile | null }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '' });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showArchived, setShowArchived] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'categories'), (snapshot) => {
      setCategories(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category)));
    });
    return () => unsub();
  }, []);

  const SUGGESTED_CATEGORIES = [
    { name: 'Électronique', description: 'Appareils électroniques, gadgets et accessoires' },
    { name: 'Alimentation', description: 'Produits alimentaires et boissons' },
    { name: 'Vêtements', description: 'Habillements, chaussures et accessoires de mode' },
    { name: 'Quincaillerie', description: 'Outils et matériaux de construction' },
    { name: 'Cosmétiques', description: 'Produits de beauté et de soins personnels' },
    { name: 'Papeterie', description: 'Fournitures de bureau et articles scolaires' },
    { name: 'Pharmacie', description: 'Médicaments et produits de santé' },
    { name: 'Maison', description: 'Articles ménagers et décoration' },
  ];

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'categories'), formData);
      setIsModalOpen(false);
      setFormData({ name: '', description: '' });
    } catch (error) {
      console.error("Error adding category:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer cette catégorie ?")) return;
    try {
      await deleteDoc(doc(db, 'categories', id));
    } catch (error) {
      console.error("Error deleting category:", error);
    }
  };

  const filteredCategories = categories.filter(c => showArchived ? c.isArchived : !c.isArchived);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    if (!confirm(`Supprimer définitivement ${selectedIds.length} catégories ?`)) return;
    try {
      const batch = writeBatch(db);
      selectedIds.forEach(id => {
        batch.delete(doc(db, 'categories', id));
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
        batch.update(doc(db, 'categories', id), { isArchived: archive });
      });
      await batch.commit();
      setSelectedIds([]);
    } catch (error) {
      console.error("Error bulk archiving:", error);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Catégories</h2>
          <p className="text-gray-500">Organisez vos produits par types</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowArchived(!showArchived)}
            className={cn(
              "px-4 py-2.5 rounded-xl text-sm font-semibold transition-all border no-print",
              showArchived ? "bg-amber-50 border-amber-200 text-amber-700" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
            )}
          >
            {showArchived ? "Voir Actifs" : "Voir Archivés"}
          </button>
          <button 
            onClick={() => generatePDF('main-content', 'Categories')}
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
              Ajouter une catégorie
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center justify-between bg-blue-50 px-6 py-4 rounded-2xl border border-blue-100 no-print"
          >
            <div className="flex items-center gap-4">
              <span className="text-lg font-bold text-blue-700">{selectedIds.length} catégorie(s) sélectionnée(s)</span>
              <div className="h-6 w-px bg-blue-200 mx-2" />
              <button 
                onClick={() => handleBulkArchive(!showArchived)}
                className="flex items-center gap-2 px-4 py-2 bg-white text-amber-600 border border-amber-200 rounded-xl font-bold hover:bg-amber-50 transition-all shadow-sm"
              >
                <Archive size={18} />
                {showArchived ? "Désarchiver" : "Archiver"}
              </button>
              {profile?.role === 'admin' && (
                <button 
                  onClick={handleBulkDelete}
                  className="flex items-center gap-2 px-4 py-2 bg-white text-red-600 border border-red-200 rounded-xl font-bold hover:bg-red-50 transition-all shadow-sm"
                >
                  <Trash2 size={18} />
                  Supprimer
                </button>
              )}
            </div>
            <button 
              onClick={() => setSelectedIds([])}
              className="p-2 text-gray-400 hover:text-gray-600"
            >
              <X size={24} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCategories.map(cat => (
          <div 
            key={cat.id} 
            onClick={() => toggleSelect(cat.id)}
            className={cn(
              "bg-white p-6 rounded-2xl shadow-sm border transition-all group relative cursor-pointer",
              selectedIds.includes(cat.id) ? "border-blue-500 ring-2 ring-blue-100 bg-blue-50/30" : "border-gray-200 hover:shadow-md"
            )}
          >
            <div className="absolute top-4 right-4 no-print">
              {selectedIds.includes(cat.id) ? (
                <CheckSquare className="text-blue-600" size={24} />
              ) : (
                <Square className="text-gray-200 group-hover:text-gray-300" size={24} />
              )}
            </div>
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
                <Tag size={24} />
              </div>
              {profile?.role === 'admin' && !selectedIds.length && (
                <button 
                  onClick={(e) => { e.stopPropagation(); handleDelete(cat.id); }}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={18} />
                </button>
              )}
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-1">{cat.name}</h3>
            <p className="text-gray-500 text-sm">{cat.description || "Aucune description"}</p>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
            >
              <div className="p-6 border-b border-gray-200 flex justify-between items-center bg-gray-50">
                <h3 className="text-xl font-bold text-gray-900">Nouvelle Catégorie</h3>
                <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={handleAdd} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700">Suggestions rapides</label>
                  <div className="flex flex-wrap gap-2 py-2">
                    {SUGGESTED_CATEGORIES.map((s) => (
                      <button
                        key={s.name}
                        type="button"
                        onClick={() => setFormData({ name: s.name, description: s.description })}
                        className="px-3 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded-full hover:bg-blue-100 hover:text-blue-600 transition-colors"
                      >
                        {s.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700">Nom de la catégorie</label>
                  <input 
                    required
                    type="text" 
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700">Description</label>
                  <textarea 
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 h-24"
                    value={formData.description}
                    onChange={e => setFormData({...formData, description: e.target.value})}
                  ></textarea>
                </div>
                <div className="flex justify-end gap-4 pt-4">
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
                    Enregistrer
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
