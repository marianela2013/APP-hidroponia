import pg from 'pg';
import 'dotenv/config';

const ssl = process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined;

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl });
export const query = (text, params) => pool.query(text, params);
