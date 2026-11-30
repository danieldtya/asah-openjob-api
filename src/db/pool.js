import pg from 'pg';

// Kolom BIGINT (OID 20) dikembalikan pg sebagai string; ubah ke number untuk gaji.
pg.types.setTypeParser(20, (value) => Number(value));

// Kredensial dibaca otomatis oleh node-postgres dari environment variable
// PGUSER, PGPASSWORD, PGDATABASE, PGHOST, dan PGPORT (file .env).
const pool = new pg.Pool();

export default pool;
