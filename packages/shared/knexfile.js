module.exports = {
  client: 'postgresql',
  connection: {
    database: process.env.DATABASE_NAME || 'plataforma_bi',
    user: process.env.DATABASE_USER || 'bi_user',
    password: process.env.DATABASE_PASSWORD || 'bi_password',
    host: process.env.DATABASE_HOST || 'localhost',
    port: process.env.DATABASE_PORT || 5432,
  },
  pool: {
    min: 2,
    max: 10
  },
  migrations: {
    tableName: 'knex_migrations',
    directory: './migrations'
  },
  seeds: {
    directory: './seeds'
  }
};