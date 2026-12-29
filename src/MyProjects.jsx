import { useEffect, useRef, useState } from 'react'
import ProjectMark from './ProjectMark'
import { projectStatus } from './report'
import './MyProjects.css'

function updated(p) {
  if (!p.savedAt) return p.updated || 'Today'
  const date = new Date(p.savedAt)
  return date.toDateString() === new Date().toDateString() ? 'Today' :
    date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function MyProjects({ projects, create, edit, manage }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('All')
  const [menu, setMenu] = useState(null)
  const [action, setAction] = useState(null)
  const dialog = useRef(null)
  const rows = projects.map((p,index) => ({index, title:p.title || 'Untitled project',
    status:projectStatus(p), date:updated(p)})).filter(row =>
    row.title.toLowerCase().includes(query.trim().toLowerCase()) &&
    (status === 'All' || row.status === status))

  useEffect(() => {
    function dismiss(event) {
      if (!event.target.closest('.row-menu')) setMenu(null)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [])

  function ask(row, type) {
    setMenu(null)
    setAction({...row, type})
    dialog.current.showModal()
  }

  function submit(event) {
    event.preventDefault()
    const title = event.currentTarget.elements.projectName?.value.trim()
    if (manage(action.index, title)) {
      dialog.current.close()
      setQuery('')
    }
  }

  return <section className="library">
    <div className="welcome">
      <div><h1>My Projects</h1><p>Manage your project reports.</p></div>
      <button className="solid" onClick={()=>create()}>＋ Create Project</button>
    </div>
    <div className="filters">
      <div className="search-projects">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7.5"/><path d="m16 16 6 6"/></svg>
        <input type="search" aria-label="Search projects" placeholder="Search projects..." value={query} onChange={e=>setQuery(e.target.value)}/>
      </div>
      <label>Status:
        <select value={status} onChange={e=>setStatus(e.target.value)}>
          <option>All</option><option>Draft</option><option>Ready</option>
        </select>
      </label>
    </div>
    <table aria-label="My projects">
      <thead><tr><th>Project Title</th><th>Status</th><th>Last Updated</th><th>Actions</th></tr></thead>
      <tbody>{rows.map(row=><tr key={row.index}>
        <td><strong><ProjectMark />{row.title}</strong></td>
        <td><small className={row.status==='Ready'?'ready':''}>{row.status}</small></td>
        <td>{row.date}</td>
        <td><div className="row-actions">
          <button onClick={()=>edit(row.index)}>Open <span aria-hidden="true">→</span></button>
          <div className="row-menu" onKeyDown={e=>{
            if(e.key==='Escape') { setMenu(null); e.currentTarget.firstChild.focus() }
          }} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) setMenu(null)}}>
            <button aria-label={'Actions for '+row.title} aria-expanded={menu===row.index}
              onClick={()=>setMenu(menu===row.index?null:row.index)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h.01M12 12h.01M19 12h.01" style={{strokeWidth:4}} />
              </svg>
            </button>
            {menu===row.index && <div className="row-options">
              <button onClick={()=>ask(row,'Rename')}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4"/></svg>Rename
              </button>
              <button onClick={()=>ask(row,'Delete')}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h20M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg>Delete
              </button>
            </div>}
          </div>
        </div></td>
      </tr>)}</tbody>
    </table>
    {!rows.length && <p role="status">{projects.length?'No projects match your search and status.':'No projects yet. Create a project to get started.'}</p>}
    <dialog ref={dialog} aria-labelledby="manage-title" onClose={()=>setAction(null)}>
      {action && <form onSubmit={submit}>
        <h2 id="manage-title">{action.type} project</h2>
        {action.type==='Rename' ?
          <label>Project title<input name="projectName" required pattern=".*\S.*" defaultValue={action.title}/></label> :
          <p>Delete “{action.title}” from this browser? This cannot be undone.</p>}
        <div className="row-actions">
          <button type="button" onClick={()=>dialog.current.close()}>Cancel</button>
          <button className={'solid '+action.type} type="submit">{action.type}</button>
        </div>
      </form>}
    </dialog>
  </section>
}


