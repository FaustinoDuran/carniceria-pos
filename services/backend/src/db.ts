import { Pool, types } from 'pg'
import { config } from './config'

// PostgreSQL returns NUMERIC as string by default; parse it as number for domain models.
types.setTypeParser(types.builtins.NUMERIC, (value) => Number(value))

export const pool = new Pool({
    ...(config.db.connectionString
        ? { connectionString: config.db.connectionString }
        : {
            host: config.db.host,
            port: config.db.port,
            database: config.db.database,
            user: config.db.user,
            password: config.db.password,
        }),
    ssl: config.db.ssl ? { rejectUnauthorized: false } : undefined,
})

// El evento 'error' del pool salta cuando un cliente OCIOSO falla (p. ej. Supabase
// corta la conexion por inactividad o reinicia). No es fatal: el pool descarta ese
// cliente y crea uno nuevo en la proxima query. Hacer process.exit aca convertia un
// corte transitorio de la base en una caida total del backend (DoS autoinfligido),
// ademas de matar las requests en curso. Logueamos y dejamos que el pool se recupere.
pool.on('error', (err) => {
    console.error('Error inesperado en un cliente ocioso del pool de postgres', err)
})
