'use client'

import { useState, useEffect, useRef } from 'react'

function genId() { return `txn_${Date.now()}_${Math.random().toString(36).slice(2,7)}` }
function fmt(n: number) { return '₹' + n.toLocaleString('en-IN') }
function fmtShort(n: number) {
  if (n >= 100000) return '₹' + (n/100000).toFixed(1) + 'L'
  if (n >= 1000) return '₹' + (n/1000).toFixed(1) + 'K'
  return '₹' + n.toLocaleString('en-IN')
}

const AUTO_MAP: Record<string, { category: string; cleanName: string }> = {
  'swiggy': { category: 'food', cleanName: 'Swiggy' },
  'zomato': { category: 'food', cleanName: 'Zomato' },
  'blinkit': { category: 'food', cleanName: 'Blinkit' },
  'uber': { category: 'transport', cleanName: 'Uber' },
  'ola': { category: 'transport', cleanName: 'Ola' },
  'amazon': { category: 'shopping', cleanName: 'Amazon' },
  'flipkart': { category: 'shopping', cleanName: 'Flipkart' },
  'netflix': { category: 'subscriptions', cleanName: 'Netflix' },
  'spotify': { category: 'subscriptions', cleanName: 'Spotify' },
  'airtel': { category: 'utilities', cleanName: 'Airtel Bill' },
  'jio': { category: 'utilities', cleanName: 'Jio Bill' },
}

interface Transaction {
  id: string; desc: string; amount: number; category: string;
  date: string; method: string; type: 'expense' | 'income'; source: 'manual' | 'gmail' | 'sms';
}

const CAT_META: Record<string, { emoji: string; label: string; color: string; bg: string }> = {
  food:          { emoji: '🍜', label: 'Food & Dining',  color: '#FF6B6B', bg: 'rgba(255,107,107,0.1)' },
  transport:     { emoji: '🚗', label: 'Transport',       color: '#4D96FF', bg: 'rgba(77,150,255,0.1)' },
  shopping:      { emoji: '🛍️', label: 'Shopping',        color: '#C084FC', bg: 'rgba(192,132,252,0.1)' },
  entertainment: { emoji: '🎬', label: 'Entertainment',   color: '#FB923C', bg: 'rgba(251,146,60,0.1)' },
  health:        { emoji: '💊', label: 'Health',          color: '#34D399', bg: 'rgba(52,211,153,0.1)' },
  subscriptions: { emoji: '📱', label: 'Subscriptions',   color: '#FBBF24', bg: 'rgba(251,191,36,0.1)' },
  salary:        { emoji: '💰', label: 'Income',          color: '#2DD4A0', bg: 'rgba(45,212,160,0.1)' },
  utilities:     { emoji: '⚡', label: 'Utilities',       color: '#F472B6', bg: 'rgba(244,114,182,0.1)' },
  other:         { emoji: '📦', label: 'Other',           color: '#94A3B8', bg: 'rgba(148,163,184,0.1)' },
}

const PAYMENT_MODES = ['UPI', 'Credit Card', 'Debit Card', 'Cash', 'Net Banking']
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

// ── OpenAI helper ─────────────────────────────────────
async function callOpenAI(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = process.env.NEXT_PUBLIC_AI_API_KEY
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: 'gpt-4o-mini', max_tokens: 500,
      messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }]
    })
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error?.message || 'API error')
  return data.choices?.[0]?.message?.content || ''
}

interface ChatMessage { role: 'user' | 'assistant'; content: string }

async function callOpenAIChat(systemPrompt: string, messages: ChatMessage[]): Promise<string> {
  const apiKey = process.env.NEXT_PUBLIC_AI_API_KEY
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: 'gpt-4o-mini', max_tokens: 400,
      messages: [{ role: 'system', content: systemPrompt }, ...messages.map(m => ({ role: m.role, content: m.content }))]
    })
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error?.message || 'API error')
  return data.choices?.[0]?.message?.content || ''
}

export default function RupeeMind() {
  const [tab, setTab] = useState<'dashboard'|'expenses'|'insights'|'add'>('dashboard')
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [mounted, setMounted] = useState(false)

  const [desc, setDesc] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('food')
  const [method, setMethod] = useState('UPI')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [txnType, setTxnType] = useState<'expense'|'income'>('expense')
  const [smsText, setSmsText] = useState('')
  const [parsing, setParsing] = useState(false)
  const [adding, setAdding] = useState(false)

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: "Namaste! 👋 I'm your RupeeMind — your personal finance intelligence. Ask me anything about your money." }
  ])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  const [insight, setInsight] = useState('')
  const [insightLoading, setInsightLoading] = useState(false)

  useEffect(() => {
    setMounted(true)
    const sync = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/transactions/`)
        if (res.ok) setTransactions(await res.json())
        else {
          const saved = localStorage.getItem('rupeemind_txns')
          if (saved) setTransactions(JSON.parse(saved))
        }
      } catch {
        const saved = localStorage.getItem('rupeemind_txns')
        if (saved) setTransactions(JSON.parse(saved))
      }
    }
    sync()
  }, [])

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [chatMessages])

  const saveLocal = (txns: Transaction[]) => {
    setTransactions(txns)
    localStorage.setItem('rupeemind_txns', JSON.stringify(txns))
  }

  const handleDescChange = (val: string) => {
    setDesc(val)
    const lower = val.toLowerCase().trim()
    if (AUTO_MAP[lower]) { setCategory(AUTO_MAP[lower].category); setDesc(AUTO_MAP[lower].cleanName) }
  }

  const expensesList = transactions.filter(t => t.type === 'expense')
  const totalSpent = expensesList.reduce((s, t) => s + t.amount, 0)
  const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const savingsRate = totalIncome > 0 ? Math.round((1 - totalSpent / totalIncome) * 100) : null
  const recentTxns = [...transactions].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 6)
  const catTotals = expensesList.reduce((acc, t) => { acc[t.category] = (acc[t.category] || 0) + t.amount; return acc }, {} as Record<string, number>)
  const sortedCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1])
  const subTotal = expensesList.filter(t => t.category === 'subscriptions').reduce((s,t) => s + t.amount, 0)

  const addDemoData = () => {
    const today = new Date().toISOString().split('T')[0]
    const demo: Transaction[] = [
      { id: genId(), desc: 'Swiggy Order', amount: 380, category: 'food', date: today, method: 'UPI', type: 'expense', source: 'manual' },
      { id: genId(), desc: 'Uber Ride', amount: 145, category: 'transport', date: today, method: 'UPI', type: 'expense', source: 'manual' },
      { id: genId(), desc: 'Netflix', amount: 649, category: 'subscriptions', date: today, method: 'Credit Card', type: 'expense', source: 'manual' },
      { id: genId(), desc: 'Amazon Shopping', amount: 1299, category: 'shopping', date: today, method: 'Credit Card', type: 'expense', source: 'manual' },
      { id: genId(), desc: 'Zomato Dinner', amount: 520, category: 'food', date: today, method: 'UPI', type: 'expense', source: 'manual' },
      { id: genId(), desc: 'Spotify Premium', amount: 119, category: 'subscriptions', date: today, method: 'Credit Card', type: 'expense', source: 'manual' },
      { id: genId(), desc: 'Salary Credit', amount: 85000, category: 'salary', date: today, method: 'Net Banking', type: 'income', source: 'manual' },
    ]
    saveLocal([...transactions, ...demo])
    setTab('dashboard')
  }

  const addTransaction = async () => {
    if (!desc || !amount) return
    setAdding(true)
    const txn: Transaction = { id: genId(), desc, amount: Number(amount), category, date, method, type: txnType, source: 'manual' }
    try {
      const res = await fetch(`${API_BASE_URL}/transactions/`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...txn })
      })
      if (res.ok) { const saved = await res.json(); saveLocal([...transactions, saved]) }
      else saveLocal([...transactions, txn])
    } catch { saveLocal([...transactions, txn]) }
    setDesc(''); setAmount(''); setAdding(false); setTab('dashboard')
  }

  const parseSMS = async () => {
    if (!smsText.trim()) return
    setParsing(true)
    try {
      const today = new Date().toISOString().split('T')[0]
      const result = await callOpenAI(
        'You are a financial data extractor for Indian bank alerts. Return ONLY valid JSON, no markdown.',
        `Extract transaction from this SMS/email. Return ONLY this JSON: {"desc":"merchant name","amount":number,"category":"food|transport|shopping|entertainment|health|subscriptions|salary|other","date":"YYYY-MM-DD","method":"UPI|Credit Card|Debit Card|Cash|Net Banking","type":"expense|income"}. Today: ${today}. Text: "${smsText}"`
      )
      const clean = result.replace(/```json|```/g, '').trim()
      const parsed = JSON.parse(clean)
      setDesc(parsed.desc || ''); setAmount(String(parsed.amount || ''))
      setCategory(parsed.category || 'other'); setMethod(parsed.method || 'UPI')
      setDate(parsed.date || today); setSmsText(''); setTab('add')
    } catch (e) { alert(`Parse failed: ${e}`) }
    setParsing(false)
  }

  const sendChat = async () => {
    if (!chatInput.trim() || chatLoading) return
    const userMsg = chatInput.trim(); setChatInput('')
    const newMsgs: ChatMessage[] = [...chatMessages, { role: 'user', content: userMsg }]
    setChatMessages(newMsgs); setChatLoading(true)
    try {
      const reply = await callOpenAIChat(
        `You are RupeeMind, sharp Indian finance assistant. Data: spent ₹${totalSpent}, income ₹${totalIncome}, savings ${savingsRate}%, categories: ${JSON.stringify(catTotals)}, transactions: ${JSON.stringify(transactions.slice(-15))}. Be direct, use ₹ numbers, Indian context. Max 80 words.`,
        newMsgs
      )
      setChatMessages([...newMsgs, { role: 'assistant', content: reply }])
    } catch (e) { setChatMessages([...newMsgs, { role: 'assistant', content: `Error: ${e}` }]) }
    setChatLoading(false)
  }

  const generateInsight = async () => {
    if (expensesList.length === 0) { setInsight('Add some expenses first to get insights!'); return }
    setInsightLoading(true)
    try {
      const result = await callOpenAI(
        'You are RupeeMind, sharp Indian finance analyst. Give exactly 3 bullet insights with specific ₹ amounts. Be like a trusted friend. Max 100 words.',
        `Spent: ₹${totalSpent}, income: ₹${totalIncome}, breakdown: ${JSON.stringify(catTotals)}`
      )
      setInsight(result)
    } catch (e) { setInsight(`Error: ${e}`) }
    setInsightLoading(false)
  }

  if (!mounted) return null

  return (
    <div style={{ background: '#080B12', minHeight: '100vh', color: '#E8EAF0', fontFamily: "'Cabinet Grotesk', 'Satoshi', system-ui, sans-serif" }}>

      {/* Background mesh */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '-20%', right: '-10%', width: '600px', height: '600px', background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)', borderRadius: '50%' }} />
        <div style={{ position: 'absolute', bottom: '-20%', left: '-10%', width: '500px', height: '500px', background: 'radial-gradient(circle, rgba(45,212,160,0.08) 0%, transparent 70%)', borderRadius: '50%' }} />
        <div style={{ position: 'absolute', top: '40%', left: '30%', width: '300px', height: '300px', background: 'radial-gradient(circle, rgba(251,191,36,0.04) 0%, transparent 70%)', borderRadius: '50%' }} />
      </div>

      {/* Sidebar */}
      <div style={{ position: 'fixed', left: 0, top: 0, bottom: 0, width: '72px', background: 'rgba(12,14,22,0.95)', borderRight: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: '24px', zIndex: 100, backdropFilter: 'blur(20px)' }}>
        {/* Logo */}
        <div style={{ width: '44px', height: '44px', background: 'linear-gradient(135deg, #6366F1, #2DD4A0)', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', marginBottom: '32px', boxShadow: '0 8px 32px rgba(99,102,241,0.3)', cursor: 'pointer' }} onClick={() => setTab('dashboard')}>🧠</div>

        {/* Nav icons */}
        {[
          { id: 'dashboard', icon: '⊞', label: 'Dashboard' },
          { id: 'expenses', icon: '≡', label: 'Expenses' },
          { id: 'insights', icon: '◈', label: 'Insights' },
          { id: 'add', icon: '+', label: 'Add' },
        ].map(item => (
          <button key={item.id} onClick={() => setTab(item.id as any)} title={item.label} style={{
            width: '44px', height: '44px', borderRadius: '12px', border: 'none', cursor: 'pointer',
            background: tab === item.id ? 'rgba(99,102,241,0.2)' : 'transparent',
            color: tab === item.id ? '#818CF8' : '#4B5563',
            fontSize: item.id === 'add' ? '22px' : '18px', fontWeight: '700',
            marginBottom: '8px', transition: 'all 0.2s',
            boxShadow: tab === item.id ? '0 0 0 1px rgba(99,102,241,0.3)' : 'none',
          }}>{item.icon}</button>
        ))}

        {/* Bottom demo button */}
        <div style={{ marginTop: 'auto', marginBottom: '24px' }}>
          <button onClick={addDemoData} title="Load Demo" style={{ width: '44px', height: '44px', borderRadius: '12px', border: '1px dashed rgba(255,255,255,0.1)', background: 'transparent', color: '#4B5563', fontSize: '14px', cursor: 'pointer' }}>▶</button>
        </div>
      </div>

      {/* Main content */}
      <div style={{ marginLeft: '72px', position: 'relative', zIndex: 1 }}>

        {/* Top bar */}
        <div style={{ padding: '28px 40px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '20px' }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: '700', letterSpacing: '2px', color: '#4B5563', textTransform: 'uppercase', marginBottom: '4px' }}>
              {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
            </div>
            <h1 style={{ fontSize: '26px', fontWeight: '800', margin: 0, letterSpacing: '-0.5px', color: '#F1F5F9' }}>
              {tab === 'dashboard' && 'Financial Overview'}
              {tab === 'expenses' && 'All Transactions'}
              {tab === 'insights' && 'AI Intelligence'}
              {tab === 'add' && 'Record Transaction'}
            </h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {totalSpent > 0 && (
              <div style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '20px', padding: '6px 16px', fontSize: '12px', color: '#818CF8', fontWeight: '700' }}>
                {fmtShort(totalSpent)} spent
              </div>
            )}
            <div style={{ width: '40px', height: '40px', background: 'linear-gradient(135deg, #6366F1, #2DD4A0)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>P</div>
          </div>
        </div>

        <div style={{ padding: '32px 40px' }}>

          {/* ── DASHBOARD ── */}
          {tab === 'dashboard' && (
            <div>
              {/* Hero stats row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '16px', marginBottom: '24px' }}>
                {[
                  { label: 'Total Outflow', value: fmtShort(totalSpent), full: fmt(totalSpent), color: '#F87171', icon: '↓', trend: expensesList.length + ' txns' },
                  { label: 'Total Inflow', value: fmtShort(totalIncome), full: fmt(totalIncome), color: '#2DD4A0', icon: '↑', trend: transactions.filter(t=>t.type==='income').length + ' credits' },
                  { label: 'Savings Rate', value: savingsRate !== null ? savingsRate + '%' : '—', full: savingsRate !== null ? savingsRate + '% saved' : 'Add income', color: savingsRate !== null && savingsRate > 20 ? '#2DD4A0' : '#FBBF24', icon: '◎', trend: savingsRate !== null ? (savingsRate > 20 ? '✓ On track' : '! Below target') : 'Set income' },
                  { label: 'Subscriptions', value: fmtShort(subTotal), full: fmt(subTotal * 12) + '/yr', color: '#FBBF24', icon: '↻', trend: expensesList.filter(t=>t.category==='subscriptions').length + ' active' },
                ].map((s, i) => (
                  <div key={i} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '20px', padding: '24px', position: 'relative', overflow: 'hidden', cursor: 'default', transition: 'all 0.2s' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(99,102,241,0.3)'; (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.05)' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.07)'; (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.03)' }}>
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: `linear-gradient(90deg, transparent, ${s.color}44, transparent)` }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                      <span style={{ fontSize: '11px', fontWeight: '700', letterSpacing: '1px', textTransform: 'uppercase', color: '#4B5563' }}>{s.label}</span>
                      <span style={{ width: '28px', height: '28px', background: `${s.color}18`, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', color: s.color, fontWeight: '800' }}>{s.icon}</span>
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '900', color: s.color, letterSpacing: '-1px', marginBottom: '4px' }}>{s.value}</div>
                    <div style={{ fontSize: '11px', color: '#4B5563', fontWeight: '600' }}>{s.trend}</div>
                  </div>
                ))}
              </div>

              {/* Main two-col */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '20px', marginBottom: '20px' }}>

                {/* Recent transactions */}
                <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '24px', padding: '28px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                    <div>
                      <div style={{ fontSize: '16px', fontWeight: '800', color: '#F1F5F9', marginBottom: '2px' }}>Recent Activity</div>
                      <div style={{ fontSize: '11px', color: '#4B5563', fontWeight: '600' }}>{transactions.length} total transactions</div>
                    </div>
                    <button onClick={() => setTab('expenses')} style={{ fontSize: '11px', fontWeight: '700', color: '#6366F1', background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '20px', padding: '6px 14px', cursor: 'pointer' }}>View All →</button>
                  </div>

                  {recentTxns.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '48px 0', color: '#374151' }}>
                      <div style={{ fontSize: '40px', marginBottom: '12px' }}>💸</div>
                      <div style={{ fontSize: '14px', fontWeight: '700', color: '#6B7280', marginBottom: '8px' }}>No transactions yet</div>
                      <div style={{ fontSize: '12px', color: '#374151', marginBottom: '20px' }}>Click ▶ in the sidebar to load demo data</div>
                      <button onClick={addDemoData} style={{ background: 'linear-gradient(135deg, #6366F1, #818CF8)', color: 'white', border: 'none', borderRadius: '12px', padding: '10px 20px', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}>Load Demo Data</button>
                    </div>
                  ) : recentTxns.map((t, i) => {
                    const meta = CAT_META[t.category] || CAT_META.other
                    const isIncome = t.type === 'income'
                    return (
                      <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 0', borderBottom: i < recentTxns.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
                        <div style={{ width: '42px', height: '42px', background: meta.bg, border: `1px solid ${meta.color}30`, borderRadius: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0 }}>{meta.emoji}</div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: '14px', fontWeight: '700', color: '#E2E8F0', marginBottom: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.desc}</div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '10px', fontWeight: '700', color: meta.color, background: meta.bg, padding: '2px 8px', borderRadius: '6px' }}>{meta.label}</span>
                            <span style={{ fontSize: '11px', color: '#374151' }}>{t.method}</span>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '15px', fontWeight: '800', color: isIncome ? '#2DD4A0' : '#F87171' }}>{isIncome ? '+' : '−'}{fmt(t.amount)}</div>
                          <div style={{ fontSize: '11px', color: '#374151' }}>{new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Right col */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                  {/* Category breakdown */}
                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '24px', padding: '24px', flex: 1 }}>
                    <div style={{ fontSize: '14px', fontWeight: '800', color: '#F1F5F9', marginBottom: '20px' }}>Spend Breakdown</div>
                    {sortedCats.length === 0 ? (
                      <div style={{ fontSize: '12px', color: '#374151', textAlign: 'center', padding: '20px 0' }}>No data yet</div>
                    ) : sortedCats.slice(0, 5).map(([c, amt]) => {
                      const meta = CAT_META[c] || CAT_META.other
                      const pct = Math.round((amt / totalSpent) * 100)
                      return (
                        <div key={c} style={{ marginBottom: '14px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                            <span style={{ fontSize: '12px', fontWeight: '700', color: '#9CA3AF', display: 'flex', alignItems: 'center', gap: '6px' }}><span>{meta.emoji}</span>{meta.label}</span>
                            <span style={{ fontSize: '12px', fontWeight: '800', color: '#E2E8F0' }}>{fmt(amt)} <span style={{ color: '#374151', fontWeight: '600' }}>({pct}%)</span></span>
                          </div>
                          <div style={{ height: '4px', background: 'rgba(255,255,255,0.05)', borderRadius: '10px', overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${pct}%`, background: `linear-gradient(90deg, ${meta.color}99, ${meta.color})`, borderRadius: '10px', transition: 'width 0.8s cubic-bezier(0.4,0,0.2,1)' }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Quick AI insight teaser */}
                  <div style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.1), rgba(45,212,160,0.06))', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '24px', padding: '24px', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '100px', height: '100px', background: 'radial-gradient(circle, rgba(99,102,241,0.2), transparent 70%)', borderRadius: '50%' }} />
                    <div style={{ fontSize: '10px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', color: '#6366F1', marginBottom: '8px' }}>AI Intelligence</div>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: '#E2E8F0', marginBottom: '16px', lineHeight: '1.5' }}>Get personalized insights about your spending patterns</div>
                    <button onClick={() => setTab('insights')} style={{ background: 'linear-gradient(135deg, #6366F1, #818CF8)', color: 'white', border: 'none', borderRadius: '12px', padding: '10px 18px', fontSize: '12px', fontWeight: '800', cursor: 'pointer', boxShadow: '0 4px 16px rgba(99,102,241,0.3)' }}>
                      Ask RupeeMind →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── EXPENSES ── */}
          {tab === 'expenses' && (
            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '24px', padding: '28px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                  <div style={{ fontSize: '16px', fontWeight: '800', color: '#F1F5F9' }}>All Transactions</div>
                  <div style={{ fontSize: '11px', color: '#4B5563', fontWeight: '600', marginTop: '2px' }}>{transactions.length} records total</div>
                </div>
                <button onClick={() => setTab('add')} style={{ background: 'linear-gradient(135deg, #6366F1, #818CF8)', color: 'white', border: 'none', borderRadius: '12px', padding: '10px 18px', fontSize: '12px', fontWeight: '800', cursor: 'pointer' }}>+ Add New</button>
              </div>

              {transactions.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 0', color: '#374151' }}>
                  <div style={{ fontSize: '48px', marginBottom: '16px' }}>📊</div>
                  <div style={{ fontSize: '16px', fontWeight: '700', color: '#6B7280', marginBottom: '8px' }}>No transactions yet</div>
                  <button onClick={() => setTab('add')} style={{ background: 'linear-gradient(135deg, #6366F1, #818CF8)', color: 'white', border: 'none', borderRadius: '12px', padding: '10px 20px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', marginTop: '12px' }}>Add First Transaction</button>
                </div>
              ) : [...transactions].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((t, i) => {
                const meta = CAT_META[t.category] || CAT_META.other
                const isIncome = t.type === 'income'
                return (
                  <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px 0', borderBottom: i < transactions.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}>
                    <div style={{ width: '44px', height: '44px', background: meta.bg, border: `1px solid ${meta.color}25`, borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0 }}>{meta.emoji}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '14px', fontWeight: '700', color: '#E2E8F0', marginBottom: '4px' }}>{t.desc}</div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <span style={{ fontSize: '10px', fontWeight: '700', color: meta.color, background: meta.bg, padding: '2px 8px', borderRadius: '6px' }}>{meta.label}</span>
                        <span style={{ fontSize: '11px', color: '#374151' }}>·</span>
                        <span style={{ fontSize: '11px', color: '#374151', fontWeight: '600' }}>{t.method}</span>
                        <span style={{ fontSize: '11px', color: '#374151' }}>·</span>
                        <span style={{ fontSize: '11px', color: '#374151' }}>{new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}</span>
                      </div>
                    </div>
                    <div style={{ fontSize: '16px', fontWeight: '900', color: isIncome ? '#2DD4A0' : '#F87171', letterSpacing: '-0.5px' }}>{isIncome ? '+' : '−'}{fmt(t.amount)}</div>
                  </div>
                )
              })}
            </div>
          )}

          {/* ── INSIGHTS ── */}
          {tab === 'insights' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px' }}>

              {/* Chat */}
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '24px', padding: '28px', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                  <div style={{ width: '36px', height: '36px', background: 'linear-gradient(135deg, #6366F1, #2DD4A0)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>🧠</div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: '800', color: '#F1F5F9' }}>Ask RupeeMind</div>
                    <div style={{ fontSize: '11px', color: '#4B5563', fontWeight: '600' }}>Powered by GPT-4o mini</div>
                  </div>
                  <div style={{ marginLeft: 'auto', width: '8px', height: '8px', borderRadius: '50%', background: '#2DD4A0', boxShadow: '0 0 8px #2DD4A0' }} />
                </div>

                {/* Messages */}
                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '16px', maxHeight: '400px', paddingRight: '4px' }}>
                  {chatMessages.map((m, i) => (
                    <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: m.role === 'user' ? 'flex-end' : 'flex-start', gap: '6px' }}>
                      <span style={{ fontSize: '9px', fontWeight: '800', letterSpacing: '1.5px', color: '#374151', textTransform: 'uppercase' }}>{m.role === 'user' ? 'You' : 'RupeeMind'}</span>
                      <div style={{
                        maxWidth: '85%', padding: '12px 16px', borderRadius: '16px', fontSize: '13px', lineHeight: '1.6',
                        background: m.role === 'user' ? 'linear-gradient(135deg, #6366F1, #818CF8)' : 'rgba(255,255,255,0.05)',
                        border: m.role === 'user' ? 'none' : '1px solid rgba(255,255,255,0.08)',
                        color: m.role === 'user' ? 'white' : '#CBD5E1',
                        borderBottomRightRadius: m.role === 'user' ? 4 : 16,
                        borderBottomLeftRadius: m.role === 'assistant' ? 4 : 16,
                      }}>{m.content}</div>
                    </div>
                  ))}
                  {chatLoading && (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '6px' }}>
                      <span style={{ fontSize: '9px', fontWeight: '800', letterSpacing: '1.5px', color: '#374151', textTransform: 'uppercase' }}>RupeeMind</span>
                      <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', borderBottomLeftRadius: 4, padding: '14px 18px', display: 'flex', gap: '5px' }}>
                        {[0,1,2].map(i => <span key={i} style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#4B5563', display: 'inline-block', animation: `pulse ${1.2 + i * 0.2}s infinite` }} />)}
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Quick questions */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                  {['Where am I overspending?', 'Can I afford a trip?', 'What to cut?'].map(q => (
                    <button key={q} onClick={() => setChatInput(q)} style={{ fontSize: '11px', fontWeight: '700', padding: '6px 12px', borderRadius: '20px', border: '1px solid rgba(99,102,241,0.2)', background: 'rgba(99,102,241,0.05)', color: '#6366F1', cursor: 'pointer' }}>{q}</button>
                  ))}
                </div>

                {/* Input */}
                <div style={{ display: 'flex', gap: '10px' }}>
                  <input value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendChat()}
                    placeholder="Ask anything about your finances..."
                    style={{ flex: 1, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '12px 16px', color: '#E2E8F0', fontSize: '13px', outline: 'none', fontFamily: 'inherit' }} />
                  <button onClick={sendChat} disabled={chatLoading} style={{ background: 'linear-gradient(135deg, #6366F1, #818CF8)', border: 'none', borderRadius: '14px', width: '46px', height: '46px', cursor: 'pointer', fontSize: '18px', color: 'white', opacity: chatLoading ? 0.6 : 1, boxShadow: '0 4px 16px rgba(99,102,241,0.3)', flexShrink: 0 }}>↑</button>
                </div>
              </div>

              {/* Right panel */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                {/* AI Insight generator */}
                <div style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.1), rgba(45,212,160,0.06))', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '24px', padding: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div style={{ fontSize: '14px', fontWeight: '800', color: '#F1F5F9' }}>✨ AI Analysis</div>
                    <button onClick={generateInsight} disabled={insightLoading} style={{ background: 'linear-gradient(135deg, #6366F1, #818CF8)', color: 'white', border: 'none', borderRadius: '10px', padding: '7px 14px', fontSize: '11px', fontWeight: '800', cursor: 'pointer', opacity: insightLoading ? 0.6 : 1 }}>
                      {insightLoading ? 'Thinking...' : 'Generate'}
                    </button>
                  </div>
                  <div style={{ fontSize: '13px', lineHeight: '1.7', color: '#94A3B8', whiteSpace: 'pre-wrap' }}>
                    {insight || <em style={{ color: '#374151' }}>Click Generate to get personalized financial insights powered by AI.</em>}
                  </div>
                </div>

                {/* Quick stats */}
                <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '24px', padding: '24px' }}>
                  <div style={{ fontSize: '14px', fontWeight: '800', color: '#F1F5F9', marginBottom: '16px' }}>📊 Quick Numbers</div>
                  {[
                    { label: 'Total Expenses', value: fmt(totalSpent), color: '#F87171' },
                    { label: 'Total Income', value: fmt(totalIncome), color: '#2DD4A0' },
                    { label: 'Savings Rate', value: savingsRate !== null ? savingsRate + '%' : '—', color: '#818CF8' },
                    { label: 'Top Category', value: sortedCats[0] ? CAT_META[sortedCats[0][0]]?.emoji + ' ' + CAT_META[sortedCats[0][0]]?.label : '—', color: '#FBBF24' },
                    { label: 'Subscription Burn', value: fmt(subTotal) + '/mo', color: '#FB923C' },
                  ].map((s, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: '10px', marginBottom: '8px', border: '1px solid rgba(255,255,255,0.04)' }}>
                      <span style={{ fontSize: '12px', color: '#6B7280', fontWeight: '600' }}>{s.label}</span>
                      <span style={{ fontSize: '13px', color: s.color, fontWeight: '800', fontVariantNumeric: 'tabular-nums' }}>{s.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── ADD ── */}
          {tab === 'add' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>

              {/* Manual entry */}
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '24px', padding: '32px' }}>
                <div style={{ fontSize: '16px', fontWeight: '800', color: '#F1F5F9', marginBottom: '6px' }}>Log Transaction</div>
                <div style={{ fontSize: '12px', color: '#4B5563', fontWeight: '600', marginBottom: '28px' }}>Type "swiggy", "uber" etc. for auto-fill</div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {[
                    { label: 'Description', el: <input value={desc} onChange={e => handleDescChange(e.target.value)} placeholder="e.g. Swiggy dinner" style={iStyle} /> },
                    { label: 'Amount (₹)', el: <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" style={iStyle} /> },
                    { label: 'Category', el: <select value={category} onChange={e => setCategory(e.target.value)} style={iStyle}>{Object.entries(CAT_META).map(([k,v]) => <option key={k} value={k}>{v.emoji} {v.label}</option>)}</select> },
                    { label: 'Payment Method', el: <select value={method} onChange={e => setMethod(e.target.value)} style={iStyle}>{PAYMENT_MODES.map(m => <option key={m} value={m}>{m}</option>)}</select> },
                    { label: 'Date', el: <input type="date" value={date} onChange={e => setDate(e.target.value)} style={iStyle} /> },
                    { label: 'Type', el: <select value={txnType} onChange={e => setTxnType(e.target.value as 'expense'|'income')} style={iStyle}><option value="expense">💸 Expense</option><option value="income">💰 Income</option></select> },
                  ].map((f, i) => (
                    <div key={i}>
                      <label style={{ display: 'block', fontSize: '10px', fontWeight: '800', letterSpacing: '1px', textTransform: 'uppercase', color: '#4B5563', marginBottom: '8px' }}>{f.label}</label>
                      {f.el}
                    </div>
                  ))}
                </div>

                <button onClick={addTransaction} disabled={adding} style={{ width: '100%', background: 'linear-gradient(135deg, #6366F1, #818CF8)', color: 'white', border: 'none', borderRadius: '16px', padding: '16px', fontSize: '14px', fontWeight: '800', cursor: 'pointer', marginTop: '24px', boxShadow: '0 8px 24px rgba(99,102,241,0.3)', opacity: adding ? 0.7 : 1, letterSpacing: '0.2px' }}>
                  {adding ? 'Adding...' : '+ Record Transaction'}
                </button>
              </div>

              {/* Right col — SMS parser + demo */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                {/* SMS Parser */}
                <div style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(45,212,160,0.04))', border: '1px solid rgba(99,102,241,0.15)', borderRadius: '24px', padding: '28px' }}>
                  <div style={{ fontSize: '15px', fontWeight: '800', color: '#F1F5F9', marginBottom: '4px' }}>🪄 AI SMS Parser</div>
                  <div style={{ fontSize: '12px', color: '#4B5563', fontWeight: '600', marginBottom: '20px' }}>Paste any bank alert and AI extracts the details instantly</div>

                  <textarea value={smsText} onChange={e => setSmsText(e.target.value)} rows={4}
                    placeholder={'INR 450.00 debited from your A/c XX1234 via UPI\nto Swiggy on 15-Mar-2025...'}
                    style={{ ...iStyle, width: '100%', resize: 'none', marginBottom: '12px', lineHeight: '1.6', fontSize: '12px' }} />

                  <button onClick={parseSMS} disabled={parsing} style={{ width: '100%', background: parsing ? 'rgba(255,255,255,0.05)' : 'rgba(99,102,241,0.15)', color: parsing ? '#4B5563' : '#818CF8', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '14px', padding: '13px', fontSize: '13px', fontWeight: '800', cursor: 'pointer', transition: 'all 0.2s' }}>
                    {parsing ? '🧠 Extracting...' : '🧠 Parse with AI'}
                  </button>
                </div>

                {/* Demo data card */}
                <div style={{ background: 'rgba(45,212,160,0.05)', border: '1px solid rgba(45,212,160,0.15)', borderRadius: '24px', padding: '24px' }}>
                  <div style={{ fontSize: '14px', fontWeight: '800', color: '#F1F5F9', marginBottom: '6px' }}>🚀 Quick Start</div>
                  <div style={{ fontSize: '12px', color: '#4B5563', fontWeight: '600', marginBottom: '16px' }}>Load sample transactions to explore all features</div>
                  <button onClick={addDemoData} style={{ width: '100%', background: 'rgba(45,212,160,0.1)', color: '#2DD4A0', border: '1px solid rgba(45,212,160,0.2)', borderRadius: '14px', padding: '12px', fontSize: '13px', fontWeight: '800', cursor: 'pointer' }}>
                    Load Demo Data (7 transactions)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Plus Jakarta Sans', system-ui, sans-serif !important; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 10px; }
        input::placeholder { color: #374151; }
        textarea::placeholder { color: #374151; }
        select option { background: #0F1115; }
        input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(0.3); }
        @keyframes pulse { 0%, 60%, 100% { transform: translateY(0); opacity: 0.3; } 30% { transform: translateY(-4px); opacity: 1; } }
      `}</style>
    </div>
  )
}

const iStyle: React.CSSProperties = {
  width: '100%', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: '12px', padding: '12px 16px', color: '#E2E8F0', fontSize: '13px',
  outline: 'none', fontFamily: 'inherit', fontWeight: '600',
}
