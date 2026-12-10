import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist'

GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

export async function extractPdfText(file: File) {
  if (file.type !== 'application/pdf') {
    throw new Error('Choose a PDF file to upload.')
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('This PDF is larger than 20 MB. Choose a smaller file.')
  }

  const pdf = await getDocument({ data: await file.arrayBuffer() }).promise
  const pageText = await Promise.all(
    Array.from({ length: pdf.numPages }, async (_, index) => {
      const page = await pdf.getPage(index + 1)
      const content = await page.getTextContent()
      return content.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean)
        .join(' ')
    }),
  )

  const text = pageText.join('\n').trim()
  if (!text) {
    throw new Error('No selectable text was found in this PDF.')
  }
  return text.slice(0, 30_000)
}
