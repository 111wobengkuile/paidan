import { useState, useMemo } from "react";

const STATUS_CONFIG = {
  pending:     { label: "待开始", color: "#94a3b8", dot: "#64748b",  bg: "rgba(100,116,139,0.12)" },
  in_progress: { label: "进行中", color: "#f59e0b", dot: "#f59e0b",  bg: "rgba(245,158,11,0.12)"  },
  revision:    { label: "修改中", color: "#8b5cf6", dot: "#8b5cf6",  bg: "rgba(139,92,246,0.12)"  },
  done:        { label: "已完成", color: "#10b981", dot: "#10b981",  bg: "rgba(16,185,129,0.12)"  },
  delivered:   { label: "已交付", color: "#06b6d4", dot: "#06b6d4",  bg: "rgba(6,182,212,0.12)"   },
};

const TYPE_OPTIONS = ["立绘","头像","插画","背景","表情包","漫画页","其他"];

const SEED = [
  { id:1,  client:"小云委托",   type:"立绘",   desc:"猫耳少女全身立绘，粉色系",   price:380,  deadline:"2026-06-10", status:"in_progress", priority:"normal", note:"参考图已发",       createdAt:"2026-05-20" },
  { id:2,  client:"AnonymousA", type:"头像",   desc:"赛博朋克风格半身像",         price:120,  deadline:"2026-06-05", status:"revision",    priority:"urgent", note:"第一稿已发，等回复", createdAt:"2026-05-22" },
  { id:3,  client:"星火工作室", type:"插画",   desc:"游戏宣传横版插画",           price:1200, deadline:"2026-06-20", status:"pending",     priority:"normal", note:"",               createdAt:"2026-05-25" },
  { id:4,  client:"旧友托稿",   type:"漫画页", desc:"4页短篇漫画，原创剧情",       price:600,  deadline:"2026-05-28", status:"done",        priority:"normal", note:"完成待发送",       createdAt:"2026-05-10" },
  { id:5,  client:"米米酱",     type:"头像",   desc:"Q版萌系头像两款",            price:80,   deadline:"2026-06-03", status:"delivered",   priority:"normal", note:"",               createdAt:"2026-05-15" },
  { id:6,  client:"夜樱社团",   type:"插画",   desc:"社团封面插图",               price:450,  deadline:"2026-06-08", status:"in_progress", priority:"urgent", note:"明信片尺寸",       createdAt:"2026-05-26" },
  { id:7,  client:"Kira",       type:"立绘",   desc:"VTuber 虚拟主播立绘",        price:900,  deadline:"2026-07-01", status:"pending",     priority:"normal", note:"",               createdAt:"2026-05-27" },
  { id:8,  client:"匿名委托",   type:"表情包", desc:"6张表情包套组",              price:150,  deadline:"2026-05-31", status:"delivered",   priority:"normal", note:"",               createdAt:"2026-05-18" },
];

let _id = 9;

// ── helpers ──────────────────────────────────────────────────────────────────

const today = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
const daysLeft = (dl) => dl ? Math.ceil((new Date(dl) - today()) / 86400000) : null;

function groupByDeadline(orders) {
  const t = today();
  const groups = { overdue:[], today:[], this_week:[], this_month:[], later:[], none:[] };
  orders.forEach(o => {
    if (!o.deadline) { groups.none.push(o); return; }
    const d = daysLeft(o.deadline);
    const fin = o.status === "delivered";
    if (!fin && d < 0)            groups.overdue.push(o);
    else if (!fin && d === 0)     groups.today.push(o);
    else if (!fin && d <= 7)      groups.this_week.push(o);
    else if (!fin && d <= 30)     groups.this_month.push(o);
    else                          groups.later.push(o);
  });
  return groups;
}

const GROUP_META = {
  overdue:    { label:"⚠️ 已逾期",    color:"#ef4444", border:"rgba(239,68,68,0.35)"   },
  today:      { label:"🔥 今日截止",  color:"#f97316", border:"rgba(249,115,22,0.35)"  },
  this_week:  { label:"📅 本周到期",  color:"#f59e0b", border:"rgba(245,158,11,0.3)"   },
  this_month: { label:"🗓 本月到期",  color:"#a78bfa", border:"rgba(167,139,250,0.25)" },
  later:      { label:"📌 较远截止",  color:"#64748b", border:"rgba(100,116,139,0.2)"  },
  none:       { label:"— 无截止日期", color:"#475569", border:"rgba(71,85,105,0.2)"    },
};

// ── micro components ──────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  const s = STATUS_CONFIG[status];
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"3px 10px", borderRadius:20, background:s.bg, fontSize:11, fontWeight:700, color:s.color }}>
      <span style={{ width:5, height:5, borderRadius:"50%", background:s.dot }} />{s.label}
    </span>
  );
}

function Modal({ show, onClose, children }) {
  if (!show) return null;
  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center", padding:16, backdropFilter:"blur(6px)" }}>
      <div onClick={e=>e.stopPropagation()} style={{ background:"#181c2a", border:"1px solid rgba(255,255,255,0.09)", borderRadius:18, padding:"28px 26px", width:"100%", maxWidth:540, maxHeight:"90vh", overflowY:"auto", boxShadow:"0 28px 64px rgba(0,0,0,0.7)" }}>
        {children}
      </div>
    </div>
  );
}

// ── form ──────────────────────────────────────────────────────────────────────

function OrderForm({ initial, onSave, onCancel }) {
  const blank = { client:"", type:"立绘", desc:"", price:"", deadline:"", status:"pending", priority:"normal", note:"" };
  const [form, setForm] = useState(initial || blank);
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  const inp = { background:"rgba(255,255,255,0.06)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:8, color:"#e2e8f0", padding:"9px 12px", fontSize:14, width:"100%", outline:"none", boxSizing:"border-box" };
  const lbl = { display:"block", color:"#94a3b8", fontSize:12, fontWeight:700, marginBottom:5, letterSpacing:0.4 };

  return (
    <div>
      <h2 style={{ margin:"0 0 20px", color:"#f1f5f9", fontSize:17, fontWeight:800, fontFamily:"'Noto Serif SC',serif" }}>
        {initial?"✏️ 编辑稿件":"＋ 新增稿件"}
      </h2>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:13 }}>
        <div style={{ gridColumn:"1/-1" }}>
          <label style={lbl}>委托人 *</label>
          <input style={inp} value={form.client} onChange={e=>set("client",e.target.value)} placeholder="委托人名称" />
        </div>
        <div><label style={lbl}>稿件类型</label>
          <select style={{...inp,cursor:"pointer"}} value={form.type} onChange={e=>set("type",e.target.value)}>
            {TYPE_OPTIONS.map(t=><option key={t}>{t}</option>)}
          </select>
        </div>
        <div><label style={lbl}>稿酬（元）</label>
          <input style={inp} type="number" value={form.price} onChange={e=>set("price",e.target.value)} placeholder="0" />
        </div>
        <div style={{ gridColumn:"1/-1" }}>
          <label style={lbl}>稿件描述</label>
          <textarea style={{...inp,resize:"vertical",minHeight:68}} value={form.desc} onChange={e=>set("desc",e.target.value)} placeholder="描述需求..." />
        </div>
        <div><label style={lbl}>截止日期</label>
          <input style={inp} type="date" value={form.deadline} onChange={e=>set("deadline",e.target.value)} />
        </div>
        <div><label style={lbl}>优先级</label>
          <select style={{...inp,cursor:"pointer"}} value={form.priority} onChange={e=>set("priority",e.target.value)}>
            <option value="normal">普通</option>
            <option value="urgent">加急</option>
          </select>
        </div>
        <div><label style={lbl}>完成状态</label>
          <select style={{...inp,cursor:"pointer"}} value={form.status} onChange={e=>set("status",e.target.value)}>
            {Object.entries(STATUS_CONFIG).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        <div><label style={lbl}>备注</label>
          <input style={inp} value={form.note} onChange={e=>set("note",e.target.value)} placeholder="可选" />
        </div>
      </div>
      <div style={{ display:"flex", gap:10, marginTop:20, justifyContent:"flex-end" }}>
        <button onClick={onCancel} style={{ padding:"9px 20px", borderRadius:8, border:"1px solid rgba(255,255,255,0.12)", background:"transparent", color:"#94a3b8", cursor:"pointer", fontSize:14, fontFamily:"'Noto Sans SC',sans-serif" }}>取消</button>
        <button onClick={()=>form.client&&onSave(form)} style={{ padding:"9px 22px", borderRadius:8, border:"none", background:"linear-gradient(135deg,#f472b6,#a78bfa)", color:"#fff", cursor:"pointer", fontSize:14, fontWeight:700, opacity:form.client?1:0.45, fontFamily:"'Noto Sans SC',sans-serif" }}>保存</button>
      </div>
    </div>
  );
}

// ── card ──────────────────────────────────────────────────────────────────────

function Card({ order, onEdit, onDelete, onStatusChange }) {
  const dl = daysLeft(order.deadline);
  const fin = order.status === "delivered";
  const overdue = !fin && dl !== null && dl < 0;
  const near    = !fin && dl !== null && dl >= 0 && dl <= 3;

  return (
    <div style={{
      background:"linear-gradient(135deg,rgba(28,33,50,0.98),rgba(20,24,40,0.98))",
      border:`1px solid ${overdue?"rgba(239,68,68,0.4)":near?"rgba(245,158,11,0.3)":"rgba(255,255,255,0.07)"}`,
      borderRadius:12, padding:"15px 17px", position:"relative",
      transition:"transform 0.14s,box-shadow 0.14s",
    }}
      onMouseEnter={e=>{ e.currentTarget.style.transform="translateY(-2px)"; e.currentTarget.style.boxShadow="0 8px 24px rgba(0,0,0,0.45)"; }}
      onMouseLeave={e=>{ e.currentTarget.style.transform=""; e.currentTarget.style.boxShadow=""; }}
    >
      {order.priority==="urgent" && <span style={{ position:"absolute", top:12, right:12, fontSize:10, fontWeight:800, color:"#ef4444", background:"rgba(239,68,68,0.1)", padding:"2px 7px", borderRadius:20, border:"1px solid rgba(239,68,68,0.25)" }}>🔥 加急</span>}

      <div style={{ display:"flex", alignItems:"flex-start", gap:10, marginBottom:8 }}>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:7, flexWrap:"wrap" }}>
            <span style={{ color:"#f1f5f9", fontWeight:700, fontSize:14 }}>{order.client}</span>
            <span style={{ fontSize:11, color:"#64748b", background:"rgba(100,116,139,0.14)", padding:"1px 7px", borderRadius:9 }}>{order.type}</span>
          </div>
          {order.desc && <p style={{ margin:"4px 0 0", color:"#94a3b8", fontSize:12, lineHeight:1.5, overflow:"hidden", textOverflow:"ellipsis", display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical" }}>{order.desc}</p>}
        </div>
        {order.price && <div style={{ color:"#f472b6", fontWeight:800, fontSize:16, flexShrink:0 }}>¥{Number(order.price).toLocaleString()}</div>}
      </div>

      <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginBottom:8 }}>
        <StatusBadge status={order.status} />
        {order.deadline && (
          <span style={{ fontSize:11, color:overdue?"#ef4444":near?"#f59e0b":"#64748b" }}>
            📅 {order.deadline}
            {dl!==null && <b> {overdue?`逾期${Math.abs(dl)}天`:dl===0?"(今天)":` 剩${dl}天`}</b>}
          </span>
        )}
      </div>

      {order.note && <p style={{ margin:"0 0 10px", color:"#64748b", fontSize:11, padding:"5px 9px", background:"rgba(255,255,255,0.03)", borderRadius:6, borderLeft:"2px solid rgba(255,255,255,0.08)" }}>📝 {order.note}</p>}

      <div style={{ display:"flex", gap:5, flexWrap:"wrap", alignItems:"center" }}>
        <div style={{ flex:1, display:"flex", flexWrap:"wrap", gap:4 }}>
          {Object.entries(STATUS_CONFIG).filter(([k])=>k!==order.status).map(([k,v])=>(
            <button key={k} onClick={()=>onStatusChange(order.id,k)} style={{ padding:"2px 8px", borderRadius:20, border:`1px solid ${v.color}35`, background:v.bg, color:v.color, cursor:"pointer", fontSize:10, fontWeight:700, fontFamily:"'Noto Sans SC',sans-serif" }}>→{v.label}</button>
          ))}
        </div>
        <button onClick={()=>onEdit(order)} style={{ padding:"4px 11px", borderRadius:7, border:"1px solid rgba(255,255,255,0.1)", background:"rgba(255,255,255,0.04)", color:"#94a3b8", cursor:"pointer", fontSize:11, fontFamily:"'Noto Sans SC',sans-serif" }}>编辑</button>
        <button onClick={()=>onDelete(order.id)} style={{ padding:"4px 11px", borderRadius:7, border:"1px solid rgba(239,68,68,0.2)", background:"rgba(239,68,68,0.05)", color:"#f87171", cursor:"pointer", fontSize:11, fontFamily:"'Noto Sans SC',sans-serif" }}>删除</button>
      </div>
    </div>
  );
}

// ── mini bar chart ────────────────────────────────────────────────────────────

function BarChart({ data, color = "#f472b6", unit = "¥" }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div style={{ display:"flex", alignItems:"flex-end", gap:4, height:60, padding:"4px 0" }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
          <span style={{ fontSize:9, color:"#64748b", opacity: d.value ? 1 : 0.4 }}>
            {d.value ? (unit==="¥" ? `¥${d.value>=1000?(d.value/1000).toFixed(1)+"k":d.value}` : d.value) : ""}
          </span>
          <div style={{ width:"100%", background:`${color}22`, borderRadius:"3px 3px 0 0", height:`${Math.max((d.value/max)*44, d.value?3:0)}px`, transition:"height 0.4s ease" }}>
            <div style={{ width:"100%", height:"100%", background:`linear-gradient(to top,${color},${color}bb)`, borderRadius:"3px 3px 0 0" }} />
          </div>
          <span style={{ fontSize:9, color:"#475569", whiteSpace:"nowrap" }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

// ── stats panel ───────────────────────────────────────────────────────────────

function StatsPanel({ orders }) {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    return { year: d.getFullYear(), month: d.getMonth(), label: `${d.getMonth()+1}月` };
  });

  const monthlyRevenue = months.map(m => ({
    label: m.label,
    value: orders
      .filter(o => o.status === "delivered" && o.createdAt)
      .filter(o => { const d = new Date(o.createdAt); return d.getFullYear()===m.year && d.getMonth()===m.month; })
      .reduce((s,o) => s+(Number(o.price)||0), 0),
  }));

  const monthlyCount = months.map(m => ({
    label: m.label,
    value: orders
      .filter(o => o.createdAt)
      .filter(o => { const d = new Date(o.createdAt); return d.getFullYear()===m.year && d.getMonth()===m.month; })
      .length,
  }));

  const byType = TYPE_OPTIONS.map(t => ({ label:t, count:orders.filter(o=>o.type===t).length, revenue:orders.filter(o=>o.type===t&&o.status==="delivered").reduce((s,o)=>s+(Number(o.price)||0),0) })).filter(t=>t.count>0).sort((a,b)=>b.count-a.count);

  const totalRevenue   = orders.filter(o=>o.status==="delivered").reduce((s,o)=>s+(Number(o.price)||0),0);
  const pendingRevenue = orders.filter(o=>o.status!=="delivered").reduce((s,o)=>s+(Number(o.price)||0),0);
  const avgPrice       = orders.filter(o=>o.price).length ? Math.round(orders.filter(o=>o.price).reduce((s,o)=>s+(Number(o.price)||0),0)/orders.filter(o=>o.price).length) : 0;
  const completionRate = orders.length ? Math.round(orders.filter(o=>["done","delivered"].includes(o.status)).length/orders.length*100) : 0;

  const card = (children, style={}) => (
    <div style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:12, padding:"16px 18px", ...style }}>
      {children}
    </div>
  );

  const sectionTitle = (t) => <div style={{ color:"#94a3b8", fontSize:12, fontWeight:700, letterSpacing:0.5, marginBottom:12 }}>{t}</div>;

  return (
    <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))", gap:14 }}>

      {/* key numbers */}
      {card(<>
        {sectionTitle("💰 收支概览")}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
          {[
            { l:"已收款", v:`¥${totalRevenue.toLocaleString()}`,   c:"#10b981" },
            { l:"待收款", v:`¥${pendingRevenue.toLocaleString()}`, c:"#f472b6" },
            { l:"平均单价", v:`¥${avgPrice}`,                       c:"#a78bfa" },
            { l:"完成率",  v:`${completionRate}%`,                  c:"#06b6d4" },
          ].map(x=>(
            <div key={x.l} style={{ background:"rgba(255,255,255,0.03)", borderRadius:9, padding:"11px 13px", border:"1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ color:x.c, fontSize:18, fontWeight:800 }}>{x.v}</div>
              <div style={{ color:"#475569", fontSize:11, marginTop:2 }}>{x.l}</div>
            </div>
          ))}
        </div>
      </>)}

      {/* monthly revenue */}
      {card(<>
        {sectionTitle("📈 近6月收入（已交付）")}
        <BarChart data={monthlyRevenue} color="#f472b6" unit="¥" />
      </>)}

      {/* monthly count */}
      {card(<>
        {sectionTitle("📋 近6月接单量")}
        <BarChart data={monthlyCount} color="#a78bfa" unit="" />
      </>)}

      {/* by type */}
      {card(<>
        {sectionTitle("🎨 稿件类型分布")}
        <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
          {byType.map(t => {
            const pct = Math.round(t.count / orders.length * 100);
            return (
              <div key={t.label}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
                  <span style={{ color:"#cbd5e1", fontSize:12 }}>{t.label}</span>
                  <span style={{ color:"#64748b", fontSize:11 }}>{t.count}单 · {pct}%</span>
                </div>
                <div style={{ background:"rgba(255,255,255,0.06)", borderRadius:4, height:5 }}>
                  <div style={{ width:`${pct}%`, height:"100%", background:"linear-gradient(90deg,#f472b6,#a78bfa)", borderRadius:4, transition:"width 0.4s" }} />
                </div>
              </div>
            );
          })}
        </div>
      </>)}

      {/* status breakdown */}
      {card(<>
        {sectionTitle("📊 状态分布")}
        <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
          {Object.entries(STATUS_CONFIG).map(([k,v])=>{
            const cnt = orders.filter(o=>o.status===k).length;
            const pct = orders.length ? Math.round(cnt/orders.length*100) : 0;
            return (
              <div key={k}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
                  <span style={{ color:v.color, fontSize:12, fontWeight:600 }}>{v.label}</span>
                  <span style={{ color:"#64748b", fontSize:11 }}>{cnt}单 · {pct}%</span>
                </div>
                <div style={{ background:"rgba(255,255,255,0.06)", borderRadius:4, height:5 }}>
                  <div style={{ width:`${pct}%`, height:"100%", background:v.color, borderRadius:4, opacity:0.75, transition:"width 0.4s" }} />
                </div>
              </div>
            );
          })}
        </div>
      </>)}

    </div>
  );
}

// ── main ──────────────────────────────────────────────────────────────────────

const TABS = ["排单看板","日期视图","数据统计"];

export default function App() {
  const [orders, setOrders]       = useState(SEED);
  const [tab, setTab]             = useState(0);
  const [showForm, setShowForm]   = useState(false);
  const [editOrder, setEditOrder] = useState(null);
  const [filterStatus, setFilter] = useState("all");
  const [search, setSearch]       = useState("");
  const [expandedGroups, setExpanded] = useState({ overdue:true, today:true, this_week:true, this_month:false, later:false, none:false });

  const toggleGroup = (k) => setExpanded(p=>({...p,[k]:!p[k]}));

  const saveOrder = (form) => {
    if (editOrder) setOrders(os=>os.map(o=>o.id===editOrder.id?{...o,...form}:o));
    else           setOrders(os=>[...os, {...form, id:_id++, createdAt:new Date().toISOString().slice(0,10)}]);
    setShowForm(false); setEditOrder(null);
  };

  const openEdit = (o) => { setEditOrder(o); setShowForm(true); };
  const deleteOrder = (id) => setOrders(os=>os.filter(o=>o.id!==id));
  const changeStatus = (id,status) => setOrders(os=>os.map(o=>o.id===id?{...o,status}:o));

  const baseFiltered = useMemo(()=> orders
    .filter(o=>filterStatus==="all"||o.status===filterStatus)
    .filter(o=>!search||o.client.includes(search)||o.desc.includes(search)||o.type.includes(search)),
    [orders,filterStatus,search]);

  const grouped = useMemo(()=>groupByDeadline(baseFiltered), [baseFiltered]);

  const stats = useMemo(()=>({
    total: orders.length,
    active: orders.filter(o=>["pending","in_progress","revision"].includes(o.status)).length,
    done:  orders.filter(o=>["done","delivered"].includes(o.status)).length,
    earned: orders.filter(o=>o.status==="delivered").reduce((s,o)=>s+(Number(o.price)||0),0),
    pending: orders.filter(o=>o.status!=="delivered").reduce((s,o)=>s+(Number(o.price)||0),0),
  }), [orders]);

  const cardProps = (o) => ({ order:o, onEdit:openEdit, onDelete:deleteOrder, onStatusChange:changeStatus });

  // ── Shared filter bar ──
  const FilterBar = () => (
    <div style={{ padding:"12px 24px", borderBottom:"1px solid rgba(255,255,255,0.05)", background:"rgba(0,0,0,0.18)", display:"flex", gap:10, flexWrap:"wrap", alignItems:"center" }}>
      <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="搜索委托人/描述…" style={{ flex:"1 1 160px", background:"rgba(255,255,255,0.06)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:8, color:"#e2e8f0", padding:"7px 12px", fontSize:13, outline:"none" }} />
      <div style={{ display:"flex", gap:5, flexWrap:"wrap" }}>
        {[["all","全部"],...Object.entries(STATUS_CONFIG).map(([k,v])=>[k,v.label])].map(([k,label])=>(
          <button key={k} onClick={()=>setFilter(k)} style={{ padding:"5px 12px", borderRadius:20, border:"1px solid", borderColor:filterStatus===k?(k==="all"?"#a78bfa":STATUS_CONFIG[k]?.color||"#a78bfa"):"rgba(255,255,255,0.1)", background:filterStatus===k?(k==="all"?"rgba(167,139,250,0.15)":STATUS_CONFIG[k]?.bg||"rgba(167,139,250,0.15)"):"transparent", color:filterStatus===k?(k==="all"?"#a78bfa":STATUS_CONFIG[k]?.color||"#a78bfa"):"#64748b", cursor:"pointer", fontSize:11, fontWeight:700, fontFamily:"'Noto Sans SC',sans-serif", transition:"all 0.15s" }}>{label}</button>
        ))}
      </div>
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", background:"#0e1118", fontFamily:"'Noto Sans SC',sans-serif", color:"#e2e8f0" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;600;700;800&family=Noto+Serif+SC:wght@700;900&display=swap');
        *{box-sizing:border-box;}
        ::-webkit-scrollbar{width:5px}::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:3px}
        select option{background:#181c2a}
        input[type=date]::-webkit-calendar-picker-indicator{filter:invert(0.5)}
      `}</style>

      {/* ── Header ── */}
      <div style={{ background:"linear-gradient(135deg,rgba(244,114,182,0.07),rgba(167,139,250,0.05))", borderBottom:"1px solid rgba(255,255,255,0.06)", padding:"18px 24px 0" }}>
        <div style={{ maxWidth:960, margin:"0 auto" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16, flexWrap:"wrap", gap:10 }}>
            <div>
              <h1 style={{ margin:0, fontSize:22, fontWeight:900, fontFamily:"'Noto Serif SC',serif", background:"linear-gradient(135deg,#f472b6,#a78bfa)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>🎨 排单看板</h1>
              <p style={{ margin:"2px 0 0", color:"#64748b", fontSize:12 }}>画师稿件管理 · 进度追踪 · 收支统计</p>
            </div>
            <button onClick={()=>{setEditOrder(null);setShowForm(true);}} style={{ padding:"9px 18px", borderRadius:10, border:"none", background:"linear-gradient(135deg,#f472b6,#a78bfa)", color:"#fff", fontWeight:700, fontSize:13, cursor:"pointer", boxShadow:"0 4px 14px rgba(244,114,182,0.3)", fontFamily:"'Noto Sans SC',sans-serif" }}>＋ 新增稿件</button>
          </div>

          {/* summary row */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:8, marginBottom:16 }}>
            {[
              {l:"总稿件",  v:stats.total,                              c:"#94a3b8"},
              {l:"进行中", v:stats.active,                              c:"#f59e0b"},
              {l:"已完成", v:stats.done,                               c:"#10b981"},
              {l:"待收款", v:`¥${stats.pending.toLocaleString()}`,      c:"#f472b6"},
              {l:"已收款", v:`¥${stats.earned.toLocaleString()}`,       c:"#06b6d4"},
            ].map(s=>(
              <div key={s.l} style={{ background:"rgba(255,255,255,0.04)", borderRadius:9, padding:"10px 8px", border:"1px solid rgba(255,255,255,0.06)", textAlign:"center" }}>
                <div style={{ color:s.c, fontSize:17, fontWeight:800 }}>{s.v}</div>
                <div style={{ color:"#64748b", fontSize:11, marginTop:1 }}>{s.l}</div>
              </div>
            ))}
          </div>

          {/* tab bar */}
          <div style={{ display:"flex", gap:0 }}>
            {TABS.map((t,i)=>(
              <button key={t} onClick={()=>setTab(i)} style={{ padding:"10px 20px", border:"none", borderBottom:`2px solid ${tab===i?"#f472b6":"transparent"}`, background:"transparent", color:tab===i?"#f472b6":"#64748b", fontWeight:700, fontSize:13, cursor:"pointer", fontFamily:"'Noto Sans SC',sans-serif", transition:"all 0.15s" }}>{t}</button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Tab: 排单看板 ── */}
      {tab===0 && <>
        <FilterBar />
        <div style={{ padding:"18px 24px", maxWidth:960, margin:"0 auto" }}>
          {baseFiltered.length===0
            ? <div style={{ textAlign:"center", padding:"50px 20px", color:"#475569" }}><div style={{ fontSize:42 }}>🖌️</div><div style={{ marginTop:8 }}>暂无稿件</div></div>
            : <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))", gap:12 }}>
                {[...baseFiltered].sort((a,b)=>(a.deadline||"9999")<(b.deadline||"9999")?-1:1).map(o=><Card key={o.id} {...cardProps(o)} />)}
              </div>
          }
          <div style={{ textAlign:"center", marginTop:24, color:"#334155", fontSize:11 }}>共 {baseFiltered.length} 条记录</div>
        </div>
      </>}

      {/* ── Tab: 日期视图 ── */}
      {tab===1 && <>
        <FilterBar />
        <div style={{ padding:"18px 24px", maxWidth:960, margin:"0 auto" }}>
          {Object.entries(grouped).map(([key, items]) => {
            const meta = GROUP_META[key];
            const open = expandedGroups[key];
            if (items.length===0) return null;
            return (
              <div key={key} style={{ marginBottom:16, border:`1px solid ${meta.border}`, borderRadius:14, overflow:"hidden" }}>
                <button onClick={()=>toggleGroup(key)} style={{
                  width:"100%", display:"flex", alignItems:"center", justifyContent:"space-between",
                  padding:"12px 18px", background:`linear-gradient(90deg,${meta.color}10,transparent)`,
                  border:"none", cursor:"pointer", fontFamily:"'Noto Sans SC',sans-serif",
                }}>
                  <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                    <span style={{ color:meta.color, fontWeight:800, fontSize:14 }}>{meta.label}</span>
                    <span style={{ background:`${meta.color}20`, color:meta.color, fontSize:11, fontWeight:700, padding:"1px 9px", borderRadius:20 }}>{items.length} 单</span>
                    <span style={{ color:"#475569", fontSize:11 }}>¥{items.reduce((s,o)=>s+(Number(o.price)||0),0).toLocaleString()}</span>
                  </div>
                  <span style={{ color:"#475569", fontSize:14, transform:open?"rotate(180deg)":"", transition:"transform 0.2s" }}>▾</span>
                </button>
                {open && (
                  <div style={{ padding:"14px 16px 16px", background:"rgba(0,0,0,0.18)", display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(270px,1fr))", gap:11 }}>
                    {items.sort((a,b)=>(a.deadline||"9999")<(b.deadline||"9999")?-1:1).map(o=><Card key={o.id} {...cardProps(o)} />)}
                  </div>
                )}
              </div>
            );
          })}
          {baseFiltered.length===0 && <div style={{ textAlign:"center", padding:"50px 20px", color:"#475569" }}><div style={{ fontSize:42 }}>🖌️</div><div style={{ marginTop:8 }}>暂无稿件</div></div>}
        </div>
      </>}

      {/* ── Tab: 数据统计 ── */}
      {tab===2 && (
        <div style={{ padding:"20px 24px", maxWidth:960, margin:"0 auto" }}>
          <StatsPanel orders={orders} />
        </div>
      )}

      <Modal show={showForm} onClose={()=>{setShowForm(false);setEditOrder(null);}}>
        <OrderForm initial={editOrder} onSave={saveOrder} onCancel={()=>{setShowForm(false);setEditOrder(null);}} />
      </Modal>
    </div>
  );
                                                  }
