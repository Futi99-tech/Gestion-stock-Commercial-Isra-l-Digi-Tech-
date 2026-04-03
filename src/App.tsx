import * as React from 'react';
import { useState, useEffect, ReactNode } from 'react';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from './lib/firebase';
import { UserProfile } from './types';
import { 
  LayoutDashboard, 
  Package, 
  Users, 
  LogOut, 
  AlertTriangle,
  History,
  Tag,
  Truck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Import components
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import Movements from './components/Movements';
import Categories from './components/Categories';
import Suppliers from './components/Suppliers';
import UserManagement from './components/UserManagement';

const InventoryAny = Inventory as any;
const CategoriesAny = Categories as any;
const SuppliersAny = Suppliers as any;

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Main App ---
export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists()) {
            setProfile({ id: firebaseUser.uid, ...userDoc.data() } as UserProfile);
          } else {
            const newProfile: Omit<UserProfile, 'id'> = {
              name: firebaseUser.displayName || 'Utilisateur',
              email: firebaseUser.email || '',
              role: firebaseUser.email === 'israelvangu99@gmail.com' ? 'admin' : 'staff'
            };
            await setDoc(doc(db, 'users', firebaseUser.uid), newProfile);
            setProfile({ id: firebaseUser.uid, ...newProfile });
          }
        } catch (error) {
          console.error("Error fetching profile:", error);
        }
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-900 p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8 text-center"
        >
          <div className="w-20 h-20 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Package className="w-10 h-10 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Israël DIGI-TECH Stock</h1>
          <p className="text-gray-500 mb-8">Gestion intelligente de votre inventaire commercial</p>
          <button 
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-white border-2 border-gray-200 rounded-xl font-semibold text-gray-700 hover:bg-gray-50 hover:border-blue-300 transition-all group"
          >
            <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
            Se connecter avec Google
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r border-gray-200 flex flex-col sticky top-0 h-screen no-print">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <Package className="text-white w-6 h-6" />
              </div>
              <span className="font-bold text-gray-900 leading-tight">Israël DIGI-TECH</span>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-1">
            <NavItem 
              icon={<LayoutDashboard size={20} />} 
              label="Tableau de bord" 
              active={activeTab === 'dashboard'} 
              onClick={() => setActiveTab('dashboard')} 
            />
            <NavItem 
              icon={<Package size={20} />} 
              label="Inventaire" 
              active={activeTab === 'inventory'} 
              onClick={() => setActiveTab('inventory')} 
            />
            <NavItem 
              icon={<History size={20} />} 
              label="Mouvements" 
              active={activeTab === 'movements'} 
              onClick={() => setActiveTab('movements')} 
            />
            <NavItem 
              icon={<Tag size={20} />} 
              label="Catégories" 
              active={activeTab === 'categories'} 
              onClick={() => setActiveTab('categories')} 
            />
            <NavItem 
              icon={<Truck size={20} />} 
              label="Fournisseurs" 
              active={activeTab === 'suppliers'} 
              onClick={() => setActiveTab('suppliers')} 
            />
            {profile?.role === 'admin' && (
              <NavItem 
                icon={<Users size={20} />} 
                label="Utilisateurs" 
                active={activeTab === 'users'} 
                onClick={() => setActiveTab('users')} 
              />
            )}
          </nav>

          <div className="p-4 border-t border-gray-200">
            <div className="flex items-center gap-3 mb-4 px-2">
              <img 
                src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} 
                className="w-10 h-10 rounded-full border border-gray-200"
                alt="Avatar"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{user.displayName}</p>
                <p className="text-xs text-gray-500 uppercase tracking-wider">{profile?.role}</p>
              </div>
            </div>
            <button 
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              <LogOut size={20} />
              <span className="font-medium">Déconnexion</span>
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          <div id="main-content" className="p-8 max-w-7xl mx-auto">
            <AnimatePresence mode="wait">
              {activeTab === 'dashboard' && <Dashboard key="dashboard" />}
              {activeTab === 'inventory' && <InventoryAny key="inventory" profile={profile} />}
              {activeTab === 'movements' && <Movements key="movements" />}
              {activeTab === 'categories' && <CategoriesAny key="categories" profile={profile} />}
              {activeTab === 'suppliers' && <SuppliersAny key="suppliers" profile={profile} />}
              {activeTab === 'users' && <UserManagement key="users" />}
            </AnimatePresence>
          </div>
        </main>
      </div>
    );
}

function NavItem({ icon, label, active, onClick }: { icon: ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200",
        active 
          ? "bg-blue-50 text-blue-700 shadow-sm" 
          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
      )}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  );
}
