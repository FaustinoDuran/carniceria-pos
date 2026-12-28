import puppeteer from 'puppeteer'
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest'

vi.mock('puppeteer', () => ({
    default: {
        launch: vi.fn(),
    },
}))

const pdfBytes = new Uint8Array([37, 80, 68, 70])
const pdfOptions = { format: 'A4' as const }

function createBrowser() {
    let onDisconnected: () => void = () => undefined
    const page = {
        setContent: vi.fn().mockResolvedValue(undefined),
        pdf: vi.fn().mockResolvedValue(pdfBytes),
        close: vi.fn().mockResolvedValue(undefined),
    }
    const kill = vi.fn()
    const browser = {
        connected: true,
        newPage: vi.fn().mockResolvedValue(page),
        once: vi.fn((_event: string, listener: () => void) => { onDisconnected = listener }),
        process: () => ({ kill }),
    }
    const crash = () => {
        browser.connected = false
        onDisconnected()
    }

    return { browser, page, kill, crash }
}

describe('pdf-renderer', () => {
    const launch = puppeteer.launch as Mock
    let renderer: typeof import('../../shared/pdf-renderer')

    beforeEach(async () => {
        vi.resetModules()
        vi.unstubAllEnvs()
        launch.mockReset()
        renderer = await import('../../shared/pdf-renderer')
    })

    it('renders the HTML and closes only the page', async () => {
        const { browser, page, kill } = createBrowser()
        launch.mockResolvedValue(browser)

        const result = await renderer.renderPdf('<p>Hola</p>', pdfOptions)

        expect(result).toEqual(Buffer.from(pdfBytes))
        expect(page.setContent).toHaveBeenCalledWith('<p>Hola</p>', { waitUntil: 'load' })
        expect(page.pdf).toHaveBeenCalledWith(pdfOptions)
        expect(page.close).toHaveBeenCalledTimes(1)
        expect(kill).not.toHaveBeenCalled()
    })

    it('launches a single browser for concurrent and later renders', async () => {
        const { browser } = createBrowser()
        launch.mockResolvedValue(browser)

        await Promise.all([renderer.renderPdf('a', pdfOptions), renderer.renderPdf('b', pdfOptions)])
        await renderer.renderPdf('c', pdfOptions)

        expect(launch).toHaveBeenCalledTimes(1)
        expect(browser.newPage).toHaveBeenCalledTimes(3)
    })

    it('launches a new browser after the previous one disconnects', async () => {
        const first = createBrowser()
        const second = createBrowser()
        launch.mockResolvedValueOnce(first.browser).mockResolvedValueOnce(second.browser)

        await renderer.renderPdf('a', pdfOptions)
        first.crash()
        await renderer.renderPdf('b', pdfOptions)

        expect(second.page.setContent).toHaveBeenCalledWith('b', { waitUntil: 'load' })
    })

    it('retries once when the browser crashes during a render', async () => {
        const first = createBrowser()
        const second = createBrowser()
        launch.mockResolvedValueOnce(first.browser).mockResolvedValueOnce(second.browser)
        first.page.pdf.mockImplementation(async () => {
            first.crash()
            throw new Error('Target closed')
        })

        await expect(renderer.renderPdf('a', pdfOptions)).resolves.toEqual(Buffer.from(pdfBytes))
        expect(launch).toHaveBeenCalledTimes(2)
    })

    it('discards a browser that fails without crashing and reports the error', async () => {
        const first = createBrowser()
        const second = createBrowser()
        launch.mockResolvedValueOnce(first.browser).mockResolvedValueOnce(second.browser)
        first.page.pdf.mockRejectedValue(new Error('Timed out'))

        await expect(renderer.renderPdf('a', pdfOptions)).rejects.toThrow('Timed out')
        expect(first.kill).toHaveBeenCalledWith('SIGKILL')
        await expect(renderer.renderPdf('b', pdfOptions)).resolves.toEqual(Buffer.from(pdfBytes))
    })

    it('tries to launch again after a failed launch', async () => {
        const { browser } = createBrowser()
        launch.mockRejectedValueOnce(new Error('No chromium')).mockResolvedValueOnce(browser)

        await expect(renderer.renderPdf('a', pdfOptions)).rejects.toThrow('No chromium')
        await expect(renderer.renderPdf('a', pdfOptions)).resolves.toEqual(Buffer.from(pdfBytes))
    })

    it('uses the configured executable and leaves shutdown signals to the server', async () => {
        vi.stubEnv('PUPPETEER_EXECUTABLE_PATH', '/usr/bin/chromium')
        vi.stubEnv('PUPPETEER_NO_SANDBOX', 'true')
        launch.mockResolvedValue(createBrowser().browser)

        await renderer.warmUpPdfBrowser()

        expect(launch).toHaveBeenCalledWith(expect.objectContaining({
            executablePath: '/usr/bin/chromium',
            args: ['--no-sandbox', '--disable-setuid-sandbox'],
            handleSIGINT: false,
            handleSIGTERM: false,
            handleSIGHUP: false,
        }))
    })
})
