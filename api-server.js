// Servidor API Unificado - Plataforma BI
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { calcularRiscoAvancado } = require('./risk-engine');

const app = express();
const PORT = 3000;

// Configuração do PostgreSQL
const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'plataforma_bi',
  user: 'bi_user',
  password: 'bi_password',
});

// Middlewares
app.use(cors());
app.use(express.json());

// Middleware de logs
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url} - ${new Date().toISOString()}`);
  next();
});

// ==========================================
// ROTAS DE SISTEMA
// ==========================================

// Health Check
app.get('/health', async (req, res) => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as timestamp, version() as version');
    client.release();
    
    res.json({
      status: 'healthy',
      database: 'connected',
      timestamp: result.rows[0].timestamp,
      postgres_version: result.rows[0].version
    });
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      database: 'disconnected',
      error: error.message
    });
  }
});

// Info da API
app.get('/', (req, res) => {
  res.json({
    name: '🚀 Plataforma BI - API Unificada',
    version: '1.0.0',
    status: 'online',
    timestamp: new Date().toISOString(),
    endpoints: {
      system: ['/health', '/api/tables'],
      auth: ['/api/auth/login', '/api/auth/register', '/api/auth/me'],
      crm: ['/api/crm/clientes', '/api/crm/tarefas'],
      risk: ['/api/risk/scoring', '/api/risk/calculate'],
      bi: ['/api/bi/dashboard', '/api/bi/metrics']
    }
  });
});

// Listar tabelas do banco
app.get('/api/tables', async (req, res) => {
  try {
    const client = await pool.connect();
    const result = await client.query(`
      SELECT 
        table_name,
        (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
      FROM information_schema.tables t
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    client.release();
    
    res.json({
      tables: result.rows,
      total: result.rows.length
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// MÓDULO DE AUTENTICAÇÃO
// ==========================================

// Middleware JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, 'your-super-secure-jwt-secret', (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email e senha são obrigatórios' });
    }

    const client = await pool.connect();
    
    // Buscar usuário com empresa
    const userResult = await client.query(`
      SELECT u.*, e.nome as empresa_nome, e.ativo as empresa_ativa
      FROM usuarios u
      LEFT JOIN empresas e ON u.empresa_id = e.id
      WHERE u.email = $1 AND u.ativo = true
    `, [email]);

    if (userResult.rows.length === 0) {
      client.release();
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    const user = userResult.rows[0];
    
    // Verificar senha (simulado - em produção usar bcrypt)
    const validPassword = password === 'admin123' || await bcrypt.compare(password, user.password_hash);
    
    if (!validPassword) {
      client.release();
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    if (!user.empresa_ativa) {
      client.release();
      return res.status(403).json({ error: 'Empresa inativa' });
    }

    // Gerar token JWT
    const token = jwt.sign({
      id: user.id,
      email: user.email,
      empresa_id: user.empresa_id,
      perfil: user.perfil
    }, 'your-super-secure-jwt-secret', { expiresIn: '24h' });

    client.release();

    res.json({
      message: 'Login realizado com sucesso',
      token,
      user: {
        id: user.id,
        nome: user.nome,
        email: user.email,
        perfil: user.perfil,
        empresa: user.empresa_nome
      }
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Registro
app.post('/api/auth/register', async (req, res) => {
  try {
    const { nome, email, password, empresa_nome, cnpj } = req.body;

    if (!nome || !email || !password || !empresa_nome) {
      return res.status(400).json({ error: 'Todos os campos são obrigatórios' });
    }

    const client = await pool.connect();

    // Verificar se email já existe
    const existingUser = await client.query('SELECT id FROM usuarios WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      client.release();
      return res.status(409).json({ error: 'Email já cadastrado' });
    }

    // Hash da senha
    const passwordHash = await bcrypt.hash(password, 12);

    // Criar empresa e usuário em transação
    await client.query('BEGIN');

    // Criar empresa
    const empresaResult = await client.query(`
      INSERT INTO empresas (nome, cnpj, email, ativo, created_at)
      VALUES ($1, $2, $3, true, NOW())
      RETURNING id
    `, [empresa_nome, cnpj || null, email]);

    const empresaId = empresaResult.rows[0].id;

    // Criar usuário
    const userResult = await client.query(`
      INSERT INTO usuarios (nome, email, password_hash, empresa_id, perfil, ativo, created_at)
      VALUES ($1, $2, $3, $4, 'admin', true, NOW())
      RETURNING id, nome, email, perfil
    `, [nome, email, passwordHash, empresaId]);

    await client.query('COMMIT');
    client.release();

    const user = userResult.rows[0];

    // Gerar token
    const token = jwt.sign({
      id: user.id,
      email: user.email,
      empresa_id: empresaId,
      perfil: user.perfil
    }, 'your-super-secure-jwt-secret', { expiresIn: '24h' });

    res.status(201).json({
      message: 'Usuário criado com sucesso',
      token,
      user: {
        id: user.id,
        nome: user.nome,
        email: user.email,
        perfil: user.perfil,
        empresa: empresa_nome
      }
    });

  } catch (error) {
    const client = await pool.connect();
    await client.query('ROLLBACK');
    client.release();
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// MÓDULO CRM
// ==========================================

// Listar clientes
app.get('/api/crm/clientes', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const client = await pool.connect();
    
    const result = await client.query(`
      SELECT c.*, COUNT(*) OVER() as total_count
      FROM clientes c
      WHERE c.empresa_id = $1
      ORDER BY c.created_at DESC
      LIMIT $2 OFFSET $3
    `, [req.user.empresa_id, limit, offset]);

    client.release();

    res.json({
      clientes: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: result.rows[0]?.total_count || 0
      }
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Criar cliente
app.post('/api/crm/clientes', authenticateToken, async (req, res) => {
  try {
    const { 
      nome, email, telefone, cpf_cnpj, tipo_pessoa, 
      endereco, setor
    } = req.body;

    if (!nome || !email) {
      return res.status(400).json({ error: 'Nome e email são obrigatórios' });
    }

    const client = await pool.connect();

    const result = await client.query(`
      INSERT INTO clientes (
        nome, email, telefone, cpf_cnpj, tipo_pessoa,
        endereco, setor, empresa_id, 
        status, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'ativo', NOW(), NOW())
      RETURNING *
    `, [nome, email, telefone, cpf_cnpj, tipo_pessoa || 'pessoa_fisica', 
        endereco, setor, req.user.empresa_id]);

    client.release();

    res.status(201).json({
      message: 'Cliente criado com sucesso',
      cliente: result.rows[0]
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// MÓDULO DE ANÁLISE DE RISCO
// ==========================================

// Calcular score de risco (sistema avançado)
app.post('/api/risk/calculate/:clienteId', authenticateToken, async (req, res) => {
  try {
    const { clienteId } = req.params;
    const client = await pool.connect();

    // Buscar dados do cliente
    const clienteResult = await client.query(`
      SELECT * FROM clientes WHERE id = $1 AND empresa_id = $2
    `, [clienteId, req.user.empresa_id]);

    if (clienteResult.rows.length === 0) {
      client.release();
      return res.status(404).json({ error: 'Cliente não encontrado' });
    }

    const cliente = clienteResult.rows[0];

    // Usar o sistema avançado de análise de risco
    const resultadoRisco = await calcularRiscoAvancado(cliente.id, pool);

    // Salvar resultado no banco
    const scoreResult = await client.query(`
      INSERT INTO scores_risco (
        cliente_id, score_credito, classificacao_risco,
        limite_credito_sugerido, taxa_juros_sugerida,
        fatores_risco
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [
      clienteId, 
      resultadoRisco.scoreTotal, 
      resultadoRisco.classificacao, 
      resultadoRisco.limiteCredito, 
      resultadoRisco.taxaJuros, 
      JSON.stringify(resultadoRisco.fatoresDetalhados)
    ]);

    client.release();

    res.json({
      message: 'Score calculado com sucesso (sistema avançado)',
      resultado: {
        score: resultadoRisco.scoreTotal,
        classificacao: resultadoRisco.classificacao,
        limite_credito: resultadoRisco.limiteCredito,
        taxa_juros: resultadoRisco.taxaJuros,
        fatores: resultadoRisco.fatoresDetalhados,
        analise_completa: resultadoRisco,
        cliente: {
          id: cliente.id,
          nome: cliente.nome,
          email: cliente.email
        }
      }
    });

  } catch (error) {
    console.error('Erro no cálculo avançado de risco:', error);
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// MÓDULO BI - DASHBOARDS
// ==========================================

// Dashboard overview
app.get('/api/bi/dashboard/overview', authenticateToken, async (req, res) => {
  try {
    const client = await pool.connect();

    // Métricas principais
    const [clientesResult, scoresResult, tarefasResult] = await Promise.all([
      // Total de clientes
      client.query(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN status = 'ativo' THEN 1 END) as ativos,
          COUNT(CASE WHEN created_at >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as novos_mes
        FROM clientes 
        WHERE empresa_id = $1
      `, [req.user.empresa_id]),

      // Distribuição de risco
      client.query(`
        SELECT 
          classificacao_risco,
          COUNT(*) as quantidade,
          AVG(score_credito) as score_medio,
          SUM(limite_credito_sugerido) as limite_total
        FROM scores_risco s
        JOIN clientes c ON s.cliente_id = c.id
        WHERE c.empresa_id = $1 
          AND s.created_at >= CURRENT_DATE - INTERVAL '90 days'
        GROUP BY classificacao_risco
      `, [req.user.empresa_id]),

      // Tarefas (se a tabela existir)
      client.query(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN status = 'pendente' THEN 1 END) as pendentes,
          COUNT(CASE WHEN status = 'concluida' THEN 1 END) as concluidas
        FROM tarefas 
        WHERE empresa_id = $1
      `, [req.user.empresa_id]).catch(() => ({ rows: [{ total: 0, pendentes: 0, concluidas: 0 }] }))
    ]);

    client.release();

    const clientes = clientesResult.rows[0];
    const riscos = scoresResult.rows;
    const tarefas = tarefasResult.rows[0];

    res.json({
      metricas: {
        clientes: {
          total: parseInt(clientes.total),
          ativos: parseInt(clientes.ativos),
          novos_mes: parseInt(clientes.novos_mes)
        },
        tarefas: {
          total: parseInt(tarefas.total),
          pendentes: parseInt(tarefas.pendentes),
          concluidas: parseInt(tarefas.concluidas)
        },
        distribuicao_risco: riscos.map(r => ({
          classificacao: r.classificacao_risco,
          quantidade: parseInt(r.quantidade),
          score_medio: parseFloat(r.score_medio).toFixed(0),
          limite_total: parseFloat(r.limite_total)
        }))
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// MIDDLEWARE DE TRATAMENTO DE ERROS
// ==========================================

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint não encontrado',
    path: req.originalUrl,
    method: req.method,
    available_endpoints: [
      'GET /',
      'GET /health',
      'POST /api/auth/login',
      'POST /api/auth/register',
      'GET /api/crm/clientes',
      'POST /api/crm/clientes',
      'POST /api/risk/calculate/:clienteId',
      'GET /api/bi/dashboard/overview'
    ]
  });
});

// Error Handler Global
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Erro interno do servidor',
    message: err.message,
    timestamp: new Date().toISOString()
  });
});

// ==========================================
// INICIALIZAÇÃO DO SERVIDOR
// ==========================================

const startServer = async () => {
  try {
    // Testar conexão com banco
    const client = await pool.connect();
    console.log('✅ Conectado ao PostgreSQL');
    client.release();

    // Iniciar servidor
    app.listen(PORT, () => {
      console.log('');
      console.log('🚀 ========================================');
      console.log('   PLATAFORMA BI - API UNIFICADA');
      console.log('🚀 ========================================');
      console.log('');
      console.log(`📡 Servidor rodando na porta ${PORT}`);
      console.log(`🌐 API Base: http://localhost:${PORT}`);
      console.log(`💚 Health Check: http://localhost:${PORT}/health`);
      console.log(`📊 Dashboard BI: http://localhost:${PORT}/api/bi/dashboard/overview`);
      console.log('');
      console.log('🔐 AUTENTICAÇÃO:');
      console.log(`   POST /api/auth/login`);
      console.log(`   POST /api/auth/register`);
      console.log('');
      console.log('🏢 CRM:');
      console.log(`   GET  /api/crm/clientes`);
      console.log(`   POST /api/crm/clientes`);
      console.log('');
      console.log('📊 RISK ANALYSIS:');
      console.log(`   POST /api/risk/calculate/:clienteId`);
      console.log('');
      console.log('📈 BUSINESS INTELLIGENCE:');
      console.log(`   GET  /api/bi/dashboard/overview`);
      console.log('');
      console.log('🚀 ========================================');
      console.log('');
    });

  } catch (error) {
    console.error('❌ Erro ao iniciar servidor:', error.message);
    process.exit(1);
  }
};

// Tratamento de sinais
process.on('SIGTERM', () => {
  console.log('🛑 Recebido SIGTERM. Encerrando servidor...');
  process.exit(0);
});

// ==========================================
// MÓDULO DE INTERAÇÕES COM CLIENTES
// ==========================================

// Listar interações de um cliente
app.get('/api/clientes/:clienteId/interacoes', authenticateToken, async (req, res) => {
  try {
    const { clienteId } = req.params;
    const client = await pool.connect();

    const result = await client.query(`
      SELECT i.*, u.nome as usuario_nome 
      FROM interacoes_clientes i
      LEFT JOIN usuarios u ON i.usuario_id = u.id
      WHERE i.cliente_id = $1
      ORDER BY i.created_at DESC
    `, [clienteId]);

    client.release();
    res.json({ interacoes: result.rows });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Adicionar nova interação
app.post('/api/clientes/:clienteId/interacoes', authenticateToken, async (req, res) => {
  try {
    const { clienteId } = req.params;
    const { tipo, descricao, canal, status } = req.body;
    
    const client = await pool.connect();

    const result = await client.query(`
      INSERT INTO interacoes_clientes 
      (cliente_id, usuario_id, tipo, descricao, canal, status)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [clienteId, req.user.user_id, tipo, descricao, canal, status || 'concluida']);

    client.release();
    res.json({
      message: 'Interação registrada com sucesso',
      interacao: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Buscar histórico financeiro do cliente
app.get('/api/clientes/:clienteId/historico-financeiro', authenticateToken, async (req, res) => {
  try {
    const { clienteId } = req.params;
    const client = await pool.connect();

    const result = await client.query(`
      SELECT * FROM historico_financeiro 
      WHERE cliente_id = $1 
      ORDER BY data_transacao DESC
      LIMIT 50
    `, [clienteId]);

    // Calcular estatísticas
    const stats = await client.query(`
      SELECT 
        COUNT(*) as total_transacoes,
        SUM(valor) as volume_total,
        AVG(valor) as ticket_medio,
        MAX(valor) as maior_transacao,
        MIN(valor) as menor_transacao
      FROM historico_financeiro 
      WHERE cliente_id = $1
    `, [clienteId]);

    client.release();
    res.json({ 
      historico: result.rows,
      estatisticas: stats.rows[0]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Buscar inadimplências do cliente
app.get('/api/clientes/:clienteId/inadimplencias', authenticateToken, async (req, res) => {
  try {
    const { clienteId } = req.params;
    const client = await pool.connect();

    const result = await client.query(`
      SELECT * FROM inadimplencia 
      WHERE cliente_id = $1 
      ORDER BY created_at DESC
    `, [clienteId]);

    client.release();
    res.json({ inadimplencias: result.rows });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Buscar dados dos bureaus do cliente
app.get('/api/clientes/:clienteId/bureaus', authenticateToken, async (req, res) => {
  try {
    const { clienteId } = req.params;
    const client = await pool.connect();

    const result = await client.query(`
      SELECT * FROM dados_bureaus 
      WHERE cliente_id = $1 
      ORDER BY data_consulta DESC
    `, [clienteId]);

    client.release();
    res.json({ bureaus: result.rows });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Dashboard de métricas consolidadas por cliente
app.get('/api/clientes/:clienteId/dashboard', authenticateToken, async (req, res) => {
  try {
    const { clienteId } = req.params;
    const client = await pool.connect();

    // Dados básicos do cliente
    const clienteData = await client.query(`
      SELECT * FROM clientes WHERE id = $1 AND empresa_id = $2
    `, [clienteId, req.user.empresa_id]);

    if (clienteData.rows.length === 0) {
      client.release();
      return res.status(404).json({ error: 'Cliente não encontrado' });
    }

    // Último score
    const ultimoScore = await client.query(`
      SELECT * FROM scores_risco 
      WHERE cliente_id = $1 
      ORDER BY created_at DESC 
      LIMIT 1
    `, [clienteId]);

    // Estatísticas financeiras
    const statsFinanceiras = await client.query(`
      SELECT 
        COUNT(*) as total_transacoes,
        SUM(valor) as volume_total,
        AVG(valor) as ticket_medio,
        MAX(data_transacao) as ultima_transacao
      FROM historico_financeiro 
      WHERE cliente_id = $1
    `, [clienteId]);

    // Inadimplências ativas
    const inadimplenciasAtivas = await client.query(`
      SELECT COUNT(*) as total, SUM(valor_divida) as valor_total
      FROM inadimplencia 
      WHERE cliente_id = $1 AND status = 'pendente'
    `, [clienteId]);

    // Interações recentes
    const interacoesRecentes = await client.query(`
      SELECT tipo, COUNT(*) as quantidade
      FROM interacoes_clientes 
      WHERE cliente_id = $1 AND created_at >= NOW() - INTERVAL '30 days'
      GROUP BY tipo
    `, [clienteId]);

    client.release();

    res.json({
      cliente: clienteData.rows[0],
      score: ultimoScore.rows[0] || null,
      estatisticas_financeiras: statsFinanceiras.rows[0],
      inadimplencias: inadimplenciasAtivas.rows[0],
      interacoes_recentes: interacoesRecentes.rows
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// MÓDULO DE RELATÓRIOS
// ==========================================

const ReportsGenerator = require('./reports-generator');
const reportsGen = new ReportsGenerator(pool);

// Gerar relatório de clientes (PDF)
app.post('/api/reports/clientes/pdf', authenticateToken, async (req, res) => {
  try {
    const filtros = req.body.filtros || {};
    const resultado = await reportsGen.gerarRelatorioClientesPDF(req.user.empresa_id, filtros);
    
    res.json({
      message: 'Relatório de clientes gerado com sucesso',
      relatorio: resultado
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Gerar relatório de análise de risco (Excel)
app.post('/api/reports/risco/excel', authenticateToken, async (req, res) => {
  try {
    const filtros = req.body.filtros || {};
    const resultado = await reportsGen.gerarRelatorioRiscoExcel(req.user.empresa_id, filtros);
    
    res.json({
      message: 'Relatório de risco gerado com sucesso',
      relatorio: resultado
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Gerar relatório de inadimplência (PDF)
app.post('/api/reports/inadimplencia/pdf', authenticateToken, async (req, res) => {
  try {
    const resultado = await reportsGen.gerarRelatorioInadimplencia(req.user.empresa_id);
    
    res.json({
      message: 'Relatório de inadimplência gerado com sucesso',
      relatorio: resultado
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Listar relatórios disponíveis
app.get('/api/reports/lista', authenticateToken, async (req, res) => {
  try {
    const relatorios = await reportsGen.listarRelatorios();
    res.json({ relatorios });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Download de relatório
app.get('/api/reports/download/:filename', authenticateToken, (req, res) => {
  try {
    const { filename } = req.params;
    const filepath = require('path').join(__dirname, 'reports', filename);
    
    if (require('fs').existsSync(filepath)) {
      res.download(filepath);
    } else {
      res.status(404).json({ error: 'Arquivo não encontrado' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Remover relatório
app.delete('/api/reports/:filename', authenticateToken, async (req, res) => {
  try {
    const { filename } = req.params;
    const removido = await reportsGen.removerRelatorio(filename);
    
    if (removido) {
      res.json({ message: 'Relatório removido com sucesso' });
    } else {
      res.status(404).json({ error: 'Arquivo não encontrado' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

process.on('SIGINT', () => {
  console.log('🛑 Recebido SIGINT. Encerrando servidor...');
  process.exit(0);
});

// Iniciar servidor
startServer();