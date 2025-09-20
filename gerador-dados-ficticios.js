// Gerador de dados fictícios para a plataforma BI
const { Pool } = require('pg');

const pool = new Pool({
  user: 'bi_user',
  host: 'localhost',
  database: 'plataforma_bi',
  password: 'bi_password',
  port: 5432,
});

// Dados fictícios para geração
const nomes = [
  'Ana Silva', 'João Santos', 'Maria Oliveira', 'Pedro Costa', 'Laura Lima',
  'Carlos Souza', 'Fernanda Pereira', 'Roberto Almeida', 'Juliana Ferreira', 'Bruno Rodrigues',
  'Camila Martins', 'Diego Barbosa', 'Isabela Ribeiro', 'Lucas Gomes', 'Natalia Carvalho'
];

const nomesEmpresas = [
  'Tech Solutions Ltda', 'Inovação Digital S.A.', 'Consultoria Estratégica Ltda',
  'Desenvolvimento Web ME', 'Marketing Digital Ltda', 'E-commerce Solutions',
  'Logística Expressa Ltda', 'Automação Industrial S.A.', 'Energia Renovável Ltda',
  'Alimentos Naturais ME', 'Construção Sustentável', 'Educação Online Ltda',
  'Saúde Digital S.A.', 'Turismo Ecológico Ltda', 'Finanças Pessoais ME'
];

const setores = [
  'tecnologia', 'varejo', 'serviços', 'indústria', 'educação',
  'saúde', 'turismo', 'construção', 'alimentos', 'energia'
];

const tiposMovimento = [
  { tipo: 'receita', categorias: ['vendas', 'serviços', 'juros', 'dividendos'] },
  { tipo: 'despesa', categorias: ['fornecedores', 'salários', 'aluguel', 'impostos', 'marketing'] },
  { tipo: 'investimento', categorias: ['equipamentos', 'expansão', 'pesquisa'] }
];

const tiposDivida = ['emprestimo', 'financiamento', 'cartao', 'cheque_especial'];

// Função para gerar CPF fictício
function gerarCPF() {
  const cpf = [];
  for (let i = 0; i < 9; i++) {
    cpf[i] = Math.floor(Math.random() * 9);
  }
  
  // Cálculo dos dígitos verificadores (simplificado)
  let soma = 0;
  for (let i = 0; i < 9; i++) {
    soma += cpf[i] * (10 - i);
  }
  cpf[9] = (11 - (soma % 11)) % 10;
  
  soma = 0;
  for (let i = 0; i < 10; i++) {
    soma += cpf[i] * (11 - i);
  }
  cpf[10] = (11 - (soma % 11)) % 10;
  
  return cpf.join('');
}

// Função para gerar CNPJ fictício
function gerarCNPJ() {
  const cnpj = [];
  for (let i = 0; i < 12; i++) {
    cnpj[i] = Math.floor(Math.random() * 9);
  }
  cnpj[8] = 0; cnpj[9] = 0; cnpj[10] = 0; cnpj[11] = 1; // Padrão para primeira filial
  
  return cnpj.join('');
}

// Função para gerar data aleatória
function gerarDataAleatoria(diasAtras = 365) {
  const hoje = new Date();
  const dataMinima = new Date(hoje.getTime() - (diasAtras * 24 * 60 * 60 * 1000));
  return new Date(dataMinima.getTime() + Math.random() * (hoje.getTime() - dataMinima.getTime()));
}

async function gerarClientesFicticios(empresaId, quantidade = 50) {
  console.log(`🔄 Gerando ${quantidade} clientes fictícios...`);
  
  for (let i = 0; i < quantidade; i++) {
    const tipoPessoa = Math.random() > 0.7 ? 'pessoa_juridica' : 'pessoa_fisica';
    const nome = tipoPessoa === 'pessoa_fisica' ? 
      nomes[Math.floor(Math.random() * nomes.length)] :
      nomesEmpresas[Math.floor(Math.random() * nomesEmpresas.length)];
    
    const cpfCnpj = tipoPessoa === 'pessoa_fisica' ? gerarCPF() : gerarCNPJ();
    const email = nome.toLowerCase().replace(/\s+/g, '.') + '@email.com';
    const setor = setores[Math.floor(Math.random() * setores.length)];
    const faturamento = tipoPessoa === 'pessoa_juridica' ? 
      Math.floor(Math.random() * 5000000) + 100000 : null;
    
    try {
      const clienteResult = await pool.query(`
        INSERT INTO clientes (empresa_id, nome, email, telefone, cpf_cnpj, tipo_pessoa, setor, faturamento_anual, status, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'ativo', $9)
        RETURNING id
      `, [
        empresaId, nome, email, 
        `(11) 9${Math.floor(Math.random() * 9000) + 1000}-${Math.floor(Math.random() * 9000) + 1000}`,
        cpfCnpj, tipoPessoa, setor, faturamento, gerarDataAleatoria(180)
      ]);
      
      const clienteId = clienteResult.rows[0].id;
      
      // Gerar histórico financeiro
      await gerarHistoricoFinanceiro(clienteId);
      
      // Gerar dados de bureaus
      await gerarDadosBureaus(clienteId, cpfCnpj);
      
      // Gerar inadimplência (30% de chance)
      if (Math.random() < 0.3) {
        await gerarInadimplencia(clienteId);
      }
      
      // Gerar interações
      await gerarInteracoes(clienteId, empresaId);
      
    } catch (error) {
      console.error(`Erro ao gerar cliente ${i + 1}:`, error.message);
    }
  }
  
  console.log(`✅ ${quantidade} clientes gerados com sucesso!`);
}

async function gerarHistoricoFinanceiro(clienteId) {
  const movimentos = Math.floor(Math.random() * 20) + 10; // 10-30 movimentos
  
  for (let i = 0; i < movimentos; i++) {
    const tipoMovimento = tiposMovimento[Math.floor(Math.random() * tiposMovimento.length)];
    const categoria = tipoMovimento.categorias[Math.floor(Math.random() * tipoMovimento.categorias.length)];
    
    let valor;
    switch (tipoMovimento.tipo) {
      case 'receita':
        valor = Math.floor(Math.random() * 100000) + 5000;
        break;
      case 'despesa':
        valor = Math.floor(Math.random() * 50000) + 1000;
        break;
      case 'investimento':
        valor = Math.floor(Math.random() * 200000) + 10000;
        break;
    }
    
    await pool.query(`
      INSERT INTO historico_financeiro (cliente_id, data_movimento, tipo_movimento, valor, descricao, categoria)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [
      clienteId,
      gerarDataAleatoria(90),
      tipoMovimento.tipo,
      valor,
      `${tipoMovimento.tipo} de ${categoria}`,
      categoria
    ]);
  }
}

async function gerarDadosBureaus(clienteId, cpfCnpj) {
  const scoreSerasa = Math.floor(Math.random() * 500) + 300; // 300-800
  const scoreSpc = scoreSerasa + (Math.floor(Math.random() * 100) - 50); // ±50 pontos
  const possuiRestricoes = Math.random() < 0.25; // 25% com restrições
  
  await pool.query(`
    INSERT INTO dados_bureaus (cliente_id, cpf_cnpj, score_serasa, score_spc, data_consulta, possui_restricoes, valor_restricoes)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
  `, [
    clienteId, cpfCnpj, scoreSerasa, Math.max(300, scoreSpc),
    new Date(), possuiRestricoes,
    possuiRestricoes ? Math.floor(Math.random() * 50000) + 1000 : 0
  ]);
}

async function gerarInadimplencia(clienteId) {
  const quantidadeDividas = Math.floor(Math.random() * 3) + 1; // 1-3 dívidas
  
  for (let i = 0; i < quantidadeDividas; i++) {
    const valorOriginal = Math.floor(Math.random() * 50000) + 1000;
    const valorEmAberto = valorOriginal * (0.5 + Math.random() * 0.5); // 50-100% do valor
    const diasVencimento = Math.floor(Math.random() * 180) + 30; // 30-210 dias atrás
    
    const dataVencimento = new Date();
    dataVencimento.setDate(dataVencimento.getDate() - diasVencimento);
    
    await pool.query(`
      INSERT INTO inadimplencia (cliente_id, valor_original, valor_em_aberto, data_vencimento, tipo_divida, status)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [
      clienteId, valorOriginal, valorEmAberto, dataVencimento,
      tiposDivida[Math.floor(Math.random() * tiposDivida.length)],
      Math.random() < 0.7 ? 'em_aberto' : 'negociado'
    ]);
  }
}

async function gerarInteracoes(clienteId, empresaId) {
  // Buscar um usuário da empresa
  const usuarioResult = await pool.query('SELECT id FROM usuarios WHERE empresa_id = $1 LIMIT 1', [empresaId]);
  if (usuarioResult.rows.length === 0) return;
  
  const usuarioId = usuarioResult.rows[0].id;
  const quantidadeInteracoes = Math.floor(Math.random() * 8) + 2; // 2-10 interações
  
  const tiposInteracao = ['chamada', 'email', 'reuniao', 'proposta', 'negociacao'];
  
  for (let i = 0; i < quantidadeInteracoes; i++) {
    const tipo = tiposInteracao[Math.floor(Math.random() * tiposInteracao.length)];
    
    await pool.query(`
      INSERT INTO interacoes_clientes (cliente_id, usuario_id, tipo_interacao, assunto, descricao, data_interacao, status)
      VALUES ($1, $2, $3, $4, $5, $6, 'concluido')
    `, [
      clienteId, usuarioId, tipo,
      `${tipo.charAt(0).toUpperCase() + tipo.slice(1)} com cliente`,
      `Descrição da ${tipo} realizada com o cliente para discutir proposta comercial.`,
      gerarDataAleatoria(60)
    ]);
  }
}

// Função principal
async function main() {
  try {
    console.log('🚀 Iniciando geração de dados fictícios...');
    
    // Buscar empresas existentes
    const empresasResult = await pool.query('SELECT id, nome FROM empresas');
    
    if (empresasResult.rows.length === 0) {
      console.log('❌ Nenhuma empresa encontrada. Execute o sistema primeiro.');
      return;
    }
    
    console.log(`📊 Encontradas ${empresasResult.rows.length} empresa(s):`);
    empresasResult.rows.forEach(empresa => {
      console.log(`  - ${empresa.nome} (${empresa.id})`);
    });
    
    // Gerar clientes para cada empresa
    for (const empresa of empresasResult.rows) {
      console.log(`\n🏢 Gerando dados para: ${empresa.nome}`);
      await gerarClientesFicticios(empresa.id, 30); // 30 clientes por empresa
    }
    
    console.log('\n🎉 Geração de dados concluída com sucesso!');
    
    // Mostrar estatísticas
    const statsResult = await pool.query(`
      SELECT 
        COUNT(*) as total_clientes,
        COUNT(CASE WHEN tipo_pessoa = 'pessoa_fisica' THEN 1 END) as pessoas_fisicas,
        COUNT(CASE WHEN tipo_pessoa = 'pessoa_juridica' THEN 1 END) as pessoas_juridicas,
        (SELECT COUNT(*) FROM historico_financeiro) as movimentacoes,
        (SELECT COUNT(*) FROM inadimplencia) as inadimplencias,
        (SELECT COUNT(*) FROM interacoes_clientes) as interacoes,
        (SELECT COUNT(*) FROM dados_bureaus) as consultas_bureau
      FROM clientes
    `);
    
    const stats = statsResult.rows[0];
    console.log('\n📈 Estatísticas:');
    console.log(`  Total de clientes: ${stats.total_clientes}`);
    console.log(`  Pessoas físicas: ${stats.pessoas_fisicas}`);
    console.log(`  Pessoas jurídicas: ${stats.pessoas_juridicas}`);
    console.log(`  Movimentações financeiras: ${stats.movimentacoes}`);
    console.log(`  Inadimplências: ${stats.inadimplencias}`);
    console.log(`  Interações: ${stats.interacoes}`);
    console.log(`  Consultas bureau: ${stats.consultas_bureau}`);
    
  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await pool.end();
  }
}

// Executar se for chamado diretamente
if (require.main === module) {
  main();
}

module.exports = { gerarClientesFicticios };