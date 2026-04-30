import { useState, useEffect } from 'react';
import { auth, signIn, logOut, db, handleFirestoreError, OperationType } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  setDoc, 
  doc, 
  serverTimestamp,
  updateDoc,
  deleteDoc,
  addDoc,
  arrayUnion,
  getDoc,
  getDocs
} from 'firebase/firestore';
import { 
  Wallet, 
  Users, 
  Plus, 
  ArrowRight, 
  ShieldCheck, 
  Handshake, 
  History, 
  Compass,
  LogOut,
  Trash2,
  Calendar,
  CheckCircle2,
  Database,
  Smartphone,
  CreditCard,
  Check,
  Camera,
  User as UserIcon,
  Globe,
  Lock,
  Edit2,
  ArrowLeft,
  Share2,
  Star
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---
interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  bio?: string;
}

interface XitikiGroup {
  id: string;
  name: string;
  description: string;
  contributionAmount: number;
  currency: string;
  frequency: string;
  ownerId: string;
  memberIds: string[];
  payoutOrder: string[];
  currentTurnIndex: number;
  status: 'draft' | 'active' | 'completed';
  isPublic: boolean;
  memberLimit: number;
  ownerPhone: string;
  passcode?: string;
  createdAt: any;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState<XitikiGroup[]>([]);
  const [view, setView] = useState<'dashboard' | 'explore' | 'create' | 'details' | 'profile'>('dashboard');
  const [selectedGroup, setSelectedGroup] = useState<XitikiGroup | null>(null);
  const [totalSaved, setTotalSaved] = useState(0);

  useEffect(() => {
    if (!user) return;
    
    // Calculate total saved across groups (simplified mock logic for now or real query)
    // For a real app, we'd query all contributions by user, but let's aggregate from groups
    const total = groups.reduce((acc, g) => acc + (g.memberIds.includes(user.uid) ? g.contributionAmount : 0), 0);
    setTotalSaved(total);
  }, [groups, user]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
      if (u) {
        // Ensure user profile exists
        initUserProfile(u);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'groups'),
      where('memberIds', 'array-contains', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const gData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as XitikiGroup));
      setGroups(gData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'groups');
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const joinId = params.get('join');
    if (joinId && user) {
      const fetchGroup = async () => {
        try {
          const gDoc = await getDoc(doc(db, 'groups', joinId));
          if (gDoc.exists()) {
            const gData = { id: gDoc.id, ...gDoc.data() } as XitikiGroup;
            setSelectedGroup(gData);
            setView('details');
            window.history.replaceState({}, '', window.location.pathname);
          }
        } catch (err) {
          console.error("Error fetching invited group", err);
        }
      };
      fetchGroup();
    }
  }, [user]);

  const initUserProfile = async (u: User) => {
    try {
      const userRef = doc(db, 'users', u.uid);
      const userSnap = await getDoc(userRef);
      
      if (!userSnap.exists()) {
        const newProfile = {
          uid: u.uid,
          displayName: u.displayName || 'Xitikero',
          email: u.email || '',
          photoURL: u.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.uid}`,
          createdAt: serverTimestamp()
        };
        await setDoc(userRef, newProfile);
        setProfile(newProfile as any);
      } else {
        setProfile({ id: userSnap.id, ...userSnap.data() } as any);
      }
    } catch (err) {
      console.error("Error setting user profile:", err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return <LandingPage onLogin={signIn} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 max-w-md mx-auto relative overflow-hidden shadow-2xl ring-1 ring-slate-200">
      {/* Floating Logo - Upper Right */}
      <div className="absolute top-4 right-4 z-50 pointer-events-none">
        <Data4MozLogo className="w-12 h-12" />
      </div>

      {user && (
        <header className="p-6 bg-white border-b border-slate-100 flex justify-between items-center sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setView('profile')}
              className="relative group"
            >
              <UserAvatar src={profile?.photoURL} className="w-10 h-10 border-2 border-emerald-500/20 group-hover:border-emerald-500 transition-all" />
              <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-0.5 rounded-full border-2 border-white">
                <Edit2 size={8} />
              </div>
            </button>
            <div>
              <h1 className="text-xl font-black text-slate-800 leading-tight">Olá, {profile?.displayName?.split(' ')[0] || 'Xitikero'}</h1>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Poupança e Confiança</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 pr-12">
            <button 
              onClick={logOut}
              className="p-2 text-slate-300 hover:text-red-500 transition-colors"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>
      )}

      <main className="p-4 mb-12">
        <AnimatePresence mode="wait">
          {view === 'dashboard' && (
            <Dashboard 
              groups={groups} 
              onSelectGroup={(g) => { setSelectedGroup(g); setView('details'); }} 
              onCreateClick={() => setView('create')}
            />
          )}

          {view === 'create' && user && (
        <CreateGroup 
          userId={user.uid} 
          groups={groups}
          onBack={() => setView('dashboard')} 
          onCreated={() => setView('dashboard')} 
        />
      )}

          {view === 'details' && selectedGroup && (
            <GroupDetails 
              group={selectedGroup} 
              onBack={() => setView('dashboard')} 
              userId={user.uid}
            />
          )}
          
          {view === 'explore' && <ExploreGroups />}

          {view === 'profile' && profile && (
            <ProfileView 
              profile={profile} 
              onBack={() => setView('dashboard')} 
              onUpdate={() => {
                if (user) initUserProfile(user);
              }}
            />
          )}
        </AnimatePresence>

        {/* Small Footer Credit */}
        <div className="mt-12 mb-8 flex flex-col items-center gap-2 opacity-50">
          <p className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Uma criação da</p>
          <div className="flex items-center gap-2 grayscale group hover:grayscale-0 transition-all duration-500">
            <Data4MozLogo className="w-6 h-6 opacity-60 group-hover:opacity-100 transition-opacity" />
            <span className="text-sm font-black text-slate-500 tracking-tighter transition-colors group-hover:text-emerald-700">Data4Moz</span>
          </div>
        </div>
      </main>

      {/* Navigation */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-slate-100 px-8 py-3 flex justify-between items-center shadow-lg z-30">
        <NavButton active={view === 'dashboard'} onClick={() => setView('dashboard')} icon={<Wallet />} label="Início" />
        <NavButton active={view === 'explore'} onClick={() => setView('explore')} icon={<Compass />} label="Explorar" />
        <NavButton active={view === 'create'} onClick={() => setView('create')} icon={<Plus />} label="Novo" />
        <NavButton active={view === 'profile'} onClick={() => setView('profile')} icon={<UserIcon />} label="Perfil" />
      </nav>
    </div>
  );
}

// --- Components ---

function Data4MozLogo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <div className={`relative ${className} shrink-0`}>
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
        {/* Outer segmented ring */}
        <path d="M 50 10 A 40 40 0 0 1 84.64 30" fill="none" stroke="#059669" strokeWidth="12" strokeLinecap="round" />
        <path d="M 84.64 30 A 40 40 0 0 1 60 88.74" fill="none" stroke="#F59E0B" strokeWidth="12" strokeLinecap="round" />
        <path d="M 60 88.74 A 40 40 0 0 1 15.36 30" fill="none" stroke="#DC2626" strokeWidth="12" strokeLinecap="round" />
        <path d="M 15.36 30 A 40 40 0 0 1 50 10" fill="none" stroke="#059669" strokeWidth="12" strokeLinecap="round" />
        
        {/* Inner white circle */}
        <circle cx="50" cy="50" r="28" fill="white" />
        
        {/* Inner bars */}
        <rect x="38" y="58" width="8" height="8" rx="2" fill="#1e293b" />
        <rect x="50" y="48" width="8" height="18" rx="2" fill="#059669" />
        <rect x="62" y="38" width="8" height="28" rx="2" fill="#F59E0B" />
      </svg>
    </div>
  );
}

function NavButton({ active, icon, label, onClick }: { active: boolean, icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center gap-1 transition-all ${active ? 'text-emerald-600 scale-110' : 'text-slate-400'}`}>
      {icon}
      <span className="text-[10px] font-medium uppercase tracking-wider">{label}</span>
    </button>
  );
}

function LandingPage({ onLogin }: { onLogin: () => void }) {
  return (
    <div className="min-h-screen bg-emerald-700 flex flex-col items-center justify-between p-10 text-white relative overflow-hidden max-w-md mx-auto shadow-2xl">
      {/* Visual background layers */}
      <div className="absolute top-[-5%] left-[-10%] w-72 h-72 bg-emerald-600 rounded-full blur-[80px] opacity-60" />
      <div className="absolute bottom-[-10%] right-[-10%] w-80 h-80 bg-amber-400 rounded-full blur-[100px] opacity-20" />

      {/* Internal Logo positioning */}
      <div className="absolute top-6 right-6 z-50">
        <div className="bg-white/10 backdrop-blur-md p-2 rounded-full border border-white/20 shadow-xl">
          <Data4MozLogo className="w-10 h-10" />
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center text-center space-y-10 z-10 w-full pt-20">
        <motion.div
           initial={{ scale: 0.8, opacity: 0 }}
           animate={{ scale: 1, opacity: 1 }}
           className="w-32 h-32 bg-white flex items-center justify-center rounded-[42px] shadow-2xl mb-4"
        >
           <Wallet className="text-emerald-700" size={64} strokeWidth={2.5} />
        </motion.div>
        
        <div>
          <h1 className="text-7xl font-black italic tracking-tighter mb-4 leading-[0.8] drop-shadow-md">XITIKI.</h1>
          <p className="text-emerald-50 text-xl font-medium max-w-[280px] mx-auto opacity-95 leading-tight tracking-tight">
            A forma mais inteligente de poupar e confiar com os seus amigos.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 w-full">
          <div className="bg-white/10 p-4 rounded-3xl backdrop-blur-sm border border-white/10">
            <ShieldCheck className="mx-auto mb-1 text-emerald-300" size={20} />
            <p className="text-[8px] font-black uppercase tracking-widest text-emerald-100">Seguro</p>
          </div>
          <div className="bg-white/10 p-4 rounded-3xl backdrop-blur-sm border border-white/10">
            <Users className="mx-auto mb-1 text-emerald-300" size={20} />
            <p className="text-[8px] font-black uppercase tracking-widest text-emerald-100">Comum</p>
          </div>
          <div className="bg-white/10 p-4 rounded-3xl backdrop-blur-sm border border-white/10">
            <Handshake className="mx-auto mb-1 text-emerald-300" size={20} />
            <p className="text-[8px] font-black uppercase tracking-widest text-emerald-100">Confiança</p>
          </div>
        </div>
      </div>

      <div className="w-full space-y-4 z-10">
        <button 
          onClick={onLogin}
          className="w-full bg-white text-emerald-800 p-6 rounded-[32px] font-black text-xl shadow-2xl flex items-center justify-center gap-3 active:scale-95 transition-all group"
        >
          <Compass size={24} className="group-hover:rotate-45 transition-transform" />
          Começar Agora
        </button>
        <p className="text-[11px] font-bold text-emerald-100/50 text-center uppercase tracking-widest">
          Moçambique • Poupança • Confiança
        </p>
      </div>
    </div>
  );
}

function Dashboard({ groups, onSelectGroup, onCreateClick }: { groups: XitikiGroup[], onSelectGroup: (g: XitikiGroup) => void, onCreateClick: () => void }) {
  const participationScore = groups.length > 0 ? Math.min(groups.length * 25, 100) : 0;
  const statusLabel = groups.length > 0 ? "Activo" : "Inactivo";
  const progressText = groups.length > 0 ? `Participação: ${participationScore}%` : "Inicie o seu primeiro Xitiki";

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="space-y-6"
    >
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-emerald-700 text-white rounded-2xl p-5 relative overflow-hidden shadow-lg group">
          <div className="relative z-10">
            <p className="text-emerald-100/80 text-[10px] font-bold uppercase tracking-widest mb-1">Círculos Activos</p>
            <p className="text-3xl font-black">{groups.length}</p>
          </div>
          <Users className="absolute right-[-10px] bottom-[-10px] text-emerald-600 opacity-30 group-hover:scale-110 transition-transform" size={80} />
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-5 relative overflow-hidden shadow-sm group">
          <div className="relative z-10">
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">Próxima Poupança</p>
            <p className="text-2xl font-black text-slate-800">
              {groups.length > 0 ? groups[0].contributionAmount.toLocaleString() : '0'} <span className="text-xs font-medium text-slate-400">MZN</span>
            </p>
          </div>
          <div className="absolute right-2 bottom-2 p-1 bg-emerald-50 rounded-full">
            <CheckCircle2 className="text-emerald-500" size={16} />
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex justify-between items-end mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-tight">O Seu Histórico</h2>
            <p className={`text-4xl font-black leading-none ${groups.length > 0 ? 'text-slate-900' : 'text-slate-300'}`}>{statusLabel}</p>
          </div>
          <div className={`h-10 w-10 rounded-2xl flex items-center justify-center ${groups.length > 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-300'}`}>
            <Wallet size={24} />
          </div>
        </div>
        
        <div className="w-full bg-slate-50 h-3 rounded-full overflow-hidden mb-2">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${participationScore}%` }}
            className="h-full bg-emerald-500"
          />
        </div>
        <p className="text-[10px] font-bold text-slate-400 uppercase">{progressText}</p>
      </div>

      <div className="flex justify-between items-center px-1">
        <h2 className="text-xl font-black text-slate-800">Seus Círculos</h2>
        <div className="flex gap-2">
          <button onClick={onCreateClick} className="bg-emerald-50 p-2.5 rounded-xl text-emerald-600 active:scale-90 transition-all">
            <Plus size={20} />
          </button>
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-100 rounded-[32px] p-10 text-center">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="text-slate-300" size={32} />
          </div>
          <p className="text-slate-900 font-bold mb-1">Nada por aqui ainda</p>
          <p className="text-slate-400 text-xs mb-6 px-4">Crie um grupo com amigos ou explore círculos públicos para começar a poupar.</p>
          <div className="flex flex-col gap-2">
            <button 
              onClick={onCreateClick}
              className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-emerald-100 active:scale-95 transition-all text-sm"
            >
              Criar o meu Círculo
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map(group => (
            <motion.div 
              key={group.id}
              whileTap={{ scale: 0.98 }}
              onClick={() => onSelectGroup(group)}
              className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-bold text-slate-800 group-hover:text-emerald-700 transition-colors">{group.name}</h3>
                  <p className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                    <Calendar size={10} /> {group.frequency === 'monthly' ? 'Mensal' : group.frequency === 'weekly' ? 'Semanal' : 'Diário'}
                  </p>
                </div>
                <div className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold">
                  {group.contributionAmount.toLocaleString()} MZN
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex -space-x-2">
                  {group.memberIds.slice(0, 4).map((m, i) => (
                    <UserAvatar 
                      key={m} 
                      src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${m}`} 
                      className="w-8 h-8 border-2 border-white" 
                    />
                  ))}
                  {group.memberIds.length > 4 && (
                    <div className="w-8 h-8 rounded-full border-2 border-white bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-400">
                      +{group.memberIds.length - 4}
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-bold text-slate-400 uppercase leading-none mb-1">Membros</p>
                  <div className="flex items-center gap-1 justify-end">
                    {group.passcode && <Lock size={10} className="text-amber-500" />}
                    <p className="text-xs font-black text-slate-800">
                      {group.memberIds.length} / {group.memberLimit || 20}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

function CreateGroup({ onBack, onCreated, userId, groups }: { onBack: () => void, onCreated: () => void, userId: string, groups: XitikiGroup[] }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    amount: 1000,
    frequency: 'monthly',
    isPublic: true,
    memberLimit: 5,
    ownerPhone: '',
    passcode: ''
  });
  const [loading, setLoading] = useState(false);

  const ownedGroups = groups.filter(g => g.ownerId === userId && g.status !== 'completed');
  const canCreate = ownedGroups.length < 1;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate) {
      alert('Você já tem um círculo activo. Cada utilizador só pode gerir um círculo de cada vez.');
      return;
    }
    setLoading(true);
    try {
      const gId = `group_${Date.now()}`;
      await setDoc(doc(db, 'groups', gId), {
        id: gId,
        name: formData.name,
        description: formData.description,
        contributionAmount: formData.amount,
        frequency: formData.frequency,
        isPublic: formData.isPublic,
        memberLimit: formData.memberLimit,
        ownerPhone: formData.ownerPhone,
        passcode: formData.passcode || null,
        ownerId: userId,
        memberIds: [userId],
        payoutOrder: [userId],
        currentTurnIndex: 0,
        status: 'draft',
        createdAt: serverTimestamp(),
        currency: 'MZN'
      });
      onCreated();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'groups');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div className="flex items-center gap-3 mb-2">
        <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-full"><ArrowRight className="rotate-180" /></button>
        <h2 className="text-xl font-bold">Iniciar um Xitiki</h2>
      </div>

      {!canCreate && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex gap-3 text-amber-800">
          <Lock size={20} className="shrink-0" />
          <div className="text-xs">
            <p className="font-bold uppercase mb-1">Mecanismo de Segurança</p>
            <p className="opacity-80">Você já possui um círculo activo ({ownedGroups[0].name}). Para garantir a integridade do sistema, cada xitikero só pode gerir um círculo por vez.</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className={`space-y-5 ${!canCreate ? 'opacity-50 pointer-events-none' : ''}`}>
        <div>
          <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5 ml-1">Nome do Grupo</label>
          <input 
            type="text" 
            required
            placeholder="Poupança Familiar, Amigos do Mercado..."
            className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-bold"
            value={formData.name}
            onChange={e => setFormData({...formData, name: e.target.value})}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5 ml-1">Contacto</label>
            <input 
              type="tel" 
              required
              placeholder="Ex: 84XXXXXXX"
              className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-bold"
              value={formData.ownerPhone}
              onChange={e => setFormData({...formData, ownerPhone: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5 ml-1">Pin de Segurança (Opcional)</label>
            <input 
              type="password" 
              placeholder="Ex: 1234"
              className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-bold"
              value={formData.passcode}
              onChange={e => setFormData({...formData, passcode: e.target.value})}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5 ml-1">Contribuição (MZN)</label>
            <input 
              type="number" 
              required
              className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-bold text-lg"
              value={formData.amount}
              onChange={e => setFormData({...formData, amount: parseInt(e.target.value)})}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5 ml-1">Limite de Membros: {formData.memberLimit}</label>
            <div className="h-[58px] bg-white border border-slate-200 rounded-xl px-4 flex flex-col justify-center">
              <input 
                type="range"
                min="2"
                max="12"
                className="w-full accent-emerald-600"
                value={formData.memberLimit}
                onChange={e => setFormData({...formData, memberLimit: parseInt(e.target.value)})}
              />
              <div className="flex justify-between text-[8px] font-bold text-slate-400 mt-1">
                <span>2</span>
                <span>12</span>
              </div>
            </div>
          </div>
        </div>

        <div>
           <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5 ml-1">Frequência</label>
           <div className="grid grid-cols-3 gap-2">
              {[ {id: 'daily', label: 'Diário'}, {id: 'weekly', label: 'Semanal'}, {id: 'monthly', label: 'Mensal'} ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFormData({...formData, frequency: f.id})}
                  className={`p-3 rounded-lg text-xs font-bold transition-all border ${formData.frequency === f.id ? 'bg-emerald-600 text-white border-emerald-600 shadow-md' : 'bg-white text-slate-500 border-slate-200'}`}
                >
                  {f.label}
                </button>
              ))}
           </div>
        </div>

        <div>
           <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5 ml-1">Privacidade</label>
           <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFormData({...formData, isPublic: true})}
                className={`p-4 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-2 ${formData.isPublic ? 'bg-emerald-50 text-emerald-700 border-emerald-500' : 'bg-white text-slate-500 border-slate-200'}`}
              >
                <Globe size={16} /> Público
              </button>
              <button
                type="button"
                onClick={() => setFormData({...formData, isPublic: false})}
                className={`p-4 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-2 ${!formData.isPublic ? 'bg-slate-800 text-white border-slate-800 shadow-md' : 'bg-white text-slate-500 border-slate-200'}`}
              >
                <Lock size={16} /> Privado
              </button>
           </div>
        </div>

        <div className="pt-4">
          <button 
            type="submit" 
            disabled={loading || !canCreate}
            className="w-full bg-emerald-700 text-white p-5 rounded-2xl font-bold text-lg shadow-xl active:scale-95 transition-all disabled:opacity-50"
          >
            {loading ? 'A criar...' : 'Criar Grupo'}
          </button>
        </div>
      </form>
    </motion.div>
  );
}

function GroupDetails({ group: initialGroup, onBack, userId }: { group: XitikiGroup, onBack: () => void, userId: string }) {
  const [group, setGroup] = useState<XitikiGroup>(initialGroup);
  const isOwner = group.ownerId === userId;
  const isMember = group.memberIds.includes(userId);
  const [loading, setLoading] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'mpesa' | 'emola' | 'mkesh' | 'bank' | 'visa' | null>(null);
  const [paymentPhone, setPaymentPhone] = useState('');
  const [paymentRef, setPaymentRef] = useState('');
  const [contributions, setContributions] = useState<any[]>([]);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'groups', initialGroup.id), (docSnap) => {
      if (docSnap.exists()) {
        setGroup({ id: docSnap.id, ...docSnap.data() } as XitikiGroup);
      }
    });
    return () => unsubscribe();
  }, [initialGroup.id]);

  useEffect(() => {
    const q = query(
      collection(db, 'groups', group.id, 'contributions'),
      where('cycleIndex', '==', group.currentTurnIndex)
    );
    const unsubscribe = onSnapshot(q, (snap) => {
      setContributions(snap.docs.map(doc => doc.data()));
    });
    return () => unsubscribe();
  }, [group.id, group.currentTurnIndex]);

  const handleActivate = async () => {
    if (!isOwner) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, 'groups', group.id), {
        status: 'active'
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `groups/${group.id}`);
    } finally {
      setLoading(false);
    }
  };

  const isFull = group.memberIds.length >= (group.memberLimit || 20);

  const handleJoin = async () => {
    if (isFull) {
      alert('Este círculo já atingiu o limite máximo de membros.');
      return;
    }

    if (group.passcode) {
      const enteredPass = prompt('Este círculo é protegido. Insira o PIN de acesso:');
      if (enteredPass !== group.passcode) {
        alert('PIN incorrecto. Acesso negado.');
        return;
      }
    }

    setLoading(true);
    try {
      const groupRef = doc(db, 'groups', group.id);
      await updateDoc(groupRef, {
        memberIds: arrayUnion(userId),
        payoutOrder: arrayUnion(userId)
      });
      alert('Bem-vindo ao círculo!');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `groups/${group.id}`);
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async () => {
    const inviteLink = `${window.location.origin}?join=${group.id}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Xitiki: ${group.name}`,
          text: `Junta-te ao meu círculo de poupança no Xitiki!`,
          url: inviteLink,
        });
      } catch (err) {
        console.log('Error sharing', err);
      }
    } else {
      navigator.clipboard.writeText(inviteLink);
      alert('Link de convite copiado para a área de transferência!');
    }
  };

  const validatePayment = () => {
    if (!paymentMethod) return "Selecione um método de pagamento";
    
    if (['mpesa', 'emola', 'mkesh'].includes(paymentMethod)) {
      if (!paymentPhone) return "O número de telefone é obrigatório";
      const cleanPhone = paymentPhone.replace(/\s+/g, '');
      if (cleanPhone.length !== 9) return "O número deve ter 9 dígitos";
      
      const prefix = cleanPhone.substring(0, 2);
      if (paymentMethod === 'mpesa' && !['84', '85'].includes(prefix)) {
        return "M-Pesa exige um número Vodacom (84 ou 85)";
      }
      if (paymentMethod === 'emola' && !['86', '87'].includes(prefix)) {
        return "E-Mola exige um número Movitel (86 ou 87)";
      }
      if (paymentMethod === 'mkesh' && !['82', '83'].includes(prefix)) {
        return "m-Kesh exige um número Tmcel (82 ou 83)";
      }
    }

    if (paymentMethod === 'bank' && !paymentRef) {
      return "A referência da transação é obrigatória para transferências";
    }

    return null;
  };

  const handleContribute = async () => {
    const error = validatePayment();
    if (error) {
      alert(error);
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'groups', group.id, 'contributions'), {
        groupId: group.id,
        userId: userId,
        amount: group.contributionAmount,
        paymentMethod: paymentMethod,
        phoneNumber: paymentPhone.replace(/\s+/g, '') || null,
        reference: paymentRef || null,
        timestamp: serverTimestamp(),
        cycleIndex: group.currentTurnIndex
      });
      setShowPayment(false);
      setPaymentMethod(null);
      setPaymentPhone('');
      setPaymentRef('');
      alert('Contribuição realizada com sucesso!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `groups/${group.id}/contributions`);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!isOwner || group.status !== 'draft') return;
    if (!confirm('Tem a certeza que deseja eliminar este círculo?')) return;
    
    setLoading(true);
    try {
      await deleteDoc(doc(db, 'groups', group.id));
      onBack();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `groups/${group.id}`);
    } finally {
      setLoading(false);
    }
  };

  const isCycleComplete = contributions.length === group.memberIds.length;
  const isTurnOfCurrentMember = group.payoutOrder[group.currentTurnIndex] === userId;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <button 
            onClick={onBack}
            className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100 active:scale-90 transition-all font-bold"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-lg font-black text-slate-800 leading-tight truncate max-w-[150px]">{group.name}</h2>
            <div className="flex items-center gap-1.5">
               <div className={`w-1.5 h-1.5 rounded-full ${group.status === 'active' ? 'bg-emerald-500' : 'bg-slate-300'}`} />
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{group.status}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => {
              const text = `Junta-te ao meu círculo de Xitiki: ${group.name}!`;
              if (navigator.share) {
                navigator.share({ title: 'Xitiki', text, url: window.location.href });
              } else {
                alert(text);
              }
            }}
            className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl active:scale-90 transition-all"
          >
            <Share2 size={20} />
          </button>
          {isOwner && group.status === 'draft' && (
            <button 
              onClick={handleDelete}
              className="p-3 bg-red-50 text-red-500 rounded-2xl active:scale-90 transition-all"
            >
              <Trash2 size={20} />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-1">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Valor do Pote</p>
          <p className="text-xl font-black text-slate-900 leading-none">
            {(group.contributionAmount * group.memberIds.length).toLocaleString()} <span className="text-[10px] text-slate-400 font-bold">MZN</span>
          </p>
        </div>
        <div className="bg-emerald-600 p-5 rounded-3xl shadow-lg shadow-emerald-100 space-y-1">
          <p className="text-[10px] font-black text-emerald-100 uppercase tracking-widest">Recebe Hoje</p>
          <p className="text-sm font-black text-white leading-tight truncate">
            {group.memberIds[group.currentTurnIndex] === userId ? 'TU' : `Membro ${group.memberIds[group.currentTurnIndex].slice(0, 8)}`}
          </p>
        </div>
      </div>

      <div className="bg-slate-800 text-white p-5 rounded-3xl shadow-xl flex items-center justify-between">
        <div>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Contacto de Confiança</p>
          <p className="text-lg font-black">{group.ownerPhone}</p>
        </div>
        <div className="p-3 bg-white/10 rounded-2xl">
          <Smartphone size={24} className="text-emerald-400" />
        </div>
      </div>

      {isTurnOfCurrentMember && isCycleComplete && group.status === 'active' && (
        <motion.div 
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          className="bg-amber-100 border-2 border-amber-400 p-6 rounded-3xl text-center space-y-3"
        >
          <div className="w-16 h-16 bg-amber-400 rounded-full flex items-center justify-center mx-auto text-white shadow-lg">
            <CheckCircle2 size={32} />
          </div>
          <h3 className="text-xl font-black text-amber-900">É a Sua Vez!</h3>
          <p className="text-sm text-amber-800">Todos contribuíram. O valor de <b>{(group.contributionAmount * group.memberIds.length).toLocaleString()} MZN</b> está pronto para si.</p>
        </motion.div>
      )}

      {!isMember && (
        <button 
          onClick={handleJoin}
          disabled={loading || isFull}
          className="w-full bg-emerald-600 text-white p-4 rounded-2xl font-bold shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
        >
          {loading ? 'A processar...' : isFull ? 'Círculo Completo' : 'Juntar-se ao Círculo'}
        </button>
      )}

      {isOwner && isCycleComplete && group.status === 'active' && (
        <button 
          onClick={async () => {
            setLoading(true);
            try {
              const nextIndex = (group.currentTurnIndex + 1) % group.memberIds.length;
              await updateDoc(doc(db, 'groups', group.id), {
                currentTurnIndex: nextIndex
              });
              alert('Novo turno iniciado!');
            } catch (err) {
              handleFirestoreError(err, OperationType.UPDATE, `groups/${group.id}`);
            } finally {
              setLoading(false);
            }
          }}
          disabled={loading}
          className="w-full bg-emerald-700 text-white p-4 rounded-2xl font-bold shadow-xl active:scale-95 transition-all disabled:opacity-50"
        >
          {loading ? 'A processar...' : 'Iniciar Próximo Turno'}
        </button>
      )}

      {isMember && group.status === 'active' && !isCycleComplete && (
        <button 
          onClick={() => setShowPayment(true)}
          className="w-full bg-emerald-600 text-white p-4 rounded-2xl font-bold shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all"
        >
          <Wallet size={20} />
          Fazer Contribuição
        </button>
      )}

      <AnimatePresence>
        {showPayment && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed inset-0 z-50 flex items-end justify-center p-4 bg-black/40 backdrop-blur-sm"
            onClick={() => { setShowPayment(false); setPaymentMethod(null); setPaymentPhone(''); setPaymentRef(''); }}
          >
            <div 
              className="bg-white w-full max-w-md rounded-t-[40px] p-8 space-y-6 shadow-2xl overflow-y-auto max-h-[90vh]"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-xl font-black text-slate-800">Pagamento</h3>
                  <p className="text-xs text-slate-400 font-bold uppercase">Ciclo de {group.name}</p>
                </div>
                <button onClick={() => { setShowPayment(false); setPaymentMethod(null); setPaymentPhone(''); setPaymentRef(''); }} className="p-2 bg-slate-50 rounded-full">
                  <ArrowRight className="rotate-90 text-slate-400" size={20} />
                </button>
              </div>

              <div className="bg-emerald-50 p-4 rounded-2xl flex items-center justify-between border border-emerald-100">
                <span className="text-sm font-bold text-emerald-700">Total a Pagar:</span>
                <span className="text-xl font-black text-emerald-900">{group.contributionAmount.toLocaleString()} MZN</span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'mpesa', label: 'M-Pesa', color: 'bg-red-50 text-red-600', icon: <Smartphone size={18} /> },
                  { id: 'emola', label: 'e-Mola', color: 'bg-orange-50 text-orange-600', icon: <Smartphone size={18} /> },
                  { id: 'mkesh', label: 'm-Kesh', color: 'bg-yellow-50 text-yellow-600', icon: <Smartphone size={18} /> },
                  { id: 'bank', label: 'Banco', color: 'bg-blue-50 text-blue-600', icon: <Database size={18} /> }
                ].map(method => (
                  <button
                    key={method.id}
                    onClick={() => { setPaymentMethod(method.id as any); setPaymentPhone(''); setPaymentRef(''); }}
                    className={`p-3 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all ${paymentMethod === method.id ? 'border-emerald-500 bg-emerald-50' : 'border-slate-100'}`}
                  >
                    <div className={`p-2 rounded-xl ${method.color}`}>
                      {method.icon}
                    </div>
                    <span className="text-[10px] font-bold">{method.label}</span>
                  </button>
                ))}
              </div>

              <AnimatePresence>
                {paymentMethod && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="space-y-4 overflow-hidden pt-2"
                  >
                    {['mpesa', 'emola', 'mkesh'].includes(paymentMethod) && (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <label className="block text-xs font-bold text-slate-500 ml-1">Número de Telefone</label>
                          <div className="relative">
                            <Smartphone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input 
                              type="tel" 
                              placeholder="84... / 85... / 82..."
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 pl-12 text-sm font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
                              value={paymentPhone}
                              onChange={e => setPaymentPhone(e.target.value)}
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="block text-xs font-bold text-slate-500 ml-1">Referência (Opcional)</label>
                          <input 
                            type="text" 
                            placeholder="ID da transação"
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
                            value={paymentRef}
                            onChange={e => setPaymentRef(e.target.value)}
                          />
                        </div>
                        <p className="text-[10px] text-slate-400 italic px-2 text-center">Será exibido um prompt para inserir o seu PIN no telemóvel.</p>
                      </div>
                    )}

                    {paymentMethod === 'bank' && (
                      <div className="space-y-4">
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 italic text-[11px] text-slate-500">
                          Transferência Bancária: Envie o valor para o NIB 0001 0000 0000 0000 000 e anexe a referência abaixo.
                        </div>
                        <div className="space-y-2">
                          <label className="block text-xs font-bold text-slate-500 ml-1">Ref. da Transação</label>
                          <input 
                            type="text" 
                            placeholder="Introduza a referência"
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
                            value={paymentRef}
                            onChange={e => setPaymentRef(e.target.value)}
                          />
                        </div>
                      </div>
                    )}

                    <button
                      disabled={loading}
                      onClick={handleContribute}
                      className="w-full bg-emerald-700 text-white p-5 rounded-2xl font-black shadow-xl disabled:opacity-50 active:scale-95 transition-all flex items-center justify-center gap-3"
                    >
                      {loading && <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />}
                      {loading ? 'Processando...' : 'Confirmar e Pagar'}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div>
        <div className="flex justify-between items-center mb-3 px-1">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ordem de Recebimento</h3>
          {isMember && (
            <button 
              onClick={handleInvite}
              className="text-xs font-bold text-emerald-600 px-3 py-1 bg-emerald-50 rounded-full hover:bg-emerald-100 active:scale-95 transition-all flex items-center gap-1"
            >
              <Users size={12} />
              Convidar
            </button>
          )}
        </div>
        
        <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm">
          {group.memberIds.map((m, i) => {
            const isWinner = i === group.currentTurnIndex;
            const isMe = m === userId;
            return (
              <div 
                key={m} 
                className={`p-4 flex items-center justify-between transition-colors ${isWinner ? 'bg-emerald-50' : 'bg-white'} ${i !== group.memberIds.length - 1 ? 'border-b border-slate-50' : ''}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black transition-all ${isWinner ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-100' : 'bg-slate-100 text-slate-400'}`}>
                    {i + 1}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className={`text-sm font-bold ${isMe ? 'text-emerald-700' : 'text-slate-800'}`}>
                        {isMe ? 'Tu' : `Membro ${m.slice(0, 5)}`}
                      </p>
                      {isMe && <span className="bg-emerald-100 text-emerald-700 text-[8px] px-1.5 py-0.5 rounded-md font-black uppercase">Tu</span>}
                    </div>
                    <p className={`text-[10px] font-black uppercase tracking-wider ${isWinner ? 'text-emerald-600' : 'text-slate-400'}`}>
                      {isWinner ? 'A Receber Agora' : i < group.currentTurnIndex ? 'Ciclo Concluído' : 'Aguardando Turno'}
                    </p>
                  </div>
                </div>
                {isWinner && (
                  <motion.div 
                    animate={{ scale: [1, 1.1, 1] }} 
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="bg-emerald-600 shadow-md text-white p-2.5 rounded-2xl"
                  >
                    <Star size={16} fill="currentColor" />
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {isMember && (
        <div className="bg-white rounded-[32px] border border-slate-100 p-6 space-y-6 shadow-sm">
          <div className="space-y-2">
             <div className="flex justify-between items-center px-1">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Painel de Contribuições</h3>
              <span className="text-[10px] bg-emerald-100 px-2.5 py-1 rounded-full font-black text-emerald-700 uppercase">
                {contributions.length}/{group.memberIds.length} Pagos
              </span>
            </div>
            <div className="w-full bg-slate-50 h-3 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${(contributions.length / group.memberIds.length) * 100}%` }}
                className="h-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
              />
            </div>
          </div>

          <div className="bg-slate-50 rounded-3xl p-2 space-y-1">
            {group.memberIds.map((m, i) => {
              const paid = contributions.find(c => c.userId === m);
              return (
                <div key={m} className={`flex items-center justify-between p-3 rounded-2xl transition-all ${paid ? 'bg-white shadow-sm' : 'opacity-50'}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-[10px] font-black ${paid ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-400'}`}>
                      {paid ? <Check size={14} strokeWidth={4} /> : i + 1}
                    </div>
                    <span className={`text-xs font-bold ${paid ? 'text-slate-800' : 'text-slate-500'}`}>
                      {m === userId ? 'Tu' : `Membro ${m.slice(0, 4)}`}
                    </span>
                  </div>
                  {paid ? (
                    <div className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg uppercase">Pago</div>
                  ) : (
                    <div className="text-[9px] font-black text-slate-300 uppercase">Pendente</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isOwner && group.status === 'draft' && (
        <button 
          onClick={handleActivate}
          disabled={loading}
          className="w-full bg-emerald-600 text-white p-4 rounded-xl font-bold shadow-lg mt-4 disabled:opacity-50 active:scale-95 transition-all"
        >
          {loading ? 'A Activar...' : 'Activar Círculo'}
        </button>
      )}
    </motion.div>
  );
}

function ExploreGroups() {
  const [exploreGroups, setExploreGroups] = useState<XitikiGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const q = query(
          collection(db, 'groups'), 
          where('isPublic', '==', true),
          where('status', '==', 'draft')
        );
        const snap = await getDocs(q);
        const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as XitikiGroup));
        setExploreGroups(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-4"
    >
      <h2 className="text-xl font-bold mb-4">Explorar Círculos Públicos</h2>
      {loading ? (
        <div className="p-12 text-center text-slate-400">A carregar círculos...</div>
      ) : exploreGroups.length === 0 ? (
        <div className="p-12 text-center text-slate-400">Nenhum círculo público disponível de momento.</div>
      ) : (
          exploreGroups.map(g => {
            const isFull = g.memberIds.length >= (g.memberLimit || 20);
            return (
              <div key={g.id} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center group">
                <div>
                  <h3 className="font-bold text-slate-800">{g.name}</h3>
                  <div className="flex items-center gap-2">
                    <p className="text-[10px] text-slate-500 font-bold uppercase">{g.contributionAmount.toLocaleString()} MZN</p>
                    <span className="text-[10px] text-slate-300">•</span>
                    <p className={`text-[10px] font-bold uppercase ${isFull ? 'text-amber-500' : 'text-emerald-500'}`}>
                      {g.memberIds.length} / {g.memberLimit || 20} Membros
                    </p>
                  </div>
                </div>
                <button 
                  disabled={isFull}
                  onClick={async () => {
                    if (isFull) return;
                    
                    if (g.passcode) {
                      const enteredPass = prompt('Este círculo é protegido. Insira o PIN de acesso:');
                      if (enteredPass !== g.passcode) {
                        alert('PIN incorrecto.');
                        return;
                      }
                    }

                    try {
                      const groupRef = doc(db, 'groups', g.id);
                      await updateDoc(groupRef, {
                        memberIds: arrayUnion(auth.currentUser?.uid),
                        payoutOrder: arrayUnion(auth.currentUser?.uid)
                      });
                      alert('Bem-vindo ao círculo!');
                    } catch (err) {
                      handleFirestoreError(err, OperationType.UPDATE, `groups/${g.id}`);
                    }
                  }}
                  className={`px-4 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest active:scale-90 transition-all border-2 flex items-center gap-2 ${isFull ? 'bg-slate-50 border-slate-100 text-slate-300' : 'bg-emerald-50 border-emerald-100 text-emerald-700 shadow-sm shadow-emerald-50'}`}
                >
                  {isFull ? <Lock size={12} /> : g.passcode ? <><Lock size={12} /> Aderir</> : 'Aderir'}
                </button>
              </div>
            );
          })
      )}
    </motion.div>
  );
}

function UserAvatar({ src, className = "w-12 h-12" }: { src?: string, className?: string }) {
  return (
    <div className={`rounded-full bg-slate-200 overflow-hidden flex items-center justify-center shrink-0 ${className}`}>
      {src ? (
        <img src={src} referrerPolicy="no-referrer" alt="Avatar" className="w-full h-full object-cover" />
      ) : (
        <UserIcon className="text-slate-400" size={20} />
      )}
    </div>
  );
}

function ProfileView({ profile, onBack, onUpdate }: { profile: UserProfile, onBack: () => void, onUpdate: () => void }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    displayName: profile.displayName,
    bio: profile.bio || '',
    photoURL: profile.photoURL
  });

  const handleSave = async () => {
    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        displayName: formData.displayName,
        bio: formData.bio,
        photoURL: formData.photoURL
      });
      onUpdate();
      alert('Perfil actualizado!');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePhoto = () => {
    const seed = Math.random().toString(36).substring(7);
    setFormData({ ...formData, photoURL: `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}` });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-8 pb-12"
    >
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-full"><ArrowRight className="rotate-180" /></button>
        <h2 className="text-xl font-bold">O Seu Perfil</h2>
      </div>

      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <UserAvatar src={formData.photoURL} className="w-32 h-32 border-4 border-white shadow-xl" />
          <button 
            onClick={handleGeneratePhoto}
            className="absolute bottom-2 right-2 bg-emerald-600 text-white p-2 rounded-full shadow-lg hover:bg-emerald-700 transition-colors"
          >
            <Camera size={18} />
          </button>
        </div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Toque na câmara para mudar de estilo</p>
      </div>

      <div className="space-y-6">
        <div>
          <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5 ml-1">Nome de Exibição</label>
          <input 
            type="text" 
            className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-bold"
            value={formData.displayName}
            onChange={e => setFormData({...formData, displayName: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5 ml-1">Biografia (Xitikero)</label>
          <textarea 
            className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm resize-none h-24"
            placeholder="Conte algo sobre a sua jornada de poupança..."
            value={formData.bio}
            onChange={e => setFormData({...formData, bio: e.target.value})}
          />
        </div>

        <button 
          onClick={handleSave}
          disabled={loading}
          className="w-full bg-emerald-700 text-white p-5 rounded-2xl font-bold text-lg shadow-xl active:scale-95 transition-all disabled:opacity-50"
        >
          {loading ? 'A guardar...' : 'Guardar Alterações'}
        </button>

        <button 
          onClick={logOut}
          className="w-full py-4 text-red-500 font-bold text-sm bg-red-50 rounded-xl hover:bg-red-100 transition-colors"
        >
          Sair da Conta
        </button>
      </div>
    </motion.div>
  );
}

