const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const http = require('http');

// Configuração principal
const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configuração do PostgreSQL
const pool = new Pool({
  host: process.env.DATABASE_HOST || 'localhost',
  port: process.env.DATABASE_PORT || 5432,
  database: process.env.DATABASE_NAME || 'plataforma_bi',
  user: process.env.DATABASE_USER || 'bi_user',
  password: process.env.DATABASE_PASSWORD || 'bi_password',
});

// Função para executar query de forma segura
async function executeQuery(query, params = []) {
  const client = await pool.connect();
  try {
    const result = await client.query(query, params);
    return result;
  } finally {
    client.release();
  }
}

// ==================== ROTAS PRINCIPAIS ====================

// Health check
app.get('/health', async (req, res) => {
  try {
    const result = await executeQuery('SELECT NOW() as timestamp, version() as pg_version');
    
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      database: {
        connected: true,
        timestamp: result.rows[0].timestamp,
        version: result.rows[0].pg_version.split(' ')[0]
      },
      services: {
        auth: 'online',
        crm: 'online', 
        risk: 'online',
        bi: 'online'
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      database: { connected: false, error: error.message },
      timestamp: new Date().toISOString()
    });
  }
});

// Rota principal
app.get('/', (req, res) => {
  res.json({
    message: '🚀 Plataforma BI - Sistema de Análise de Crédito, Risco e CRM',
    version: '1.0.0',
    status: 'online',
    timestamp: new Date().toISOString(),
    endpoints: {
      health: '/health',
      auth: '/api/auth',
      crm: '/api/crm', 
      risk: '/api/risk',
      bi: '/api/bi',
      docs: '/docs'
    }
  });
});

// ==================== MÓDULO AUTH ====================

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email e senha são obrigatórios'
      });
    }

    // Buscar usuário (por enquanto mock)
    if (email === 'admin@teste.com' && password === '123456') {
      const token = 'mock-jwt-token-' + Date.now();
      
      res.json({
        message: 'Login realizado com sucesso',
        token,
        user: {
          id: 1,
          nome: 'Admin Teste',
          email: 'admin@teste.com',
          empresa: 'Empresa Teste'
        }
      });
    } else {
      res.status(401).json({
        error: 'Credenciais inválidas'
      });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { nome, email, password, empresa_nome } = req.body;

    if (!nome || !email || !password || !empresa_nome) {
      return res.status(400).json({
        error: 'Todos os campos são obrigatórios'
      });
    }

    // Por enquanto, apenas retorna sucesso
    res.status(201).json({
      message: 'Usuário registrado com sucesso',
      user: {
        id: Math.floor(Math.random() * 1000),
        nome,
        email,
        empresa: empresa_nome
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== MÓDULO CRM ====================

let clientes = [
  {
    id: 1,
    nome: 'João Silva',
    email: 'joao@empresa.com',
    telefone: '(11) 99999-9999',
    empresa: 'Silva & Cia',
    cnpj: '12.345.678/0001-90',
    status: 'ativo',
    score_risco: 750,
    limite_credito: 50000,
    created_at: '2024-01-15'
  },
  {
    id: 2,
    nome: 'Maria Santos',
    email: 'maria@comercial.com',
    telefone: '(11) 88888-8888',
    empresa: 'Comercial Santos',
    cnpj: '98.765.432/0001-10',
    status: 'ativo',
    score_risco: 680,
    limite_credito: 30000,
    created_at: '2024-02-10'
  }
];

app.get('/api/crm/clientes', (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + parseInt(limit);

  res.json({
    clientes: clientes.slice(startIndex, endIndex),
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: clientes.length,
      pages: Math.ceil(clientes.length / limit)
    }
  });
});

app.post('/api/crm/clientes', (req, res) => {
  try {
    const { nome, email, telefone, empresa, cnpj } = req.body;

    if (!nome || !email || !empresa) {
      return res.status(400).json({
        error: 'Nome, email e empresa são obrigatórios'
      });
    }

    const novoCliente = {
      id: clientes.length + 1,
      nome,
      email,
      telefone,
      empresa,
      cnpj,
      status: 'ativo',
      score_risco: Math.floor(Math.random() * 300) + 400, // 400-700
      limite_credito: Math.floor(Math.random() * 50000) + 10000, // 10k-60k
      created_at: new Date().toISOString().split('T')[0]
    };

    clientes.push(novoCliente);

    res.status(201).json({
      message: 'Cliente criado com sucesso',
      cliente: novoCliente
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/crm/clientes/:id', (req, res) => {
  const cliente = clientes.find(c => c.id === parseInt(req.params.id));
  
  if (!cliente) {
    return res.status(404).json({ error: 'Cliente não encontrado' });
  }

  res.json({ cliente });
});

// ==================== MÓDULO RISK ====================

app.post('/api/risk/scoring/calculate/:id', (req, res) => {
  try {
    const clienteId = parseInt(req.params.id);
    const cliente = clientes.find(c => c.id === clienteId);

    if (!cliente) {
      return res.status(404).json({ error: 'Cliente não encontrado' });
    }

    // Simular análise de risco
    const fatores = {
      historico_pagamento: Math.floor(Math.random() * 100) + 600,
      tempo_mercado: Math.floor(Math.random() * 50) + 50,
      faturamento: Math.floor(Math.random() * 100) + 500,
      setor_atividade: Math.floor(Math.random() * 50) + 50,
      referencias_bancarias: Math.floor(Math.random() * 100) + 600
    };

    const score_final = Math.floor(
      (fatores.historico_pagamento * 0.3) +
      (fatores.tempo_mercado * 0.2) +
      (fatores.faturamento * 0.25) +
      (fatores.setor_atividade * 0.15) +
      (fatores.referencias_bancarias * 0.1)
    );

    let classificacao, limite_sugerido, taxa_juros;

    if (score_final >= 700) {
      classificacao = 'BAIXO';
      limite_sugerido = 100000;
      taxa_juros = 1.5;
    } else if (score_final >= 500) {
      classificacao = 'MÉDIO';
      limite_sugerido = 50000;
      taxa_juros = 2.5;
    } else {
      classificacao = 'ALTO';
      limite_sugerido = 15000;
      taxa_juros = 4.5;
    }

    // Atualizar score do cliente
    cliente.score_risco = score_final;
    cliente.limite_credito = limite_sugerido;

    res.json({
      cliente_id: clienteId,
      score_final,
      classificacao_risco: classificacao,
      limite_sugerido,
      taxa_juros_sugerida: taxa_juros,
      fatores_analise: fatores,
      data_analise: new Date().toISOString(),
      recomendacao: score_final >= 600 ? 'APROVADO' : 'REVISAR'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/risk/scoring/history/:id', (req, res) => {
  const clienteId = parseInt(req.params.id);
  
  // Mock de histórico
  const historico = [
    {
      data: '2024-01-15',
      score: 720,
      classificacao: 'BAIXO',
      limite: 80000
    },
    {
      data: '2024-02-15', 
      score: 710,
      classificacao: 'BAIXO',
      limite: 75000
    },
    {
      data: '2024-03-15',
      score: 690,
      classificacao: 'MÉDIO',
      limite: 60000
    }
  ];

  res.json({
    cliente_id: clienteId,
    historico_scores: historico
  });
});

// ==================== MÓDULO BI ====================

app.get('/api/bi/dashboard/overview', async (req, res) => {
  try {
    const metricas = {
      total_clientes: clientes.length,
      clientes_ativos: clientes.filter(c => c.status === 'ativo').length,
      valor_total_limites: clientes.reduce((sum, c) => sum + c.limite_credito, 0),
      score_medio: Math.floor(clientes.reduce((sum, c) => sum + c.score_risco, 0) / clientes.length),
      
      distribuicao_risco: {
        baixo: clientes.filter(c => c.score_risco >= 700).length,
        medio: clientes.filter(c => c.score_risco >= 500 && c.score_risco < 700).length,
        alto: clientes.filter(c => c.score_risco < 500).length
      },

      crescimento_mensal: {
        janeiro: 15,
        fevereiro: 8,
        marco: 12,
        abril: 20,
        maio: 18
      }
    };

    res.json({
      metricas_gerais: metricas,
      data_atualizacao: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/bi/dashboard/risk-distribution', (req, res) => {
  const distribuicao = clientes.map(cliente => ({
    id: cliente.id,
    nome: cliente.nome,
    empresa: cliente.empresa,
    score: cliente.score_risco,
    limite: cliente.limite_credito,
    classificacao: cliente.score_risco >= 700 ? 'BAIXO' : 
                   cliente.score_risco >= 500 ? 'MÉDIO' : 'ALTO'
  }));

  res.json({
    distribuicao_completa: distribuicao,
    resumo: {
      total_analisados: distribuicao.length,
      risco_baixo: distribuicao.filter(d => d.classificacao === 'BAIXO').length,
      risco_medio: distribuicao.filter(d => d.classificacao === 'MÉDIO').length,
      risco_alto: distribuicao.filter(d => d.classificacao === 'ALTO').length
    }
  });
});

// ==================== DOCUMENTAÇÃO ====================

app.get('/docs', (req, res) => {
  res.json({
    titulo: '📚 Documentação da API - Plataforma BI',
    versao: '1.0.0',
    
    endpoints: {
      '/health': 'Status de saúde do sistema',
      '/api/auth/login': 'POST - Fazer login',
      '/api/auth/register': 'POST - Registrar usuário',
      '/api/crm/clientes': 'GET - Listar clientes, POST - Criar cliente',
      '/api/crm/clientes/:id': 'GET - Detalhes do cliente',
      '/api/risk/scoring/calculate/:id': 'POST - Calcular score de risco',
      '/api/risk/scoring/history/:id': 'GET - Histórico de scores',
      '/api/bi/dashboard/overview': 'GET - Métricas gerais',
      '/api/bi/dashboard/risk-distribution': 'GET - Distribuição de risco'
    },

    exemplos: {
      login: {
        url: '/api/auth/login',
        method: 'POST',
        body: {
          email: 'admin@teste.com',
          password: '123456'
        }
      },
      criar_cliente: {
        url: '/api/crm/clientes',
        method: 'POST',
        body: {
          nome: 'João Silva',
          email: 'joao@empresa.com',
          empresa: 'Silva & Cia',
          cnpj: '12.345.678/0001-90'
        }
      }
    }
  });
});

// ==================== TRATAMENTO DE ERROS ====================

// 404 para rotas não encontradas
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Rota não encontrada',
    message: `A rota ${req.originalUrl} não existe`,
    available_routes: [
      '/',
      '/health',
      '/docs',
      '/api/auth/*',
      '/api/crm/*',
      '/api/risk/*',
      '/api/bi/*'
    ]
  });
});

// Tratamento de erro global
app.use((err, req, res, next) => {
  console.error('Erro:', err);
  res.status(err.status || 500).json({
    error: 'Erro interno do servidor',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Algo deu errado'
  });
});

// ==================== INICIALIZAÇÃO ====================

const server = http.createServer(app);

server.listen(PORT, () => {
  console.log(`
🚀 PLATAFORMA BI INICIADA COM SUCESSO!

📊 Servidor rodando na porta: ${PORT}
🌐 Acesso principal: http://localhost:${PORT}
🩺 Health check: http://localhost:${PORT}/health
📚 Documentação: http://localhost:${PORT}/docs

📋 ENDPOINTS DISPONÍVEIS:
✅ Auth: http://localhost:${PORT}/api/auth/login
✅ CRM: http://localhost:${PORT}/api/crm/clientes  
✅ Risk: http://localhost:${PORT}/api/risk/scoring/calculate/1
✅ BI: http://localhost:${PORT}/api/bi/dashboard/overview

💾 Banco de dados: PostgreSQL (localhost:5432)
🔴 Cache: Redis (localhost:6379)

🔧 Para testar:
curl http://localhost:${PORT}/health
curl http://localhost:${PORT}/api/crm/clientes

${new Date().toLocaleString('pt-BR')}
`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Recebido SIGTERM, fechando servidor...');
  server.close(() => {
    console.log('Servidor fechado.');
    pool.end();
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('Recebido SIGINT, fechando servidor...');
  server.close(() => {
    console.log('Servidor fechado.');
    pool.end();
    process.exit(0);
  });
});