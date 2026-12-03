import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from 'pdf-lib'

// Shkrues i thjeshtë teksti për PDF (A4) — pa fonte të jashtme, pa fs (punon në Vercel/serverless).
// Fontet standarde mbulojnë WinAnsi: ë, ç, € janë ok; karaktere të tjera zëvendësohen me "?".
const A4: [number, number] = [595.28, 841.89]
export const MARGIN = 50

export function sanitize(input: string): string {
  return String(input ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\u00A1-\u00FF\u20AC]/g, '?')
}

export class PdfWriter {
  doc!: PDFDocument
  page!: PDFPage
  regular!: PDFFont
  bold!: PDFFont
  y = 0
  width = A4[0]
  height = A4[1]

  static async create(title: string): Promise<PdfWriter> {
    const w = new PdfWriter()
    w.doc = await PDFDocument.create()
    w.doc.setTitle(sanitize(title))
    w.regular = await w.doc.embedFont(StandardFonts.Helvetica)
    w.bold = await w.doc.embedFont(StandardFonts.HelveticaBold)
    w.addPage()
    return w
  }

  addPage() {
    this.page = this.doc.addPage(A4)
    this.y = this.height - MARGIN
  }

  ensure(space: number) {
    if (this.y - space < MARGIN) this.addPage()
  }

  get contentWidth() {
    return this.width - MARGIN * 2
  }

  textWidth(text: string, size: number, bold = false) {
    return (bold ? this.bold : this.regular).widthOfTextAtSize(sanitize(text), size)
  }

  // Thyen tekstin në rreshta sipas gjerësisë.
  wrap(text: string, size: number, maxWidth: number, bold = false): string[] {
    const font = bold ? this.bold : this.regular
    const out: string[] = []
    for (const para of sanitize(text).split('\n')) {
      const words = para.split(/\s+/).filter(Boolean)
      if (words.length === 0) { out.push(''); continue }
      let line = ''
      for (const word of words) {
        const test = line ? `${line} ${word}` : word
        if (font.widthOfTextAtSize(test, size) <= maxWidth) line = test
        else {
          if (line) out.push(line)
          // fjalë më e gjatë se rreshti: e presim
          let rest = word
          while (font.widthOfTextAtSize(rest, size) > maxWidth) {
            let cut = rest.length
            while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > maxWidth) cut--
            out.push(rest.slice(0, cut))
            rest = rest.slice(cut)
          }
          line = rest
        }
      }
      if (line) out.push(line)
    }
    return out
  }

  // Shkruan një paragraf; kthen numrin e rreshtave.
  paragraph(text: string, opts: { size?: number; bold?: boolean; x?: number; maxWidth?: number; gap?: number; color?: [number, number, number] } = {}) {
    const size = opts.size ?? 10
    const x = opts.x ?? MARGIN
    const maxWidth = opts.maxWidth ?? this.width - MARGIN - x
    const lineH = size * 1.35
    const lines = this.wrap(text, size, maxWidth, opts.bold)
    for (const line of lines) {
      this.ensure(lineH)
      this.y -= lineH
      if (line) this.page.drawText(line, { x, y: this.y, size, font: opts.bold ? this.bold : this.regular, color: rgb(...(opts.color ?? [0.1, 0.1, 0.1])) })
    }
    this.y -= opts.gap ?? 0
    return lines.length
  }

  // Tekst në koordinata të caktuara (pa lëvizur kursorin) — për kolona.
  textAt(text: string, x: number, y: number, opts: { size?: number; bold?: boolean; color?: [number, number, number]; alignRight?: boolean } = {}) {
    const size = opts.size ?? 10
    const t = sanitize(text)
    const font = opts.bold ? this.bold : this.regular
    const px = opts.alignRight ? x - font.widthOfTextAtSize(t, size) : x
    this.page.drawText(t, { x: px, y, size, font, color: rgb(...(opts.color ?? [0.1, 0.1, 0.1])) })
  }

  rule(gap = 8, color: [number, number, number] = [0.85, 0.85, 0.85]) {
    this.ensure(gap * 2)
    this.y -= gap
    this.page.drawLine({ start: { x: MARGIN, y: this.y }, end: { x: this.width - MARGIN, y: this.y }, thickness: 0.7, color: rgb(...color) })
    this.y -= gap
  }

  space(n: number) { this.y -= n }

  async bytes(): Promise<Uint8Array> {
    return this.doc.save()
  }
}
