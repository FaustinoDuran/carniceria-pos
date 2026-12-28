import puppeteer, { Browser, LaunchOptions, PDFOptions } from 'puppeteer'

const PROTOCOL_TIMEOUT_MS = 30_000

// Launching Chromium is the slowest part of generating a PDF, so one instance is shared.
let sharedBrowser: Promise<Browser> | undefined

function buildLaunchOptions(): LaunchOptions {
    const options: LaunchOptions = {
        // With a pipe, Chromium exits by itself when the Node process ends.
        pipe: true,
        protocolTimeout: PROTOCOL_TIMEOUT_MS,
        // Puppeteer's handlers would stay registered and stop SIGTERM from ending the server.
        handleSIGINT: false,
        handleSIGTERM: false,
        handleSIGHUP: false,
    }

    if (process.env.PUPPETEER_EXECUTABLE_PATH) {
        options.executablePath = process.env.PUPPETEER_EXECUTABLE_PATH
    }

    if (process.env.PUPPETEER_NO_SANDBOX === 'true') {
        options.args = ['--no-sandbox', '--disable-setuid-sandbox']
    }

    return options
}

function getBrowser(): Promise<Browser> {
    if (sharedBrowser) {
        return sharedBrowser
    }

    const launching: Promise<Browser> = puppeteer.launch(buildLaunchOptions())
    const forget = () => {
        if (sharedBrowser === launching) {
            sharedBrowser = undefined
        }
    }

    sharedBrowser = launching
    launching.then((browser) => browser.once('disconnected', forget), forget)

    return launching
}

async function renderWith(browser: Browser, html: string, options: PDFOptions): Promise<Buffer> {
    const page = await browser.newPage()

    try {
        await page.setContent(html, { waitUntil: 'load' })
        return Buffer.from(await page.pdf(options))
    } finally {
        // Not awaited: the PDF is ready, and closing can fail if the browser is gone.
        page.close().catch(() => undefined)
    }
}

export async function renderPdf(html: string, options: PDFOptions, canRetry = true): Promise<Buffer> {
    const browserPromise = getBrowser()
    const browser = await browserPromise

    try {
        return await renderWith(browser, html, options)
    } catch (error) {
        const crashed = !browser.connected

        // A browser that failed may be hung, so the next render starts with a new one.
        if (sharedBrowser === browserPromise) {
            sharedBrowser = undefined
        }
        browser.process()?.kill('SIGKILL')

        if (crashed && canRetry) {
            return renderPdf(html, options, false)
        }

        throw error
    }
}

export async function warmUpPdfBrowser(): Promise<void> {
    await getBrowser()
}
