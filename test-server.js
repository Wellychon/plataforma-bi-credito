const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
const PORT = 3001;

// Middlewares
app.use(cors());
app.use(express.json());

// Configuração do PostgreSQL
const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'plataforma_bi',
  user: 'bi_user',
  password: 'bi_password',
});

// Rota de teste
app.get('/', (req, res) => {
  res.json({ 
    message: '🚀 Plataforma BI - Auth Service',
    status: 'online',
    timestamp: new Date().toISOString()
  });
});

// Teste de conexão com banco
app.get('/health', async (req, res) => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    client.release();
    
    res.json({
      status: 'healthy',
      database: 'connected',
      timestamp: result.rows[0].now
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      database: 'disconnected',
      error: error.message
    });
  }
});

// Rota de teste de autenticação
app.post('/api/auth/test', (req, res) => {
  res.json({
    message: 'Auth endpoint working!',
    received: req.body,
    timestamp: new Date().toISOString()
  });
});

// Listar tabelas do banco
app.get('/api/tables', async (req, res) => {
  try {
    const client = await pool.connect();
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    client.release();
    
    res.json({
      tables: result.rows.map(row => row.table_name),
      count: result.rows.length
    });
  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🚀 Auth Service rodando na porta ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🗄️  Tabelas: http://localhost:${PORT}/api/tables`);
});

// Tratamento de erros
process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
  process.exit(1);
});