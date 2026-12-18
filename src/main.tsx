import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Activity, ArrowDownRight, ArrowUpRight, BarChart3, BrainCircuit, ChevronRight,
  Database, FileText, Gauge, LayoutDashboard, Menu, Play, Plus, Search, Settings,
  Sparkles, Target, Upload, X, Zap
} from 'lucide-react'
import './styles.css'

type View = 'Overview' | 'Investigations' | 'Data catalog' | 'Forecasts' | 'Forecast detail' | 'Reports' | 'Report detail' | 'Workspace settings'

export function getGreeting(hour = new Date().getHours()) {
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 17) return 'Good afternoon'
  if (hour >= 17 && hour < 21) return 'Good evening'
  return 'Good night'
}

const revenue = [48, 59, 67, 79, 62, 53]
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']

const insights = [
  { title: 'Revenue decline explained', meta: '3 drivers · 94% confidence · 8 min ago', tag: 'NEW', tone: 'green' },
  { title: 'Inventory risk detected in 12 SKUs', meta: 'Expected stockout within 14 days', tone: 'amber' },
  { title: 'Q3 revenue forecast updated', meta: '$8.7M projected · 82% confidence', tone: 'blue' },
]

export function App() {
  const [view, setView] = useState<View>('Overview')
  const [question, setQuestion] = useState('')
  const [investigating, setInvestigating] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [showEvidence, setShowEvidence] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [notice, setNotice] = useState('')
  const [toast, setToast] = useState('')
  const [decisionActionCreated, setDecisionActionCreated] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const notify = (message: string) => {
    if (message === 'Revenue forecast opened') setView('Forecast detail')
    if (['Revenue decline explained opened', 'Q3 revenue forecast opened', 'Inventory risk review opened'].includes(message)) setView('Report detail')
    setToast(message)
    window.setTimeout(() => setToast(''), 2600)
  }

  const runInvestigation = (event?: React.FormEvent) => {
    event?.preventDefault()
    if (!question.trim()) return setNotice('Ask a question about your business data first.')
    setInvestigating(true)
    setNotice('')
    window.setTimeout(() => {
      setInvestigating(false)
      setView('Investigations')
    }, 900)
  }

  return (
    <div className="shell">
      <aside className={mobileNavOpen ? "sidebar mobile-open" : "sidebar"}>
        <div className="brand">SYNAPTRA<span>·</span></div>
        <nav aria-label="Main navigation">
          {[
            [LayoutDashboard, 'Overview'], [BrainCircuit, 'Investigations'], [Database, 'Data catalog'],
            [BarChart3, 'Forecasts'], [FileText, 'Reports']
          ].map(([Icon, label]) => (
            <button key={label as string} className={view === label ? 'nav-item active' : 'nav-item'} onClick={() => { setView(label as View); setMobileNavOpen(false) }}>
              <Icon size={16} /> <span>{label as string}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className={view === 'Workspace settings' ? 'nav-item active' : 'nav-item'} onClick={() => { setView('Workspace settings'); setMobileNavOpen(false) }}><Settings size={16} /> <span>Workspace settings</span></button>
          <div className="workspace-card"><div className="workspace-dot" /> <div><strong>Northstar Retail</strong><small>4 datasets · synced 12m ago</small></div></div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar"><button className="mobile-menu" aria-label="Toggle navigation" aria-expanded={mobileNavOpen} onClick={() => setMobileNavOpen((open) => !open)}><Menu size={19} /></button><div className="crumb">Northstar Retail <ChevronRight size={14} /> <span>{view}</span></div><div className="top-actions"><button className="icon-button" aria-label="Search" onClick={() => setShowSearch(true)}><Search size={17} /></button><div className="avatar">PK</div></div></header>

        {view === 'Overview' && <Overview setQuestion={setQuestion} question={question} runInvestigation={runInvestigation} investigating={investigating} setView={setView} setShowEvidence={setShowEvidence} setShowUpload={setShowUpload} notice={notice} />}
        {view === 'Investigations' && <Investigation question={question || 'Why did revenue decrease this month?'} onBack={() => setView('Overview')} setShowEvidence={setShowEvidence} notify={notify} actionCreated={decisionActionCreated} onCreateAction={() => { setDecisionActionCreated(true); notify('Action created in the decision queue') }} />}
        {view === 'Data catalog' && <Catalog onUpload={() => setShowUpload(true)} />}
        {view === 'Forecasts' && <Forecasts notify={notify} />}
        {view === 'Forecast detail' && <ForecastDetail onBack={() => setView('Forecasts')} notify={notify} />}
        {view === 'Report detail' && <ReportDetail onBack={() => setView('Reports')} />}
        {view === 'Reports' && <Reports notify={notify} />}
        {view === 'Workspace settings' && <WorkspaceSettings onBack={() => setView('Overview')} notify={notify} />}
      </main>

      {showUpload && <UploadModal close={() => setShowUpload(false)} />}
      {showEvidence && <EvidenceDrawer close={() => setShowEvidence(false)} />}
      {showSearch && <SearchModal close={() => setShowSearch(false)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}

function Overview({ setQuestion, question, runInvestigation, investigating, setView, setShowEvidence, setShowUpload, notice }: any) {
  return <div className="content">
    <div className="page-heading"><div><p className="eyebrow">{new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()).toUpperCase()}</p><h1>{getGreeting()}, Dabi</h1><p className="muted">Here’s what changed in Northstar Retail.</p></div><div className="heading-actions"><button className="button secondary">Last 30 days⌄</button><button className="button primary" onClick={() => setView('Investigations')}><Plus size={16} /> New question</button></div></div>
    <form className="question-box" onSubmit={runInvestigation}><Sparkles size={20} className="sparkle" /><input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask why something changed, or what happens next…" /><button disabled={investigating}>{investigating ? 'Analyzing…' : 'Investigate'} <Play size={14} /></button></form>
    {notice && <div className="form-notice">{notice}</div>}
    <div className="stats-grid"><Metric label="Revenue" value="$2.84M" delta="↓ 8.4% vs prior period" negative /><Metric label="Orders" value="18,492" delta="↓ 3.1% vs prior period" negative /><Metric label="Retention" value="72.6%" delta="↑ 1.8% vs prior period" /><Metric label="Data quality" value="96.2%" delta="All sources healthy" /></div>
    <div className="dashboard-grid"><section className="panel chart-panel"><PanelHead title="Revenue trend" meta="Jan — Jun 2026 · USD" /><div className="chart"><div className="chart-gridlines" />{revenue.map((height, i) => <div key={months[i]} className={i > 3 ? 'bar alert' : 'bar'} style={{ height: `${height}%` }}><span className="bar-tooltip">${(height / 10 + 0.8).toFixed(2)}M</span></div>)}</div><div className="axis">{months.map((month) => <span key={month}>{month}</span>)}</div><div className="investigation-banner"><div><strong>Revenue is down 8.4%.</strong><span>SYNAPTRA found 3 material drivers.</span></div><button className="text-button" onClick={() => setView('Investigations')}>View investigation <ChevronRight size={15} /></button></div></section><section className="panel"><PanelHead title="Recent intelligence" meta="View all" /><div className="insights">{insights.map((insight) => <button className="insight" key={insight.title} onClick={() => setShowEvidence(true)}><div className={`insight-icon ${insight.tone}`}><Zap size={14} /></div><div><div className="insight-title">{insight.tag && <span className="tag">{insight.tag}</span>}{insight.title}</div><div className="insight-meta">{insight.meta}</div></div><ChevronRight size={15} className="insight-arrow" /></button>)}</div></section></div>
    <div className="bottom-row"><section className="panel signal-panel"><PanelHead title="Data health" meta="All systems operational" /><div className="health-line"><Gauge size={18} /><div><strong>96.2%</strong><span>overall quality score</span></div><div className="health-track"><div style={{ width: '96.2%' }} /></div></div><div className="source-row"><span><span className="status-dot green" /> Sales transactions</span><span>Fresh · 2m ago</span></div><div className="source-row"><span><span className="status-dot green" /> Customer profiles</span><span>Fresh · 12m ago</span></div></section><section className="panel signal-panel"><PanelHead title="Decision queue" meta="2 items need attention" /><div className="queue-item"><Target size={16} className="amber-icon" /><div><strong>Review 12 inventory risks</strong><span>Potential $184K revenue exposure</span></div><button className="text-button" onClick={() => setView('Forecasts')}>Review</button></div><div className="queue-item"><Activity size={16} className="blue-icon" /><div><strong>Approve Q3 forecast</strong><span>82% confidence · updated today</span></div><button className="text-button" onClick={() => setView('Reports')}>Open</button></div></section></div>
    <button className="catalog-cta" onClick={() => setShowUpload(true)}><Upload size={16} /> Add another dataset <span>CSV, XLSX, or PostgreSQL</span><ChevronRight size={16} /></button>
  </div>
}

function Metric({ label, value, delta, negative }: { label: string, value: string, delta: string, negative?: boolean }) { return <div className="metric"><span className="label">{label}</span><strong>{value}</strong><span className={negative ? 'delta negative' : 'delta'}>{delta}</span></div> }
function PanelHead({ title, meta }: { title: string, meta: string }) { return <div className="panel-head"><h2>{title}</h2><span className="panel-meta">{meta}</span></div> }

function WorkspaceSettings({ onBack, notify }: { onBack: () => void, notify: (message: string) => void }) {
  const [workspaceName, setWorkspaceName] = useState('Northstar Retail')
  const [timezone, setTimezone] = useState('Asia/Kolkata')
  const [emailUpdates, setEmailUpdates] = useState(true)

  const saveSettings = (event: React.FormEvent) => {
    event.preventDefault()
    notify('Workspace settings saved')
  }

  return <div className="content settings-page">
    <div className="page-heading"><div><button className="back-button" onClick={onBack}>← Overview</button><p className="eyebrow">WORKSPACE CONFIGURATION</p><h1>Workspace settings</h1><p className="muted">Manage how SYNAPTRA works for your team.</p></div></div>
    <form className="settings-layout" onSubmit={saveSettings}>
      <section className="panel settings-card"><PanelHead title="Workspace profile" meta="General" /><label className="settings-field"><span>Workspace name</span><input aria-label="Workspace name" value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} /></label><label className="settings-field"><span>Timezone</span><select aria-label="Timezone" value={timezone} onChange={(event) => setTimezone(event.target.value)}><option value="Asia/Kolkata">India Standard Time (Asia/Kolkata)</option><option value="UTC">UTC</option><option value="America/New_York">Eastern Time (America/New_York)</option></select></label></section>
      <section className="panel settings-card"><PanelHead title="Notifications" meta="Personal preferences" /><label className="settings-toggle"><span><strong>Decision updates</strong><small>Receive updates when investigations and actions change.</small></span><input aria-label="Decision updates" type="checkbox" checked={emailUpdates} onChange={(event) => setEmailUpdates(event.target.checked)} /></label></section>
      <div className="settings-actions"><button type="button" className="button secondary" onClick={onBack}>Cancel</button><button type="submit" className="button primary">Save settings</button></div>
    </form>
  </div>
}

function Investigation({ question, onBack, setShowEvidence, notify, actionCreated, onCreateAction }: any) { return <div className="content investigation-page"><div className="page-heading"><div><button className="back-button" onClick={onBack}>← Overview</button><p className="eyebrow">INVESTIGATION · COMPLETE</p><h1>{question}</h1><p className="muted">Completed 8 minutes ago · 4 datasets · 94% confidence</p></div><button className="button primary" onClick={() => notify('Decision report saved to Reports')}><FileText size={16} /> Save report</button></div><div className="answer-card"><div className="answer-label"><Sparkles size={15} /> SYNAPTRA’S ANSWER <span className="confidence">94% confidence</span></div><h2>Revenue decreased primarily because Electronics sales fell in the West region, while returning-customer orders also softened.</h2><p>These two drivers explain <strong>71% of the $260K decline</strong>. The signal is statistically meaningful across the last two comparable periods.</p></div><div className="investigation-layout"><section className="panel evidence-timeline"><PanelHead title="Investigation trail" meta="6 steps" />{['Interpreted your question', 'Queried the warehouse', 'Compared period performance', 'Tested regional and product drivers', 'Checked business context', 'Drafted recommendation'].map((step, i) => <button className="trail-step" key={step} onClick={() => setShowEvidence(true)}><span className={`step-marker ${i < 5 ? 'done' : 'current'}`}>{i < 5 ? '✓' : '6'}</span><span><strong>{step}</strong><small>{i < 4 ? 'Evidence artifact available' : i === 4 ? '1 supporting report found' : 'Ready to review'}</small></span><ChevronRight size={15} /></button>)}</section><section className="panel driver-panel"><PanelHead title="What drove the change" meta="Revenue impact" /><div className="driver-row"><div className="driver-label"><span className="driver-dot red" /><div><strong>Electronics · West</strong><small>Product category × region</small></div></div><strong className="driver-value">−$126K</strong></div><div className="driver-row"><div className="driver-label"><span className="driver-dot amber" /><div><strong>Returning customers</strong><small>Customer segment</small></div></div><strong className="driver-value">−$58K</strong></div><div className="driver-row"><div className="driver-label"><span className="driver-dot blue" /><div><strong>Other movement</strong><small>All remaining factors</small></div></div><strong className="driver-value">−$76K</strong></div><div className="driver-total"><span>Total change</span><strong>−$260K</strong></div><button className="button secondary full" onClick={() => setShowEvidence(true)}>Inspect calculations <ChevronRight size={15} /></button></section></div><section className="recommendation"><div className="recommendation-icon"><Target size={20} /></div><div><span className="eyebrow">RECOMMENDED NEXT ACTION</span><h3>Review West-region Electronics pricing and availability</h3><p>Expected to address up to $126K of the monthly decline. Validate stock coverage and campaign pricing before changing list prices.</p>{actionCreated && <span className="inline-status" role="status">Added to decision queue</span>}</div><button className="button primary" disabled={actionCreated} onClick={onCreateAction}>{actionCreated ? 'Action created' : 'Create action'}</button></section></div> }

const catalogSources = [['Sales transactions', '2.4M rows', '2 min ago', '98.4%'], ['Customer profiles', '184K rows', '12 min ago', '96.7%'], ['Product catalog', '8,492 rows', '1 hour ago', '94.1%'], ['Inventory snapshots', '1.1M rows', '3 hours ago', '95.6%']] as const

function Catalog({ onUpload }: { onUpload: () => void }) {
  const [selectedSource, setSelectedSource] = useState<(typeof catalogSources)[number] | null>(null)
  if (selectedSource) return <DatasetPreview source={selectedSource} onBack={() => setSelectedSource(null)} />

  return <div className="content"><div className="page-heading"><div><p className="eyebrow">DATA FOUNDATION</p><h1>Data catalog</h1><p className="muted">Manage the sources SYNAPTRA uses to reason about your business.</p></div><button className="button primary" onClick={onUpload}><Upload size={16} /> Add dataset</button></div><div className="catalog-summary"><Metric label="Connected sources" value="4" delta="All syncing normally" /><Metric label="Rows indexed" value="3.7M" delta="Across 18 tables" /><Metric label="Quality score" value="96.2%" delta="↑ 0.8% this week" /></div><section className="panel table-panel"><div className="table-toolbar"><h2>Connected sources</h2><div className="search-field"><Search size={15} /><input aria-label="Search sources" placeholder="Search sources" /></div></div><div className="table"><div className="table-row table-header"><span>Source</span><span>Records</span><span>Last synced</span><span>Quality</span><span /></div>{catalogSources.map((source) => <div className="table-row" key={source[0]}><span className="source-name"><Database size={16} />{source[0]}</span><span>{source[1]}</span><span>{source[2]}</span><span className="quality"><span className="status-dot green" />{source[3]}</span><button className="icon-button" aria-label={`Open ${source[0]} data`} onClick={() => setSelectedSource(source)}><ChevronRight size={15} /></button></div>)}</div></section></div>
}

type PreviewRow = { id: number; date: string; customer: string; region: string; category: string; revenue: string; status: string }

function createPreviewRows(source: string, start: number, count: number): PreviewRow[] {
  const regions = ['West', 'East', 'North', 'South']
  const categories = ['Electronics', 'Home', 'Apparel', 'Beauty']
  return Array.from({ length: count }, (_, index) => {
    const id = start + index + 1
    return { id, date: `2026-${String((id % 6) + 1).padStart(2, '0')}-${String((id % 27) + 1).padStart(2, '0')}`, customer: `${source.split(' ')[0]} customer ${String((id % 9999) + 1).padStart(4, '0')}`, region: regions[id % regions.length], category: categories[id % categories.length], revenue: `$${(240 + (id % 1800)).toLocaleString()}`, status: id % 7 === 0 ? 'Review' : 'Synced' }
  })
}

function DatasetPreview({ source, onBack }: { source: (typeof catalogSources)[number], onBack: () => void }) {
  const totalRows = Number(source[1].replace(/[^0-9.]/g, '')) * (source[1].includes('M') ? 1000000 : source[1].includes('K') ? 1000 : 1)
  const pageSize = 40
  const [rows, setRows] = useState(() => createPreviewRows(source[0], 0, pageSize))
  const [loading, setLoading] = useState(false)
  const [refreshMessage, setRefreshMessage] = useState('')
  const hasMore = rows.length < Math.min(totalRows, 240)

  const loadMore = () => {
    if (loading || !hasMore) return
    setLoading(true)
    window.setTimeout(() => {
      setRows((current) => [...current, ...createPreviewRows(source[0], current.length, pageSize)])
      setLoading(false)
    }, 250)
  }

  return <div className="content dataset-preview-page"><div className="page-heading"><div><button className="back-button" onClick={onBack}>← Back to data catalog</button><p className="eyebrow">DATASET PREVIEW</p><h1>{source[0]}</h1><p className="muted">{source[1]} · {source[3]} quality · synced {source[2]}</p></div><div className="heading-actions"><button className="button secondary" onClick={() => setRefreshMessage(`Refresh queued for ${source[0]}`)}>Refresh source</button>{refreshMessage && <span className="inline-status" role="status">{refreshMessage}</span>}</div></div><div className="preview-toolbar"><div><strong>Data rows</strong><span>Preview is loaded in 40-row pages to keep large datasets responsive.</span></div><span className="preview-count">Showing 1–{rows.length} of {source[1]}</span></div><div className="data-viewport" role="region" aria-label={`${source[0]} data preview`} onScroll={(event) => { const element = event.currentTarget; if (element.scrollTop + element.clientHeight >= element.scrollHeight - 80) loadMore() }}><table className="data-table"><thead><tr><th>#</th><th>Date</th><th>Customer</th><th>Region</th><th>Category</th><th>Revenue</th><th>Status</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.date}</td><td>{row.customer}</td><td>{row.region}</td><td>{row.category}</td><td>{row.revenue}</td><td><span className={row.status === 'Review' ? 'row-status review' : 'row-status'}>{row.status}</span></td></tr>)}</tbody></table>{loading && <div className="lazy-loader" role="status"><span className="spinner" /> Loading more rows…</div>}{!hasMore && <div className="lazy-end">You’ve reached the end of the preview.</div>}</div></div>
}
function Forecasts({ notify }: any) { return <div className="content"><div className="page-heading"><div><p className="eyebrow">PREDICTIVE INTELLIGENCE</p><h1>Forecasts</h1><p className="muted">Forward-looking signals with confidence and assumptions attached.</p></div><button className="button secondary" onClick={() => notify('Forecast refresh queued')}>Run refresh</button></div><div className="stats-grid"><Metric label="Next quarter revenue" value="$8.7M" delta="↑ 4.2% vs current quarter" /><Metric label="Forecast confidence" value="82%" delta="Backtest error: 8.4%" /><Metric label="At-risk inventory" value="12 SKUs" delta="$184K potential exposure" negative /><Metric label="Churn risk" value="6.8%" delta="↓ 1.1% vs prior model" /></div><section className="panel forecast-empty"><BarChart3 size={38} /><h2>Forecast workspace ready</h2><p>The next model run will include the latest inventory snapshot synced 3 hours ago.</p><button className="button primary" onClick={() => notify('Revenue forecast opened')}>Open revenue forecast</button></section></div> }
function Reports({ notify }: any) { return <div className="content"><div className="page-heading"><div><p className="eyebrow">DECISION RECORDS</p><h1>Reports</h1><p className="muted">Saved, reproducible decision briefs for your team.</p></div><button className="button primary" onClick={() => notify('New report workspace created')}><Plus size={16} /> New report</button></div><section className="panel reports-list">{['Revenue decline explained', 'Q3 revenue forecast', 'Inventory risk review'].map((r, i) => <div className="report-row" key={r}><div className="report-icon"><FileText size={17} /></div><div><strong>{r}</strong><span>{i === 0 ? '3 drivers · 94% confidence' : i === 1 ? 'Updated today · 82% confidence' : '12 SKUs · 14-day horizon'}</span></div><span className="report-date">{i === 0 ? 'Dec 16' : i === 1 ? 'Dec 15' : 'Dec 12'}</span><button className="text-button" onClick={() => notify(`${r} opened`)}>Open <ChevronRight size={15} /></button></div>)}</section></div> }

function UploadModal({ close }: { close: () => void }) { const [fileName, setFileName] = useState(''); return <div className="modal-backdrop" onClick={close}><div className="modal" onClick={(e) => e.stopPropagation()}><div className="modal-head"><div><p className="eyebrow">DATA FOUNDATION</p><h2>Add a dataset</h2></div><button className="icon-button" aria-label="Close upload dialog" onClick={close}><X size={18} /></button></div><div className="dropzone"><Upload size={28} /><strong>Drop a CSV or XLSX here</strong><span>{fileName || 'or choose a file from your computer'}</span><label className="button secondary" htmlFor="dataset-file">{fileName ? 'Choose another file' : 'Choose file'}</label><input id="dataset-file" className="hidden-file" type="file" accept=".csv,.xlsx,.xls" onChange={(event) => setFileName(event.target.files?.[0]?.name || '')} /></div><div className="connector-option" role="button" tabIndex={0}><Database size={17} /><div><strong>Connect PostgreSQL instead</strong><span>Use a read-only connection to keep your warehouse current.</span></div><ChevronRight size={16} /></div></div></div> }
function EvidenceDrawer({ close }: { close: () => void }) { return <div className="drawer-backdrop" onClick={close}><aside className="evidence-drawer" onClick={(e) => e.stopPropagation()}><div className="drawer-head"><div><p className="eyebrow">EVIDENCE ARTIFACT</p><h2>Calculation details</h2></div><button className="icon-button" aria-label="Close evidence drawer" onClick={close}><X size={18} /></button></div><div className="evidence-section"><span className="evidence-label">SQL QUERY</span><pre>SELECT region, category,<br/>SUM(revenue) AS revenue<br/>FROM sales<br/>WHERE order_date BETWEEN<br/>'2026-05-01' AND '2026-06-30'<br/>GROUP BY region, category;</pre></div><div className="evidence-section"><span className="evidence-label">RESULT</span><div className="result-row"><span>Electronics · West</span><strong>−$126,240</strong></div><div className="result-row"><span>Returning customers</span><strong>−$58,110</strong></div><div className="result-row"><span>Other movement</span><strong>−$75,650</strong></div></div><div className="evidence-note"><Sparkles size={15} /><span>This artifact was generated from Sales transactions v18. It can be reproduced from the investigation run.</span></div></aside></div> }
function SearchModal({ close }: { close: () => void }) { const [term, setTerm] = useState(''); const results = ['Revenue decline explained', 'Q3 revenue forecast', 'Sales transactions']; const matches = results.filter((result) => result.toLowerCase().includes(term.toLowerCase())); return <div className="modal-backdrop" onClick={close}><div className="modal search-modal" onClick={(e) => e.stopPropagation()}><div className="modal-head"><div><p className="eyebrow">WORKSPACE SEARCH</p><h2>Search SYNAPTRA</h2></div><button className="icon-button" aria-label="Close search" onClick={close}><X size={18} /></button></div><div className="search-field search-modal-input"><Search size={15} /><input autoFocus aria-label="Search workspace" value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search reports, datasets, and investigations" /></div><div className="search-results">{matches.length ? matches.map((match) => <button key={match} onClick={close}><Search size={14} />{match}<ChevronRight size={14} /></button>) : <p className="muted">No matching workspace items.</p>}</div></div></div> }
function ReportDetail({ onBack }: { onBack: () => void }) { return <div className="content report-detail"><div className="page-heading"><div><button className="back-button" onClick={onBack}>← Back to reports</button><p className="eyebrow">DECISION REPORT · REPRODUCIBLE</p><h1>Revenue decline explained</h1><p className="muted">Generated from Sales transactions v18 · 94% confidence · Dec 16</p></div><button className="button primary"><FileText size={16} /> Export report</button></div><section className="answer-card"><div className="answer-label"><Sparkles size={15} /> SYNAPTRA’S ANSWER <span className="confidence">Evidence linked</span></div><h2>Electronics sales in the West region and returning-customer softness explain 71% of the monthly revenue decline.</h2><p>This report preserves the question, data scope, SQL, calculations, model context, and recommended action for review.</p></section><div className="report-detail-grid"><section className="panel"><PanelHead title="Decision Passport" meta="6 artifacts" />{['Question and scope', 'Governed SQL query', 'Driver decomposition', 'Supporting business context', 'Recommendation and owner', 'Outcome feedback'].map((item, index) => <div className="passport-row" key={item}><span className="step-marker done">✓</span><div><strong>{item}</strong><small>{index === 5 ? 'Not recorded yet' : 'Verified and available'}</small></div></div>)}</section><section className="panel"><PanelHead title="Recommended action" meta="Awaiting owner" /><h3 className="report-action-title">Review West-region Electronics pricing and availability</h3><p className="muted">Expected to address up to $126K of the monthly decline.</p><button className="button primary full">Assign owner</button></section></div></div> }

const root = document.getElementById('root')
if (root) createRoot(root).render(<React.StrictMode><App /></React.StrictMode>)
function ForecastDetail({ onBack, notify }: { onBack: () => void, notify: (message: string) => void }) {
  const values = [62, 68, 71, 76, 82, 88]
  const periods = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return <div className="content forecast-detail"><div className="page-heading"><div><button className="back-button" onClick={onBack}>← Back to forecasts</button><p className="eyebrow">REVENUE FORECAST · MODEL V3.2</p><h1>Q3 revenue forecast</h1><p className="muted">Updated today · 82% confidence · Backtest error 8.4%</p></div><button className="button primary" onClick={() => notify('Forecast report saved to Reports')}><FileText size={16} /> Save forecast</button></div><div className="forecast-detail-grid"><section className="panel forecast-chart-panel"><PanelHead title="Projected revenue" meta="USD · 90-day horizon" /><div className="forecast-chart">{values.map((height, index) => <div className="forecast-bar" key={periods[index]} style={{ height: `${height}%` }}><span>${(height / 10 + 2.1).toFixed(1)}M</span></div>)}</div><div className="axis">{periods.map((period) => <span key={period}>{period}</span>)}</div><div className="forecast-band"><span className="band-swatch" /> Confidence band: $8.1M–$9.3M <span>Assumes current retention and inventory coverage.</span></div></section><section className="panel assumptions"><PanelHead title="Model assumptions" meta="3 active" /><div className="assumption"><strong>Retention</strong><span>72.6% baseline</span></div><div className="assumption"><strong>Inventory coverage</strong><span>14-day minimum</span></div><div className="assumption"><strong>Seasonality</strong><span>Learned from 24 months</span></div><button className="button secondary full" onClick={() => notify('Forecast assumptions opened')}>Review assumptions <ChevronRight size={15} /></button></section></div><section className="panel forecast-drivers"><PanelHead title="Forecast drivers" meta="Contribution to projected change" /><div className="forecast-driver"><span><i className="driver-dot blue" /> Returning-customer retention</span><strong className="positive">+$214K</strong></div><div className="forecast-driver"><span><i className="driver-dot amber" /> Q3 Electronics demand</span><strong className="positive">+$176K</strong></div><div className="forecast-driver"><span><i className="driver-dot red" /> West-region inventory risk</span><strong className="negative">−$84K</strong></div></section></div>
}
