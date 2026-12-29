import DOMPurify from 'dompurify'

export const defaults = {
  title: 'Smart Irrigation System', student: 'Aarav Sharma', college: 'Greenfield Engineering College',
  department: 'Computer Science and Engineering', year: 'Final Year (2024 – 2025)',
  problem: 'Irregular manual watering wastes water and can leave plants with too little moisture.',
  objectives: '• Automate watering based on soil moisture.\n• Reduce unnecessary water use.\n• Maintain consistent growing conditions.',
  methodology: '1. Calibrate the sensor in dry and moist soil.\n2. Connect the sensor and pump controller.\n3. Test the moisture thresholds.\n4. Compare daily water use with manual watering.',
  tools: 'Arduino Uno, soil moisture sensor, water pump, relay module, C++ and Arduino IDE.',
  results: 'Illustrative data only — replace with your own measurements.\nDaily water use: 18.5 L manual vs 11.2 L automated.\nAverage soil moisture: 28.3% vs 35.7%.',
  format: 'General project report', template: 'Project Report', step: 1,
}
export const stages = ['Project information','Add project details','Choose template','Review and edit report','Preview and download']
export const formats = ['General project report','College format','Upload guidelines']
export const fields = [
  ['problem','Problem statement',300], ['objectives','Objectives',300], ['methodology','Methodology',400],
  ['tools','Tools and technologies',300], ['results','Actual results',300],
]
export function clean(html) {
  return DOMPurify.sanitize(html, { ALLOWED_TAGS: ['p','br','div','b','strong','em','i','u','ul','ol','li','h3','table','tbody','tr','td','th'], ALLOWED_ATTR: [] })
}
function paragraphs(text) {
  return text.split('\n').map(line => {
    const p = document.createElement('p')
    p.textContent = line
    return p.outerHTML
  }).join('')
}
export function sections(d) {
  const values = {
    Introduction: d.problem, Objectives: d.objectives, Methodology: d.methodology,
    'Tools and technologies': d.tools, Results: d.results,
    Conclusion: 'The prototype links soil moisture readings to pump operation. Further trials should compare water use across different soil types and weather conditions.',
    References: 'Arduino. UNO R3 hardware documentation. https://docs.arduino.cc/hardware/uno-rev3/\nArduino. analogRead() language reference. https://docs.arduino.cc/language-reference/en/functions/analog-io/analogRead/',
  }
  const college = d.format === formats[1]
  const names = Object.keys(values)
  if (college) {
    values.Abstract = d.problem + ' ' + d.objectives.replaceAll('• ', '')
    names.unshift('Abstract')
    values.Acknowledgements = 'I thank my department and project supervisor for their guidance.'
    names.splice(1,0,'Acknowledgements')
  }
  if (d.format === formats[2] && d.extra) {
    for (const name of d.extra.split('\n').map(s => s.trim()).filter(Boolean)) {
      if (!(name in values)) { names.push(name); values[name] = '' }
    }
  }
  return names.map(name => {
    let html = paragraphs(values[name])
    if (name === 'Results' && d.results === defaults.results) {
      html = paragraphs(d.results.split('\n')[0]) + '<h3>Results summary</h3><table><tbody><tr><th>Metric</th><th>Manual</th><th>Automated</th></tr><tr><td>Water use (L/day)</td><td>18.5</td><td>11.2</td></tr><tr><td>Soil moisture</td><td>28.3%</td><td>35.7%</td></tr></tbody></table><p>In this example, automated watering uses 39.5% less water.</p>'
    }
    return {name, html: clean(d.edits?.[name] ?? html)}
  })
}
export function plain(html) {
  const el = document.createElement('div')
  el.innerHTML = clean(html)
  return el.textContent.trim()
}
export function byline(d) {
  return [d.student, d.college, d.department, d.year].filter(Boolean).join(' · ')
}


export function projectStatus(project) {
  return project.step === 5 ? 'Ready' : 'Draft'
}
export const departments = [
  'Computer Science and Engineering', 'Information Technology',
  'Electronics and Communication Engineering', 'Electrical and Electronics Engineering',
  'Civil Engineering', 'Mechanical Engineering', 'Artificial Intelligence and Data Science',
  'Business Administration', 'Other',
]

