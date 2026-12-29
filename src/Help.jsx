import { useState } from 'react'
import ProjectMark from './ProjectMark'
import './Help.css'

const articles = [
  {
    title: 'Getting Started', summary: 'Learn the basics and set up your project.',
    icon: 'M9 15 4 14l-2-3 6-2Q13 2 22 2q0 9-7 14l-2 6-3-2-1-5ZM8 9l7 7M5 16l-3 6 6-3M17 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
    body: 'Select Create Project and replace the example student and college details with your own. Continue to Project Details to describe your objectives, tools and results. Choose Save draft to resume later from My Projects in this browser.',
  },
  {
    title: 'Templates', summary: 'Use and customize project templates.',
    icon: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    body: 'At step 3, choose General project report or College format and open Preview Full. For a custom structure, choose Upload guidelines, attach your file and enter additional section titles manually. Continue to Review to edit each section.',
  },
  {
    title: 'Downloads', summary: 'Get files and project resources.',
    icon: 'M12 2v13m-6-6 6 6 6-6M3 15v6h18v-6',
    body: 'Open your report from My Projects. In Review, select Download to reach the final preview. Check your results and references, then choose Download DOCX for an editable document or Download PDF for a formatted copy.',
  },
  {
    title: 'Payment', summary: 'Learn about plans and billing.',
    icon: 'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM2 9h20M6 15h4',
    body: 'This demo has no paid plans, subscriptions or billing. You can create, edit and download reports without entering payment information.',
  },
]

function SymbolIcon({ path }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
}

export default function Help({ projects, active, create, user }) {
  const key = 'support:' + user.email
  const [selected, setSelected] = useState(active)
  const [query, setQuery] = useState('')
  const [article, setArticle] = useState(null)
  const [requests, setRequests] = useState(() => JSON.parse(localStorage.getItem(key)) || [])
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState('')
  const matches = articles.filter(item =>
    [item.title, item.summary, item.body].join(' ').toLowerCase().includes(query.trim().toLowerCase()))

  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const subject = form.elements.subject.value.trim()
    const message = form.elements.message.value.trim()
    setReceipt('')
    if (!subject || !message) return setError('Enter a subject and a message.')
    const id = requests.length + 1
    const project = projects[selected]?.title || 'General support'
    const next = [{ id, subject, message, project, date: new Date().toLocaleString() }, ...requests]
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setRequests(next)
      setError('')
      setReceipt('Request #' + id + ' saved in this browser.')
      form.reset()
    } catch {
      setError('Unable to save. Check browser storage and try again.')
    }
  }

  return <section className="help-page">
    <div className="welcome">
      <div><h1>Help and Support</h1><p>Find answers, get guidance, or send a support request.</p></div>
      <button className="solid" onClick={()=>create()}>＋ Create Project</button>
    </div>
    <label className="help-project">
      <ProjectMark /> Project:
      <select value={selected} onChange={e=>setSelected(Number(e.target.value))}>
        {projects.map((project,i)=><option key={i} value={i}>{project.title || 'Untitled project'}</option>)}
        {!projects.length && <option value="0">General support</option>}
      </select>
    </label>
    <div className="help-search">
      <SymbolIcon path="M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6" />
      <input type="search" aria-label="Search help articles" placeholder="Search help articles..." value={query}
        onChange={e=>{setQuery(e.target.value);setArticle(null)}} />
    </div>
    <h2>Browse Help Articles</h2>
    <div className="help-topics">
      {matches.map(item=><button className="box" key={item.title} aria-expanded={article===item}
        onClick={()=>setArticle(article===item?null:item)}>
        <SymbolIcon path={item.icon}/>
        <span><strong>{item.title}</strong>{item.summary}</span>
        <span aria-hidden="true">{article===item?'↑':'→'}</span>
      </button>)}
    </div>
    {!matches.length && <p role="status">No articles found. Try another search or describe your issue below.</p>}
    {article && <article><h3>{article.title}</h3><p>{article.body}</p></article>}
    <section className="box support-panel">
      <h2><SymbolIcon path="M2 4h20v16H2zM2 5l10 8L22 5"/>Send a Support Request</h2>
      <form onSubmit={submit}>
        <label>Subject<input name="subject" required maxLength={150} placeholder="Enter a short subject..." /></label>
        <label>Message<textarea name="message" required rows="3" maxLength={3000} placeholder="Describe your question or issue..." /></label>
        <div>
          <button className="solid"><SymbolIcon path="M2 9 22 2l-7 20-4-9zM11 13 22 2"/>Send request</button>
          <span>Demo mode saves requests in this browser only. No message is sent to a support team.</span>
        </div>
        {receipt && <p role="status">{receipt}</p>}
        {error && <p role="alert">{error}</p>}
      </form>
    </section>
    {requests.length>0 && <details><summary>Saved requests ({requests.length})</summary>
      {requests.map(r=><article key={r.id}><strong>#{r.id} · {r.subject}</strong>
        <span>{r.project} · {r.date}</span><p>{r.message}</p></article>)}
    </details>}
  </section>
}

