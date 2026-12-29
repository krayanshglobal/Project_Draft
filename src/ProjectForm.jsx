import { departments } from './report'
import ProjectMark from './ProjectMark'
import Workflow from './Workflow'
import './ProjectForm.css'

const start = new Date().getFullYear()
const years = Array.from({ length: 8 }, (_, i) => start + 1 - i)
  .flatMap(year => ['Final', 'Third', 'Second', 'First'].map(level =>
    level + ' Year (' + year + ' – ' + (year + 1) + ')'))

export default function ProjectForm({ draft, change, save, user, create }) {
  const step = draft.step
  if (step > 1) return <Workflow draft={draft} change={change} save={save} user={user} create={create} />
  function field(key, label, placeholder, options) {
    const props = {
      name: key, required: true, value: draft[key] ?? '',
      onChange: event => change({ ...draft, [key]: event.target.value }),
    }
    return <label>{label} <span>*</span>
      {options ? <select {...props}>
        <option value="">{placeholder}</option>
        {options.map(option => <option key={option}>{option}</option>)}
      </select> : <input {...props} placeholder={placeholder} pattern=".*\S.*" />}
    </label>
  }

  return <section className="project-page">
    <h1>Create Project</h1>
    <p>Start a new project report.</p>
    <ol aria-label="Report progress">
      {['Create', 'Details', 'Template', 'Review', 'Download'].map((name, i) =>
        <li key={name} aria-current={i + 1 === step ? 'step' : undefined}>
          <b>{i + 1}</b><span>{name}</span>
        </li>)}
    </ol>
    <form className="box project-form" onSubmit={event => {
      event.preventDefault()
      save(2)
    }}>

        <div className="project-intro">
          <ProjectMark />
          <div>
            <h2>Project Information</h2>
            <p>Enter the basic details to create your project report.</p>
            {field('title', 'Project Title', 'Smart Irrigation System')}
          </div>
        </div>
        {field('student', 'Student Name', 'Aarav Sharma')}
        {field('college', 'College', 'Greenfield Engineering College')}
        {field('department', 'Department', 'Select department', departments)}
        {field('year', 'Academic Year', 'Select academic year', years)}
      <div className="project-actions">
        <button type="button" onClick={() => save()}>Save draft</button>
        <button type="submit" className="solid">Continue to project details →</button>
      </div>
    </form>
  </section>
}


