import { app } from './app'
import { config } from './config'
import { warmUpPdfBrowser } from './shared/pdf-renderer'

app.listen(config.port, () => {
  console.log(`Backend corriendo en http://localhost:${config.port}`)

  // Without this, the first PDF after each deploy would wait for Chromium to start.
  if (process.env.NODE_ENV === 'production') {
    warmUpPdfBrowser().catch((error) => console.error('No se pudo iniciar Chromium para los PDF', error))
  }
})
