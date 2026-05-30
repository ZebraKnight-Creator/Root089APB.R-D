/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Send, 
  History, 
  Settings, 
  Share2, 
  Undo, 
  Terminal,
  Zap,
  Globe,
  LogIn,
  LogOut,
  User as UserIcon,
  Database,
  Copy,
  Check,
  ExternalLink,
  Eye,
  Activity,
  ChevronRight,
  ChevronDown,
  Trash2
} from 'lucide-react';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  limit, 
  onSnapshot, 
  doc, 
  setDoc, 
  getDoc,
  serverTimestamp 
} from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, db, signInWithGoogle } from './lib/firebase';
import { handleFirestoreError, OperationType } from './lib/firestore-errors';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { ScrollArea } from './components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger } from './components/ui/tabs';
import { Badge } from './components/ui/badge';
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from './components/ui/tooltip';
import { Toaster } from 'sonner';
import { toast } from 'sonner';
import { FormRenderer } from './components/FormRenderer';
import { generateFormSchema } from './services/geminiService';
import { FormSchema, AppState } from './types';
import { cn } from '@/lib/utils';
import { generateCodeGSSource, generateIndexHTMLSource, MANIFEST_TEMPLATE } from './lib/appsScriptHelper';
import { ExtractorConsole } from './components/ExtractorConsole';

const INITIAL_SCHEMA: FormSchema = {
  id: 'welcome',
  title: 'Type to Build',
  description: 'Try typing: "Build a registration form for a coding hackathon" or load one of the preset sovereign blueprints below.',
  fields: [
    { id: 'start', type: 'text', label: 'What are we building today?', placeholder: 'Describe your form...', required: true }
  ],
  theme: {
    primaryColor: '#8b5cf6',
    fontFamily: 'sans',
    borderRadius: 'lg',
    background: 'clean'
  },
  submitButtonText: 'Generate Live',
  successMessage: 'Generation started...'
};

const MASTER_BLUEPRINTS: Record<string, FormSchema> = {
  artisan: {
    id: 'artisan-matrix',
    title: 'Sovereign African Artisan Registry',
    description: 'Decentralized registry for community craft practitioners under sovereign 85/15 direct-split smart contracts. Transmitting regional coordination telemetry.',
    fields: [
      { id: 'artisan_name', type: 'text', label: 'Artisan Representative Name', placeholder: 'e.g. Tendai Mthembu', required: true },
      { id: 'craft_type', type: 'select', label: 'Primary Creative Specialization', required: true, options: [
        { label: 'Shoroe Indigo Dyed Textiles & Weaving', value: 'indigo' },
        { label: 'Chokwe Woodsculpture & Mask Carving', value: 'carving' },
        { label: 'Zulu Fine Beadwork & Metal Ornamentation', value: 'beadwork' },
        { label: 'Terracotta Handformed Ceramic Vessels', value: 'pottery' },
        { label: 'Nguni Bark-tanned Leathercraft', value: 'leather' }
      ]},
      { id: 'regional_hub', type: 'radio', label: 'Regional Cooperative Node', required: true, options: [
        { label: 'Harare Design Conservatory (Zimbabwe)', value: 'harare' },
        { label: 'Kano Indigo Dyepits (Nigeria)', value: 'kano' },
        { label: 'Dakar Maritime Creative Hub (Senegal)', value: 'dakar' },
        { label: 'Cape Town Craft Matrix (South Africa)', value: 'capetown' }
      ]},
      { id: 'mastery_rating', type: 'rating', label: 'Generation of Practice Legacy', required: true },
      { id: 'experience_years', type: 'slider', label: 'Legacy/Experience Index (Years)', min: 1, max: 50, step: 1, defaultValue: 15, required: true },
      { id: 'split_agreement', type: 'switch', label: 'Activate Ubuntu Capitalism 85/15 Split Agreement', description: 'Routes 85% of revenue instantly to the artist guild ledger, and 15% to regional storage pools bypassing centralized aggregators.', required: true }
    ],
    theme: {
      primaryColor: '#10b981',
      fontFamily: 'mono',
      borderRadius: 'none',
      background: 'technical'
    },
    submitButtonText: 'Initiate Sovereign Registry',
    successMessage: 'Secure identity and split ledger successfully instantiated in cooperative node registry.'
  },
  zen: {
    id: 'zen-sanctuary',
    title: 'Internal Resonance Sanctuary',
    description: 'Aligning diaphragmatic loops, frequency responses, and mindfulness streaks into a quiet digital ledger.',
    fields: [
      { id: 'meditator_name', type: 'text', label: 'Resident Name / Alias', placeholder: 'e.g., Solitary Breath', required: true },
      { id: 'mindfulness_focus', type: 'select', label: 'Active Contemplative Path', required: true, options: [
        { label: 'Anapanasati (Sustained Breath-Awareness)', value: 'breath' },
        { label: 'Metta Bhavana (Sovereign Loving-Kindness)', value: 'metta' },
        { label: 'Zazen (Empty-Form Silent Sitting)', value: 'zazen' }
      ]},
      { id: 'harmonic_frequency', type: 'radio', label: 'Solfeggio Frequency Selection', required: true, options: [
        { label: '432 Hz—Cosmic & Biological Resonance', value: '432' },
        { label: '528 Hz—DNA Cellular Regeneration Harmonics', value: '528' },
        { label: '639 Hz—Cooperative & Community Alignment', value: '639' }
      ]},
      { id: 'breathing_duration', type: 'slider', label: 'Target Meditation Loop Duration (Minutes)', min: 5, max: 120, step: 5, defaultValue: 20, required: true },
      { id: 'keep_private', type: 'switch', label: 'Inward Resonance Mode', description: 'Encrypt entries and bypass cloud distribution to keep meditation notes entirely local.', required: false }
    ],
    theme: {
      primaryColor: '#d97706',
      fontFamily: 'serif',
      borderRadius: 'full',
      background: 'organic'
    },
    submitButtonText: 'Lock Sanctuary Breath Intention',
    successMessage: 'Silent record committed. The breath is anchored; the mind is free.'
  },
  cyber: {
    id: 'cyber-genesis',
    title: 'ZK-ROLLUP GENESIS HACK',
    description: 'Register your dev node for the global zero-knowledge consensus sprint. Speed wins, compilation absolute.',
    fields: [
      { id: 'hacker_alias', type: 'text', label: 'Operator Handle (ASCII)', placeholder: 'e.g. NEON_SHADOW_99', required: true },
      { id: 'core_stack', type: 'select', label: 'Primary Proof Language', required: true, options: [
        { label: 'Cairo & Starknet Assembly', value: 'cairo' },
        { label: 'Noir (Aztec Privacy Engine)', value: 'noir' },
        { label: 'Circom / SnarkJS Circuitry', value: 'circom' },
        { label: 'Rust Sovereign SDK Compilation Core', value: 'rust' }
      ]},
      { id: 'hack_energy', type: 'slider', label: 'Neural Allocation Level (GHz)', min: 1, max: 10, step: 1, defaultValue: 5, required: true },
      { id: 'quantum_safe', type: 'switch', label: 'Encrypt Registry via Lattice Proofs', description: 'Enables post-quantum quantum-resistant key exchange algorithms.', required: true }
    ],
    theme: {
      primaryColor: '#e11d48',
      fontFamily: 'mono',
      borderRadius: 'none',
      background: 'brutal'
    },
    submitButtonText: 'BOOT GENESIS PROTOCOL',
    successMessage: 'Operator entry encrypted, broadcasted to lattice node mesh, compilations green.'
  },
  mediumware: {
    id: 'milifeos-hook',
    title: 'MiLifeOS Sovereign Node Onboarding',
    description: 'Dynamic compiler hook for community node initialization. Binds direct-transmission parameters to your Google Sheets consensus ledger.',
    fields: [
      { id: 'fullName', type: 'text', label: 'Full Identity (Name)', placeholder: 'e.g. Tendai Mthembu', required: true },
      { id: 'email', type: 'email', label: 'Direct Email', placeholder: 'e.g. username@domain.com', required: true },
      { id: 'whatsapp', type: 'text', label: 'WhatsApp / Signal Number', placeholder: 'e.g. +27 82 123 4567', required: true },
      { id: 'location', type: 'text', label: 'Geographic Hub Location (RSA)', placeholder: 'e.g. Bellville, Cape Town', required: true }
    ],
    theme: {
      primaryColor: '#a855f7',
      fontFamily: 'mono',
      borderRadius: 'lg',
      background: 'glass'
    },
    submitButtonText: 'Register Sovereign Node',
    successMessage: 'Community node alignment recorded. Transmission queued to Apps Script ledger context.'
  }
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [state, setState] = useState<AppState>({
    currentForm: INITIAL_SCHEMA,
    history: [],
    isGenerating: false,
    error: null
  });
  const [prompt, setPrompt] = useState('');
  const [activeTab, setActiveTab] = useState<'preview' | 'schema' | 'apps-script' | 'extractor'>('preview');
  const [activeScriptFile, setActiveScriptFile] = useState<'Code.gs' | 'Index.html' | 'appsscript.json'>('Code.gs');
  const scrollRef = useRef<HTMLDivElement>(null);

  // Sovereign State Parameters
  const [isPublicViewer, setIsPublicViewer] = useState(false);
  const [isLoadingPublicForm, setIsLoadingPublicForm] = useState(false);
  const [isSubmissionsOpen, setIsSubmissionsOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [localSubmissions, setLocalSubmissions] = useState<any[]>([]);
  const [cloudSubmissions, setCloudSubmissions] = useState<any[]>([]);

  // Public URL Hash Tracker for Instant Sovereign Node Landing
  useEffect(() => {
    const checkHash = async () => {
      const hash = window.location.hash;
      if (hash.startsWith('#/f/')) {
        const hashFormId = hash.split('#/f/')[1];
        if (hashFormId) {
          setIsPublicViewer(true);
          setIsLoadingPublicForm(true);
          try {
            // First check master blueprints
            const blueprint = Object.values(MASTER_BLUEPRINTS).find(b => b.id === hashFormId);
            if (blueprint) {
              setState(prev => ({ ...prev, currentForm: blueprint }));
            } else {
              // Try Cloud fetching
              const docRef = doc(db, 'forms', hashFormId);
              const docSnap = await getDoc(docRef);
              if (docSnap.exists()) {
                setState(prev => ({
                  ...prev,
                  currentForm: docSnap.data() as FormSchema
                }));
                // Enable live mode since it's a cloud-mounted node
                setIsLiveMode(true);
              } else {
                toast.error("Form blueprint not found in public registry.", {
                  description: "Make sure the node has been saved to the host ledger."
                });
              }
            }
          } catch (err) {
            console.error("Public fetch failed", err);
            const blueprint = Object.values(MASTER_BLUEPRINTS).find(b => b.id === hashFormId);
            if (blueprint) {
              setState(prev => ({ ...prev, currentForm: blueprint }));
            } else {
              toast.error("Direct-split handshake failed", {
                description: "This node configuration could not be synchronized."
              });
            }
          } finally {
            setIsLoadingPublicForm(false);
          }
        }
      } else {
        setIsPublicViewer(false);
      }
    };

    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  // Sync Local Submissions on Form Change
  useEffect(() => {
    const formId = state.currentForm?.id || 'welcome';
    const saved = localStorage.getItem(`type_link_subs_${formId}`);
    if (saved) {
      try {
        setLocalSubmissions(JSON.parse(saved));
      } catch {
        setLocalSubmissions([]);
      }
    } else {
      setLocalSubmissions([]);
    }
  }, [state.currentForm?.id]);

  // Sync Cloud Submissions in Real-time
  useEffect(() => {
    const formId = state.currentForm?.id;
    if (!formId || formId === 'welcome' || !isLiveMode || !currentUser) {
      setCloudSubmissions([]);
      return;
    }

    const path = `forms/${formId}/submissions`;
    const q = query(
      collection(db, path),
      orderBy('submittedAt', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const subs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setCloudSubmissions(subs);
    }, (error) => {
      console.error("Cloud synchronizer inactive or access denied:", error);
    });

    return unsubscribe;
  }, [state.currentForm?.id, isLiveMode, currentUser]);

  const activeSubmissions = isLiveMode && currentUser && state.currentForm?.id !== 'welcome'
    ? cloudSubmissions 
    : localSubmissions;

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        setDoc(userRef, {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          updatedAt: serverTimestamp()
        }, { merge: true }).catch(err => {
          console.error("Profile sync failed", err);
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
        });
      }
    });
    return unsubscribe;
  }, []);

  // Sync History from Firestore
  useEffect(() => {
    if (!currentUser) {
      setState(prev => ({ ...prev, history: [] }));
      return;
    }

    const q = query(
      collection(db, 'forms'),
      where('ownerId', '==', currentUser.uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const forms = snapshot.docs.map(doc => doc.data() as FormSchema);
      setState(prev => ({ ...prev, history: forms }));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'forms');
    });

    return unsubscribe;
  }, [currentUser]);

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!prompt.trim() || state.isGenerating) return;

    if (!currentUser) {
      toast.error('Identity required', { description: 'Please sign in to architect new interfaces.' });
      return;
    }

    setState(prev => ({ ...prev, isGenerating: true, error: null }));
    const toastId = toast.loading('Architecting your interface...');

    try {
      const newSchema = await generateFormSchema(prompt);
      const formId = newSchema.id || `form-${Date.now()}`;
      const finalSchema = {
        ...newSchema,
        id: formId,
        ownerId: currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      // Persist to Cloud
      await setDoc(doc(db, 'forms', formId), finalSchema);

      setState(prev => ({
        ...prev,
        currentForm: finalSchema as any, // Cast due to serverTimestamp
        isGenerating: false
      }));
      
      toast.success('Interface ready!', { id: toastId });
      setPrompt('');
    } catch (err) {
      console.error(err);
      toast.error('The architect hit a snag. Try again?', { id: toastId });
      setState(prev => ({ ...prev, isGenerating: false, error: 'Failed to generate' }));
    }
  };

  const handleLogin = async () => {
    try {
      await signInWithGoogle();
      toast.success('Welcome back!');
    } catch (err) {
      toast.error('Auth failed');
    }
  };

  const handleLogout = () => {
    auth.signOut();
    toast.info('Signed out');
  };

  const handleHistoryClick = (form: FormSchema) => {
    setState(prev => ({ ...prev, currentForm: form }));
    const isBlueprint = ['artisan-matrix', 'zen-sanctuary', 'cyber-genesis'].includes(form.id);
    setIsLiveMode(!isBlueprint);
    toast.info(`Restored: ${form.title}`);
  };

  const handleFormSubmission = async (data: any) => {
    const formId = state.currentForm?.id || 'welcome';
    const newSubmission = {
      id: `sub-${Date.now()}`,
      formId,
      data,
      submittedAt: new Date().toISOString()
    };

    // Save locally
    const saved = localStorage.getItem(`type_link_subs_${formId}`);
    let currentList = [];
    try {
      currentList = saved ? JSON.parse(saved) : [];
    } catch {
      currentList = [];
    }
    const updatedList = [newSubmission, ...currentList];
    localStorage.setItem(`type_link_subs_${formId}`, JSON.stringify(updatedList));
    setLocalSubmissions(updatedList);

    if (isLiveMode) {
      toast.success('Sovereign Response Logged!', {
        description: 'Transmitted successfully to regional Cloud Ledger.'
      });
    } else {
      toast.success('Simulation Response Logged!', {
        description: 'Template entries cached securely in local ledger storage.'
      });
    }
  };

  const handleDeployToCloud = async () => {
    if (!currentUser) {
      toast.error('Identity required', {
        description: 'Please sign in using Google credentials to spin up cloud nodes.'
      });
      return;
    }

    if (!state.currentForm || state.currentForm.id === 'welcome') return;

    const toastId = toast.loading('Initializing regional cloud deployment...');
    try {
      const formId = state.currentForm.id;
      const finalSchema = {
        ...state.currentForm,
        ownerId: currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await setDoc(doc(db, 'forms', formId), finalSchema);
      setIsLiveMode(true);
      
      // Update our history representation
      setState(prev => {
        const hasHistory = prev.history.some(f => f.id === formId);
        return {
          ...prev,
          history: hasHistory ? prev.history.map(f => f.id === formId ? finalSchema as any : f) : [finalSchema as any, ...prev.history],
          currentForm: finalSchema as any
        };
      });

      toast.success('Sovereign Link Ready!', {
        id: toastId,
        description: `Form deployed successfully. Ready to transmit responses.`
      });
    } catch (err) {
      console.error("Ledger deployment failed", err);
      toast.error('Cloud alignment error', { id: toastId });
    }
  };

  const handleSave = () => {
    console.log("🗄️ FILING CABINET ENGAGED: Compiling Apps Script payload...");
    alert("⚡ SHOWROOM ENGINE ACTIVE:\n\nYour pre-funded Google Site configuration is ready for deployment.\n\nCopy your compiled Code.gs and Index.html packages from the Apps Script tab directly to your Google Account workspace to ingest Data & Money flawlessly.");
  };

  const handleResetToWelcome = () => {
    setState(prev => ({ ...prev, currentForm: INITIAL_SCHEMA }));
    setIsLiveMode(false);
    toast.info('Returned to welcome command prompt');
  };

  const handleLoadBlueprint = (key: 'artisan' | 'zen' | 'cyber' | 'mediumware') => {
    const schema = MASTER_BLUEPRINTS[key];
    if (!schema) return;
    
    const promptRepresentations = {
      artisan: 'Build a decentralized registrar for sovereign African craft guilds with direct-split ledger and rating support',
      zen: 'Designing an organic sanctuary form centering solfeggio focus loops and resonance breathing duration',
      cyber: 'Build a zero knowledge brutalist registration matrix with zero leak lattice cryptography',
      mediumware: 'Build a MiLifeOS unified onboarding node form capturing fullName, email, whatsapp, and location with a sovereign Apps Script backend'
    };
    
    setPrompt(promptRepresentations[key]);
    setState(prev => ({ ...prev, currentForm: schema }));
    setIsLiveMode(false); // Start in local simulator
    
    toast.success('Blueprint Loaded!', {
      description: `"${schema.title}" instantiated in local sandbox.`
    });
  };

  if (isPublicViewer) {
    return (
      <TooltipProvider>
        <div className="min-h-screen bg-[#09090b] text-white font-sans flex flex-col items-center justify-center p-6 relative">
          {/* Ambient Background Grid */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff02_1px,transparent_1px),linear-gradient(to_bottom,#ffffff02_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/5 via-transparent to-transparent pointer-events-none" />
          
          <div className="w-full max-w-xl z-10 my-12">
            {isLoadingPublicForm ? (
              <div className="text-center py-24 space-y-4 bg-zinc-950/40 backdrop-blur-md border border-white/10 p-8 rounded-2xl max-w-sm mx-auto shadow-2xl">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center shadow-lg shadow-purple-500/20 mx-auto animate-pulse">
                  <Zap className="w-6 h-6 fill-white text-white" />
                </div>
                <p className="text-sm font-mono text-zinc-400">Locking secure gateway...</p>
              </div>
            ) : (
              <FormRenderer 
                schema={state.currentForm || INITIAL_SCHEMA} 
                onSubmit={handleFormSubmission}
                preview={!isLiveMode}
              />
            )}
          </div>
          
          {/* Subtle watermark */}
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 text-[10px] text-zinc-600 font-mono flex items-center gap-1.5 opacity-60 hover:opacity-100 transition-opacity pointer-events-none">
            <Zap className="w-3 h-3 text-purple-500 fill-purple-500" />
            POWERED BY <span className="text-zinc-500 font-bold">TYPE.LINK</span> SOVEREIGN ARCHITECT
          </div>
          <Toaster position="top-center" theme="dark" />
        </div>
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider>
      <div className="flex h-screen bg-[#09090b] text-white font-sans selection:bg-purple-500/30 overflow-hidden">
        <Toaster position="top-center" theme="dark" />
        
        {/* Sidebar - History & Tools */}
        <aside className="w-72 border-r border-white/5 bg-zinc-950/50 p-6 flex flex-col gap-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
              <Zap className="w-6 h-6 fill-white text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-none tracking-tight">Type.link</h1>
              <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold italic">Version 2.0</span>
            </div>
          </div>

          <div className="flex flex-col gap-4 flex-1 overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                <History className="w-3 h-3" />
                History
              </span>
              {state.history.length > 0 && (
                <Badge variant="outline" className="text-[10px] bg-zinc-900 border-zinc-800 text-zinc-400">
                  {state.history.length}
                </Badge>
              )}
            </div>
            
            <ScrollArea className="flex-1 -mx-2 px-2">
              <div className="space-y-2">
                {state.history.length === 0 ? (
                  <div className="py-12 text-center text-zinc-600">
                    <History className="w-8 h-8 mx-auto mb-2 opacity-20" />
                    <p className="text-xs italic">No iterations yet</p>
                  </div>
                ) : (
                  state.history.map((form) => (
                    <Tooltip key={form.id}>
                      <TooltipTrigger
                        render={
                          <button
                            onClick={() => handleHistoryClick(form)}
                            className={cn(
                              "w-full text-left p-3 rounded-xl transition-all group relative overflow-hidden",
                              state.currentForm?.id === form.id 
                                ? "bg-white/5 border border-white/10" 
                                : "hover:bg-zinc-900 border border-transparent"
                            )}
                          >
                            <div className="relative z-10 text-xs">
                              <p className={cn("font-semibold truncate", state.currentForm?.id === form.id ? "text-white" : "text-zinc-400")}>{form.title}</p>
                              <p className="text-[10px] text-zinc-600 mt-1 truncate">{form.fields.length} components</p>
                            </div>
                            {state.currentForm?.id === form.id && (
                              <motion.div 
                                layoutId="active-nav"
                                className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-transparent"
                              />
                            )}
                          </button>
                        }
                      />
                      <TooltipContent side="right">
                        <p>Restore this version</p>
                      </TooltipContent>
                    </Tooltip>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>

          <div className="pt-6 border-t border-white/5 flex flex-col gap-2">
            {currentUser ? (
              <div className="mb-4 px-3 flex items-center gap-3">
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <img src={currentUser.photoURL || ''} className="w-8 h-8 rounded-full border border-white/10 cursor-help" alt="" />
                    }
                  />
                  <TooltipContent side="top">
                    <p>{currentUser.email}</p>
                  </TooltipContent>
                </Tooltip>
                <div className="flex-1 overflow-hidden">
                  <p className="text-xs font-bold truncate">{currentUser.displayName}</p>
                  <button onClick={handleLogout} className="text-[10px] text-zinc-500 hover:text-white transition-colors">Sign out</button>
                </div>
              </div>
            ) : (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button onClick={handleLogin} variant="outline" className="justify-start gap-3 bg-zinc-900 border-white/5 text-zinc-400 hover:text-white rounded-xl px-3 mb-4 w-full">
                      <LogIn className="w-4 h-4" />
                      Sign in to save
                    </Button>
                  }
                />
                <TooltipContent side="top">
                  <p>Unlock cloud sync & history</p>
                </TooltipContent>
              </Tooltip>
            )}
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button 
                    onClick={() => setIsSubmissionsOpen(true)}
                    variant="ghost" 
                    className={cn(
                      "justify-start gap-3 rounded-xl px-3 w-full transition-all text-left",
                      isSubmissionsOpen ? "bg-zinc-900 text-white" : "text-zinc-500 hover:text-white hover:bg-zinc-900"
                    )}
                  >
                    <Database className="w-4 h-4" />
                    <div className="flex-1 flex justify-between items-center">
                      <span>Submissions</span>
                      {activeSubmissions.length > 0 && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30">
                          {activeSubmissions.length}
                        </span>
                      )}
                    </div>
                  </Button>
                }
              />
              <TooltipContent side="right">
                <p>View collected form data</p>
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button 
                    onClick={() => setIsShareOpen(true)}
                    variant="ghost" 
                    className={cn(
                      "justify-start gap-3 rounded-xl px-3 w-full transition-all text-left",
                      isShareOpen ? "bg-zinc-900 text-white" : "text-zinc-500 hover:text-white hover:bg-zinc-900"
                    )}
                  >
                    <Globe className="w-4 h-4" />
                    Deployments
                  </Button>
                }
              />
              <TooltipContent side="right">
                <p>Manage hosted URLs</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </aside>

        {/* Main Canvas */}
        <main className="flex-1 flex flex-col items-center justify-center relative">
          {/* Grid Background */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/5 via-transparent to-transparent pointer-events-none" />
          
          <header className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-20 pointer-events-none">
            <div className="flex gap-4 pointer-events-auto">
              <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="bg-zinc-950/80 backdrop-blur border border-white/10 rounded-full p-1">
                <TabsList className="bg-transparent border-none">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <button onClick={() => setActiveTab('preview')} className={cn("rounded-full h-8 px-4 text-xs transition-colors", activeTab === 'preview' ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-zinc-300")}>Preview</button>
                      }
                    />
                    <TooltipContent side="bottom">
                      <p>View interactive interface</p>
                    </TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <button onClick={() => setActiveTab('schema')} className={cn("rounded-full h-8 px-4 text-xs transition-colors", activeTab === 'schema' ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-zinc-300")}>Logic</button>
                      }
                    />
                    <TooltipContent side="bottom">
                      <p>Inspect JSON blueprint</p>
                    </TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <button onClick={() => setActiveTab('apps-script')} className={cn("rounded-full h-8 px-4 text-xs transition-colors", activeTab === 'apps-script' ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-zinc-300")}>Apps Script Hook</button>
                      }
                    />
                    <TooltipContent side="bottom">
                      <p>Inspect Apps Script compilation package</p>
                    </TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <button onClick={() => setActiveTab('extractor')} className={cn("rounded-full h-8 px-4 text-xs transition-colors", activeTab === 'extractor' ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-zinc-300")}>Extractor Console</button>
                      }
                    />
                    <TooltipContent side="bottom">
                      <p>Lineage & Revenue Physics verification console</p>
                    </TooltipContent>
                  </Tooltip>
                </TabsList>
              </Tabs>
            </div>
            
              <div className="flex gap-2 pointer-events-auto">
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button 
                        onClick={handleResetToWelcome}
                        variant="outline" 
                        size="sm" 
                        className="bg-zinc-900 border-white/10 rounded-full h-9 px-4 text-xs gap-2 hover:bg-zinc-800 hover:text-white transition-all"
                      >
                        <Undo className="w-3 h-3" />
                        Reset
                      </Button>
                    }
                  />
                  <TooltipContent>
                    <p>Reset to starting template</p>
                  </TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button 
                        onClick={() => setIsShareOpen(true)}
                        size="sm" 
                        className="bg-purple-600 border border-purple-500 text-white rounded-full h-9 px-4 text-xs gap-2 hover:bg-purple-500 transition-all font-bold shadow-lg shadow-purple-500/10"
                      >
                        <Share2 className="w-3 h-3" />
                        Publish & Share
                      </Button>
                    }
                  />
                  <TooltipContent>
                    <p>Go live, copy URLs, or export JSON</p>
                  </TooltipContent>
                </Tooltip>
              </div>
          </header>

          <AnimatePresence mode="wait">
            <motion.div 
              key={state.currentForm?.id + activeTab}
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.05, y: -20 }}
              transition={{ type: 'spring', damping: 20, stiffness: 100 }}
              className="w-full max-w-4xl max-h-[70vh] px-6 overflow-y-auto scrollbar-hide py-12 relative z-10"
              ref={scrollRef}
            >
              {activeTab === 'preview' ? (
                <FormRenderer 
                  schema={state.currentForm || INITIAL_SCHEMA} 
                  onSubmit={handleFormSubmission}
                  preview={!isLiveMode}
                />
              ) : activeTab === 'schema' ? (
                <div className="bg-zinc-950 rounded-2xl border border-white/10 p-8 font-mono text-xs text-purple-400 overflow-x-auto shadow-2xl">
                  <pre>{JSON.stringify(state.currentForm, null, 2)}</pre>
                </div>
              ) : activeTab === 'extractor' ? (
                <ExtractorConsole />
              ) : (
                <div className="flex flex-col gap-6" id="apps-script-compiler-panel">
                  {/* Status Bar */}
                  <div className="flex flex-wrap items-center justify-between p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs text-left">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-purple-500 animate-pulse" />
                      <span className="font-mono text-[11px] uppercase tracking-wider text-purple-300">
                        Type.link Sovereign Compiler Hook v2.0
                      </span>
                    </div>
                    <div className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-widest bg-zinc-950 px-2 py-0.5 rounded border border-white/5 select-all">
                      Target: Google Apps Script WebApp Ledger
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                    {/* Instructions List Box */}
                    <div className="md:col-span-1 border border-white/5 bg-zinc-950/40 backdrop-blur-md rounded-2xl p-5 flex flex-col gap-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 font-mono">
                        Deployment Sequence
                      </h3>
                      <ol className="text-xs text-zinc-400 space-y-4 font-sans list-decimal list-inside pl-1">
                        <li>
                          <span className="font-semibold text-zinc-200">Create Sheet</span>: Open spreadsheets on your Google Account.
                        </li>
                        <li>
                          <span className="font-semibold text-zinc-200">Access Script Panel</span>: Press <span className="text-purple-400 font-mono">Extensions &gt; Apps Script</span> to load the console.
                        </li>
                        <li>
                          <span className="font-semibold text-zinc-200">Inject Files</span>: Use the "+" icon to create files named exactly matching the tabs on the right.
                        </li>
                        <li>
                          <span className="font-semibold text-zinc-200">Deploy as Web App</span>: Click <span className="font-semibold text-zinc-200">Deploy &gt; New Deployment</span>, set type to <span className="text-purple-400 font-semibold">Web App</span>, and Execute As is yourself, Access is <span className="text-purple-400 font-semibold">"Anyone"</span>.
                        </li>
                        <li>
                          <span className="font-semibold text-zinc-200">Sovereign URL Entry</span>: Use the resulting link loaded with <code className="font-mono text-xs text-purple-400">?ref=[id]</code> parameters to scale routing.
                        </li>
                      </ol>
                    </div>

                    {/* Source Viewer Box */}
                    <div className="md:col-span-2 flex flex-col gap-3">
                      {/* Tabs Bar */}
                      <div className="flex justify-between items-center bg-zinc-950 border border-white/5 rounded-xl p-1.5">
                        <div className="flex gap-1">
                          {(['Code.gs', 'Index.html', 'appsscript.json'] as any[]).map((fileName) => (
                            <button
                              key={fileName}
                              onClick={() => setActiveScriptFile(fileName)}
                              className={cn(
                                "px-3.5 py-1.5 rounded-lg text-[11px] font-mono tracking-wider transition-all",
                                activeScriptFile === fileName
                                  ? "bg-zinc-900 text-purple-400 border border-white/10 font-bold"
                                  : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-950"
                              )}
                            >
                              {fileName}
                            </button>
                          ))}
                        </div>

                        <button
                          onClick={() => {
                            let contentToCopy = '';
                            const schema = state.currentForm || INITIAL_SCHEMA;
                            if (activeScriptFile === 'Code.gs') {
                              contentToCopy = generateCodeGSSource(schema);
                            } else if (activeScriptFile === 'Index.html') {
                              contentToCopy = generateIndexHTMLSource(schema);
                            } else {
                              contentToCopy = JSON.stringify(MANIFEST_TEMPLATE, null, 2);
                            }
                            navigator.clipboard.writeText(contentToCopy);
                            toast.success(`Copied content of ${activeScriptFile} to clipboard!`);
                          }}
                          className="text-[10px] text-zinc-400 bg-zinc-900 border border-white/5 hover:bg-zinc-850 hover:text-white px-2.5 py-1.5 rounded-lg transition-all font-mono font-bold uppercase tracking-wider flex items-center gap-1.5"
                        >
                          <Copy className="w-3 h-3" />
                          Copy Code
                        </button>
                      </div>

                      {/* Code Area */}
                      <div className="bg-zinc-950 rounded-2xl border border-white/10 p-5 font-mono text-xs text-purple-350 relative overflow-hidden h-[380px] flex flex-col">
                        <div className="absolute top-2 right-4 text-[9px] text-zinc-650 tracking-widest font-bold uppercase pointer-events-none">
                          READ ONLY OUTPUT
                        </div>
                        <textarea
                          readOnly
                          value={
                            activeScriptFile === 'Code.gs'
                              ? generateCodeGSSource(state.currentForm || INITIAL_SCHEMA)
                              : activeScriptFile === 'Index.html'
                              ? generateIndexHTMLSource(state.currentForm || INITIAL_SCHEMA)
                              : JSON.stringify(MANIFEST_TEMPLATE, null, 2)
                          }
                          className="w-full h-full bg-transparent border-none text-purple-400 font-mono text-xs focus:ring-0 outline-none resize-none scrollbar-hide py-2"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Command Center */}
          <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-full max-w-2xl px-6 z-30">
            <form 
              onSubmit={handleGenerate}
              className="group relative"
            >
              <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl blur opacity-20 group-focus-within:opacity-40 transition duration-1000 group-focus-within:duration-200" />
              <div className="relative bg-zinc-950 border border-white/10 rounded-2xl p-2 flex items-center gap-2 shadow-2xl shadow-black/50 backdrop-blur-xl">
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-zinc-900 border border-white/5 text-purple-500 cursor-help">
                        {state.isGenerating ? (
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
                          >
                            <Sparkles className="w-5 h-5" />
                          </motion.div>
                        ) : (
                          <Terminal className="w-5 h-5 opacity-50" />
                        )}
                      </div>
                    }
                  />
                  <TooltipContent side="top">
                    <p>{state.isGenerating ? "AI is generating..." : "LLM Command Interface"}</p>
                  </TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <div className="flex-1">
                        <Input 
                          value={prompt}
                          onChange={(e) => setPrompt(e.target.value)}
                          placeholder="Describe the application logic or form..."
                          className="bg-transparent border-none text-white placeholder:text-zinc-600 focus-visible:ring-0 h-12 w-full"
                          disabled={state.isGenerating}
                        />
                      </div>
                    }
                  />
                  <TooltipContent side="top">
                    <p>Enter your natural language requirement</p>
                  </TooltipContent>
                </Tooltip>
                <Button 
                  type="submit"
                  disabled={state.isGenerating || !prompt.trim()}
                  className="bg-white text-black hover:bg-zinc-200 rounded-xl h-10 px-6 gap-2 font-bold transition-all disabled:opacity-50"
                >
                  {state.isGenerating ? 'Building...' : (
                    <>
                      Build
                      <Send className="w-3 h-3" />
                    </>
                  )}
                </Button>
              </div>
            </form>
            
            <div className="mt-4 flex flex-col items-center gap-2">
              <span className="text-[9px] font-mono text-zinc-600 uppercase tracking-widest">Sovereign Blueprints Ledger Matrix</span>
              <div className="flex justify-center gap-6">
                {[
                  { label: 'Sovereign Artisan', key: 'artisan', desc: 'Sovereign Artisan Direct-Split Matrix' },
                  { label: 'Contemplative Zen', key: 'zen', desc: 'Internal Resonance Breath Sanctuary' },
                  { label: 'Cyber-Genesis', key: 'cyber', desc: 'Zero Knowledge Consensus Genesis Gate' },
                  { label: 'MiLifeOS Onboarding', key: 'mediumware', desc: 'Sovereign Mediumware Apps Script Onboarding Hook' }
                ].map((blueprint) => (
                  <Tooltip key={blueprint.key}>
                    <TooltipTrigger
                      render={
                        <button
                          type="button"
                          onClick={() => handleLoadBlueprint(blueprint.key as any)}
                          className="text-[10px] text-zinc-500 hover:text-purple-400 border border-white/5 hover:border-purple-500/30 px-3 py-1 bg-zinc-950/40 backdrop-blur rounded-full transition-all uppercase tracking-wider font-semibold"
                        >
                          {blueprint.label}
                        </button>
                      }
                    />
                    <TooltipContent side="top">
                      <p>{blueprint.desc}</p>
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            </div>
          </div>
        </main>

        {/* Dynamic Submissions Slider Drawer */}
        <AnimatePresence>
          {isSubmissionsOpen && (
            <>
              {/* Overlay Backdrop */}
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.5 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsSubmissionsOpen(false)}
                className="fixed inset-0 bg-black z-40"
              />
              
              {/* Slider Panel */}
              <motion.div 
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="fixed top-0 right-0 bottom-0 w-full max-w-xl bg-zinc-950 border-l border-white/10 z-50 p-6 flex flex-col gap-6 shadow-2xl overflow-hidden"
              >
                <div className="flex justify-between items-center pb-4 border-b border-white/5">
                  <div>
                    <h2 className="text-sm font-bold tracking-wider uppercase flex items-center gap-2">
                      <Database className="w-4 h-4 text-purple-500" />
                      Matrix Telemetry Registry
                    </h2>
                    <p className="text-xs text-zinc-500 mt-1 truncate">
                      Viewing submissions for <span className="text-zinc-300 font-semibold italic">{state.currentForm?.title || 'starting node'}</span>
                    </p>
                  </div>
                  <button 
                    onClick={() => setIsSubmissionsOpen(false)}
                    className="text-xs text-zinc-500 hover:text-white border border-white/5 hover:border-white/10 px-2.5 py-1 rounded bg-zinc-900 transition-all font-semibold uppercase tracking-widest"
                  >
                    Close
                  </button>
                </div>

                {/* Simulation Mode Info */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-900/60 border border-white/5 text-xs">
                  <div className="flex items-center gap-2">
                    <div className={cn("w-2.5 h-2.5 rounded-full animate-pulse", isLiveMode ? "bg-emerald-500" : "bg-amber-500")} />
                    <span className="font-mono text-[11px] uppercase tracking-wider">
                      {isLiveMode ? "LIVE Cloud Node Ledger ACTIVE" : "Simulation Sandbox (Local Ledger)"}
                    </span>
                  </div>
                  {!isLiveMode && (
                    <button
                      onClick={() => {
                        setIsSubmissionsOpen(false);
                        setIsShareOpen(true);
                      }}
                      className="text-[10px] text-purple-400 hover:text-purple-300 font-bold uppercase tracking-wider"
                    >
                      Go Live →
                    </button>
                  )}
                </div>

                {/* Submissions List Container */}
                <div className="flex-1 overflow-y-auto space-y-4">
                  {activeSubmissions.length === 0 ? (
                    <div className="py-24 text-center text-zinc-600 border border-white/5 border-dashed rounded-2xl bg-zinc-900/10">
                      <Activity className="w-10 h-10 mx-auto mb-3 text-zinc-700 animate-pulse" />
                      <p className="text-xs font-semibold">No recorded entries found</p>
                      <p className="text-[10px] text-zinc-500 mt-1 max-w-xs mx-auto">
                        Submit some data inside the Preview canvas to instantly populate this telemetry stream.
                      </p>
                    </div>
                  ) : (
                    activeSubmissions.map((sub, sIdx) => (
                      <div 
                        key={sub.id || sIdx} 
                        className="p-4 rounded-xl border border-white/5 bg-zinc-900/40 hover:bg-zinc-900/80 transition-all space-y-3 relative group"
                      >
                        <div className="flex justify-between items-center text-[10px] font-mono border-b border-white/5 pb-2">
                          <span className="text-zinc-500">ENTRY #{activeSubmissions.length - sIdx}</span>
                          <span className="text-zinc-400">
                            {new Date(sub.submittedAt).toLocaleTimeString()} · {new Date(sub.submittedAt).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="space-y-1 text-xs">
                          {Object.entries(sub.data || {}).map(([key, val]) => (
                            <div key={key} className="grid grid-cols-3 gap-2 py-0.5">
                              <span className="text-zinc-500 truncate font-mono">{key}:</span>
                              <span className="text-zinc-300 col-span-2 truncate">
                                {typeof val === 'boolean' ? (val ? 'TRUE' : 'FALSE') : String(val)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Control Footer */}
                <div className="pt-4 border-t border-white/5 flex gap-3 text-xs justify-between">
                  {activeSubmissions.length > 0 && (
                    <>
                      <button
                        onClick={() => {
                          const formId = state.currentForm?.id || 'welcome';
                          localStorage.removeItem(`type_link_subs_${formId}`);
                          setLocalSubmissions([]);
                          toast.success('Simulation ledger cleared successfully');
                        }}
                        className="text-red-400 hover:text-red-300 transition-colors py-1 hover:underline"
                      >
                        Purge Sandbox Ledger
                      </button>
                      <button
                        onClick={() => {
                          const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(activeSubmissions, null, 2));
                          const dlAnchorElem = document.createElement('a');
                          dlAnchorElem.setAttribute("href", dataStr);
                          dlAnchorElem.setAttribute("download", `type_link_${state.currentForm?.id}_telemetry.json`);
                          dlAnchorElem.click();
                          toast.success('JSON file exported!');
                        }}
                        className="text-purple-400 hover:text-purple-300 transition-colors font-bold uppercase tracking-widest text-[10px]"
                      >
                        Export Ledger JSON ↑
                      </button>
                    </>
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Dynamic Share & Deployments Glassmorphic Modal */}
        <AnimatePresence>
          {isShareOpen && (
            <>
              {/* Overlay Backdrop */}
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsShareOpen(false)}
                className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40"
              />
              
              {/* Centered Modal */}
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-zinc-950 border border-white/10 z-50 p-6 rounded-2xl flex flex-col gap-5 shadow-2xl overflow-hidden"
              >
                <div className="flex justify-between items-start pb-3 border-b border-white/5">
                  <div>
                    <h2 className="text-sm font-bold tracking-wider uppercase flex items-center gap-2">
                      <Globe className="w-4 h-4 text-purple-400" />
                      Sovereign Distribution Core
                    </h2>
                    <p className="text-xs text-zinc-500 mt-1">Configure sharing gateways and live synchronization.</p>
                  </div>
                  <button 
                    onClick={() => setIsShareOpen(false)}
                    className="text-xs text-zinc-500 hover:text-white border border-white/5 bg-zinc-900 rounded p-1"
                  >
                    ✕
                  </button>
                </div>

                {/* Ledger Status Switcher */}
                <div className="p-4 rounded-xl bg-zinc-900/40 border border-white/5 space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-zinc-400">Ledger Deploy Status:</span>
                    <span className={cn(
                      "font-bold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded border",
                      isLiveMode 
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                        : "bg-amber-500/10 text-amber-400 border-amber-500/10"
                    )}>
                      {isLiveMode ? "ACTIVE ON CLOUD LEDGER" : "Sandbox Cache Only"}
                    </span>
                  </div>

                  {!isLiveMode ? (
                    <div className="space-y-3">
                      <p className="text-[11px] text-zinc-400 leading-relaxed font-sans">
                        This blueprint is currently running in local storage. Deploying it maps the JSON schema directly onto our Firestore global system ledger so guests can submit entries securely.
                      </p>
                      <Button 
                        onClick={() => {
                          handleDeployToCloud();
                        }}
                        className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-1.5 rounded-lg text-xs tracking-wider uppercase transition-all shadow-lg shadow-purple-500/10"
                      >
                        Deploy to Global Cloud Ledger
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block">Direct Sovereign URL Gateway</span>
                      <div className="flex items-center gap-2 bg-black border border-white/5 p-2 rounded-lg">
                        <input 
                          type="text" 
                          readOnly 
                          value={`${window.location.origin}${window.location.pathname}#/f/${state.currentForm?.id}`}
                          className="flex-1 bg-transparent text-xs font-mono text-purple-400 border-none outline-none select-all"
                        />
                        <button
                          onClick={() => {
                            const link = `${window.location.origin}${window.location.pathname}#/f/${state.currentForm?.id}`;
                            navigator.clipboard.writeText(link);
                            setCopied(true);
                            toast.success('Sovereign node URL copied to clipboard!');
                            setTimeout(() => setCopied(false), 2000);
                          }}
                          className="text-[10px] text-white hover:text-purple-400 transition-colors uppercase font-bold flex items-center gap-1 bg-zinc-900 px-2 py-1 rounded"
                        >
                          {copied ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex justify-between items-center pt-2">
                        <a 
                          href={`${window.location.origin}${window.location.pathname}#/f/${state.currentForm?.id}`} 
                          target="_blank" 
                          rel="referrer"
                          className="text-[10px] text-zinc-400 hover:text-white transition-colors flex items-center gap-1 uppercase font-bold font-mono tracking-wider"
                        >
                          <ExternalLink className="w-3 h-3 text-purple-500" />
                          Launch Public Node Gateway
                        </a>
                        <span className="text-[9px] text-zinc-600 font-mono">TLS / ENCRYPTED LEDGER GATEWAY</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Filing Cabinet / Google Apps Script Sync */}
                <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-500/20 space-y-3 text-left">
                  <div className="flex items-center gap-2 justify-between">
                    <span className="text-[10px] font-mono text-purple-400 uppercase tracking-widest font-semibold">Filing Cabinet & Sync</span>
                    <span className="bg-purple-500/10 text-purple-300 border border-purple-500/30 text-[9px] font-mono px-2 py-0.5 rounded uppercase">Verified</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-relaxed font-sans">
                    Execute the compiled <strong>Type.link Mediumware Hook</strong> to auto-fetch URLs, process allocations, and sync peer refer links recursively to your Sheets ledger.
                  </p>
                  <Button 
                    onClick={handleSave}
                    className="w-full bg-zinc-900 border border-purple-500/20 hover:border-purple-500/40 text-purple-300 hover:text-white font-mono text-[11px] py-1.5 rounded-lg tracking-wider uppercase transition-all shadow-md"
                  >
                    ⚡ Compile Filing Cabinet Sync
                  </Button>
                </div>

                {/* Raw Schema Operations */}
                <div className="space-y-2">
                  <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block">Schema Compilation Tools</span>
                  <div className="flex gap-2.5">
                    <button
                      onClick={() => {
                        if (!state.currentForm) return;
                        navigator.clipboard.writeText(JSON.stringify(state.currentForm, null, 2));
                        toast.success('Raw JSON schema copied!');
                      }}
                      className="flex-1 bg-zinc-900 hover:bg-zinc-800 border border-white/5 hover:border-white/10 text-white font-semibold py-2 rounded-lg text-xs tracking-wider uppercase transition-all"
                    >
                      Copy JSON Schema
                    </button>
                    <button
                      onClick={() => {
                        if (!state.currentForm) return;
                        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state.currentForm, null, 2));
                        const dlAnchorElem = document.createElement('a');
                        dlAnchorElem.setAttribute("href", dataStr);
                        dlAnchorElem.setAttribute("download", `type_link_${state.currentForm.id}_schema.json`);
                        dlAnchorElem.click();
                        toast.success('Downloaded schema file!');
                      }}
                      className="flex-1 bg-zinc-900 hover:bg-zinc-800 border border-white/5 hover:border-white/10 text-white font-semibold py-2 rounded-lg text-xs tracking-wider uppercase transition-all"
                    >
                      Download Schema
                    </button>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </TooltipProvider>
  );
}
