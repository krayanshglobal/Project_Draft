import { byline, sections } from './report'

// Both downloads use the same paragraphs, text styles and tables.
function blocks(d) {
  const items = []
  let runs = []
  function flush() {
    if (runs.length) items.push({ runs })
    runs = []
  }
  function visit(node, style = {}) {
    const tag = node.nodeName
    if (tag === '#text') {
      runs.push({ text: node.textContent, ...style })
      return
    }
    if (tag === 'TABLE') {
      flush()
      const rows = Array.from(node.rows, row => Array.from(row.cells, cell => cell.textContent))
      if (rows.length && rows[0].length) items.push({ rows })
      return
    }
    const block = ['DIV','P','LI','H3','BR','UL','OL'].includes(tag)
    if (block) flush()
    if (tag === 'LI') runs.push({text: node.parentNode.nodeName === 'OL' ?
      (Array.from(node.parentNode.children).indexOf(node)+1) + '. ' : '• '})
    const next = { bold: style.bold || ['B','STRONG','H3'].includes(tag),
      italics: style.italics || ['I','EM'].includes(tag), underline: style.underline || tag === 'U' }
    node.childNodes.forEach(child => visit(child,next))
    if (block) flush()
  }
  for (const section of sections(d)) {
    items.push({ heading: section.name })
    const div = document.createElement('div')
    div.innerHTML = section.html
    visit(div)
  }
  return items
}

async function pdf(d) {
  const [{default: pdfMake},{default: fonts}] = await Promise.all([
    import('pdfmake/build/pdfmake.min.js'),import('pdfmake/build/vfs_fonts.js'),
  ])
  pdfMake.addVirtualFileSystem(fonts)
  const content = [
    {text:d.title, fontSize:23, bold:true, color:'#182461', alignment:'center'},
    {text:d.template + '  |  ' + d.format, alignment:'center', margin:[0,6,0,10]},
    {text:byline(d), fontSize:10, color:'#006858', alignment:'center'},
    ...blocks(d).map(({heading, rows, runs}) => {
      if (heading) return {text:heading, bold:true, fontSize:15, color:'#182461', margin:[0,14,0,5]}
      if (rows) return {table:{body:rows, widths:rows[0].map(() => '*')},layout:'lightHorizontalLines'}
      return { text:runs.map(r => ({...r,decoration:r.underline ? 'underline' : undefined})),margin:[0,2,0,3] }
    }),
  ]
  return pdfMake.createPdf({content, defaultStyle:{fontSize:11,lineHeight:1.2},pageMargins:48}).getBlob()
}
async function word(d) {
  const {Document,Paragraph,TextRun,Table,TableCell,TableRow,Packer,WidthType} = await import('docx')
  const para = (text,size) => new Paragraph({alignment:'center',spacing:{after:120},
    children:[new TextRun({text,size,bold:size>24,color:'182461'})]})
  const children = [para(d.title,42),para(d.template+' | '+d.format,24),para(byline(d),20)]
  for (const {heading, rows, runs} of blocks(d)) {
    if (rows) children.push(new Table({width:{size:100,type:WidthType.PERCENTAGE},
      rows:rows.map(row=>new TableRow({children:row.map(text=>new TableCell({children:[new Paragraph(text)]}))}))}))
    else children.push(new Paragraph({spacing:{before:heading?240:0,after:100},
      children:heading ? [new TextRun({text:heading,bold:true,color:'182461',size:30})] :
        runs.map(r=>new TextRun({...r, size:22, underline:r.underline ? {} : undefined}))}))
  }
  return Packer.toBlob(new Document({sections:[{children}]}))
}
export async function download(d, ext) {
  const blob = await (ext === 'pdf' ? pdf(d) : word(d))
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = d.title + '.' + ext
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}

