'use client'
import { useState, useMemo, useEffect } from "react";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const EXPENSE_CATS = [
  { id: "comida",      label: "Comida",       emoji: "🍽️", color: "#F97316" },
  { id: "transporte",  label: "Transporte",   emoji: "🚗", color: "#06B6D4" },
  { id: "servicios",   label: "Servicios",    emoji: "💡", color: "#EAB308" },
  { id: "salud",       label: "Salud",        emoji: "🏥", color: "#22C55E" },
  { id: "educacion",   label: "Educación",    emoji: "📚", color: "#8B5CF6" },
  { id: "ocio",        label: "Ocio",         emoji: "🎉", color: "#EC4899" },
  { id: "ropa",        label: "Ropa",         emoji: "👕", color: "#14B8A6" },
  { id: "hogar",       label: "Hogar",        emoji: "🏠", color: "#F59E0B" },
  { id: "otro",        label: "Otro",         emoji: "📦", color: "#6B7280" },
];

const INCOME_SOURCES = [
  { id: "judicial",  label: "Poder Judicial", emoji: "⚖️", color: "#6EE7B7" },
  { id: "bulgaro",   label: "Bulgaro",        emoji: "☕", color: "#FCD34D" },
  { id: "inversion", label: "Inversión",      emoji: "📈", color: "#93C5FD" },
  { id: "otro",      label: "Otro",           emoji: "💰", color: "#C4B5FD" },
];

const MONTHS = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const NOW = new Date();
const THIS_MONTH = NOW.getMonth();

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const fmt = (n) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);
const getCat = (id) => EXPENSE_CATS.find(c => c.id === id) || EXPENSE_CATS[EXPENSE_CATS.length - 1];
const getSrc = (id) => INCOME_SOURCES.find(s => s.id === id) || INCOME_SOURCES[INCOME_SOURCES.length - 1];
const monthKey = (dateStr) => { const d = new Date(dateStr); return d.getMonth(); };

function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(initialValue);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(key);
      if (stored) setValue(JSON.parse(stored));
    } catch {}
    setLoaded(true);
  }, [key]);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }, [key, value, loaded]);

  return [value, setValue];
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function FinanzasApp() {
  const [tab, setTab] = useState("home");
  const [incomes,  setIncomes]  = useLocalStorage("fin_incomes",  []);
  const [expenses, setExpenses] = useLocalStorage("fin_expenses", []);
  const [quotas,   setQuotas]   = useLocalStorage("fin_quotas",   []);
  const [goals,    setGoals]    = useLocalStorage("fin_goals",    []);
  const [selMonth, setSelMonth] = useState(THIS_MONTH);
  const [modal, setModal] = useState(null);
  const [goalTarget, setGoalTarget] = useState(null);
  const [fabOpen, setFabOpen] = useState(false);

  const blankIncome  = { source: "judicial", amount: "", description: "", date: new Date().toISOString().slice(0,10), recurring: false };
  const blankExpense = { category: "comida", amount: "", description: "", date: new Date().toISOString().slice(0,10), type: "variable" };
  const blankQuota   = { description: "", card: "Visa", totalAmount: "", totalQuotas: "", monthlyAmount: "", startDate: new Date().toISOString().slice(0,10) };
  const blankGoal    = { name: "", emoji: "🎯", target: "", saved: "0", deadline: "", color: "#6EE7B7" };
  const [formIncome,  setFormIncome]  = useState(blankIncome);
  const [formExpense, setFormExpense] = useState(blankExpense);
  const [formQuota,   setFormQuota]   = useState(blankQuota);
  const [formGoal,    setFormGoal]    = useState(blankGoal);
  const [savingAmt,   setSavingAmt]   = useState("");

  const monthIncomes  = useMemo(() => incomes.filter(i => monthKey(i.date) === selMonth), [incomes, selMonth]);
  const monthExpenses = useMemo(() => expenses.filter(e => monthKey(e.date) === selMonth), [expenses, selMonth]);
  const totalIncome   = useMemo(() => monthIncomes.reduce((s,i) => s + i.amount, 0), [monthIncomes]);
  const totalExpense  = useMemo(() => monthExpenses.reduce((s,e) => s + e.amount, 0), [monthExpenses]);
  const totalQuotas   = useMemo(() => quotas.reduce((s,q) => s + q.monthlyAmount, 0), [quotas]);
  const balance       = totalIncome - totalExpense - totalQuotas;
  const fixedTotal    = useMemo(() => monthExpenses.filter(e => e.type === "fixed").reduce((s,e) => s + e.amount, 0), [monthExpenses]);
  const varTotal      = useMemo(() => monthExpenses.filter(e => e.type === "variable").reduce((s,e) => s + e.amount, 0), [monthExpenses]);
  const byCategory    = useMemo(() => EXPENSE_CATS.map(cat => ({
    ...cat, total: monthExpenses.filter(e => e.category === cat.id).reduce((s,e) => s+e.amount, 0)
  })).filter(c => c.total > 0).sort((a,b) => b.total - a.total), [monthExpenses]);

  function saveIncome() {
    if (!formIncome.amount) return;
    setIncomes(p => [{ ...formIncome, id: Date.now(), amount: Number(formIncome.amount) }, ...p]);
    setFormIncome(blankIncome); setModal(null);
  }
  function saveExpense() {
    if (!formExpense.amount) return;
    setExpenses(p => [{ ...formExpense, id: Date.now(), amount: Number(formExpense.amount) }, ...p]);
    setFormExpense(blankExpense); setModal(null);
  }
  function saveQuota() {
    if (!formQuota.description || !formQuota.monthlyAmount) return;
    setQuotas(p => [{ ...formQuota, id: Date.now(), currentQuota: 1, totalAmount: Number(formQuota.totalAmount), totalQuotas: Number(formQuota.totalQuotas), monthlyAmount: Number(formQuota.monthlyAmount) }, ...p]);
    setFormQuota(blankQuota); setModal(null);
  }
  function saveGoal() {
    if (!formGoal.name || !formGoal.target) return;
    setGoals(p => [{ ...formGoal, id: Date.now(), target: Number(formGoal.target), saved: Number(formGoal.saved) }, ...p]);
    setFormGoal(blankGoal); setModal(null);
  }
  function addSaving() {
    if (!savingAmt || !goalTarget) return;
    setGoals(p => p.map(g => g.id === goalTarget ? { ...g, saved: Math.min(g.saved + Number(savingAmt), g.target) } : g));
    setSavingAmt(""); setGoalTarget(null); setModal(null);
  }

  const S = {
    root: { fontFamily: "'Plus Jakarta Sans', sans-serif", background: "#F8F6F0", minHeight: "100vh", maxWidth: 430, margin: "0 auto", color: "#1A1A2E", paddingBottom: 80 },
    topBar: { background: "#1A1A2E", padding: "48px 24px 28px", position: "relative", overflow: "hidden" },
    topNoise: { position: "absolute", inset: 0, opacity: 0.5 },
    monthRow: { display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4, scrollbarWidth: "none" },
    monthBtn: (active) => ({ flexShrink: 0, background: active ? "#E8FF5A" : "transparent", border: active ? "none" : "1px solid #3A3A5C", borderRadius: 99, padding: "5px 14px", color: active ? "#1A1A2E" : "#8A8AA0", fontSize: 12, fontWeight: 700, cursor: "pointer" }),
    balanceLabel: { fontSize: 12, color: "#8A8AA0", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 600 },
    balanceAmt: (pos) => ({ fontSize: 36, fontWeight: 800, letterSpacing: "-1.5px", color: pos ? "#E8FF5A" : "#FF6B6B", lineHeight: 1, marginTop: 4 }),
    row2: { display: "flex", gap: 12, marginTop: 20 },
    miniCard: (color) => ({ flex: 1, background: "#262640", borderRadius: 16, padding: "14px 16px", borderTop: `3px solid ${color}` }),
    miniLabel: { fontSize: 10, color: "#6B6B85", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" },
    miniAmt: (color) => ({ fontSize: 17, fontWeight: 800, color: color || "#F8F6F0", marginTop: 4, letterSpacing: "-0.5px" }),
    section: { padding: "0 16px", marginTop: 20 },
    sectionTitle: { fontSize: 11, fontWeight: 800, color: "#8A8AA0", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 12 },
    card: { background: "#fff", borderRadius: 20, padding: "18px 20px", marginBottom: 12, boxShadow: "0 2px 12px rgba(0,0,0,0.06)", border: "1px solid #EBEBEB" },
    rowFlex: { display: "flex", alignItems: "center", gap: 12 },
    iconBox: (color) => ({ width: 42, height: 42, borderRadius: 13, background: color + "20", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }),
    tag: (color) => ({ display: "inline-flex", alignItems: "center", background: color + "18", color: color, borderRadius: 99, padding: "2px 8px", fontSize: 10, fontWeight: 700 }),
    progressBg: { height: 8, background: "#F0EEE8", borderRadius: 99, overflow: "hidden", marginTop: 10 },
    progressFill: (pct, color) => ({ height: "100%", width: `${Math.min(pct,100)}%`, background: color, borderRadius: 99, transition: "width 0.6s ease" }),
    navBar: { position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 430, background: "#fff", borderTop: "1px solid #EBEBEB", display: "flex", justifyContent: "space-around", padding: "10px 0 20px", zIndex: 50 },
    navBtn: (active) => ({ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, background: "none", border: "none", color: active ? "#1A1A2E" : "#C0BFBD", fontSize: 9, fontWeight: 800, cursor: "pointer", letterSpacing: "0.08em", textTransform: "uppercase" }),
    navDot: (active) => ({ width: 5, height: 5, borderRadius: "50%", background: active ? "#E8FF5A" : "transparent", marginTop: 2 }),
    fab: { position: "fixed", bottom: 74, right: "calc(50% - 215px + 16px)", width: 56, height: 56, borderRadius: "50%", background: "#1A1A2E", border: "none", color: "#E8FF5A", fontSize: 28, cursor: "pointer", boxShadow: "0 6px 24px rgba(26,26,46,0.3)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 51 },
    overlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center" },
    sheet: { background: "#fff", borderRadius: "24px 24px 0 0", padding: "24px 24px 40px", width: "100%", maxWidth: 430, maxHeight: "85vh", overflowY: "auto" },
    sheetTitle: { fontSize: 18, fontWeight: 800, marginBottom: 20 },
    inputGroup: { marginBottom: 16 },
    inputLabel: { fontSize: 11, fontWeight: 700, color: "#8A8AA0", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6, display: "block" },
    input: { width: "100%", background: "#F8F6F0", border: "1.5px solid #EBEBEB", borderRadius: 12, padding: "12px 14px", color: "#1A1A2E", fontSize: 15, fontFamily: "'Plus Jakarta Sans', sans-serif", outline: "none", boxSizing: "border-box" },
    catGrid: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, marginTop: 6 },
    catBtn: (active, color) => ({ background: active ? color+"22" : "#F8F6F0", border: active ? `2px solid ${color}` : "2px solid transparent", borderRadius: 14, padding: "10px 4px", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer" }),
    catBtnLabel: { fontSize: 10, fontWeight: 700, color: "#6B6B85" },
    primaryBtn: { width: "100%", background: "#1A1A2E", border: "none", borderRadius: 14, padding: "16px", color: "#E8FF5A", fontSize: 15, fontWeight: 800, cursor: "pointer", marginTop: 8 },
    secondaryBtn: { background: "#F8F6F0", border: "none", borderRadius: 14, padding: "16px", color: "#8A8AA0", fontSize: 14, fontWeight: 700, cursor: "pointer", marginTop: 8, width: "100%" },
    typeRow: { display: "flex", gap: 8, marginTop: 6 },
    typeBtn: (active) => ({ flex: 1, background: active ? "#1A1A2E" : "#F8F6F0", border: "none", borderRadius: 12, padding: "10px", color: active ? "#E8FF5A" : "#8A8AA0", fontSize: 13, fontWeight: 700, cursor: "pointer" }),
  };

  const fabActions = {
    home:     [{ label: "💰 Ingreso", action: () => setModal("income") }, { label: "🧾 Gasto", action: () => setModal("expense") }],
    quotas:   [{ label: "💳 Nueva cuota", action: () => setModal("quota") }],
    goals:    [{ label: "🎯 Nuevo objetivo", action: () => setModal("goal") }],
    expenses: [{ label: "🧾 Nuevo gasto", action: () => setModal("expense") }],
  };

  function ExpenseRow({ e, onDelete }) {
    const cat = getCat(e.category);
    return (
      <div style={{ ...S.rowFlex, padding: "11px 0", borderBottom: "1px solid #F0EEE8" }}>
        <div style={S.iconBox(cat.color)}>{cat.emoji}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{e.description}</div>
          <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
            <span style={S.tag(cat.color)}>{cat.label}</span>
            <span style={S.tag(e.type === "fixed" ? "#6B7280" : "#F97316")}>{e.type === "fixed" ? "Fijo" : "Variable"}</span>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 15, fontWeight: 800 }}>-{fmt(e.amount)}</div>
          {onDelete && <button onClick={() => onDelete(e.id)} style={{ background: "none", border: "none", color: "#D1D0CB", cursor: "pointer", fontSize: 13 }}>✕</button>}
        </div>
      </div>
    );
  }

  function IncomeRow({ i }) {
    const src = getSrc(i.source);
    return (
      <div style={{ ...S.rowFlex, padding: "11px 0", borderBottom: "1px solid #F0EEE8" }}>
        <div style={S.iconBox(src.color)}>{src.emoji}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{i.description}</div>
          <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
            <span style={S.tag(src.color)}>{src.label}</span>
            {i.recurring && <span style={S.tag("#8B5CF6")}>Recurrente</span>}
          </div>
        </div>
        <div style={{ fontSize: 15, fontWeight: 800, color: "#22C55E" }}>+{fmt(i.amount)}</div>
      </div>
    );
  }

  const HomeView = () => (
    <>
      <div style={S.topBar}>
        <div style={{ position: "relative" }}>
          <div style={{ ...S.monthRow, marginBottom: 24 }}>
            {MONTHS.map((m, i) => (
              <button key={i} style={S.monthBtn(selMonth === i)} onClick={() => setSelMonth(i)}>{m.slice(0,3)}</button>
            ))}
          </div>
          <div style={S.balanceLabel}>Balance {MONTHS[selMonth]}</div>
          <div style={S.balanceAmt(balance >= 0)}>{fmt(balance)}</div>
          <div style={S.row2}>
            <div style={S.miniCard("#6EE7B7")}>
              <div style={S.miniLabel}>Ingresos</div>
              <div style={S.miniAmt("#6EE7B7")}>{fmt(totalIncome)}</div>
            </div>
            <div style={S.miniCard("#FF6B6B")}>
              <div style={S.miniLabel}>Gastos</div>
              <div style={S.miniAmt("#FF6B6B")}>{fmt(totalExpense + totalQuotas)}</div>
            </div>
          </div>
        </div>
      </div>
      <div style={S.section}>
        <div style={S.sectionTitle}>Composición de gastos</div>
        <div style={S.card}>
          <div style={{ display: "flex", gap: 16 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, color: "#8A8AA0", fontWeight: 700, textTransform: "uppercase" }}>Fijos</div>
              <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4, color: "#6B7280" }}>{fmt(fixedTotal + totalQuotas)}</div>
              <div style={{ fontSize: 11, color: "#C0BFBD", marginTop: 2 }}>incl. cuotas {fmt(totalQuotas)}</div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, color: "#8A8AA0", fontWeight: 700, textTransform: "uppercase" }}>Variables</div>
              <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4, color: "#F97316" }}>{fmt(varTotal)}</div>
              <div style={{ fontSize: 11, color: "#C0BFBD", marginTop: 2 }}>{totalExpense > 0 ? Math.round((varTotal/totalExpense)*100) : 0}% del total</div>
            </div>
          </div>
        </div>
      </div>
      {byCategory.length > 0 && (
        <div style={S.section}>
          <div style={S.sectionTitle}>Por categoría</div>
          <div style={S.card}>
            {byCategory.slice(0,5).map(cat => (
              <div key={cat.id} style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>{cat.emoji} {cat.label}</span>
                  <span style={{ fontSize: 13, fontWeight: 800, color: cat.color }}>{fmt(cat.total)}</span>
                </div>
                <div style={S.progressBg}>
                  <div style={S.progressFill((cat.total/totalExpense)*100, cat.color)} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div style={S.section}>
        <div style={S.sectionTitle}>Últimos movimientos</div>
        <div style={S.card}>
          {[...monthIncomes, ...monthExpenses].sort((a,b) => new Date(b.date)-new Date(a.date)).slice(0,6).map(item =>
            item.source
              ? <IncomeRow key={"i"+item.id} i={item} />
              : <ExpenseRow key={"e"+item.id} e={item} />
          )}
          {monthIncomes.length === 0 && monthExpenses.length === 0 && (
            <div style={{ textAlign: "center", color: "#C0BFBD", padding: "32px 0", fontSize: 13 }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>👆</div>
              Tocá + para agregar tu primer movimiento
            </div>
          )}
        </div>
      </div>
    </>
  );

  const ExpensesView = () => (
    <>
      <div style={S.topBar}>
        <div style={{ position: "relative" }}>
          <div style={{ fontSize: 12, color: "#8A8AA0", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 600 }}>Gastos</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#F8F6F0", marginTop: 4 }}>{fmt(totalExpense)}</div>
          <div style={S.row2}>
            <div style={S.miniCard("#6B7280")}>
              <div style={S.miniLabel}>Fijos</div>
              <div style={S.miniAmt("#C0BFBD")}>{fmt(fixedTotal)}</div>
            </div>
            <div style={S.miniCard("#F97316")}>
              <div style={S.miniLabel}>Variables</div>
              <div style={S.miniAmt("#FED7AA")}>{fmt(varTotal)}</div>
            </div>
          </div>
        </div>
      </div>
      <div style={S.section}>
        <div style={{ ...S.monthRow, marginBottom: 16 }}>
          {MONTHS.map((m,i) => <button key={i} style={S.monthBtn(selMonth===i)} onClick={() => setSelMonth(i)}>{m.slice(0,3)}</button>)}
        </div>
        {EXPENSE_CATS.map(cat => {
          const items = monthExpenses.filter(e => e.category === cat.id);
          if (!items.length) return null;
          return (
            <div key={cat.id}>
              <div style={S.sectionTitle}>{cat.emoji} {cat.label}</div>
              <div style={S.card}>
                {items.map((e, idx) => (
                  <div key={e.id} style={{ ...S.rowFlex, padding: "11px 0", borderBottom: idx < items.length-1 ? "1px solid #F0EEE8" : "none" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 700 }}>{e.description}</div>
                      <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                        <span style={S.tag(e.type==="fixed"?"#6B7280":"#F97316")}>{e.type==="fixed"?"Fijo":"Variable"}</span>
                        <span style={{ fontSize: 11, color: "#C0BFBD" }}>{e.date}</span>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 15, fontWeight: 800 }}>-{fmt(e.amount)}</div>
                      <button onClick={() => setExpenses(p => p.filter(x => x.id !== e.id))} style={{ background: "none", border: "none", color: "#D1D0CB", cursor: "pointer", fontSize: 13 }}>✕</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        {monthExpenses.length === 0 && (
          <div style={S.card}>
            <div style={{ textAlign: "center", color: "#C0BFBD", padding: "32px 0", fontSize: 13 }}>Sin gastos en {MONTHS[selMonth]}</div>
          </div>
        )}
      </div>
    </>
  );

  const QuotasView = () => (
    <>
      <div style={S.topBar}>
        <div style={{ position: "relative" }}>
          <div style={{ fontSize: 12, color: "#8A8AA0", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 600 }}>Cuotas de tarjeta</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#F8F6F0", marginTop: 4 }}>{fmt(totalQuotas)}<span style={{ fontSize: 14, color: "#8A8AA0" }}>/mes</span></div>
        </div>
      </div>
      <div style={S.section}>
        <div style={S.sectionTitle}>Compras en cuotas</div>
        {quotas.map(q => {
          const pct = (q.currentQuota / q.totalQuotas) * 100;
          const remaining = (q.totalQuotas - q.currentQuota) * q.monthlyAmount;
          return (
            <div key={q.id} style={S.card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 800 }}>{q.description}</div>
                  <span style={S.tag("#93C5FD")}>{q.card}</span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: "#93C5FD" }}>{fmt(q.monthlyAmount)}<span style={{ fontSize: 11, color: "#8A8AA0" }}>/mes</span></div>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12 }}>
                <span style={{ fontSize: 12, color: "#8A8AA0" }}>Cuota <b>{q.currentQuota}</b> de <b>{q.totalQuotas}</b></span>
                <span style={{ fontSize: 12, color: "#8A8AA0" }}>Resta {fmt(remaining)}</span>
              </div>
              <div style={S.progressBg}>
                <div style={S.progressFill(pct, "#93C5FD")} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
                <button onClick={() => setQuotas(p => p.map(x => x.id === q.id ? { ...x, currentQuota: Math.min(x.currentQuota+1, x.totalQuotas) } : x))}
                  style={{ background: "#F0EEE8", border: "none", borderRadius: 99, padding: "5px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", color: "#6B7280" }}>
                  ✓ Cuota pagada
                </button>
                <button onClick={() => setQuotas(p => p.filter(x => x.id !== q.id))}
                  style={{ background: "none", border: "none", color: "#D1D0CB", cursor: "pointer", fontSize: 13 }}>✕</button>
              </div>
            </div>
          );
        })}
        {quotas.length === 0 && (
          <div style={S.card}>
            <div style={{ textAlign: "center", color: "#C0BFBD", padding: "32px 0", fontSize: 13 }}>Sin cuotas registradas</div>
          </div>
        )}
      </div>
    </>
  );

  const GoalsView = () => (
    <>
      <div style={S.topBar}>
        <div style={{ position: "relative" }}>
          <div style={{ fontSize: 12, color: "#8A8AA0", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 600 }}>Objetivos de ahorro</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#F8F6F0", marginTop: 4 }}>
            {fmt(goals.reduce((s,g) => s+g.saved, 0))} <span style={{ fontSize: 14, color: "#8A8AA0" }}>ahorrado</span>
          </div>
        </div>
      </div>
      <div style={S.section}>
        <div style={S.sectionTitle}>Mis metas</div>
        {goals.map(g => {
          const pct = (g.saved / g.target) * 100;
          const deadline = new Date(g.deadline);
          const monthsLeft = Math.max(0, (deadline.getFullYear()-NOW.getFullYear())*12 + (deadline.getMonth()-NOW.getMonth()));
          const needed = Math.max(0, g.target - g.saved);
          const perMonth = monthsLeft > 0 ? Math.ceil(needed/monthsLeft) : needed;
          return (
            <div key={g.id} style={S.card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <div style={{ fontSize: 28 }}>{g.emoji}</div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 800 }}>{g.name}</div>
                    <div style={{ fontSize: 11, color: "#8A8AA0", marginTop: 2 }}>{monthsLeft > 0 ? `${monthsLeft} meses restantes` : "¡Llegó la fecha!"}</div>
                  </div>
                </div>
                <button onClick={() => setGoals(p => p.filter(x => x.id !== g.id))} style={{ background: "none", border: "none", color: "#D1D0CB", cursor: "pointer" }}>✕</button>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <div>
                  <div style={{ fontSize: 11, color: "#8A8AA0", fontWeight: 600 }}>Ahorrado</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: g.color }}>{fmt(g.saved)}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 11, color: "#8A8AA0", fontWeight: 600 }}>Meta</div>
                  <div style={{ fontSize: 18, fontWeight: 800 }}>{fmt(g.target)}</div>
                </div>
              </div>
              <div style={S.progressBg}>
                <div style={S.progressFill(pct, g.color)} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
                <span style={{ fontSize: 11, color: "#8A8AA0" }}>{Math.round(pct)}% completado</span>
                {monthsLeft > 0 && <span style={{ fontSize: 11, color: "#8A8AA0" }}>{fmt(perMonth)}/mes sugerido</span>}
              </div>
              <button onClick={() => { setGoalTarget(g.id); setModal("addSaving"); }}
                style={{ ...S.primaryBtn, marginTop: 14, padding: "12px", fontSize: 13 }}>
                + Agregar ahorro
              </button>
            </div>
          );
        })}
        {goals.length === 0 && (
          <div style={S.card}>
            <div style={{ textAlign: "center", color: "#C0BFBD", padding: "32px 0", fontSize: 13 }}>Sin objetivos creados</div>
          </div>
        )}
      </div>
    </>
  );

  // MODALS
  const ModalIncome = () => (
    <div style={S.overlay} onClick={() => setModal(null)}>
      <div style={S.sheet} onClick={e => e.stopPropagation()}>
        <div style={S.sheetTitle}>💰 Nuevo ingreso</div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Monto</label>
          <input style={{ ...S.input, fontSize: 26, fontWeight: 800 }} type="number" placeholder="0" value={formIncome.amount} onChange={e => setFormIncome(f => ({ ...f, amount: e.target.value }))} />
        </div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Fuente</label>
          <div style={S.catGrid}>
            {INCOME_SOURCES.map(s => (
              <div key={s.id} style={S.catBtn(formIncome.source===s.id, s.color)} onClick={() => setFormIncome(f => ({ ...f, source: s.id }))}>
                <span style={{ fontSize: 22 }}>{s.emoji}</span>
                <span style={S.catBtnLabel}>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Descripción</label>
          <input style={S.input} type="text" placeholder="Ej: Sueldo marzo" value={formIncome.description} onChange={e => setFormIncome(f => ({ ...f, description: e.target.value }))} />
        </div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Fecha</label>
          <input style={S.input} type="date" value={formIncome.date} onChange={e => setFormIncome(f => ({ ...f, date: e.target.value }))} />
        </div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>¿Recurrente?</label>
          <div style={S.typeRow}>
            <button style={S.typeBtn(formIncome.recurring)} onClick={() => setFormIncome(f => ({ ...f, recurring: true }))}>Sí, mensual</button>
            <button style={S.typeBtn(!formIncome.recurring)} onClick={() => setFormIncome(f => ({ ...f, recurring: false }))}>No, puntual</button>
          </div>
        </div>
        <button style={S.primaryBtn} onClick={saveIncome}>Guardar ingreso</button>
        <button style={S.secondaryBtn} onClick={() => setModal(null)}>Cancelar</button>
      </div>
    </div>
  );

  const ModalExpense = () => (
    <div style={S.overlay} onClick={() => setModal(null)}>
      <div style={S.sheet} onClick={e => e.stopPropagation()}>
        <div style={S.sheetTitle}>🧾 Nuevo gasto</div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Monto</label>
          <input style={{ ...S.input, fontSize: 26, fontWeight: 800 }} type="number" placeholder="0" value={formExpense.amount} onChange={e => setFormExpense(f => ({ ...f, amount: e.target.value }))} />
        </div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Categoría</label>
          <div style={S.catGrid}>
            {EXPENSE_CATS.map(c => (
              <div key={c.id} style={S.catBtn(formExpense.category===c.id, c.color)} onClick={() => setFormExpense(f => ({ ...f, category: c.id }))}>
                <span style={{ fontSize: 20 }}>{c.emoji}</span>
                <span style={S.catBtnLabel}>{c.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Tipo</label>
          <div style={S.typeRow}>
            <button style={S.typeBtn(formExpense.type==="fixed")} onClick={() => setFormExpense(f => ({ ...f, type: "fixed" }))}>🔒 Fijo</button>
            <button style={S.typeBtn(formExpense.type==="variable")} onClick={() => setFormExpense(f => ({ ...f, type: "variable" }))}>🌊 Variable</button>
          </div>
        </div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Descripción</label>
          <input style={S.input} type="text" placeholder="Ej: Super DIA, Netflix..." value={formExpense.description} onChange={e => setFormExpense(f => ({ ...f, description: e.target.value }))} />
        </div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Fecha</label>
          <input style={S.input} type="date" value={formExpense.date} onChange={e => setFormExpense(f => ({ ...f, date: e.target.value }))} />
        </div>
        <button style={S.primaryBtn} onClick={saveExpense}>Guardar gasto</button>
        <button style={S.secondaryBtn} onClick={() => setModal(null)}>Cancelar</button>
      </div>
    </div>
  );

  const ModalQuota = () => (
    <div style={S.overlay} onClick={() => setModal(null)}>
      <div style={S.sheet} onClick={e => e.stopPropagation()}>
        <div style={S.sheetTitle}>💳 Nueva cuota</div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Descripción</label>
          <input style={S.input} type="text" placeholder="Ej: Smart TV, Notebook..." value={formQuota.description} onChange={e => setFormQuota(f => ({ ...f, description: e.target.value }))} />
        </div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Tarjeta</label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
            {["Visa","Mastercard","Naranja","Amex"].map(c => (
              <button key={c} style={{ ...S.typeBtn(formQuota.card===c), flex: "none", padding: "8px 14px", fontSize: 12 }} onClick={() => setFormQuota(f => ({ ...f, card: c }))}>{c}</button>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ ...S.inputGroup, flex: 1 }}>
            <label style={S.inputLabel}>Cuota mensual</label>
            <input style={S.input} type="number" placeholder="0" value={formQuota.monthlyAmount} onChange={e => setFormQuota(f => ({ ...f, monthlyAmount: e.target.value }))} />
          </div>
          <div style={{ ...S.inputGroup, flex: 1 }}>
            <label style={S.inputLabel}>Total cuotas</label>
            <input style={S.input} type="number" placeholder="12" value={formQuota.totalQuotas} onChange={e => setFormQuota(f => ({ ...f, totalQuotas: e.target.value }))} />
          </div>
        </div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Monto total (opcional)</label>
          <input style={S.input} type="number" placeholder="0" value={formQuota.totalAmount} onChange={e => setFormQuota(f => ({ ...f, totalAmount: e.target.value }))} />
        </div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Fecha inicio</label>
          <input style={S.input} type="date" value={formQuota.startDate} onChange={e => setFormQuota(f => ({ ...f, startDate: e.target.value }))} />
        </div>
        <button style={S.primaryBtn} onClick={saveQuota}>Guardar cuota</button>
        <button style={S.secondaryBtn} onClick={() => setModal(null)}>Cancelar</button>
      </div>
    </div>
  );

  const ModalGoal = () => (
    <div style={S.overlay} onClick={() => setModal(null)}>
      <div style={S.sheet} onClick={e => e.stopPropagation()}>
        <div style={S.sheetTitle}>🎯 Nuevo objetivo</div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Nombre</label>
          <input style={S.input} type="text" placeholder="Ej: Viaje, Auto..." value={formGoal.name} onChange={e => setFormGoal(f => ({ ...f, name: e.target.value }))} />
        </div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Emoji</label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
            {["✈️","🚗","🏠","📱","🎓","🛡️","🌴","💍","🎯","💪"].map(em => (
              <button key={em} onClick={() => setFormGoal(f => ({ ...f, emoji: em }))}
                style={{ fontSize: 22, background: formGoal.emoji===em?"#F0EEE8":"transparent", border: formGoal.emoji===em?"2px solid #1A1A2E":"2px solid transparent", borderRadius: 10, padding: 6, cursor: "pointer" }}>
                {em}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ ...S.inputGroup, flex: 1 }}>
            <label style={S.inputLabel}>Meta ($)</label>
            <input style={S.input} type="number" placeholder="500000" value={formGoal.target} onChange={e => setFormGoal(f => ({ ...f, target: e.target.value }))} />
          </div>
          <div style={{ ...S.inputGroup, flex: 1 }}>
            <label style={S.inputLabel}>Ya tengo ($)</label>
            <input style={S.input} type="number" placeholder="0" value={formGoal.saved} onChange={e => setFormGoal(f => ({ ...f, saved: e.target.value }))} />
          </div>
        </div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Fecha límite</label>
          <input style={S.input} type="date" value={formGoal.deadline} onChange={e => setFormGoal(f => ({ ...f, deadline: e.target.value }))} />
        </div>
        <div style={S.inputGroup}>
          <label style={S.inputLabel}>Color</label>
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
            {["#6EE7B7","#93C5FD","#FCD34D","#F9A8D4","#A5F3FC","#C4B5FD"].map(col => (
              <button key={col} onClick={() => setFormGoal(f => ({ ...f, color: col }))}
                style={{ width: 32, height: 32, borderRadius: "50%", background: col, border: formGoal.color===col?"3px solid #1A1A2E":"3px solid transparent", cursor: "pointer" }} />
            ))}
          </div>
        </div>
        <button style={S.primaryBtn} onClick={saveGoal}>Crear objetivo</button>
        <button style={S.secondaryBtn} onClick={() => setModal(null)}>Cancelar</button>
      </div>
    </div>
  );

  const ModalAddSaving = () => {
    const goal = goals.find(g => g.id === goalTarget);
    return (
      <div style={S.overlay} onClick={() => setModal(null)}>
        <div style={S.sheet} onClick={e => e.stopPropagation()}>
          <div style={S.sheetTitle}>{goal?.emoji} Agregar ahorro</div>
          <div style={{ fontSize: 13, color: "#8A8AA0", marginBottom: 20 }}>Objetivo: <b style={{ color: "#1A1A2E" }}>{goal?.name}</b></div>
          <div style={S.inputGroup}>
            <label style={S.inputLabel}>¿Cuánto agregás?</label>
            <input style={{ ...S.input, fontSize: 26, fontWeight: 800 }} type="number" placeholder="0" value={savingAmt} onChange={e => setSavingAmt(e.target.value)} />
          </div>
          <button style={S.primaryBtn} onClick={addSaving}>Guardar</button>
          <button style={S.secondaryBtn} onClick={() => setModal(null)}>Cancelar</button>
        </div>
      </div>
    );
  };

  const tabs = [
    { id: "home",     label: "Inicio",  icon: "◈" },
    { id: "expenses", label: "Gastos",  icon: "↓" },
    { id: "quotas",   label: "Cuotas",  icon: "💳" },
    { id: "goals",    label: "Metas",   icon: "◎" },
  ];

  return (
    <div style={S.root}>
      {tab === "home"     && <HomeView />}
      {tab === "expenses" && <ExpensesView />}
      {tab === "quotas"   && <QuotasView />}
      {tab === "goals"    && <GoalsView />}

      {fabActions[tab] && (
        <>
          {fabOpen && (
            <div style={{ position: "fixed", bottom: 140, right: 20, display: "flex", flexDirection: "column", gap: 10, zIndex: 51, alignItems: "flex-end" }}>
              {fabActions[tab].map((a, i) => (
                <button key={i} onClick={() => { a.action(); setFabOpen(false); }}
                  style={{ background: "#fff", border: "2px solid #E8E7E2", borderRadius: 99, padding: "10px 18px", fontSize: 13, fontWeight: 800, cursor: "pointer", color: "#1A1A2E", boxShadow: "0 4px 16px rgba(0,0,0,0.12)", whiteSpace: "nowrap" }}>
                  {a.label}
                </button>
              ))}
            </div>
          )}
          <button style={S.fab} onClick={() => setFabOpen(o => !o)}>
            <span style={{ transition: "transform 0.2s", transform: fabOpen ? "rotate(45deg)" : "none", display: "block", lineHeight: 1 }}>+</span>
          </button>
        </>
      )}

      <div style={S.navBar}>
        {tabs.map(t => (
          <button key={t.id} style={S.navBtn(tab===t.id)} onClick={() => { setTab(t.id); setFabOpen(false); }}>
            <span style={{ fontSize: 20 }}>{t.icon}</span>
            {t.label}
            <div style={S.navDot(tab===t.id)} />
          </button>
        ))}
      </div>

      {modal === "income"    && <ModalIncome />}
      {modal === "expense"   && <ModalExpense />}
      {modal === "quota"     && <ModalQuota />}
      {modal === "goal"      && <ModalGoal />}
      {modal === "addSaving" && <ModalAddSaving />}
    </div>
  );
}
