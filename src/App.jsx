import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from "recharts";
import {
  Home, Target, TrendingUp, Award, Brain, Settings,
  Plus, Trash2, Edit2, Check, X, ChevronRight, ChevronDown,
  Zap, Star, Shield, Flame, ArrowUpRight, ArrowDownLeft,
  Wallet, PiggyBank, BarChart2, Bell, Search, Filter,
  SortAsc, Calendar, Tag, DollarSign, RefreshCw, Menu,
  LogOut, User, Crown, AlertCircle, CheckCircle, Info,
  ChevronUp, RotateCcw, Sparkles, Trophy, Gift, Heart,
  Coffee, ShoppingBag, Utensils, Car, BookOpen, Music,
  Smartphone, Home as HomeIcon, Activity, CreditCard
} from "lucide-react";

// ─── CONSTANTS ───────────────────────────────────────────────────────────────
const CURRENCY = "₹";
const APP_NAME = "Finco";
const TAGLINE = "Smart money. Smarter future.";

const CATEGORIES = [
  { id: "food", label: "Food & Dining", icon: Utensils, color: "#f97316" },
  { id: "transport", label: "Transport", icon: Car, color: "#3b82f6" },
  { id: "shopping", label: "Shopping", icon: ShoppingBag, color: "#8b5cf6" },
  { id: "entertainment", label: "Entertainment", icon: Music, color: "#ec4899" },
  { id: "education", label: "Education", icon: BookOpen, color: "#06b6d4" },
  { id: "health", label: "Health", icon: Activity, color: "#10b981" },
  { id: "utilities", label: "Utilities", icon: HomeIcon, color: "#f59e0b" },
  { id: "subscriptions", label: "Subscriptions", icon: Smartphone, color: "#6366f1" },
  { id: "coffee", label: "Coffee", icon: Coffee, color: "#a16207" },
  { id: "other", label: "Other", icon: CreditCard, color: "#6b7280" },
];

const PRIORITY_COLORS = { High: "#ef4444", Medium: "#f97316", Low: "#22c55e" };
const PRIORITY_BG = { High: "bg-red-100 text-red-400", Medium: "bg-orange-100 text-orange-400", Low: "bg-green-500/20 text-green-400" };

const ACHIEVEMENT_DEFS = [
  { id: "first_target", title: "First Target!", desc: "Complete your first savings target", icon: "🎯", xp: 100 },
  { id: "save_1000", title: "Saver I", desc: "Save ₹1,000 total", icon: "💰", xp: 150 },
  { id: "save_10000", title: "Saver II", desc: "Save ₹10,000 total", icon: "🏆", xp: 500 },
  { id: "save_100000", title: "Saver III", desc: "Save ₹1,00,000 total", icon: "💎", xp: 2000 },
  { id: "ten_targets", title: "Target Master", desc: "Complete 10 targets", icon: "⚡", xp: 1000 },
  { id: "streak_7", title: "Week Warrior", desc: "Log expenses for 7 days straight", icon: "🔥", xp: 200 },
  { id: "first_expense", title: "Tracker", desc: "Log your first expense", icon: "📊", xp: 50 },
  { id: "health_90", title: "Finance Pro", desc: "Achieve 90+ financial health score", icon: "🌟", xp: 300 },
];

// ─── STORAGE ──────────────────────────────────────────────────────────────────
const store = {
  get: (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const fmt = (n) => `${CURRENCY}${Number(n || 0).toLocaleString("en-IN")}`;
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const today = () => new Date().toISOString().split("T")[0];
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function calcHealth(fin) {
  let score = 50;
  const income = fin.monthlyIncome + fin.sideIncome;
  if (income <= 0) return 30;
  const savingsRate = (fin.totalSavings / income) * 100;
  score += clamp(savingsRate * 1.2, 0, 25);
  const essRatio = fin.essentialExpenses / income;
  if (essRatio < 0.5) score += 15;
  else if (essRatio < 0.7) score += 5;
  else score -= 10;
  const nonEssRatio = fin.nonEssentialExpenses / income;
  if (nonEssRatio < 0.1) score += 10;
  else if (nonEssRatio > 0.3) score -= 15;
  return clamp(Math.round(score), 0, 100);
}

function healthLabel(s) {
  if (s >= 80) return { label: "Excellent", color: "#22c55e", bg: "from-green-500/20 to-emerald-500/10" };
  if (s >= 60) return { label: "Good", color: "#3b82f6", bg: "from-blue-500/20 to-cyan-500/10" };
  if (s >= 40) return { label: "Average", color: "#f97316", bg: "from-orange-500/20 to-amber-500/10" };
  return { label: "Needs Work", color: "#ef4444", bg: "from-red-500/20 to-rose-500/10" };
}

function allocateSavings(amount, targets) {
  const updated = [...targets].map(t => ({ ...t }));
  let remaining = amount;
  for (const p of ["High", "Medium", "Low"]) {
    for (const t of updated) {
      if (t.priority !== p || t.completed) continue;
      const needed = t.amount - t.saved;
      if (needed <= 0) continue;
      const give = Math.min(remaining, needed);
      t.saved = (t.saved || 0) + give;
      remaining -= give;
      if (remaining <= 0) break;
    }
    if (remaining <= 0) break;
  }
  return updated;
}

// ─── CONFETTI ─────────────────────────────────────────────────────────────────
function Confetti({ active, onDone }) {
  const canvasRef = useRef();
  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const particles = Array.from({ length: 150 }, () => ({
      x: Math.random() * canvas.width,
      y: -10,
      r: Math.random() * 8 + 4,
      d: Math.random() * 150,
      color: ["#22c55e","#10b981","#3b82f6","#f59e0b","#ec4899","#8b5cf6"][Math.floor(Math.random()*6)],
      tilt: Math.random() * 10 - 10,
      tiltAngle: 0,
      tiltAngleInc: Math.random() * 0.07 + 0.05,
    }));
    let frame, angle = 0, done = false;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      angle += 0.01;
      let allGone = true;
      particles.forEach(p => {
        p.tiltAngle += p.tiltAngleInc;
        p.y += (Math.cos(angle + p.d) + 3 + p.r / 2) * 1.5;
        p.x += Math.sin(angle);
        p.tilt = Math.sin(p.tiltAngle) * 15;
        if (p.y < canvas.height) allGone = false;
        ctx.beginPath();
        ctx.lineWidth = p.r / 2;
        ctx.strokeStyle = p.color;
        ctx.moveTo(p.x + p.tilt + p.r / 4, p.y);
        ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 4);
        ctx.stroke();
      });
      if (allGone && !done) { done = true; setTimeout(onDone, 300); return; }
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [active]);
  if (!active) return null;
  return <canvas ref={canvasRef} className="fixed inset-0 z-[200] pointer-events-none" />;
}

// ─── AUTH SCREEN ──────────────────────────────────────────────────────────────
function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const users = store.get("finco_users", []);

  const handle = () => {
    setError("");
    if (!form.email || !form.password) return setError("Fill all fields");
    if (mode === "signup") {
      if (!form.name) return setError("Enter your name");
      if (users.find(u => u.email === form.email)) return setError("Email already registered");
      const user = { id: uid(), name: form.name, email: form.email, password: form.password, createdAt: Date.now(), plan: "free" };
      store.set("finco_users", [...users, user]);
      store.set("finco_session", user.id);
      onAuth(user);
    } else {
      const user = users.find(u => u.email === form.email && u.password === form.password);
      if (!user) return setError("Invalid credentials");
      store.set("finco_session", user.id);
      onAuth(user);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-emerald-50 blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-blue-500/5 blur-[100px]" />
      </div>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md relative">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-black" />
            </div>
            <span className="text-2xl font-bold text-black">{APP_NAME}</span>
          </div>
          <p className="text-gray-500 text-sm">{TAGLINE}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-sm">
          <div className="flex gap-1 p-1 bg-gray-100 rounded-xl mb-6">
            {["login","signup"].map(m => (
              <button key={m} onClick={() => setMode(m)} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${mode===m ? "bg-emerald-500 text-black shadow-lg shadow-emerald-200" : "text-gray-500 hover:text-black"}`}>
                {m === "login" ? "Sign In" : "Sign Up"}
              </button>
            ))}
          </div>
          <div className="space-y-3">
            {mode === "signup" && (
              <input placeholder="Full name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full bg-gray-100 border border-gray-200 rounded-xl px-4 py-3 text-black placeholder-gray-400 text-sm outline-none focus:border-emerald-500/50 transition-all" />
            )}
            <input placeholder="Email address" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full bg-gray-100 border border-gray-200 rounded-xl px-4 py-3 text-black placeholder-gray-400 text-sm outline-none focus:border-emerald-500/50 transition-all" />
            <input placeholder="Password" type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} onKeyDown={e => e.key === "Enter" && handle()} className="w-full bg-gray-100 border border-gray-200 rounded-xl px-4 py-3 text-black placeholder-gray-400 text-sm outline-none focus:border-emerald-500/50 transition-all" />
          </div>
          {error && <p className="text-red-400 text-xs mt-3 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{error}</p>}
          <button onClick={handle} className="w-full mt-5 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-black rounded-xl font-semibold text-sm hover:opacity-90 transition-all shadow-lg shadow-emerald-200 active:scale-[0.98]">
            {mode === "login" ? "Sign In" : "Create Account"}
          </button>
          {mode === "login" && (
            <button onClick={() => { const demo = { id:"demo", name:"Demo User", email:"demo@finco.app", password:"demo", createdAt: Date.now(), plan:"free" }; store.set("finco_session","demo"); onAuth(demo); }} className="w-full mt-3 py-3 border border-gray-200 text-gray-500 rounded-xl text-sm hover:border-emerald-500/30 hover:text-black transition-all">
              Try Demo Account
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}

// ─── NAV ──────────────────────────────────────────────────────────────────────
function Nav({ active, setActive, user, onLogout }) {
  const items = [
    { id: "dashboard", icon: Home, label: "Home" },
    { id: "expenses", icon: CreditCard, label: "Expenses" },
    { id: "targets", icon: Target, label: "Targets" },
    { id: "analytics", icon: BarChart2, label: "Analytics" },
    { id: "coach", icon: Brain, label: "AI Coach" },
    { id: "achievements", icon: Award, label: "Awards" },
  ];
  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 bg-white border-r border-gray-100 fixed h-full z-50">
        <div className="p-5 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center flex-shrink-0">
              <Wallet className="w-4 h-4 text-black" />
            </div>
            <span className="font-bold text-black text-lg">{APP_NAME}</span>
          </div>
        </div>
        <div className="flex-1 p-3 space-y-1 overflow-y-auto">
          {items.map(({ id, icon: Icon, label }) => (
            <button key={id} onClick={() => setActive(id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${active===id ? "bg-emerald-100 text-emerald-400 border border-emerald-200" : "text-gray-500 hover:text-black hover:bg-gray-100"}`}>
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
              {active===id && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-400" />}
            </button>
          ))}
        </div>
        <div className="p-3 border-t border-gray-100">
          {user.plan === "free" && (
            <button onClick={() => setActive("premium")} className="w-full mb-2 px-3 py-2.5 bg-gradient-to-r from-amber-500/20 to-yellow-500/10 border border-amber-500/20 rounded-xl flex items-center gap-2 text-amber-400 text-xs font-medium hover:from-amber-500/30 transition-all">
              <Crown className="w-3.5 h-3.5" /> Upgrade to Premium
            </button>
          )}
          <div className="flex items-center gap-3 px-3 py-2.5">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-xs font-bold text-black flex-shrink-0">
              {user.name?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-black text-xs font-medium truncate">{user.name}</p>
              <p className="text-gray-500 text-[10px] truncate">{user.plan === "premium" ? "Premium" : "Free plan"}</p>
            </div>
            <button onClick={onLogout} className="text-gray-500 hover:text-red-400 transition-colors flex-shrink-0"><LogOut className="w-3.5 h-3.5" /></button>
          </div>
        </div>
      </aside>
      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-t border-gray-200">
        <div className="flex items-center justify-around px-2 py-2">
          {items.slice(0,5).map(({ id, icon: Icon, label }) => (
            <button key={id} onClick={() => setActive(id)} className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all ${active===id ? "text-emerald-400" : "text-gray-500"}`}>
              <Icon className="w-5 h-5" />
              <span className="text-[9px] font-medium">{label}</span>
            </button>
          ))}
        </div>
      </nav>
    </>
  );
}

// ─── CARDS ────────────────────────────────────────────────────────────────────
function Card({ children, className = "", glass = true, onClick }) {
  const base = `rounded-2xl p-5 ${glass ? "bg-gray-100 backdrop-blur-sm border border-gray-200" : ""} ${className}`;
  return onClick ? <div className={base + " cursor-pointer"} onClick={onClick}>{children}</div> : <div className={base}>{children}</div>;
}

function StatCard({ label, value, sub, icon: Icon, color = "#22c55e", trend }) {
  return (
    <motion.div whileHover={{ y: -2 }} className="bg-gray-100 border border-gray-200 rounded-2xl p-5 backdrop-blur-sm">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center`} style={{ background: color + "22" }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
        {trend !== undefined && (
          <span className={`text-xs font-medium px-2 py-1 rounded-full ${trend >= 0 ? "bg-green-50 text-green-400" : "bg-red-50 text-red-400"}`}>
            {trend >= 0 ? "+" : ""}{trend}%
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-black mb-0.5">{value}</p>
      <p className="text-gray-500 text-xs">{label}</p>
      {sub && <p className="text-gray-500 text-[10px] mt-0.5">{sub}</p>}
    </motion.div>
  );
}

// ─── TARGET FLIP CARD ─────────────────────────────────────────────────────────
function TargetCard({ target, onDelete, onAddSavings }) {
  const [flipped, setFlipped] = useState(false);
  const pct = Math.min(100, ((target.saved || 0) / target.amount) * 100);
  const daysLeft = target.amount > (target.saved||0)
    ? Math.ceil((target.amount - (target.saved||0)) / Math.max(1, (target.saved||0) / Math.max(1, Math.floor((Date.now() - new Date(target.createdAt).getTime()) / 86400000))))
    : 0;

  return (
    <div className="perspective-1000 h-44" style={{ perspective: "1000px" }}>
      <motion.div
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.5, type: "spring", stiffness: 100 }}
        style={{ transformStyle: "preserve-3d", position: "relative", width: "100%", height: "100%" }}
      >
        {/* Front */}
        <div style={{ backfaceVisibility: "hidden", position: "absolute", inset: 0 }}
          className="bg-gray-100 border border-gray-200 rounded-2xl p-5 flex flex-col justify-between cursor-pointer hover:border-emerald-500/30 transition-all"
          onClick={() => setFlipped(true)}>
          <div className="flex items-start justify-between">
            <div>
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${PRIORITY_BG[target.priority]}`}>{target.priority}</span>
              <h3 className="text-black font-semibold mt-2 text-sm">{target.name}</h3>
            </div>
            <div className="text-right">
              <p className="text-emerald-400 font-bold">{fmt(target.amount)}</p>
              <p className="text-gray-500 text-xs">{fmt(target.saved||0)} saved</p>
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs text-gray-500 mb-1.5">
              <span>{pct.toFixed(0)}% complete</span>
              <span className="text-gray-500">tap to flip →</span>
            </div>
            <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
              <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, delay: 0.2 }}
                className="h-full rounded-full" style={{ background: `linear-gradient(to right, #22c55e, #10b981)` }} />
            </div>
          </div>
        </div>
        {/* Back */}
        <div style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)", position: "absolute", inset: 0 }}
          className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-5 flex flex-col justify-between cursor-pointer"
          onClick={() => setFlipped(false)}>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-black font-semibold text-sm">{target.name}</p>
              <p className="text-gray-500 text-xs mt-0.5">Est. completion: {daysLeft > 0 ? `~${daysLeft} days` : "Almost there!"}</p>
            </div>
            <button onClick={e => { e.stopPropagation(); onDelete(target.id); }} className="w-7 h-7 rounded-lg bg-red-50 flex items-center justify-center text-red-400 hover:bg-red-100 transition-all">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-500">Progress</span>
              <span className="text-emerald-400 font-bold">{pct.toFixed(1)}%</span>
            </div>
            <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden mb-3">
              <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" style={{ width: `${pct}%` }} />
            </div>
            <div className="flex gap-2">
              <button onClick={e => { e.stopPropagation(); onAddSavings(target); }} className="flex-1 py-1.5 bg-emerald-100 text-emerald-400 rounded-lg text-xs font-medium hover:bg-emerald-500/30 transition-all">
                + Add Savings
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
function Dashboard({ data, setData }) {
  const { fin, expenses, targets, savings } = data;
  const income = fin.monthlyIncome + fin.sideIncome;
  const totalExpenses = fin.essentialExpenses + fin.nonEssentialExpenses;
  const dailyBudget = Math.max(0, (income - fin.essentialExpenses) / 30);
  const weeklyBudget = dailyBudget * 7;
  const savingsPotential = Math.max(0, income - totalExpenses);
  const healthScore = calcHealth({ ...fin, totalSavings: savings });
  const hl = healthLabel(healthScore);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ ...fin });

  const saveFinancials = () => {
    setData(d => ({ ...d, fin: { ...draft } }));
    setEditing(false);
  };

  const spendToday = expenses.filter(e => e.date === today()).reduce((s, e) => s + e.amount, 0);
  const leftToday = Math.max(0, dailyBudget - spendToday);

  const recentExp = [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-emerald-50 via-teal-50/50 to-transparent border border-emerald-200 rounded-2xl p-6">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-400/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        <div className="relative">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-gray-500 text-sm">Total Savings</p>
              <h2 className="text-4xl font-bold text-black mt-1">{fmt(savings)}</h2>
              <p className="text-emerald-400 text-sm mt-1 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" /> {savingsPotential > 0 ? `${fmt(savingsPotential)}/mo potential` : "Set your income to start"}
              </p>
            </div>
            <div className={`flex flex-col items-center px-4 py-3 rounded-xl bg-gradient-to-b ${hl.bg} border border-gray-200`}>
              <span className="text-2xl font-black" style={{ color: hl.color }}>{healthScore}</span>
              <span className="text-[10px] font-semibold" style={{ color: hl.color }}>{hl.label}</span>
              <span className="text-[9px] text-gray-500 mt-0.5">Health Score</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { l: "Daily Budget", v: fmt(dailyBudget) },
              { l: "Left Today", v: fmt(leftToday), hi: true },
              { l: "Weekly Budget", v: fmt(weeklyBudget) },
            ].map(({ l, v, hi }) => (
              <div key={l} className={`bg-gray-100 rounded-xl p-3 border ${hi ? "border-emerald-500/30" : "border-gray-200"}`}>
                <p className="text-gray-500 text-[10px]">{l}</p>
                <p className={`font-bold text-sm mt-0.5 ${hi ? "text-emerald-400" : "text-black"}`}>{v}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Financial Setup */}
      {!editing ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="Monthly Income" value={fmt(fin.monthlyIncome)} icon={ArrowUpRight} color="#22c55e" />
          <StatCard label="Side Income" value={fmt(fin.sideIncome)} icon={Zap} color="#3b82f6" />
          <StatCard label="Essential Exp." value={fmt(fin.essentialExpenses)} icon={Shield} color="#f59e0b" />
          <StatCard label="Non-Essential" value={fmt(fin.nonEssentialExpenses)} icon={ShoppingBag} color="#ec4899" />
          <button onClick={() => { setDraft({...fin}); setEditing(true); }} className="col-span-2 md:col-span-4 w-full py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-sm text-gray-500 hover:text-black hover:border-emerald-500/30 transition-all flex items-center justify-center gap-2">
            <Edit2 className="w-3.5 h-3.5" /> Update Financials
          </button>
        </div>
      ) : (
        <Card>
          <h3 className="text-black font-semibold mb-4 flex items-center gap-2"><DollarSign className="w-4 h-4 text-emerald-400" />Update Financials</h3>
          <div className="grid grid-cols-2 gap-3 mb-4">
            {[
              { k: "monthlyIncome", l: "Monthly Income" },
              { k: "sideIncome", l: "Side Income" },
              { k: "essentialExpenses", l: "Essential Expenses" },
              { k: "nonEssentialExpenses", l: "Non-Essential Expenses" },
            ].map(({ k, l }) => (
              <div key={k}>
                <label className="text-xs text-gray-500 mb-1 block">{l}</label>
                <input type="number" value={draft[k]} onChange={e => setDraft({...draft, [k]: +e.target.value})}
                  className="w-full bg-gray-100 border border-gray-200 rounded-xl px-3 py-2.5 text-black text-sm outline-none focus:border-emerald-500/50" />
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={saveFinancials} className="flex-1 py-2.5 bg-emerald-500 text-black rounded-xl text-sm font-medium hover:bg-emerald-400 transition-all">Save</button>
            <button onClick={() => setEditing(false)} className="flex-1 py-2.5 bg-gray-100 text-gray-500 rounded-xl text-sm hover:text-black transition-all">Cancel</button>
          </div>
        </Card>
      )}

      {/* Active Targets */}
      {targets.filter(t => !t.completed).length > 0 && (
        <div>
          <h3 className="text-black font-semibold mb-3 flex items-center gap-2"><Target className="w-4 h-4 text-emerald-400" />Active Targets</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {targets.filter(t => !t.completed).slice(0, 4).map(t => (
              <TargetCard key={t.id} target={t}
                onDelete={id => setData(d => ({ ...d, targets: d.targets.filter(x => x.id !== id) }))}
                onAddSavings={() => {}} />
            ))}
          </div>
        </div>
      )}

      {/* Recent Transactions */}
      {recentExp.length > 0 && (
        <Card>
          <h3 className="text-black font-semibold mb-4 flex items-center gap-2"><CreditCard className="w-4 h-4 text-emerald-400" />Recent Transactions</h3>
          <div className="space-y-2">
            {recentExp.map(e => {
              const cat = CATEGORIES.find(c => c.id === e.category) || CATEGORIES[CATEGORIES.length-1];
              return (
                <div key={e.id} className="flex items-center gap-3 py-2.5 border-b border-gray-100 last:border-0">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: cat.color + "22" }}>
                    <cat.icon className="w-4 h-4" style={{ color: cat.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-black text-sm font-medium truncate">{e.name}</p>
                    <p className="text-gray-500 text-xs">{e.date} · {cat.label}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-black text-sm font-semibold">-{fmt(e.amount)}</p>
                    {e.essential && <span className="text-[9px] text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded-full">Essential</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Daily Log */}
      <DailyLog data={data} setData={setData} dailyBudget={dailyBudget} />
    </div>
  );
}

function DailyLog({ data, setData, dailyBudget }) {
  const { dailyLogs, savings, targets } = data;
  const todayLog = dailyLogs.find(l => l.date === today());
  const [amount, setAmount] = useState("");
  const [saved, setSaved] = useState(false);

  const submit = () => {
    const spent = +amount;
    if (!spent || spent < 0) return;
    const left = Math.max(0, dailyBudget - spent);
    const log = { id: uid(), date: today(), spent, left, dailyBudget };
    const newTargets = allocateSavings(left, targets);
    const newlyCompleted = newTargets.filter(t => !t.completed && t.saved >= t.amount);
    newTargets.forEach(t => { if (t.saved >= t.amount && !t.completed) t.completed = true; });
    setData(d => ({
      ...d,
      dailyLogs: [...d.dailyLogs.filter(l => l.date !== today()), log],
      savings: d.savings + left,
      targets: newTargets,
      completedTargets: newlyCompleted.length > 0 ? newlyCompleted[0] : d.completedTargets,
    }));
    setAmount("");
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <Card className="border-emerald-200">
      <h3 className="text-black font-semibold mb-1 flex items-center gap-2"><PiggyBank className="w-4 h-4 text-emerald-400" />Daily Savings Log</h3>
      <p className="text-gray-500 text-xs mb-4">Daily Budget: <span className="text-emerald-400">{fmt(dailyBudget)}</span> — Enter what you spent today</p>
      {todayLog ? (
        <div className="flex items-center gap-3 bg-emerald-100 border border-emerald-200 rounded-xl p-4">
          <CheckCircle className="w-5 h-5 text-emerald-400" />
          <div>
            <p className="text-black text-sm font-medium">Today logged!</p>
            <p className="text-gray-500 text-xs">Spent {fmt(todayLog.spent)} · Saved {fmt(todayLog.left)}</p>
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Amount spent today…"
            className="flex-1 bg-gray-100 border border-gray-200 rounded-xl px-4 py-2.5 text-black text-sm outline-none focus:border-emerald-500/50" />
          <button onClick={submit} className="px-5 py-2.5 bg-emerald-500 text-black rounded-xl text-sm font-medium hover:bg-emerald-400 transition-all">
            {saved ? <Check className="w-4 h-4" /> : "Save"}
          </button>
        </div>
      )}
    </Card>
  );
}

// ─── EXPENSES ─────────────────────────────────────────────────────────────────
function Expenses({ data, setData }) {
  const { expenses } = data;
  const [form, setForm] = useState({ name: "", amount: "", category: "food", date: today(), essential: false });
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);

  const addExpense = () => {
    if (!form.name || !form.amount) return;
    if (editId) {
      setData(d => ({ ...d, expenses: d.expenses.map(e => e.id === editId ? { ...e, ...form, amount: +form.amount } : e) }));
      setEditId(null);
    } else {
      setData(d => ({ ...d, expenses: [...d.expenses, { ...form, amount: +form.amount, id: uid() }] }));
    }
    setForm({ name: "", amount: "", category: "food", date: today(), essential: false });
    setShowForm(false);
  };

  const del = id => setData(d => ({ ...d, expenses: d.expenses.filter(e => e.id !== id) }));
  const edit = e => { setForm({ ...e, amount: String(e.amount) }); setEditId(e.id); setShowForm(true); };

  const filtered = expenses
    .filter(e => (filterCat === "all" || e.category === filterCat) && e.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const total = filtered.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-black font-bold text-lg">Expenses</h2>
          <p className="text-gray-500 text-xs">{filtered.length} transactions · {fmt(total)}</p>
        </div>
        <button onClick={() => { setShowForm(!showForm); setEditId(null); setForm({ name: "", amount: "", category: "food", date: today(), essential: false }); }}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-black rounded-xl text-sm font-medium hover:bg-emerald-400 transition-all">
          <Plus className="w-4 h-4" /> Add
        </button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden">
            <Card>
              <h3 className="text-black font-semibold mb-4 text-sm">{editId ? "Edit Expense" : "New Expense"}</h3>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div className="col-span-2">
                  <input placeholder="Expense name…" value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                    className="w-full bg-gray-100 border border-gray-200 rounded-xl px-4 py-2.5 text-black text-sm outline-none focus:border-emerald-500/50" />
                </div>
                <input type="number" placeholder="Amount" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})}
                  className="bg-gray-100 border border-gray-200 rounded-xl px-4 py-2.5 text-black text-sm outline-none focus:border-emerald-500/50" />
                <input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})}
                  className="bg-gray-100 border border-gray-200 rounded-xl px-4 py-2.5 text-black text-sm outline-none focus:border-emerald-500/50" />
                <select value={form.category} onChange={e => setForm({...form, category: e.target.value})}
                  className="col-span-2 bg-gray-100 border border-gray-200 rounded-xl px-4 py-2.5 text-black text-sm outline-none focus:border-emerald-500/50">
                  {CATEGORIES.map(c => <option key={c.id} value={c.id} className="bg-white">{c.label}</option>)}
                </select>
              </div>
              <label className="flex items-center gap-2 mb-4 cursor-pointer">
                <div onClick={() => setForm({...form, essential: !form.essential})}
                  className={`w-10 h-5 rounded-full transition-all flex items-center px-0.5 ${form.essential ? "bg-emerald-500" : "bg-gray-200"}`}>
                  <div className={`w-4 h-4 rounded-full bg-white transition-all ${form.essential ? "translate-x-5" : ""}`} />
                </div>
                <span className="text-sm text-gray-600">Mark as essential</span>
              </label>
              <div className="flex gap-2">
                <button onClick={addExpense} className="flex-1 py-2.5 bg-emerald-500 text-black rounded-xl text-sm font-medium hover:bg-emerald-400 transition-all">
                  {editId ? "Save Changes" : "Add Expense"}
                </button>
                <button onClick={() => { setShowForm(false); setEditId(null); }} className="flex-1 py-2.5 bg-gray-100 text-gray-500 rounded-xl text-sm hover:text-black transition-all">Cancel</button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-1 min-w-[160px] bg-gray-100 border border-gray-200 rounded-xl px-3 py-2">
          <Search className="w-4 h-4 text-gray-500 flex-shrink-0" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search expenses…" className="bg-transparent text-black text-sm outline-none flex-1 min-w-0" />
        </div>
        <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
          className="bg-gray-100 border border-gray-200 rounded-xl px-3 py-2 text-black text-sm outline-none focus:border-emerald-500/50">
          <option value="all" className="bg-white">All Categories</option>
          {CATEGORIES.map(c => <option key={c.id} value={c.id} className="bg-white">{c.label}</option>)}
        </select>
      </div>

      {/* List */}
      <div className="space-y-2">
        {filtered.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <CreditCard className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="text-sm">No expenses yet. Add your first one!</p>
          </div>
        )}
        {filtered.map(e => {
          const cat = CATEGORIES.find(c => c.id === e.category) || CATEGORIES[CATEGORIES.length-1];
          return (
            <motion.div key={e.id} layout initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-3 bg-gray-100 border border-gray-200 rounded-xl p-4 hover:border-gray-300 transition-all group">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: cat.color + "22" }}>
                <cat.icon className="w-5 h-5" style={{ color: cat.color }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-black text-sm font-medium truncate">{e.name}</p>
                  {e.essential && <span className="text-[9px] text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded-full flex-shrink-0">Essential</span>}
                </div>
                <p className="text-gray-500 text-xs">{e.date} · {cat.label}</p>
              </div>
              <p className="text-black font-semibold mr-2">{fmt(e.amount)}</p>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                <button onClick={() => edit(e)} className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center text-blue-400 hover:bg-blue-500/20 transition-all"><Edit2 className="w-3.5 h-3.5" /></button>
                <button onClick={() => del(e.id)} className="w-7 h-7 rounded-lg bg-red-50 flex items-center justify-center text-red-400 hover:bg-red-100 transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ─── TARGETS ──────────────────────────────────────────────────────────────────
function Targets({ data, setData }) {
  const { targets, savings } = data;
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", amount: "", priority: "Medium" });
  const [manualSavings, setManualSavings] = useState("");
  const active = targets.filter(t => !t.completed);
  const completed = targets.filter(t => t.completed);

  const addTarget = () => {
    if (!form.name || !form.amount) return;
    setData(d => ({ ...d, targets: [...d.targets, { ...form, amount: +form.amount, saved: 0, id: uid(), createdAt: today(), completed: false }] }));
    setForm({ name: "", amount: "", priority: "Medium" });
    setShowForm(false);
  };

  const addManualSavings = () => {
    const amt = +manualSavings;
    if (!amt || amt <= 0) return;
    const newTargets = allocateSavings(amt, targets);
    newTargets.forEach(t => { if (t.saved >= t.amount && !t.completed) t.completed = true; });
    setData(d => ({
      ...d,
      savings: d.savings + amt,
      targets: newTargets,
      completedTargets: newTargets.find(t => t.completed && !d.targets.find(x => x.id===t.id && x.completed)) || d.completedTargets
    }));
    setManualSavings("");
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-black font-bold text-lg">Targets</h2>
          <p className="text-gray-500 text-xs">{active.length} active · {completed.length} completed</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-black rounded-xl text-sm font-medium hover:bg-emerald-400 transition-all">
          <Plus className="w-4 h-4" /> New Target
        </button>
      </div>

      {/* Add Savings */}
      <Card className="border-emerald-200">
        <p className="text-black font-medium text-sm mb-3 flex items-center gap-2"><PiggyBank className="w-4 h-4 text-emerald-400" />Add Savings to Targets</p>
        <p className="text-gray-500 text-xs mb-3">Current savings pool: <span className="text-emerald-400 font-semibold">{fmt(savings)}</span></p>
        <div className="flex gap-2">
          <input type="number" value={manualSavings} onChange={e => setManualSavings(e.target.value)} placeholder="Amount to allocate…"
            className="flex-1 bg-gray-100 border border-gray-200 rounded-xl px-4 py-2.5 text-black text-sm outline-none focus:border-emerald-500/50" />
          <button onClick={addManualSavings} className="px-5 py-2.5 bg-emerald-500 text-black rounded-xl text-sm font-medium hover:bg-emerald-400 transition-all">
            <Zap className="w-4 h-4" />
          </button>
        </div>
      </Card>

      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <Card>
              <h3 className="text-black font-semibold mb-4 text-sm">New Savings Target</h3>
              <div className="space-y-3 mb-4">
                <input placeholder="Target name (e.g. New Laptop)" value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                  className="w-full bg-gray-100 border border-gray-200 rounded-xl px-4 py-2.5 text-black text-sm outline-none focus:border-emerald-500/50" />
                <input type="number" placeholder="Target amount" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})}
                  className="w-full bg-gray-100 border border-gray-200 rounded-xl px-4 py-2.5 text-black text-sm outline-none focus:border-emerald-500/50" />
                <div className="flex gap-2">
                  {["High","Medium","Low"].map(p => (
                    <button key={p} onClick={() => setForm({...form, priority: p})}
                      className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all ${form.priority===p ? `${PRIORITY_BG[p].split(" ")[0]} border ${p==="High"?"border-red-500/30":p==="Medium"?"border-orange-500/30":"border-green-500/30"}` : "bg-gray-100 text-gray-500 border border-transparent"}`}
                      style={{ color: form.priority===p ? PRIORITY_COLORS[p] : undefined }}>
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={addTarget} className="flex-1 py-2.5 bg-emerald-500 text-black rounded-xl text-sm font-medium hover:bg-emerald-400 transition-all">Create Target</button>
                <button onClick={() => setShowForm(false)} className="flex-1 py-2.5 bg-gray-100 text-gray-500 rounded-xl text-sm hover:text-black transition-all">Cancel</button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {active.length === 0 && !showForm && (
        <div className="text-center py-12 text-gray-500">
          <Target className="w-12 h-12 mx-auto mb-3 opacity-20" />
          <p className="text-sm">No active targets. Create your first one!</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {active.map(t => (
          <TargetCard key={t.id} target={t}
            onDelete={id => setData(d => ({ ...d, targets: d.targets.filter(x => x.id !== id) }))}
            onAddSavings={target => {
              const input = prompt(`Add savings to "${target.name}" (currently ${fmt(target.saved)}/${fmt(target.amount)})`);
              const amt = parseFloat(input);
              if (!isNaN(amt) && amt > 0) {
                setData(d => {
                  const newTargets = d.targets.map(t2 => {
                    if (t2.id !== target.id) return t2;
                    const newSaved = (t2.saved||0) + amt;
                    return { ...t2, saved: newSaved, completed: newSaved >= t2.amount };
                  });
                  return { ...d, savings: d.savings + amt, targets: newTargets };
                });
              }
            }}
          />
        ))}
      </div>

      {completed.length > 0 && (
        <div>
          <h3 className="text-black font-semibold mb-3 flex items-center gap-2"><Trophy className="w-4 h-4 text-amber-400" />Completed Targets</h3>
          <div className="space-y-2">
            {completed.map(t => (
              <div key={t.id} className="flex items-center gap-3 bg-emerald-50 border border-emerald-500/15 rounded-xl p-4">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <Check className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="flex-1">
                  <p className="text-black text-sm font-medium">{t.name}</p>
                  <p className="text-gray-500 text-xs">{fmt(t.amount)} · Completed</p>
                </div>
                <span className="text-emerald-400 text-xs">🎉</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ANALYTICS ────────────────────────────────────────────────────────────────
function Analytics({ data }) {
  const { expenses, targets, fin, dailyLogs } = data;

  const catData = CATEGORIES.map(c => ({
    name: c.label.split(" ")[0],
    value: expenses.filter(e => e.category === c.id).reduce((s, e) => s + e.amount, 0),
    color: c.color,
  })).filter(c => c.value > 0);

  const monthlyData = (() => {
    const months = {};
    expenses.forEach(e => {
      const m = e.date.slice(0, 7);
      months[m] = (months[m] || 0) + e.amount;
    });
    return Object.entries(months).slice(-6).map(([m, v]) => ({ month: m.slice(5), total: v }));
  })();

  const essVsNon = [
    { name: "Essential", value: expenses.filter(e => e.essential).reduce((s, e) => s + e.amount, 0), color: "#f59e0b" },
    { name: "Non-Essential", value: expenses.filter(e => !e.essential).reduce((s, e) => s + e.amount, 0), color: "#ec4899" },
  ].filter(d => d.value > 0);

  const savingsData = dailyLogs.slice(-14).map(l => ({ date: l.date.slice(5), saved: l.left || 0 }));

  return (
    <div className="space-y-5">
      <h2 className="text-black font-bold text-lg">Analytics</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <h3 className="text-black font-semibold mb-4 text-sm flex items-center gap-2"><BarChart2 className="w-4 h-4 text-emerald-400" />Monthly Spending</h3>
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={monthlyData}>
                <XAxis dataKey="month" tick={{ fill: "#6b7280", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#6b7280", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip contentStyle={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, color: "#000", fontSize: 12 }} />
                <Bar dataKey="total" fill="#22c55e" radius={[6,6,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-gray-500 text-xs text-center py-8">No expense data yet</p>}
        </Card>

        <Card>
          <h3 className="text-black font-semibold mb-4 text-sm flex items-center gap-2"><PiggyBank className="w-4 h-4 text-emerald-400" />Daily Savings</h3>
          {savingsData.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={savingsData}>
                <defs>
                  <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fill: "#6b7280", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#6b7280", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v}`} />
                <Tooltip contentStyle={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, color: "#000", fontSize: 12 }} />
                <Area type="monotone" dataKey="saved" stroke="#22c55e" fill="url(#sg)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          ) : <p className="text-gray-500 text-xs text-center py-8">Log daily spending to see savings</p>}
        </Card>

        <Card>
          <h3 className="text-black font-semibold mb-4 text-sm flex items-center gap-2"><Tag className="w-4 h-4 text-blue-400" />Spending by Category</h3>
          {catData.length > 0 ? (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width={120} height={120}>
                <PieChart>
                  <Pie data={catData} cx="50%" cy="50%" innerRadius={35} outerRadius={55} dataKey="value">
                    {catData.map((c, i) => <Cell key={i} fill={c.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-1.5">
                {catData.slice(0, 5).map(c => (
                  <div key={c.name} className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: c.color }} />
                    <span className="text-gray-500 text-xs flex-1 truncate">{c.name}</span>
                    <span className="text-black text-xs font-medium">{fmt(c.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <p className="text-gray-500 text-xs text-center py-8">No expense data yet</p>}
        </Card>

        <Card>
          <h3 className="text-black font-semibold mb-4 text-sm flex items-center gap-2"><Shield className="w-4 h-4 text-amber-400" />Essential vs Non-Essential</h3>
          {essVsNon.length > 0 ? (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width={120} height={120}>
                <PieChart>
                  <Pie data={essVsNon} cx="50%" cy="50%" innerRadius={35} outerRadius={55} dataKey="value">
                    {essVsNon.map((c, i) => <Cell key={i} fill={c.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-3">
                {essVsNon.map(c => (
                  <div key={c.name}>
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-2 h-2 rounded-full" style={{ background: c.color }} />
                      <span className="text-gray-500 text-xs">{c.name}</span>
                    </div>
                    <p className="text-black font-semibold text-sm">{fmt(c.value)}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : <p className="text-gray-500 text-xs text-center py-8">No expense data yet</p>}
        </Card>
      </div>

      {/* Income Breakdown */}
      <Card>
        <h3 className="text-black font-semibold mb-4 text-sm flex items-center gap-2"><DollarSign className="w-4 h-4 text-emerald-400" />Income Breakdown</h3>
        <div className="space-y-3">
          {[
            { l: "Monthly Income", v: fin.monthlyIncome, color: "#22c55e" },
            { l: "Side Income", v: fin.sideIncome, color: "#3b82f6" },
            { l: "Essential Expenses", v: fin.essentialExpenses, color: "#f59e0b", sub: true },
            { l: "Non-Essential", v: fin.nonEssentialExpenses, color: "#ec4899", sub: true },
          ].map(({ l, v, color, sub }) => {
            const total = fin.monthlyIncome + fin.sideIncome || 1;
            const pct = Math.min(100, (v / total) * 100);
            return (
              <div key={l}>
                <div className="flex justify-between text-xs mb-1">
                  <span className={sub ? "text-gray-500 pl-3" : "text-gray-600 font-medium"}>{sub ? "↳ " : ""}{l}</span>
                  <span className="text-black">{fmt(v)}</span>
                </div>
                <div className="w-full h-1.5 bg-gray-100 rounded-full">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

// ─── ACHIEVEMENTS ─────────────────────────────────────────────────────────────
function Achievements({ data }) {
  const { expenses, targets, savings } = data;
  const completed = targets.filter(t => t.completed);

  const unlocked = new Set();
  if (expenses.length > 0) unlocked.add("first_expense");
  if (completed.length > 0) unlocked.add("first_target");
  if (completed.length >= 10) unlocked.add("ten_targets");
  if (savings >= 1000) unlocked.add("save_1000");
  if (savings >= 10000) unlocked.add("save_10000");
  if (savings >= 100000) unlocked.add("save_100000");

  const totalXP = ACHIEVEMENT_DEFS.filter(a => unlocked.has(a.id)).reduce((s, a) => s + a.xp, 0);
  const level = Math.floor(totalXP / 500) + 1;
  const levelProgress = (totalXP % 500) / 500 * 100;

  return (
    <div className="space-y-5">
      <h2 className="text-black font-bold text-lg">Achievements</h2>

      <Card className="border-amber-500/20 bg-gradient-to-br from-amber-500/10 to-yellow-500/5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-600 flex items-center justify-center text-2xl font-black text-black shadow-lg shadow-amber-200">
            {level}
          </div>
          <div className="flex-1">
            <p className="text-black font-bold">Level {level} Saver</p>
            <p className="text-gray-500 text-xs mb-2">{totalXP} XP total · {unlocked.size} / {ACHIEVEMENT_DEFS.length} badges</p>
            <div className="w-full h-2 bg-gray-200 rounded-full">
              <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-500" style={{ width: `${levelProgress}%` }} />
            </div>
            <p className="text-gray-500 text-[10px] mt-1">{Math.round(levelProgress)}% to Level {level+1}</p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {ACHIEVEMENT_DEFS.map(a => {
          const earned = unlocked.has(a.id);
          return (
            <motion.div key={a.id} whileHover={{ y: -2 }}
              className={`rounded-2xl p-4 border text-center transition-all ${earned ? "bg-gradient-to-b from-emerald-500/15 to-teal-500/5 border-emerald-500/25" : "bg-gray-50 border-gray-200 opacity-50"}`}>
              <div className="text-3xl mb-2">{a.icon}</div>
              <p className={`text-xs font-semibold mb-1 ${earned ? "text-black" : "text-gray-500"}`}>{a.title}</p>
              <p className="text-[10px] text-gray-500 mb-2">{a.desc}</p>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${earned ? "bg-emerald-100 text-emerald-400" : "bg-gray-100 text-gray-600"}`}>
                {earned ? `+${a.xp} XP` : "Locked"}
              </span>
            </motion.div>
          );
        })}
      </div>

      {completed.length > 0 && (
        <div>
          <h3 className="text-black font-semibold mb-3 flex items-center gap-2"><Trophy className="w-4 h-4 text-amber-400" />Completed Target History</h3>
          <div className="space-y-2">
            {completed.map(t => (
              <div key={t.id} className="flex items-center gap-3 bg-emerald-50 border border-emerald-500/10 rounded-xl p-4">
                <span className="text-xl">🎯</span>
                <div className="flex-1">
                  <p className="text-black text-sm font-medium">{t.name}</p>
                  <p className="text-gray-500 text-xs">{fmt(t.amount)} achieved</p>
                </div>
                <span className="text-emerald-400 text-xs font-semibold">Completed</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── AI COACH ─────────────────────────────────────────────────────────────────
function AICoach({ data, user }) {
  const { fin, expenses, targets, savings } = data;
  const [messages, setMessages] = useState([
    { role: "assistant", content: `Hey ${user.name?.split(" ")[0] || "there"}! 👋 I'm your AI Financial Coach. I can help you with budgeting tips, spending analysis, savings strategies, and more. What would you like to talk about?` }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef();

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const suggestions = [
    "Analyze my spending habits",
    "How can I save more?",
    "Review my targets",
    "Tips for reducing expenses",
  ];

  const send = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput("");
    const newMessages = [...messages, { role: "user", content: msg }];
    setMessages(newMessages);
    setLoading(true);

    const income = fin.monthlyIncome + fin.sideIncome;
    const totalExp = expenses.reduce((s, e) => s + e.amount, 0);
    const catBreakdown = CATEGORIES.map(c => {
      const amt = expenses.filter(e => e.category === c.id).reduce((s, e) => s + e.amount, 0);
      return amt > 0 ? `${c.label}: ₹${amt}` : null;
    }).filter(Boolean).join(", ");

    const systemPrompt = `You are Finco AI, a friendly, expert personal finance coach for young adults and students in India. Use ₹ for currency.

User's Financial Snapshot:
- Monthly Income: ₹${fin.monthlyIncome}, Side Income: ₹${fin.sideIncome}
- Essential Expenses: ₹${fin.essentialExpenses}, Non-Essential: ₹${fin.nonEssentialExpenses}
- Total Savings: ₹${savings}
- Total expenses logged: ₹${totalExp}
- Spending breakdown: ${catBreakdown || "No expenses logged yet"}
- Active targets: ${targets.filter(t=>!t.completed).map(t=>`${t.name} (${Math.round((t.saved||0)/t.amount*100)}% done)`).join(", ") || "None"}
- Completed targets: ${targets.filter(t=>t.completed).length}

Be concise, warm, specific, and actionable. Use emojis sparingly. Reference their actual numbers when relevant. Keep responses under 180 words.`;

    // Local fallback: avoid calling external AI APIs in local/dev mode.
    // Replace remote Anthropic/Claude call with a simple offline message.
    const reply = "AI Coach is unavailable in local mode. Deploy with a backend to enable AI features.";
    setMessages(m => [...m, { role: "assistant", content: reply }]);
    setLoading(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-180px)] lg:h-[calc(100vh-120px)]">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
          <Brain className="w-5 h-5 text-black" />
        </div>
        <div>
          <h2 className="text-black font-bold">AI Financial Coach</h2>
          <p className="text-emerald-400 text-xs flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />Powered by Claude AI</p>
        </div>
      </div>

      {messages.length === 1 && (
        <div className="grid grid-cols-2 gap-2 mb-4">
          {suggestions.map(s => (
            <button key={s} onClick={() => send(s)} className="bg-gray-100 border border-gray-200 rounded-xl px-3 py-2.5 text-left text-xs text-gray-500 hover:text-black hover:border-emerald-500/30 transition-all">
              {s}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1">
        {messages.map((m, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
            <div className={`w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 text-xs ${m.role === "assistant" ? "bg-gradient-to-br from-violet-500 to-purple-600" : "bg-gradient-to-br from-emerald-400 to-teal-500"}`}>
              {m.role === "assistant" ? "🤖" : user.name?.[0]?.toUpperCase()}
            </div>
            <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${m.role === "assistant" ? "bg-gray-100 border border-gray-200 text-gray-700" : "bg-emerald-500 text-black"}`}>
              {m.content}
            </div>
          </motion.div>
        ))}
        {loading && (
          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-xs flex-shrink-0">🤖</div>
            <div className="bg-gray-100 border border-gray-200 rounded-2xl px-4 py-3 flex gap-1.5 items-center">
              {[0,1,2].map(i => <motion.div key={i} className="w-2 h-2 rounded-full bg-gray-400" animate={{ y: [0,-4,0] }} transition={{ duration: 0.6, repeat: Infinity, delay: i*0.15 }} />)}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="flex gap-2">
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && send()}
          placeholder="Ask your coach anything…"
          className="flex-1 bg-gray-100 border border-gray-200 rounded-xl px-4 py-3 text-black text-sm outline-none focus:border-violet-500/50 transition-all" />
        <button onClick={() => send()} disabled={loading || !input.trim()}
          className="w-12 h-12 bg-violet-500 text-black rounded-xl flex items-center justify-center hover:bg-violet-400 transition-all disabled:opacity-40 flex-shrink-0">
          <Sparkles className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ─── PREMIUM ──────────────────────────────────────────────────────────────────
function Premium({ user, setUser }) {
  const features = [
    { icon: Target, label: "Unlimited Targets", desc: "Create as many savings targets as you want" },
    { icon: BarChart2, label: "Advanced Analytics", desc: "Deep insights, forecasts & trend analysis" },
    { icon: Brain, label: "AI Financial Coach", desc: "Unlimited AI coaching sessions" },
    { icon: TrendingUp, label: "Savings Forecasts", desc: "AI-powered savings projections" },
    { icon: Star, label: "Priority Insights", desc: "Weekly personalised financial reports" },
    { icon: Crown, label: "Premium Badge", desc: "Show off your premium status" },
  ];

  const activate = () => {
    const users = store.get("finco_users", []);
    const updated = users.map(u => u.id === user.id ? { ...u, plan: "premium" } : u);
    store.set("finco_users", updated);
    setUser({ ...user, plan: "premium" });
    alert("🎉 Welcome to Finco Premium! (Demo activation)");
  };

  if (user.plan === "premium") {
    return (
      <div className="text-center py-16">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-200">
          <Crown className="w-10 h-10 text-black" />
        </div>
        <h2 className="text-black font-bold text-2xl mb-2">You're Premium! 🎉</h2>
        <p className="text-gray-500">Enjoy all Finco Premium features</p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto space-y-6">
      <div className="text-center">
        <div className="inline-flex items-center gap-2 bg-amber-100 border border-amber-500/25 rounded-full px-4 py-1.5 text-amber-400 text-xs font-semibold mb-4">
          <Crown className="w-3.5 h-3.5" /> Finco Premium
        </div>
        <h2 className="text-black font-bold text-2xl mb-2">Unlock your full financial potential</h2>
        <p className="text-gray-500 text-sm">Everything you need to master your money</p>
      </div>

      <div className="bg-gradient-to-br from-amber-500/15 to-yellow-500/5 border border-amber-500/20 rounded-2xl p-6">
        <div className="text-center mb-4">
          <p className="text-4xl font-black text-black">₹299<span className="text-base font-normal text-gray-500">/month</span></p>
          <p className="text-xs text-gray-500 mt-1">Cancel anytime</p>
        </div>
        <div className="space-y-3 mb-5">
          {features.map(({ icon: Icon, label, desc }) => (
            <div key={label} className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                <Icon className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <p className="text-black text-sm font-medium">{label}</p>
                <p className="text-gray-500 text-xs">{desc}</p>
              </div>
            </div>
          ))}
        </div>
        <button onClick={activate} className="w-full py-3 bg-gradient-to-r from-amber-500 to-yellow-500 text-black rounded-xl font-bold text-sm hover:opacity-90 transition-all shadow-lg shadow-amber-200">
          Upgrade to Premium
        </button>
        <p className="text-center text-gray-600 text-[10px] mt-3">Payment processing coming soon · Demo mode</p>
      </div>
    </div>
  );
}

// ─── COMPLETION MODAL ─────────────────────────────────────────────────────────
function CompletionModal({ target, onClose }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }}
        transition={{ type: "spring", stiffness: 120 }}
        className="bg-white border border-emerald-500/30 rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl shadow-emerald-200">
        <motion.div animate={{ rotate: [0, -10, 10, -5, 5, 0] }} transition={{ duration: 0.8, delay: 0.2 }} className="text-6xl mb-4">🎉</motion.div>
        <h2 className="text-black font-black text-2xl mb-2">TARGET COMPLETED!</h2>
        <p className="text-emerald-400 font-bold text-lg mb-1">{target.name}</p>
        <p className="text-gray-500 text-sm mb-6">{fmt(target.amount)} saved · You crushed it!</p>
        <div className="grid grid-cols-3 gap-2 mb-6">
          {["🏆","⚡","💎"].map((e, i) => (
            <motion.div key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + i*0.1 }}
              className="bg-emerald-100 border border-emerald-200 rounded-xl p-3 text-2xl">{e}</motion.div>
          ))}
        </div>
        <button onClick={onClose} className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-black rounded-xl font-bold hover:opacity-90 transition-all">
          Keep Going! 🚀
        </button>
      </motion.div>
    </motion.div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
const INITIAL_DATA = {
  fin: { monthlyIncome: 0, sideIncome: 0, essentialExpenses: 0, nonEssentialExpenses: 0 },
  expenses: [],
  targets: [],
  savings: 0,
  dailyLogs: [],
  completedTargets: null,
};

export default function Finco() {
  const [user, setUser] = useState(null);
  const [active, setActive] = useState("dashboard");
  const [data, _setData] = useState(null);
  const [confetti, setConfetti] = useState(false);
  const [completionModal, setCompletionModal] = useState(null);

  // Load user session
  useEffect(() => {
    const sid = store.get("finco_session", null);
    if (sid) {
      const users = store.get("finco_users", []);
      const u = users.find(x => x.id === sid) || (sid === "demo" ? { id:"demo", name:"Demo User", email:"demo@finco.app", plan:"free" } : null);
      if (u) setUser(u);
    }
  }, []);

  // Load/init user data
  useEffect(() => {
    if (!user) return;
    const d = store.get(`finco_data_${user.id}`, INITIAL_DATA);
    _setData(d);
  }, [user?.id]);

  // Save data on change
  const setData = useCallback((updater) => {
    _setData(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (user) store.set(`finco_data_${user.id}`, next);
      return next;
    });
  }, [user?.id]);

  // Watch for completions
  useEffect(() => {
    if (!data?.completedTargets) return;
    const t = data.completedTargets;
    setCompletionModal(t);
    setConfetti(true);
    setData(d => ({ ...d, completedTargets: null }));
  }, [data?.completedTargets]);

  const logout = () => { store.set("finco_session", null); setUser(null); setData(null); };

  if (!user) return <AuthScreen onAuth={u => setUser(u)} />;
  if (!data) return <div className="min-h-screen bg-gray-50 flex items-center justify-center"><div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" /></div>;

  const pages = { dashboard: Dashboard, expenses: Expenses, targets: Targets, analytics: Analytics, coach: AICoach, achievements: Achievements, premium: Premium };
  const Page = pages[active] || Dashboard;

  return (
    <div className="min-h-screen bg-gray-50 text-black">
      <Confetti active={confetti} onDone={() => setConfetti(false)} />
      <AnimatePresence>
        {completionModal && (
          <CompletionModal key="modal" target={completionModal} onClose={() => setCompletionModal(null)} />
        )}
      </AnimatePresence>

      <Nav active={active} setActive={setActive} user={user} onLogout={logout} />

      <main className="lg:ml-60 min-h-screen">
        <div className="max-w-4xl mx-auto p-4 lg:p-8 pb-24 lg:pb-8">
          <AnimatePresence mode="wait">
            <motion.div key={active} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
              <Page data={data} setData={setData} user={user} setUser={setUser} />
            </motion.div>
          </AnimatePresence>
        </div>
        <footer className="text-center py-6 text-gray-600 text-xs border-t border-gray-200">
          <p className="font-semibold text-black font-semibold">{APP_NAME} — {TAGLINE}</p>
          <p className="mt-1">For advertisements contact: <a href="mailto:shreehithazg@gmail.com" className="text-emerald-600 hover:text-emerald-400 transition-colors">shreehithazg@gmail.com</a></p>
        </footer>
      </main>
    </div>
  );
}