let cleanUpPreviousPrint: (() => void) | null = null

function downloadPdf(url: string, fileName: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
}

/**
 * Prints a PDF from the current page through a hidden iframe, without opening a tab.
 * When Chrome runs with --kiosk-printing it goes straight to the default printer.
 * Falls back to downloading the file when the browser cannot print PDFs inline.
 */
export async function printPdf(pdf: Blob, fileName: string): Promise<'printed' | 'downloaded'> {
  // The previous iframe is only removed here: removing it earlier can cancel an ongoing print.
  cleanUpPreviousPrint?.()

  const url = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }))
  let iframe: HTMLIFrameElement | null = null
  cleanUpPreviousPrint = () => {
    iframe?.remove()
    URL.revokeObjectURL(url)
    cleanUpPreviousPrint = null
  }

  if (!navigator.pdfViewerEnabled) {
    downloadPdf(url, fileName)
    return 'downloaded'
  }

  try {
    const frame = document.createElement('iframe')
    iframe = frame
    frame.title = fileName
    frame.setAttribute('aria-hidden', 'true')
    frame.tabIndex = -1
    // Not display:none, because browsers skip rendering (and printing) such frames.
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none'

    await new Promise<void>((resolve, reject) => {
      frame.addEventListener('load', () => resolve(), { once: true })
      frame.addEventListener('error', () => reject(new Error('PDF failed to load')), { once: true })
      frame.src = url
      document.body.appendChild(frame)
    })

    if (!frame.contentWindow) throw new Error('PDF frame is not available')
    frame.contentWindow.focus()
    frame.contentWindow.print()
    return 'printed'
  } catch {
    downloadPdf(url, fileName)
    return 'downloaded'
  }
}
