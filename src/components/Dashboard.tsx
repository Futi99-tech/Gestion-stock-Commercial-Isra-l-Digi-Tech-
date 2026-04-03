import { useState, useEffect, ReactNode } from 'react';
import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Product, Movement } from '../types';
import { 
  Package, 
  ArrowUpRight, 
  ArrowDownLeft, 
  AlertTriangle,
  History,
  Plus,
  Users,
  Printer,
  FileDown
} from 'lucide-react';
import { motion } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { generatePDF } from '../lib/pdfUtils';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Dashboard() {
  const [stats, setStats] = useState({ totalItems: 0, lowStock: 0, totalValue: 0, recentMovements: 0 });
  const [recentMovements, setRecentMovements] = useState<Movement[]>([]);
  const [products, setProducts] = useState<Record<string, Product>>({});

  useEffect(() => {
    const unsubProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
      let total = 0;
      let low = 0;
      let value = 0;
      const prodMap: Record<string, Product> = {};
      snapshot.docs.forEach(doc => {
        const data = doc.data() as Product;
        prodMap[doc.id] = { id: doc.id, ...data };
        total += data.quantity;
        if (data.quantity <= (data.minStockLevel || 5)) low++;
        value += data.quantity * data.price;
      });
      setProducts(prodMap);
      setStats(prev => ({ ...prev, totalItems: total, lowStock: low, totalValue: value }));
    });

    const q = query(collection(db, 'movements'), orderBy('timestamp', 'desc'), limit(5));
    const unsubMovements = onSnapshot(q, (snapshot) => {
      setRecentMovements(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Movement)));
    });

    return () => {
      unsubProducts();
      unsubMovements();
    };
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-8"
    >
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Tableau de bord</h2>
          <p className="text-gray-500">Aperçu global de votre stock</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => generatePDF('main-content', 'Tableau_de_Bord')}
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Articles en stock" 
          value={stats.totalItems} 
          icon={<Package className="text-blue-600" />} 
          color="blue"
        />
        <StatCard 
          title="Stock faible" 
          value={stats.lowStock} 
          icon={<AlertTriangle className="text-amber-600" />} 
          color="amber"
          alert={stats.lowStock > 0}
        />
        <StatCard 
          title="Valeur totale" 
          value={`${stats.totalValue.toLocaleString()} FC`} 
          icon={<ArrowUpRight className="text-emerald-600" />} 
          color="emerald"
        />
        <StatCard 
          title="Mouvements récents" 
          value={recentMovements.length} 
          icon={<History className="text-indigo-600" />} 
          color="indigo"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200 flex justify-between items-center">
            <h3 className="font-bold text-gray-900">Mouvements récents</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {recentMovements.length > 0 ? recentMovements.map(m => (
              <div key={m.id} className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center",
                    m.type === 'IN' ? "bg-emerald-100 text-emerald-600" : "bg-red-100 text-red-600"
                  )}>
                    {m.type === 'IN' ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{products[m.productId]?.name || "Produit..."}</p>
                    <p className="text-xs text-gray-500">{m.reason}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={cn(
                    "font-bold",
                    m.type === 'IN' ? "text-emerald-600" : "text-red-600"
                  )}>
                    {m.type === 'IN' ? '+' : '-'}{m.quantity}
                  </p>
                  <p className="text-xs text-gray-400">{m.timestamp?.toDate().toLocaleDateString()}</p>
                </div>
              </div>
            )) : (
              <div className="p-8 text-center text-gray-500">Aucun mouvement récent</div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 no-print">
          <h3 className="font-bold text-gray-900 mb-6">Actions rapides</h3>
          <div className="space-y-3">
            <QuickActionButton icon={<Plus size={18} />} label="Ajouter un produit" color="blue" />
            <QuickActionButton icon={<ArrowDownLeft size={18} />} label="Entrée de stock" color="emerald" />
            <QuickActionButton icon={<ArrowUpRight size={18} />} label="Sortie de stock" color="red" />
            <QuickActionButton icon={<Users size={18} />} label="Gérer les fournisseurs" color="gray" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function StatCard({ title, value, icon, color, alert }: { title: string, value: string | number, icon: ReactNode, color: string, alert?: boolean }) {
  const colorClasses: Record<string, string> = {
    blue: 'bg-blue-100',
    amber: 'bg-amber-100',
    emerald: 'bg-emerald-100',
    indigo: 'bg-indigo-100'
  };

  return (
    <div className={cn(
      "bg-white p-6 rounded-2xl shadow-sm border transition-all duration-200",
      alert ? "border-amber-200 bg-amber-50" : "border-gray-200 hover:shadow-md"
    )}>
      <div className="flex justify-between items-start mb-4">
        <div className={cn("p-3 rounded-xl", colorClasses[color])}>
          {icon}
        </div>
        {alert && <div className="px-2 py-1 bg-amber-200 text-amber-800 text-[10px] font-bold rounded uppercase">Alerte</div>}
      </div>
      <p className="text-gray-500 text-sm font-medium mb-1">{title}</p>
      <h4 className="text-2xl font-bold text-gray-900">{value}</h4>
    </div>
  );
}

function QuickActionButton({ icon, label, color }: { icon: ReactNode, label: string, color: string }) {
  return (
    <button className={cn(
      "w-full flex items-center gap-3 p-3 rounded-xl border border-gray-100 transition-all hover:shadow-sm text-gray-700 hover:bg-gray-50"
    )}>
      <div className={cn("p-2 rounded-lg bg-gray-100")}>
        {icon}
      </div>
      <span className="font-medium text-sm">{label}</span>
    </button>
  );
}
