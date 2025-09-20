import knex from 'knex';
import path from 'path';

const knexConfig = {
  client: 'postgresql',
  connection: {
    database: process.env.DATABASE_NAME || 'plataforma_bi',
    user: process.env.DATABASE_USER || 'bi_user',
    password: process.env.DATABASE_PASSWORD || 'bi_password',
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT || '5432'),
  },
  pool: {
    min: 2,
    max: 10
  }
};

let db: knex.Knex;

export async function setupDatabase() {
  try {
    db = knex(knexConfig);
    
    await db.raw('SELECT 1');
    console.log('✅ CRM Database connected successfully');
    
    return db;
  } catch (error) {
    console.error('❌ CRM Database connection failed:', error);
    throw error;
  }
}

export function getDatabase() {
  if (!db) {
    throw new Error('Database not initialized. Call setupDatabase() first.');
  }
  return db;
}

export default db;