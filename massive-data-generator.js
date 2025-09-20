// Gerador de Base de Dados Massiva - Plataforma BI
const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'plataforma_bi',
  user: 'bi_user',
  password: 'bi_password',
});

class MassiveDataGenerator {
  constructor() {
    this.setores = [
      'tecnologia', 'financeiro', 'saude', 'educacao', 'varejo',
      'construcao', 'agronegocio', 'industria', 'servicos', 'turismo',
      'alimentacao', 'transporte', 'imobiliario', 'energia', 'telecomunicacoes',
      'consultoria', 'marketing', 'design', 'logistica', 'comercio',
      'farmaceutico', 'textil', 'mineracao', 'petroleo', 'automotivo'
    ];

    this.nomes = [
      'João Silva', 'Maria Santos', 'Pedro Oliveira', 'Ana Costa', 'Carlos Ferreira',
      'Juliana Lima', 'Roberto Alves', 'Fernanda Rodrigues', 'Marcos Pereira', 'Luciana Martins',
      'Rafael Souza', 'Patrícia Mendes', 'Eduardo Barbosa', 'Camila Ribeiro', 'Daniel Torres',
      'Adriana Cardoso', 'Felipe Nascimento', 'Mariana Gomes', 'Bruno Dias', 'Cristina Araújo',
      'Gabriel Castro', 'Larissa Moura', 'Thiago Ramos', 'Vanessa Correia', 'Leonardo Freitas',
      'Carolina Nunes', 'Rodrigo Monteiro', 'Tatiana Carvalho', 'Anderson Vieira', 'Paula Franco',
      'Henrique Lopes', 'Simone Azevedo', 'Gustavo Pinto', 'Renata Xavier', 'Vinicius Campos'
    ];

    this.empresasNomes = [
      'Tech Solutions LTDA', 'Inovação Empresarial S.A.', 'Consultoria Estratégica',
      'Soluções Digitais EIRELI', 'Grupo Comercial Unidos', 'Empresa de Serviços Avançados',
      'Corporação Industrial', 'Negócios & Parcerias LTDA', 'Holding Empresarial',
      'Conglomerado Nacional S.A.'
    ];

    this.tiposInteracao = ['ligacao', 'email', 'reuniao', 'visita', 'whatsapp', 'chat'];
    this.canais = ['telefone', 'email', 'whatsapp', 'presencial', 'videoconferencia', 'site'];
    this.tiposTransacao = ['receita', 'despesa', 'investimento', 'pagamento', 'recebimento'];
    this.bureaus = ['Serasa', 'SPC', 'Receita Federal', 'Bacen'];
  }

  // Gerar CPF ou CNPJ fictício
  gerarDocumento(tipoPessoa) {
    if (tipoPessoa === 'pessoa_fisica') {
      return Math.floor(Math.random() * 99999999999).toString().padStart(11, '0');
    } else {
      return Math.floor(Math.random() * 99999999999999).toString().padStart(14, '0');
    }
  }

  // Gerar telefone fictício
  gerarTelefone() {
    const ddd = Math.floor(Math.random() * 89) + 11;
    const numero = Math.floor(Math.random() * 999999999).toString().padStart(9, '0');
    return `(${ddd}) 9${numero}`;
  }

  // Gerar endereço fictício
  gerarEndereco() {
    const ruas = ['Rua das Flores', 'Av. Principal', 'Rua do Comércio', 'Alameda Santos', 'Rua XV de Novembro'];
    const rua = ruas[Math.floor(Math.random() * ruas.length)];
    const numero = Math.floor(Math.random() * 9999) + 1;
    const ceps = ['01234-567', '12345-678', '23456-789', '34567-890', '45678-901'];
    const cep = ceps[Math.floor(Math.random() * ceps.length)];
    
    return {
      endereco: `${rua}, ${numero}`,
      cep: cep,
      cidade: 'São Paulo',
      estado: 'SP'
    };
  }

  // Gerar dados de uma empresa
  async gerarEmpresa() {
    const nome = this.empresasNomes[Math.floor(Math.random() * this.empresasNomes.length)];
    const cnpj = this.gerarDocumento('pessoa_juridica');
    const telefone = this.gerarTelefone();
    const endereco = this.gerarEndereco();

    const client = await pool.connect();
    try {
      const result = await client.query(`
        INSERT INTO empresas (nome, cnpj, telefone, endereco, cidade, estado, cep, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
      `, [nome, cnpj, telefone, endereco.endereco, endereco.cidade, endereco.estado, endereco.cep, 'ativa']);
      
      return result.rows[0];
    } finally {
      client.release();
    }
  }

  // Gerar dados de um cliente
  async gerarCliente(empresaId) {
    const nome = this.nomes[Math.floor(Math.random() * this.nomes.length)];
    const tipoPessoa = Math.random() > 0.7 ? 'pessoa_juridica' : 'pessoa_fisica';
    const documento = this.gerarDocumento(tipoPessoa);
    const email = `${nome.toLowerCase().replace(/\s+/g, '.')}@email.com.br`;
    const telefone = this.gerarTelefone();
    const setor = this.setores[Math.floor(Math.random() * this.setores.length)];
    const endereco = this.gerarEndereco();
    const status = Math.random() > 0.1 ? 'ativo' : 'inativo';

    const client = await pool.connect();
    try {
      const result = await client.query(`
        INSERT INTO clientes (
          empresa_id, nome, email, telefone, cpf_cnpj, tipo_pessoa, 
          setor, endereco, cidade, estado, cep, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *
      `, [
        empresaId, nome, email, telefone, documento, tipoPessoa,
        setor, endereco.endereco, endereco.cidade, endereco.estado, endereco.cep, status
      ]);
      
      return result.rows[0];
    } finally {
      client.release();
    }
  }

  // Gerar histórico financeiro para um cliente
  async gerarHistoricoFinanceiro(clienteId, quantidade = 50) {
    const client = await pool.connect();
    try {
      for (let i = 0; i < quantidade; i++) {
        const dataTransacao = new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000);
        const tipo = this.tiposTransacao[Math.floor(Math.random() * this.tiposTransacao.length)];
        const valor = (Math.random() * 50000 + 100).toFixed(2);
        const descricao = `Movimentação ${tipo} - ${new Date().toISOString().slice(0, 10)}`;

        await client.query(`
          INSERT INTO historico_financeiro (cliente_id, data_transacao, tipo_transacao, valor, descricao)
          VALUES ($1, $2, $3, $4, $5)
        `, [clienteId, dataTransacao, tipo, valor, descricao]);
      }
    } finally {
      client.release();
    }
  }

  // Gerar inadimplências para um cliente
  async gerarInadimplencias(clienteId) {
    const client = await pool.connect();
    try {
      const quantidadeInadimplencias = Math.floor(Math.random() * 5); // 0 a 4 inadimplências
      
      for (let i = 0; i < quantidadeInadimplencias; i++) {
        const valorDivida = (Math.random() * 10000 + 500).toFixed(2);
        const diasAtraso = Math.floor(Math.random() * 180) + 1;
        const dataVencimento = new Date(Date.now() - diasAtraso * 24 * 60 * 60 * 1000);
        const status = Math.random() > 0.3 ? 'pendente' : 'quitado';

        await client.query(`
          INSERT INTO inadimplencia (cliente_id, valor_divida, dias_atraso, data_vencimento, status)
          VALUES ($1, $2, $3, $4, $5)
        `, [clienteId, valorDivida, diasAtraso, dataVencimento, status]);
      }
    } finally {
      client.release();
    }
  }

  // Gerar interações para um cliente
  async gerarInteracoes(clienteId, usuarioId, quantidade = 20) {
    const client = await pool.connect();
    try {
      for (let i = 0; i < quantidade; i++) {
        const tipo = this.tiposInteracao[Math.floor(Math.random() * this.tiposInteracao.length)];
        const canal = this.canais[Math.floor(Math.random() * this.canais.length)];
        const descricao = `Contato via ${tipo} - ${canal}: Discussão sobre proposta comercial`;
        const status = Math.random() > 0.2 ? 'concluida' : 'pendente';
        const dataInteracao = new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000);

        await client.query(`
          INSERT INTO interacoes_clientes (cliente_id, usuario_id, tipo, descricao, canal, status, created_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, [clienteId, usuarioId, tipo, descricao, canal, status, dataInteracao]);
      }
    } finally {
      client.release();
    }
  }

  // Gerar dados dos bureaus para um cliente
  async gerarDadosBureaus(clienteId) {
    const client = await pool.connect();
    try {
      for (const bureau of this.bureaus) {
        const score = Math.floor(Math.random() * 400) + 300; // 300-700
        const status = score > 500 ? 'positivo' : (score > 400 ? 'neutro' : 'negativo');
        const dataConsulta = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000);

        await client.query(`
          INSERT INTO dados_bureaus (cliente_id, bureau, score, status, data_consulta)
          VALUES ($1, $2, $3, $4, $5)
        `, [clienteId, bureau, score, status, dataConsulta]);
      }
    } finally {
      client.release();
    }
  }

  // Gerar base de dados massiva
  async gerarBaseMassiva(quantidadeEmpresas = 5, clientesPorEmpresa = 500) {
    console.log('🚀 Iniciando geração de base de dados massiva...');
    console.log(`📊 Meta: ${quantidadeEmpresas} empresas com ${clientesPorEmpresa} clientes cada`);
    
    let totalClientes = 0;
    let totalTransacoes = 0;
    let totalInteracoes = 0;

    try {
      // Buscar usuário de referência
      const client = await pool.connect();
      const usuarioResult = await client.query('SELECT id FROM usuarios LIMIT 1');
      const usuarioId = usuarioResult.rows[0]?.id || 1;
      client.release();

      for (let e = 0; e < quantidadeEmpresas; e++) {
        console.log(`\n🏢 Gerando empresa ${e + 1}/${quantidadeEmpresas}...`);
        const empresa = await this.gerarEmpresa();
        
        for (let c = 0; c < clientesPorEmpresa; c++) {
          if (c % 100 === 0) {
            console.log(`   👥 Cliente ${c + 1}/${clientesPorEmpresa} da empresa ${empresa.nome}`);
          }

          const cliente = await this.gerarCliente(empresa.id);
          totalClientes++;

          // Gerar dados relacionados
          const quantTransacoes = Math.floor(Math.random() * 100) + 20;
          await this.gerarHistoricoFinanceiro(cliente.id, quantTransacoes);
          totalTransacoes += quantTransacoes;

          await this.gerarInadimplencias(cliente.id);

          const quantInteracoes = Math.floor(Math.random() * 30) + 5;
          await this.gerarInteracoes(cliente.id, usuarioId, quantInteracoes);
          totalInteracoes += quantInteracoes;

          await this.gerarDadosBureaus(cliente.id);
        }
      }

      console.log('\n🎉 ========================================');
      console.log('   BASE DE DADOS MASSIVA GERADA!');
      console.log('🎉 ========================================');
      console.log(`📊 Total de empresas: ${quantidadeEmpresas}`);
      console.log(`👥 Total de clientes: ${totalClientes.toLocaleString()}`);
      console.log(`💰 Total de transações: ${totalTransacoes.toLocaleString()}`);
      console.log(`📞 Total de interações: ${totalInteracoes.toLocaleString()}`);
      console.log(`🏦 Total de consultas bureaus: ${(totalClientes * 4).toLocaleString()}`);
      console.log('🎉 ========================================\n');

    } catch (error) {
      console.error('❌ Erro ao gerar base massiva:', error);
    }
  }

  // Limpar dados existentes (CUIDADO!)
  async limparDados() {
    console.log('⚠️  LIMPANDO DADOS EXISTENTES...');
    const client = await pool.connect();
    try {
      await client.query('TRUNCATE TABLE dados_bureaus CASCADE');
      await client.query('TRUNCATE TABLE interacoes_clientes CASCADE');
      await client.query('TRUNCATE TABLE inadimplencia CASCADE');
      await client.query('TRUNCATE TABLE historico_financeiro CASCADE');
      await client.query('TRUNCATE TABLE scores_risco CASCADE');
      await client.query('TRUNCATE TABLE clientes CASCADE');
      await client.query('DELETE FROM empresas WHERE id > 1'); // Manter empresa demo
      console.log('✅ Dados limpos com sucesso!');
    } finally {
      client.release();
    }
  }

  // Mostrar estatísticas da base
  async mostrarEstatisticas() {
    const client = await pool.connect();
    try {
      const empresas = await client.query('SELECT COUNT(*) as total FROM empresas');
      const clientes = await client.query('SELECT COUNT(*) as total FROM clientes');
      const transacoes = await client.query('SELECT COUNT(*) as total FROM historico_financeiro');
      const inadimplencias = await client.query('SELECT COUNT(*) as total FROM inadimplencia');
      const interacoes = await client.query('SELECT COUNT(*) as total FROM interacoes_clientes');
      const bureaus = await client.query('SELECT COUNT(*) as total FROM dados_bureaus');
      const scores = await client.query('SELECT COUNT(*) as total FROM scores_risco');

      console.log('\n📊 ========================================');
      console.log('   ESTATÍSTICAS DA BASE DE DADOS');
      console.log('📊 ========================================');
      console.log(`🏢 Empresas: ${empresas.rows[0].total}`);
      console.log(`👥 Clientes: ${parseInt(clientes.rows[0].total).toLocaleString()}`);
      console.log(`💰 Transações Financeiras: ${parseInt(transacoes.rows[0].total).toLocaleString()}`);
      console.log(`⚠️  Inadimplências: ${parseInt(inadimplencias.rows[0].total).toLocaleString()}`);
      console.log(`📞 Interações: ${parseInt(interacoes.rows[0].total).toLocaleString()}`);
      console.log(`🏦 Consultas Bureaus: ${parseInt(bureaus.rows[0].total).toLocaleString()}`);
      console.log(`📈 Análises de Risco: ${parseInt(scores.rows[0].total).toLocaleString()}`);
      console.log('📊 ========================================\n');
    } finally {
      client.release();
    }
  }
}

// Script de execução
async function main() {
  const generator = new MassiveDataGenerator();
  
  const args = process.argv.slice(2);
  const comando = args[0];

  switch (comando) {
    case 'gerar':
      const empresas = parseInt(args[1]) || 5;
      const clientesPorEmpresa = parseInt(args[2]) || 500;
      await generator.gerarBaseMassiva(empresas, clientesPorEmpresa);
      break;
      
    case 'limpar':
      await generator.limparDados();
      break;
      
    case 'stats':
      await generator.mostrarEstatisticas();
      break;
      
    default:
      console.log('🎯 ========================================');
      console.log('   GERADOR DE BASE DE DADOS MASSIVA');
      console.log('🎯 ========================================');
      console.log('');
      console.log('📝 Comandos disponíveis:');
      console.log('');
      console.log('🚀 Gerar dados:');
      console.log('   node massive-data-generator.js gerar [empresas] [clientes]');
      console.log('   Exemplo: node massive-data-generator.js gerar 10 1000');
      console.log('');
      console.log('📊 Ver estatísticas:');
      console.log('   node massive-data-generator.js stats');
      console.log('');
      console.log('🗑️  Limpar dados (CUIDADO!):');
      console.log('   node massive-data-generator.js limpar');
      console.log('');
      console.log('💡 Exemplos de uso:');
      console.log('   • 5 empresas, 500 clientes cada = 2.500 clientes');
      console.log('   • 10 empresas, 1000 clientes cada = 10.000 clientes');
      console.log('   • 20 empresas, 2000 clientes cada = 40.000 clientes');
      console.log('🎯 ========================================');
      break;
  }
  
  process.exit(0);
}

main().catch(console.error);