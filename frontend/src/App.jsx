import React, { useState, useEffect, Component } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, 
  BarChart3, 
  Plus, 
  Settings, 
  Activity, 
  Terminal,
  Cpu,
  Trash2,
  Copy,
  ChevronRight,
  Zap,
  Globe,
  Database,
  Server,
  Code,
  ShieldCheck,
  MousePointer2,
  AlertCircle,
  CheckCircle2,
  X,
  RefreshCw,
  Search,
  Lock,
  ArrowUpRight,
  Clock,
  ExternalLink,
  ChevronDown,
  Command,
  Share2,
  Eye,
  MonitorCheck,
  Building,
  Briefcase,
  Layers,
  ArrowRight,
  MoreVertical,
  History,
  TrendingUp,
  FileText
} from 'lucide-react';
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

const API_BASE_URL = 'http://localhost:8001';
const EXTERNAL_IP = '192.168.1.15';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// Error Boundary Component
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen w-full flex flex-col items-center justify-center bg-slate-50 text-slate-900 p-20 text-center font-['Outfit']">
          <AlertCircle size={48} className="text-blue-600 mb-6" />
          <h2 className="text-2xl font-bold mb-4 tracking-tight">System Outage</h2>
          <p className="text-slate-500 text-base max-w-sm mb-12">The dashboard encountered an internal error. Please re-synchronize the connection.</p>
          <Button onClick={() => window.location.reload()} className="px-10 py-3 bg-blue-600 text-white rounded-lg font-bold text-sm">Force Refresh</Button>
        </div>
      );
    }
    return this.props.children;
  }
}

// UI Components
const Button = ({ children, variant = "primary", className, ...props }) => (
  <motion.button 
    whileTap={{ scale: 0.98 }}
    className={cn(
      "px-4 py-2.5 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50",
      variant === "primary" ? "bg-blue-600 text-white shadow-sm hover:bg-blue-700" : 
      variant === "secondary" ? "bg-white text-slate-900 border border-slate-200 hover:bg-slate-50 shadow-sm" :
      variant === "danger" ? "bg-white text-red-600 border border-red-100 hover:bg-red-50" :
      variant === "ghost" ? "text-slate-500 hover:text-slate-950 hover:bg-slate-100/50" :
      "text-slate-400 hover:text-slate-900",
      className
    )}
    {...props}
  >
    {children}
  </motion.button>
);

const Card = ({ children, className }) => (
  <div className={cn("bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm", className)}>
    {children}
  </div>
);

const SidebarLink = ({ icon: Icon, label, active, onClick }) => (
  <button 
    onClick={onClick}
    className={cn(
      "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group",
      active ? "bg-blue-600 text-white shadow-md shadow-blue-900/20" : "text-slate-400 hover:text-white hover:bg-white/5"
    )}
  >
    <Icon size={18} className={cn("transition-colors", active ? "text-white" : "text-slate-500 group-hover:text-slate-300")} />
    <span className="text-sm font-bold tracking-tight">{label}</span>
  </button>
);

const Badge = ({ children, variant = "default" }) => (
  <span className={cn(
    "text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-widest border",
    variant === "default" ? "bg-slate-50 text-slate-500 border-slate-200" : 
    variant === "success" ? "bg-emerald-50 text-emerald-600 border-emerald-100" :
    variant === "blue" ? "bg-blue-50 text-blue-600 border-blue-100" :
    "bg-slate-50 text-slate-500 border-slate-200"
  )}>
    {children}
  </span>
);

const Toast = ({ message, type, onClose }) => (
  <motion.div 
    initial={{ y: 20, opacity: 0 }}
    animate={{ y: 0, opacity: 1 }}
    exit={{ y: 20, opacity: 0 }}
    className="fixed bottom-8 right-8 z-[200] bg-white border border-slate-200 p-5 rounded-2xl shadow-xl flex items-center gap-5 min-w-[320px]"
  >
    <div className={cn("w-10 h-10 rounded-full flex items-center justify-center", type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500')}>
        {type === 'success' ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
    </div>
    <div className="flex-1">
        <p className="text-[10px] font-bold uppercase text-slate-400 tracking-[0.2em] mb-0.5">Notification</p>
        <p className="text-sm font-bold text-slate-900 leading-tight">{message}</p>
    </div>
    <button onClick={onClose} className="p-2 text-slate-300 hover:text-slate-950 transition-colors">
      <X size={18} />
    </button>
  </motion.div>
);

const Indicator = ({ label, value, status = "active" }) => (
    <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200">
        <span className={cn("w-1.5 h-1.5 rounded-full", status === "active" ? "bg-blue-600" : "bg-slate-400")} />
        <span className="text-[10px] font-bold uppercase tracking-tight text-slate-500 leading-none">{label}: <span className="text-slate-900">{value}</span></span>
    </div>
);

// Components
const NodeCard = ({ ep, onDelete, onCopy, onTest }) => {
    if (!ep) return null;
    return (
        <motion.div layout id={`node-${ep.id}`}>
            <Card className="group hover:border-blue-600 transition-all duration-300 flex flex-col h-full bg-white">
                <div className="p-6 flex justify-between items-start border-b border-slate-50">
                    <div className="flex items-center gap-4">
                        <div className="w-11 h-11 bg-slate-900 text-white rounded-lg flex items-center justify-center shadow-lg">
                            <Cpu size={22} />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg tracking-tight text-slate-900 truncate max-w-[150px]">{ep.path}</h3>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Business Module</p>
                        </div>
                    </div>
                </div>
                <div className="p-6 flex-1 space-y-6">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Processor Pool</span>
                        <Badge variant="blue">{(ep.model || '').split('/').pop()}</Badge>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-600 font-medium bg-slate-50 p-5 rounded-xl border border-slate-100 line-clamp-3">
                        {ep.prompt_template || 'No instruction blueprint defined.'}
                    </p>
                </div>
                <div className="p-4 bg-slate-50/50 border-t border-slate-100 flex gap-2">
                    <Button onClick={() => onTest(ep)} variant="secondary" className="flex-1 text-xs py-3.5">
                        Test Interface Call
                    </Button>
                    <div className="flex gap-1">
                        <button onClick={() => onCopy(ep.path)} className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-slate-900 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 transition-all"><Copy size={18} /></button>
                        <button onClick={() => onDelete(ep.id)} className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 border border-transparent hover:border-red-100 transition-all"><Trash2 size={18} /></button>
                    </div>
                </div>
            </Card>
        </motion.div>
    );
};

const TestModal = ({ endpoint, onClose, notify }) => {
    const [payload, setPayload] = useState({});
    const [response, setResponse] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    if (!endpoint) return null;
    const placeholders = Array.from((endpoint.prompt_template || '').matchAll(/\{(\w+)\}/g)).map(m => m[1]);

    const handleRun = async () => {
        setIsLoading(true);
        setResponse(null);
        try {
            const res = await axios.post(`${API_BASE_URL}${endpoint.path}`, payload);
            setResponse(res.data);
            notify("Data synchronization successful", "success");
        } catch (err) {
            notify(err.response?.data?.detail || "Execution failed", "error");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-12 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
                initial={{ scale: 0.98, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-full max-w-6xl bg-white rounded-2xl shadow-3xl overflow-hidden flex flex-col md:flex-row h-[85vh]"
            >
                <div className="w-full md:w-5/12 p-12 border-r border-slate-100 flex flex-col overflow-y-auto bg-white custom-scrollbar">
                    <header className="mb-12">
                        <div className="flex items-center gap-4 mb-4">
                             <div className="p-3 bg-blue-600 text-white rounded-xl shadow-lg"><Terminal size={24} /></div>
                             <h2 className="text-2xl font-bold tracking-tight text-slate-900 uppercase">Test Console</h2>
                        </div>
                        <Indicator label="Module Path" value={endpoint.path} />
                    </header>
                    
                    <div className="flex-1 space-y-10 pb-20">
                        <p className="text-[10px] font-bold uppercase text-slate-400 tracking-[0.2em] pb-3 border-b border-slate-100">Variables</p>
                        {placeholders.length === 0 ? (
                            <div className="p-10 border-2 border-dashed border-slate-100 rounded-xl text-center text-xs text-slate-400 font-bold uppercase tracking-widest">
                                No Parameters Required
                            </div>
                        ) : placeholders.map(p => (
                            <div key={p} className="space-y-3">
                                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest ml-2">{p}</label>
                                <textarea 
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-6 text-sm font-bold text-slate-900 focus:border-blue-600 outline-none transition-all placeholder:opacity-40 min-h-[140px] shadow-sm"
                                    placeholder={`Enter data for ${p}...`}
                                    onChange={(e) => setPayload({ ...payload, [p]: e.target.value })}
                                />
                            </div>
                        ))}
                    </div>

                    <div className="pt-10 border-t border-slate-100 mt-auto">
                        <Button onClick={handleRun} disabled={isLoading} variant="primary" className="w-full py-5 rounded-xl text-sm font-bold">
                            {isLoading ? <RefreshCw className="animate-spin" size={20} /> : <Zap size={20} />}
                            <span className="uppercase tracking-widest">{isLoading ? "Synchronizing" : "Invoke Call"}</span>
                        </Button>
                    </div>
                </div>

                <div className="flex-1 flex flex-col bg-slate-50/20">
                    <header className="px-12 py-8 border-b border-slate-100 flex justify-between items-center bg-white">
                        <h3 className="text-[10px] font-bold uppercase text-slate-400 tracking-[0.2em]">Response Stream</h3>
                        <button onClick={onClose} className="w-10 h-10 flex items-center justify-center bg-slate-900 rounded-full text-white hover:scale-110 active:scale-95 transition-all"><X size={20} /></button>
                    </header>
                    <div className="flex-1 p-12 font-sans text-base overflow-y-auto custom-scrollbar relative">
                        {response ? (
                            <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4">
                                <div className="text-slate-900 leading-relaxed text-lg whitespace-pre-wrap selection:bg-blue-100 p-10 bg-white border border-slate-200 rounded-2xl shadow-sm font-medium">
                                    {(response.result || '').toString()}
                                </div>
                                {response.usage && (
                                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 p-8 bg-white border border-slate-200 rounded-2xl shadow-md">
                                        {[
                                            { label: "Cycle Speed", val: `${Math.round(response.usage.latency_ms)}ms` },
                                            { label: "Input Flow", val: `${response.usage.prompt_tokens} tk` },
                                            { label: "Output Flow", val: `${response.usage.completion_tokens} tk` },
                                            { label: "Cost (USD)", val: `$${(response.usage.cost || 0).toFixed(5)}` }
                                        ].map((m, i) => (
                                            <div key={i} className="text-center">
                                                <p className="text-[9px] font-bold uppercase text-slate-400 tracking-[0.2em] mb-1.5">{m.label}</p>
                                                <p className="text-base font-black text-slate-900 tracking-tight">{m.val}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-center opacity-10">
                                <MonitorCheck size={80} className="mb-6 text-blue-600" />
                                <p className="text-2xl font-bold uppercase tracking-[0.2em] text-slate-900">Awaiting Signal</p>
                            </div>
                        )}
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

// Main Views
const DeployerView = ({ notify }) => {
    const [endpoints, setEndpoints] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [testNode, setTestNode] = useState(null);
    const [formData, setFormData] = useState({ path: '', model: 'groq/llama-3.3-70b-versatile', api_key: '', prompt_template: '' });

    const fetchEndpoints = async () => {
        setIsLoading(true);
        try {
            const res = await axios.get(`${API_BASE_URL}/api/endpoints`);
            setEndpoints(Array.isArray(res.data) ? res.data : []);
        } catch (err) { 
            console.error(err);
            setEndpoints([]);
        } finally { setIsLoading(false); }
    };

    useEffect(() => { fetchEndpoints(); }, []);

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await axios.post(`${API_BASE_URL}/api/endpoints`, formData);
            setShowForm(false);
            setFormData({ path: '', model: 'groq/llama-3.3-70b-versatile', api_key: '', prompt_template: '' });
            fetchEndpoints();
            notify("New business module successfully provisioned", "success");
        } catch (err) { 
            notify(err.response?.data?.detail?.[0]?.msg || err.response?.data?.detail || "Initialization failed", "error"); 
        }
    };

    const handleDelete = async (id) => {
        if (confirm("Deactivate this business endpoint?")) {
            try {
                await axios.delete(`${API_BASE_URL}/api/endpoints/${id}`);
                fetchEndpoints();
                notify("Endpoint neutralized", "success");
            } catch (err) { notify("Communication error", "error"); }
        }
    };

    return (
        <div className="space-y-12 pb-48">
            <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-12 border-b border-slate-200 pb-12">
                <div className="space-y-2">
                    <h2 className="text-5xl font-black tracking-tightest text-slate-900 uppercase">Architecture</h2>
                    <p className="text-slate-500 font-bold text-lg max-w-2xl leading-relaxed">System-wide neural infrastructure provisioning for professional workflows.</p>
                </div>
                <div className="flex gap-4">
                    <Button variant="secondary" onClick={fetchEndpoints} className="h-14 w-14 rounded-xl">
                        <RefreshCw size={22} className={isLoading ? "animate-spin text-blue-600" : "text-blue-600"} />
                    </Button>
                    <Button onClick={() => setShowForm(!showForm)} className="h-14 px-8 rounded-xl text-sm font-bold shadow-lg shadow-blue-600/10">
                        {showForm ? <X size={20} /> : <Plus size={20} />}
                        <span className="ml-2 uppercase tracking-widest">{showForm ? "Cancel Build" : "Create Module"}</span>
                    </Button>
                </div>
            </header>

            <AnimatePresence>
                {showForm && (
                    <motion.div 
                        initial={{ height: 0, opacity: 0 }} 
                        animate={{ height: 'auto', opacity: 1 }} 
                        exit={{ height: 0, opacity: 0 }} 
                        className="overflow-hidden"
                    >
                        <Card className="p-16 bg-white shadow-2xl relative border-slate-300">
                            <form onSubmit={handleCreate} className="grid grid-cols-1 lg:grid-cols-3 gap-16">
                                <div className="lg:col-span-1 space-y-10">
                                    <div className="space-y-4">
                                        <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-2">
                                            <Globe size={16} className="text-blue-600" /> Endpoint URI
                                        </label>
                                        <div className="relative group">
                                            <input required placeholder="/api/v1/business" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-6 px-8 text-xl font-bold text-slate-900 focus:border-blue-600 outline-none transition-all placeholder:text-slate-300 shadow-sm" value={formData.path} onChange={e => setFormData({...formData, path: e.target.value})} />
                                            <p className="mt-4 text-[10px] text-slate-400 font-bold uppercase tracking-widest italic leading-none">URL: http://{EXTERNAL_IP}:8001{formData.path}</p>
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Processor Matrix</label>
                                        <select className="w-full bg-slate-50 border border-slate-200 rounded-xl py-6 px-8 text-xl font-bold text-slate-900 focus:border-blue-600 outline-none appearance-none cursor-pointer shadow-sm" value={formData.model} onChange={e => setFormData({...formData, model: e.target.value})}>
                                            <optgroup label="Groq Performance">
                                                <option value="groq/llama-3.3-70b-versatile">Llama 3.3 70B (Recommended)</option>
                                                <option value="groq/llama-3.1-8b-instant">Llama 3.1 8B (Sub-Second)</option>
                                            </optgroup>
                                            <optgroup label="Google Spectrum">
                                                <option value="gemini/gemini-1.5-flash">Gemini 1.5 Flash</option>
                                                <option value="gemini/gemini-1.5-pro">Gemini 1.5 Pro</option>
                                            </optgroup>
                                        </select>
                                    </div>
                                    <div className="space-y-4">
                                        <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Authentication</label>
                                        <input type="password" placeholder="Using System Default" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-6 px-8 text-xl font-bold text-slate-900 focus:border-blue-600 outline-none transition-all placeholder:text-slate-300 shadow-sm" value={formData.api_key} onChange={e => setFormData({...formData, api_key: e.target.value})} />
                                    </div>
                                </div>
                                <div className="lg:col-span-2 flex flex-col gap-12">
                                    <div className="flex-1 space-y-6">
                                        <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                                            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-2">
                                                <Terminal size={17} className="text-blue-600" /> Neural Instructions
                                            </label>
                                            <Badge variant="blue">System-Standard</Badge>
                                        </div>
                                        <textarea required placeholder="Execute business sequence: {sequence}" className="w-full h-full min-h-[350px] bg-slate-50 border border-slate-200 rounded-2xl py-10 px-12 text-xl font-semibold focus:border-blue-600 outline-none custom-scrollbar leading-relaxed text-slate-900 placeholder:text-slate-200 mt-2 shadow-sm" value={formData.prompt_template} onChange={e => setFormData({...formData, prompt_template: e.target.value})} />
                                    </div>
                                    <Button type="submit" className="w-full py-8 text-sm font-black tracking-[0.4em] shadow-xl uppercase">Publish Infrastructure</Button>
                                </div>
                            </form>
                        </Card>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                {isLoading ? [...Array(3)].map((_, i) => <div key={i} className="h-96 bg-white border border-slate-200 rounded-xl animate-pulse shadow-sm" />) :
                    endpoints.length === 0 ? (
                        <div className="col-span-full py-64 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-white opacity-40">
                             <Building size={80} className="mx-auto mb-10 text-slate-300" />
                             <p className="text-4xl font-bold tracking-tight text-slate-900 uppercase">Architecture Idle</p>
                             <p className="text-base font-bold text-slate-400 mt-4 uppercase tracking-widest">No modules currently in operation.</p>
                        </div>
                    ) :
                    endpoints.map(ep => <NodeCard key={ep?.id} ep={ep} onDelete={handleDelete} onCopy={path => { navigator.clipboard.writeText(`http://${EXTERNAL_IP}:8001${path}`); notify("Path broadcast copied", "success"); }} onTest={setTestNode} />)
                }
            </div>

            {testNode && <TestModal endpoint={testNode} onClose={() => setTestNode(null)} notify={notify} />}
        </div>
    );
};

const AnalyticsView = () => {
    const [stats, setStats] = useState(null);

    useEffect(() => {
        const fetchStats = async () => {
            try { 
                const res = await axios.get(`${API_BASE_URL}/api/analytics/summary`); 
                setStats(res.data); 
            } catch(err) { console.error(err); }
        };
        fetchStats();
        const interval = setInterval(fetchStats, 5000);
        return () => clearInterval(interval);
    }, []);

    if (!stats) return (
        <div className="h-[75vh] flex flex-col items-center justify-center gap-12">
            <RefreshCw className="animate-spin text-blue-600" size={100} />
            <p className="text-lg font-bold uppercase tracking-[0.4em] text-slate-300">Synchronizing Metrics Map</p>
        </div>
    );

    return (
        <div className="space-y-16 pb-64">
            <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-12 border-b border-slate-200 pb-12">
                <div className="space-y-2">
                    <h2 className="text-5xl font-black tracking-tightest text-slate-900 uppercase">Telemetry</h2>
                    <p className="text-slate-500 font-bold text-lg max-w-2xl leading-relaxed">Proprietary sequence monitoring and business unit efficiency data.</p>
                </div>
                <Indicator label="System Status" value="Online" />
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
                {[
                    { label: "Neural Hits", value: stats.total_calls || 0, icon: Activity, detail: "Core API Requests" },
                    { label: "Data Flow", value: (stats.total_tokens || 0).toLocaleString(), icon: Database, detail: "Total Tokens Processed" },
                    { label: "Resource Cost", value: `$${(stats.total_cost || 0).toFixed(4)}`, icon: Zap, detail: "Accumulated Burn (USD)" },
                    { label: "Sync Velocity", value: `${Math.round(stats.avg_latency || 0)}ms`, icon: RefreshCw, detail: "System Cycle Average" }
                ].map((s, i) => (
                    <Card key={i} className="p-10 bg-white group hover:shadow-lg transition-all border-slate-200">
                        <div className="w-14 h-14 bg-slate-900 text-white rounded-xl flex items-center justify-center mb-8 shadow-md"><s.icon size={26} /></div>
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4">{s.label}</p>
                        <h4 className="text-6xl font-black tracking-tightest leading-none text-slate-900">{s.value}</h4>
                        <p className="mt-8 text-[11px] font-bold text-slate-500 uppercase tracking-tight">{s.detail}</p>
                    </Card>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                <Card className="p-12 bg-white border-slate-200">
                    <div className="flex justify-between items-center mb-16 pb-6 border-b border-slate-50">
                        <div>
                            <h3 className="font-bold text-xl uppercase tracking-tighter text-slate-900">Resource Gradient</h3>
                            <p className="text-xs text-slate-400 font-bold mt-2 uppercase tracking-widest">Network density hourly flux</p>
                        </div>
                        <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center border border-blue-100 shadow-sm"><Activity size={24} /></div>
                    </div>
                    <div className="h-[400px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={stats.trends || []}>
                                <defs>
                                    <linearGradient id="businessGlow" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#2563eb" stopOpacity={0.1}/>
                                        <stop offset="100%" stopColor="#2563eb" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="6 6" stroke="#f1f5f9" vertical={false} />
                                <XAxis dataKey="date" fontSize={11} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontWeight: '900' }} dy={15} />
                                <YAxis fontSize={11} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontWeight: '900' }} />
                                <Tooltip 
                                    contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '1rem', padding: '20px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', fontFamily: "'Outfit'" }}
                                    itemStyle={{ color: '#0f172a', fontSize: '13px', fontWeight: '800' }}
                                />
                                <Area type="monotone" dataKey="calls" stroke="#2563eb" strokeWidth={6} fill="url(#businessGlow)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                <Card className="p-12 bg-white border-slate-200">
                    <div className="flex justify-between items-center mb-16 pb-6 border-b border-slate-50">
                        <div>
                            <h3 className="font-bold text-xl uppercase tracking-tighter text-slate-900">Neural Distribution</h3>
                            <p className="text-xs text-slate-400 font-bold mt-2 uppercase tracking-widest">Operational load balancing</p>
                        </div>
                        <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center border border-blue-100 shadow-sm"><Server size={24} /></div>
                    </div>
                    <div className="h-[400px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={stats.endpoint_stats || []}>
                                <CartesianGrid strokeDasharray="6 6" stroke="#f1f5f9" vertical={false} />
                                <XAxis dataKey="path" fontSize={10} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontWeight: '900' }} dy={15} />
                                <YAxis fontSize={10} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontWeight: '900' }} />
                                <Tooltip 
                                     cursor={{ fill: '#f8fafc', radius: 10 }}
                                     contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '1rem', padding: '20px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', fontFamily: "'Outfit'" }} 
                                />
                                <Bar dataKey="calls" radius={[8, 8, 0, 0]} barSize={48}>
                                    {(stats.endpoint_stats || []).map((entry, index) => (
                                        <Cell key={index} fill={index % 2 === 0 ? "#0f172a" : "#2563eb"} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Card>
            </div>
        </div>
    );
};

const LogsView = () => {
    const [logs, setLogs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchLogs = async () => {
            setIsLoading(true);
            try { 
                const res = await axios.get(`${API_BASE_URL}/api/logs`); 
                setLogs(Array.isArray(res.data) ? res.data : []); 
            } catch(err) { console.error(err); }
            finally { setIsLoading(false); }
        };
        fetchLogs();
    }, []);

    return (
        <div className="space-y-16 pb-64">
            <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-12 border-b border-slate-200 pb-12">
                <div className="space-y-2">
                    <h2 className="text-5xl font-black tracking-tightest text-slate-900 uppercase">Records</h2>
                    <p className="text-slate-500 font-bold text-lg max-w-2xl leading-relaxed">Audited transmission logs of all system-wide operations.</p>
                </div>
                <div className="flex gap-4">
                    <Button variant="secondary" className="px-6 rounded-xl h-14 border-slate-200 pointer-events-none bg-slate-50 opacity-60">
                        <ShieldCheck size={20} /> MISSION CRITICAL
                    </Button>
                </div>
            </header>
            <Card className="border-slate-200 overflow-hidden bg-white">
                <div className="overflow-x-auto custom-scrollbar">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 border-b border-slate-200">
                            <tr>
                                <th className="px-10 py-6 text-[11px] font-black uppercase tracking-[0.3em] text-slate-400">Timestamp</th>
                                <th className="px-10 py-6 text-[11px] font-black uppercase tracking-[0.3em] text-slate-400">Endpoint ID</th>
                                <th className="px-10 py-6 text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 text-center">Efficiency</th>
                                <th className="px-10 py-6 text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 text-right">Cost (USD)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {logs.map((log, i) => (
                                <motion.tr 
                                    initial={{ opacity: 0, x: -5 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.01 }}
                                    key={log.id} 
                                    className="hover:bg-slate-50 transition-all duration-300 group"
                                >
                                    <td className="px-10 py-6">
                                         <span className="text-[13px] font-bold text-slate-400 tabular-nums">
                                             {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', hour12: false, minute: '2-digit', second: '2-digit' })}
                                         </span>
                                    </td>
                                    <td className="px-10 py-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-1.5 h-1.5 bg-blue-600 rounded-full" />
                                            <span className="text-base font-bold text-slate-900 tracking-tight">{log.path}</span>
                                        </div>
                                    </td>
                                    <td className="px-10 py-6">
                                        <div className="flex items-center justify-center gap-8">
                                            <div className="flex items-center gap-2">
                                                <Zap size={16} className="text-blue-500" />
                                                <span className="text-sm font-bold text-slate-900">{(log.latency || 0).toFixed(0)} ms</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Database size={16} className="text-slate-300" />
                                                <span className="text-sm font-bold text-slate-500">{(log.tokens || 0)} tk</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-10 py-6 text-right">
                                        <span className="bg-slate-900 text-white px-4 py-1.5 rounded-lg text-[11px] font-black shadow-lg">
                                            ${(log.cost || 0).toFixed(5)}
                                        </span>
                                    </td>
                                </motion.tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
};

// Application Shell
export default function App() {
  const [activeTab, setActiveTab] = useState('deployer');
  const [toasts, setToasts] = useState([]);

  const notify = (msg, type) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message: msg, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 4000);
  };

  return (
    <div className="flex h-screen bg-[#f8fafc] text-slate-900 font-['Outfit'] overflow-hidden selection:bg-blue-100">
        <aside className="w-[280px] bg-[#0f172a] text-white p-8 flex flex-col z-50 overflow-y-auto custom-scrollbar shadow-2xl">
                <header className="flex flex-col items-center gap-4 mb-20 cursor-pointer group">
                    <div className="w-12 h-12 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-xl shadow-blue-900/30 transition-all group-hover:scale-105">
                        <Briefcase size={24} />
                    </div>
                    <div className="text-center">
                        <h1 className="font-black text-2xl tracking-tight uppercase leading-none border-b-2 border-slate-700/50 pb-2">FORGE</h1>
                        <p className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.4em] mt-3">Business Core</p>
                    </div>
                </header>
                
                <nav className="flex-1 space-y-2">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.4em] px-4 mb-6">Management</p>
                    <SidebarLink icon={Layers} label="Architecture" active={activeTab === 'deployer'} onClick={() => setActiveTab('deployer')} />
                    <SidebarLink icon={BarChart3} label="Telemetry" active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} />
                    <SidebarLink icon={History} label="System Records" active={activeTab === 'logs'} onClick={() => setActiveTab('logs')} />
                </nav>

                <footer className="mt-20 pt-10 border-t border-slate-700/50 space-y-12">
                    <div className="space-y-4 px-4">
                        <div className="flex justify-between items-center text-[9px] font-bold uppercase tracking-[0.3em] text-slate-500 mb-1">
                            <span>System Load</span>
                            <span className="text-blue-400">NORMAL</span>
                        </div>
                        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <motion.div 
                                initial={{ width: 0 }} 
                                animate={{ width: "25%" }} 
                                transition={{ duration: 2, ease: "easeOut" }}
                                className="bg-blue-600 h-full" 
                            />
                        </div>
                    </div>
                    
                    <div className="flex flex-col items-center bg-white/5 p-6 rounded-xl border border-white/5 group transition-all text-center">
                        <div className="w-10 h-10 rounded-lg bg-white text-slate-900 flex items-center justify-center font-black text-xs shadow-xl mb-4">AD</div>
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate tracking-tight">Root Administrator</p>
                            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-1">Enterprise Token</p>
                        </div>
                    </div>
                </footer>
            </aside>

            <main className="flex-1 overflow-y-auto p-16 bg-transparent relative custom-scrollbar">
                <div className="max-w-screen-2xl mx-auto pb-48">
                    <header className="flex items-center justify-between mb-20 px-4 pb-8 border-b border-slate-200">
                        <div className="flex items-center gap-8">
                             <div className="text-blue-600"><Command size={32} /></div>
                             <div className="flex flex-col">
                                <div className="flex items-center gap-4 text-[10px] font-bold text-slate-400 uppercase tracking-[0.4em]">
                                    <span>Mainframe</span>
                                    <ChevronRight size={14} className="text-slate-900" />
                                    <span className="text-slate-900">{activeTab}</span>
                                </div>
                                <p className="text-[10px] font-bold text-slate-900 uppercase tracking-widest mt-2">{EXTERNAL_IP} · ONLINE</p>
                             </div>
                        </div>
                        <div className="flex items-center gap-6">
                             <Indicator label="Grid Status" value="Secure" color="blue" />
                             <div className="p-3 bg-white border border-slate-200 rounded-lg text-slate-400 hover:text-slate-900 cursor-pointer shadow-sm"><Settings size={20} /></div>
                        </div>
                    </header>

                    <AnimatePresence mode="wait">
                        {activeTab === 'deployer' && <DeployerView key="dep" notify={notify} />}
                        {activeTab === 'analytics' && <AnalyticsView key="anal" />}
                        {activeTab === 'logs' && <LogsView key="logs" />}
                    </AnimatePresence>
                </div>
            </main>

            <AnimatePresence>
                {toasts.map(t => <Toast key={t.id} {...t} onClose={() => setToasts(p => p.filter(x => x.id !== t.id))} />)}
            </AnimatePresence>
        </div>
  );
}
