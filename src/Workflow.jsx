import ProjectMark from './ProjectMark'
import { useRef, useState } from 'react'
import { set, get } from 'idb-keyval'
import { clean, projectStatus, fields, formats, stages, sections, plain, byline } from './report'
import { download } from './exportReport'
import './Workflow.css'

function Files({ files = [], update, single = false }) {
  const [message, notify] = useState('')
  async function add(list) {
    const next = []
    try {
      for (const file of Array.from(list)) {
        if (!/\.(pdf|docx|pptx|zip)$/i.test(file.name) || file.size > 50*1024*1024) {
          notify('Choose a PDF, DOCX, PPTX or ZIP up to 50 MB.')
          return
        }
        const id = crypto.randomUUID()
        await set(id,file)
        next.push({id, name:file.name, size:file.size})
        if (single) break
      }
      if (next.length) update(single ? next : [...files,...next])
      notify('')
    } catch { notify('File storage unavailable. Check browser storage space.') }
  }
  async function open(file) {
    const data = await get(file.id)
    if (!data) return notify('File unavailable in this browser.')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(data)
    link.download = file.name
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),10000)
  }
  return <div className="uploads">
    <label onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();add(e.dataTransfer.files)}}>
      <input type="file" multiple={!single} accept=".pdf,.docx,.pptx,.zip" onChange={e=>{add(e.target.files);e.target.value=''}} />
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M10 24H8a6 6 0 0 1-1-12 9 9 0 0 1 18-1 7 7 0 0 1 0 13h-3M16 28V13m-6 6 6-6 6 6"/>
      </svg>
      Drag and drop or click to browse
      <span>PDF, DOCX, PPTX, ZIP (max 50 MB each)</span>
    </label>
    {message && <p role="alert">{message}</p>}
    {files.map(f=><div key={f.id}><button type="button" onClick={()=>open(f)}>{f.name}</button>
      {(f.size/1048576).toFixed(2)} MB
      <button type="button" aria-label={'Remove '+f.name} onClick={()=>update(files.filter(item=>item.id!==f.id))}>×</button></div>)}
  </div>
}

function Details({ d, patch }) {
  function field([key, title, limit], i) {
    return <label className="detail-block" key={key}>
      <span><i aria-hidden="true">{['◎','⚑','◇','▣','▥'][i]}</i>{title}
        {key==='results' ? ' (optional)' : <b> *</b>}</span>
      <textarea required={key!=='results'} maxLength={limit} value={d[key]} rows={key==='methodology'?5:3}
        onChange={e=>{
          const edits = {...d.edits}
          delete edits[key==='problem'?'Introduction':title.replace('Actual results','Results')]
          if (key==='problem'||key==='objectives') delete edits.Abstract
          patch({[key]:e.target.value,edits})
        }} />
      <output>{d[key].length} / {limit}</output>
    </label>
  }
  return <div className="detail-grid">
    <div>{fields.map(field).slice(0,3)}</div>
    <div>{fields.map(field).slice(3)}
      <div className="detail-block"><span>Upload project files</span>
        <Files files={d.files} update={files=>patch({files})} />
      </div>
    </div>
  </div>
}

function Paper({ d, parts }) {
  return <article className="paper">
    <h2>{d.title}</h2><div className="report-format">{d.template} · {d.format}</div>
    <p>{byline(d)}</p>
    {parts.map(s=><section key={s.name}><h3>{s.name}</h3><div dangerouslySetInnerHTML={{__html:s.html}} /></section>)}
  </article>
}

function Templates({ d, patch, parts, preview, next }) {
  return <>
    <h2>Choose Template for {d.title}</h2>
    <p>Select a template structure for your project report.</p>
    <div className="template-grid">
      <div>
        {formats.map((name,i)=><label className="format-option" key={name}>
          <input type="radio" name="format" checked={d.format===name} onChange={()=>patch({format:name})}/>
          <span><strong>{name}</strong>{['A standard, well-structured format for most projects.','An academic report with an abstract and acknowledgements.','Attach your guidelines and specify extra sections.'][i]}</span>
        </label>)}
        {d.format===formats[2] && <>
          <Files single files={d.guidelines} update={guidelines=>patch({guidelines})}/>
          <label>Additional section titles, one per line<textarea rows="3" value={d.extra||''} onChange={e=>patch({extra:e.target.value})}/></label>
          <p>Guidelines are stored for reference. Enter their requirements manually.</p>
        </>}
      </div>
      <div className="box">
        <div className="flow-row"><h2>Template Preview</h2><button type="button" onClick={preview}>Preview Full</button></div>
        <div className="template-sample">
          <div className="mini-paper"><strong>{d.template}</strong>{d.title}<hr/>Contents
            <ol>{parts.map(s=><li key={s.name}>{s.name}</li>)}</ol>
          </div>
          <div><h3>Template Details</h3><p>Format: {d.format}</p><p>Sections: {parts.length}</p><p>Length: Flexible</p>
            <button type="button" className="solid" onClick={next}>✓ Select Template</button>
          </div>
        </div>
      </div>
    </div>
  </>
}

function Editor({ part, update }) {
  const ref = useRef(null)
  const [initial] = useState(part.html)
  const tools = [['bold','B'],['italic','I'],['underline','U'],['insertUnorderedList','• List'],['insertOrderedList','1. List'],['removeFormat','Clear format']]
  return <>
    <div className="edit-tools">{tools.map(([cmd,label])=><button key={cmd} type="button" title={cmd}
      onMouseDown={e=>e.preventDefault()} onClick={()=>{
        ref.current.focus()
        document.execCommand(cmd)
        update(clean(ref.current.innerHTML))
      }}>{label}</button>)}</div>
    <div className="writing" contentEditable role="textbox" aria-label={part.name} aria-multiline="true" ref={ref}
      onPaste={e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))}}
      onDrop={e=>e.preventDefault()} onInput={e=>update(clean(e.currentTarget.innerHTML))}
      dangerouslySetInnerHTML={{__html:initial}} />
  </>
}

function Review({ d, patch, parts }) {
  const [name, select] = useState('Results')
  const part = parts.find(s=>s.name===name)
  return <div className="review-grid">
    <div className="box"><h2>Report Sections</h2>
      {parts.map(s=><button type="button" key={s.name} aria-pressed={s===part} onClick={()=>select(s.name)}>
        {s.name}<span>{plain(s.html)?'✓':'Input'}</span></button>)}
    </div>
    <div className="box">
      <div className="flow-row"><h2>{name}</h2><span>{d.unsaved?'Unsaved changes':'Saved '+new Date(d.savedAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</span></div>
      <Editor key={name} part={part} update={html=>patch({edits:{...d.edits,[name]:html},unsaved:true})}/>
    </div>
    <div className="box guidance"><h2>✧ Guidance</h2>
      <strong>Review your {name} section</strong>
      <p>✓ Check the content against your project notes.</p>
      <p>✓ Replace example data with verified measurements.</p>
      <p>✓ Cite the sources you used.</p>
      <p>Save your draft before leaving this screen.</p>
    </div>
  </div>
}

function Final({ d, parts, preview }) {
  const [zoom, setZoom] = useState(100)
  const result = plain(parts.find(s=>s.name==='Results').html)
  const checks = [
    ['Student Details',d.student && d.college && d.department && d.year,'Check the name, college, department and year.'],
    ['Actual Results',result && !result.includes('Illustrative data'),'Confirm your measurements before submission.'],
    ['References',plain(parts.find(s=>s.name==='References').html),'Check the citations against your sources.'],
    ['Formatting',parts.every(s=>plain(s.html)),'Review every section in the document preview.'],
  ]
  return <div className="final-grid">
    <div className="box"><div className="flow-row"><h2>Document Preview</h2><button type="button" onClick={preview}>Full preview ↗</button></div>
      <div className="preview-tools">
        <span>{d.title}.docx</span>
        <button type="button" disabled={zoom<=60} aria-label="Zoom out" onClick={()=>setZoom(zoom-10)}>−</button>
        {zoom}%
        <button type="button" disabled={zoom>=180} aria-label="Zoom in" onClick={()=>setZoom(zoom+10)}>+</button>
      </div>
      <div className="paper-scroll"><div style={{zoom:zoom/100}}><Paper d={d} parts={parts}/></div></div>
    </div>
    <div className="box"><h2>Project Checklist</h2><p>Verify your report before downloading.</p>
      {checks.map(([label,ok,hint])=><div className="check-row" key={label}>
        <span><strong>{label}</strong>{hint}</span><small>{ok?'Included':'Review'}</small>
      </div>)}
    </div>
  </div>
}

export default function Workflow({ draft:d, change, save, user, create }) {
  const modal = useRef(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const step = d.step
  const parts = sections(d)
  const patch = values=>change(previous=>({...previous,...values,unsaved:true}))
  const preview = ()=>modal.current.showModal()
  function next(){
    if (step===3 && d.format===formats[2] && !d.guidelines?.length) return setError('Upload your guidelines or choose another format.')
    save(step+1)
  }
  async function exportFile(type) {
    setBusy(type)
    setError('')
    try { await download(d,type) }
    catch (err) { console.error(err); setError('Download failed. Please retry.') }
    finally { setBusy('') }
  }
  const welcome = 'Welcome back, '+user.name
  return <section className="flow">
    <div className="flow-row">
      <div><h1>{['Project Details',welcome,'Review and Edit Report',welcome][step-2]}</h1>
        <p>{['Add details for your project.','Continue your project report.',d.title,'Preview and download your project report.'][step-2]}</p>
      </div>
      {[3,5].includes(step) && <button className="solid" onClick={()=>create()}>＋ Create Project</button>}
    </div>
    <div className="box stage">
      <div className="stage-project"><ProjectMark /><div><h2>{d.title}</h2><small>{projectStatus(d)}</small></div></div>
      <div>Step {step} of 5: {stages[step-1]}
        <div className="meter"><progress value={step} max="5" aria-label="Progress" />{step*20}%</div>
      </div>
    </div>
    <form onSubmit={e=>{e.preventDefault();if(step<5) next()}}>
      {step===2 && <Details d={d} patch={patch}/>}
      {step===3 && <Templates {...{d,patch,parts,preview,next}}/>}
      {step===4 && <Review {...{d,patch,parts}}/>}
      {step===5 && <Final {...{d,parts,preview}}/>}
      {error && <p role="alert">{error}</p>}
      <div className="flow-actions">
        <button type="button" onClick={()=>save(step-1)}>← {step===5?'Back to edit':'Back'}</button>
        {step<5 && <button type="button" onClick={()=>save()}>Save draft</button>}
        {step===4 && <button type="button" onClick={preview}>Preview</button>}
        {step<5 ? <button className="solid" type="submit">{['Continue to template →','Continue to Review →','Download →'][step-2]}</button>
          : ['docx','pdf'].map(type=><button type="button" key={type} className="solid" disabled={!!busy} onClick={()=>exportFile(type)}>
            {busy===type?'Preparing…':'Download '+type.toUpperCase()}</button>)}
      </div>
    </form>
    {step===5 && <p className="notice">ⓘ Review all example text, data and references before submission.</p>}
    <dialog ref={modal} aria-label="Full report preview">
      <button className="close" aria-label="Close preview" onClick={()=>modal.current.close()}>×</button>
      <Paper d={d} parts={parts}/>
    </dialog>
  </section>
}


