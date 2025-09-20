// Mega Gerador de Dados Fictícios - Plataforma BI
const { Pool } = require('pg');
const { faker } = require('@faker-js/faker');

// Configurar faker para português brasileiro
faker.locale = 'pt_BR';

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'plataforma_bi',
  user: 'bi_user',
  password: 'bi_password',
});

class MegaDataGenerator {
  constructor() {
    this.pool = pool;
    this.setores = [
      'tecnologia', 'varejo', 'servicos', 'industria', 'construcao',
      'educacao', 'saude', 'alimentacao', 'transporte', 'financeiro',
      'imobiliario', 'agricultura', 'turismo', 'consultoria', 'energia',
      'telecomunicacoes', 'eventos', 'moda', 'automoveis', 'quimico'
    ];
    
    this.tiposTransacao = [
      'pagamento', 'recebimento', 'transferencia', 'deposito', 'saque',
      'pix', 'boleto', 'cartao_credito', 'cartao_debito', 'financiamento'
    ];
    
    this.canaisInteracao = ['telefone', 'email', 'whatsapp', 'presencial', 'chat', 'video'];
    
    this.tiposInteracao = [
      'ligacao', 'email', 'reuniao', 'visita', 'negociacao', 
      'follow_up', 'suporte', 'venda', 'cobranca', 'consultoria'
    ];
    
    this.bureaus = ['Serasa', 'SPC', 'Receita Federal', 'Banco Central', 'CreditBureau'];
  }

  // Gerar CPF fictício válido
  gerarCPF() {
    const nums = [];
    for (let i = 0; i < 9; i++) {
      nums.push(Math.floor(Math.random() * 9));
    }
    
    // Calcular dígitos verificadores
    let sum1 = 0, sum2 = 0;
    for (let i = 0; i < 9; i++) {
      sum1 += nums[i] * (10 - i);
      sum2 += nums[i] * (11 - i);
    }
    
    const digit1 = (sum1 * 10) % 11;
    nums.push(digit1 < 10 ? digit1 : 0);
    sum2 += nums[9] * 2;
    
    const digit2 = (sum2 * 10) % 11;
    nums.push(digit2 < 10 ? digit2 : 0);
    
    return nums.join('').replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  }

  // Gerar CNPJ fictício válido
  gerarCNPJ() {
    const nums = [];
    for (let i = 0; i < 12; i++) {
      nums.push(Math.floor(Math.random() * 9));
    }
    
    // Simplificado - apenas formato
    return nums.join('').replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  }

  // Gerar empresas fictícias
  async gerarEmpresas(quantidade = 50) {
    console.log(`📊 Gerando ${quantidade} empresas fictícias...`);
    
    const client = await this.pool.connect();
    const empresas = [];
    
    try {
      await client.query('BEGIN');
      
      for (let i = 0; i < quantidade; i++) {
        const empresa = {
          nome: faker.company.name(),
          cnpj: this.gerarCNPJ(),
          email: faker.internet.email().toLowerCase(),
          telefone: faker.phone.number('(##) ####-####'),
          endereco: JSON.stringify({
            rua: faker.address.streetAddress(),
            cidade: faker.address.city(),
            estado: faker.address.state(),
            cep: faker.address.zipCode('##.###-###')
          }),
          setor: faker.helpers.arrayElement(this.setores),
          ativo: faker.datatype.boolean(0.9) // 90% ativas
        };
        
        const result = await client.query(`
          INSERT INTO empresas (nome, cnpj, email, telefone, endereco, setor, ativo, created_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          RETURNING id
        `, [
          empresa.nome, empresa.cnpj, empresa.email, empresa.telefone,
          empresa.endereco, empresa.setor, empresa.ativo,
          faker.date.between('2020-01-01', '2025-09-20')
        ]);
        
        empresas.push({ ...empresa, id: result.rows[0].id });
      }
      
      await client.query('COMMIT');
      console.log(`✅ ${quantidade} empresas geradas com sucesso!`);
      
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('❌ Erro ao gerar empresas:', error.message);
    } finally {
      client.release();
    }
    
    return empresas;
  }

  // Gerar clientes fictícios em massa
  async gerarClientes(quantidade = 500, empresas = null) {
    console.log(`👥 Gerando ${quantidade} clientes fictícios...`);
    
    const client = await this.pool.connect();
    
    // Buscar empresas se não fornecidas
    if (!empresas) {
      const empresasResult = await client.query('SELECT id FROM empresas LIMIT 10');
      empresas = empresasResult.rows;
    }
    
    if (empresas.length === 0) {
      console.log('❌ Nenhuma empresa encontrada. Gere empresas primeiro.');
      client.release();
      return [];
    }
    
    const clientes = [];
    
    try {
      await client.query('BEGIN');
      
      for (let i = 0; i < quantidade; i++) {
        const tipoPessoa = faker.helpers.arrayElement(['pessoa_fisica', 'pessoa_juridica']);
        const empresa = faker.helpers.arrayElement(empresas);
        
        const cliente = {
          nome: tipoPessoa === 'pessoa_fisica' ? 
                faker.name.fullName() : 
                faker.company.name(),
          email: faker.internet.email().toLowerCase(),
          telefone: faker.phone.number('(##) #####-####'),
          cpf_cnpj: tipoPessoa === 'pessoa_fisica' ? this.gerarCPF() : this.gerarCNPJ(),
          tipo_pessoa: tipoPessoa,
          endereco: JSON.stringify({
            rua: faker.address.streetAddress(),
            numero: faker.datatype.number({ min: 1, max: 9999 }),
            bairro: faker.address.cityName(),
            cidade: faker.address.city(),
            estado: faker.address.stateAbbr(),
            cep: faker.address.zipCode('##.###-###')
          }),
          setor: faker.helpers.arrayElement(this.setores),
          empresa_id: empresa.id,
          status: faker.helpers.arrayElement(['ativo', 'inativo', 'suspenso']),
          data_nascimento: tipoPessoa === 'pessoa_fisica' ? 
                          faker.date.between('1950-01-01', '2000-12-31') : null,
          renda: faker.datatype.number({ min: 2000, max: 50000 }),
          profissao: tipoPessoa === 'pessoa_fisica' ? faker.name.jobTitle() : null
        };
        
        const result = await client.query(`
          INSERT INTO clientes (
            nome, email, telefone, cpf_cnpj, tipo_pessoa, endereco, 
            setor, empresa_id, status, data_nascimento, renda, profissao,
            created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
          RETURNING id
        `, [
          cliente.nome, cliente.email, cliente.telefone, cliente.cpf_cnpj,
          cliente.tipo_pessoa, cliente.endereco, cliente.setor, cliente.empresa_id,
          cliente.status, cliente.data_nascimento, cliente.renda, cliente.profissao,
          faker.date.between('2020-01-01', '2025-09-20'),
          faker.date.between('2025-01-01', '2025-09-20')
        ]);
        
        clientes.push({ ...cliente, id: result.rows[0].id });
        
        if ((i + 1) % 100 === 0) {
          console.log(`   ${i + 1}/${quantidade} clientes processados...`);
        }
      }
      
      await client.query('COMMIT');
      console.log(`✅ ${quantidade} clientes gerados com sucesso!`);
      
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('❌ Erro ao gerar clientes:', error.message);
    } finally {
      client.release();
    }
    
    return clientes;
  }

  // Gerar histórico financeiro massivo
  async gerarHistoricoFinanceiro(quantidade = 5000, clientes = null) {
    console.log(`💰 Gerando ${quantidade} transações financeiras...`);
    
    const client = await this.pool.connect();
    
    if (!clientes) {
      const clientesResult = await client.query('SELECT id FROM clientes LIMIT 200');
      clientes = clientesResult.rows;
    }
    
    if (clientes.length === 0) {
      console.log('❌ Nenhum cliente encontrado.');
      client.release();
      return [];
    }
    
    try {
      await client.query('BEGIN');
      
      for (let i = 0; i < quantidade; i++) {
        const cliente = faker.helpers.arrayElement(clientes);
        const isReceita = faker.datatype.boolean(0.7); // 70% receitas
        
        const transacao = {
          cliente_id: cliente.id,
          tipo_transacao: faker.helpers.arrayElement(this.tiposTransacao),
          valor: isReceita ? 
                 faker.datatype.number({ min: 100, max: 50000, precision: 0.01 }) :
                 -faker.datatype.number({ min: 50, max: 20000, precision: 0.01 }),
          descricao: faker.commerce.productDescription(),
          data_transacao: faker.date.between('2020-01-01', '2025-09-20'),
          status: faker.helpers.arrayElement(['concluida', 'pendente', 'cancelada']),
          categoria: faker.helpers.arrayElement([
            'vendas', 'servicos', 'produtos', 'consultorias', 'assinatura',
            'despesas', 'impostos', 'fornecedores', 'marketing', 'investimento'
          ])
        };
        
        await client.query(`
          INSERT INTO historico_financeiro (
            cliente_id, tipo_transacao, valor, descricao, 
            data_transacao, status, categoria, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `, [
          transacao.cliente_id, transacao.tipo_transacao, transacao.valor,
          transacao.descricao, transacao.data_transacao, transacao.status,
          transacao.categoria, faker.date.recent(30)
        ]);
        
        if ((i + 1) % 500 === 0) {
          console.log(`   ${i + 1}/${quantidade} transações processadas...`);
        }
      }
      
      await client.query('COMMIT');
      console.log(`✅ ${quantidade} transações geradas com sucesso!`);
      
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('❌ Erro ao gerar histórico financeiro:', error.message);
    } finally {
      client.release();
    }
  }

  // Gerar interações em massa
  async gerarInteracoes(quantidade = 2000, clientes = null) {
    console.log(`📞 Gerando ${quantidade} interações com clientes...`);
    
    const client = await this.pool.connect();
    
    if (!clientes) {
      const clientesResult = await client.query('SELECT id FROM clientes LIMIT 200');
      clientes = clientesResult.rows;
    }
    
    // Buscar usuários
    const usuariosResult = await client.query('SELECT id FROM usuarios LIMIT 20');
    const usuarios = usuariosResult.rows;
    
    if (clientes.length === 0 || usuarios.length === 0) {
      console.log('❌ Clientes ou usuários não encontrados.');
      client.release();
      return [];
    }
    
    try {
      await client.query('BEGIN');
      
      for (let i = 0; i < quantidade; i++) {
        const cliente = faker.helpers.arrayElement(clientes);
        const usuario = faker.helpers.arrayElement(usuarios);
        
        const interacao = {
          cliente_id: cliente.id,
          usuario_id: usuario.id,
          tipo: faker.helpers.arrayElement(this.tiposInteracao),
          canal: faker.helpers.arrayElement(this.canaisInteracao),
          descricao: faker.lorem.sentences(faker.datatype.number({ min: 1, max: 3 })),
          duracao: faker.datatype.number({ min: 5, max: 120 }), // minutos
          status: faker.helpers.arrayElement(['concluida', 'pendente', 'agendada']),
          resultado: faker.helpers.arrayElement([
            'positivo', 'negativo', 'neutro', 'agendamento', 'venda',
            'suporte', 'informacao', 'reclamacao', 'elogio'
          ])
        };
        
        await client.query(`
          INSERT INTO interacoes_clientes (
            cliente_id, usuario_id, tipo, canal, descricao,
            duracao, status, resultado, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `, [
          interacao.cliente_id, interacao.usuario_id, interacao.tipo,
          interacao.canal, interacao.descricao, interacao.duracao,
          interacao.status, interacao.resultado,
          faker.date.between('2024-01-01', '2025-09-20')
        ]);
        
        if ((i + 1) % 200 === 0) {
          console.log(`   ${i + 1}/${quantidade} interações processadas...`);
        }
      }
      
      await client.query('COMMIT');
      console.log(`✅ ${quantidade} interações geradas com sucesso!`);
      
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('❌ Erro ao gerar interações:', error.message);
    } finally {
      client.release();
    }
  }

  // Gerar dados de bureaus
  async gerarDadosBureaus(quantidade = 1000, clientes = null) {
    console.log(`🏦 Gerando ${quantidade} consultas aos bureaus...`);
    
    const client = await this.pool.connect();
    
    if (!clientes) {
      const clientesResult = await client.query('SELECT id, cpf_cnpj FROM clientes LIMIT 200');
      clientes = clientesResult.rows;
    }
    
    try {
      await client.query('BEGIN');
      
      for (let i = 0; i < quantidade; i++) {
        const cliente = faker.helpers.arrayElement(clientes);
        const bureau = faker.helpers.arrayElement(this.bureaus);
        
        const dadosBureau = {
          cliente_id: cliente.id,
          cpf_cnpj: cliente.cpf_cnpj,
          bureau: bureau,
          score: faker.datatype.number({ min: 100, max: 950 }),
          status: faker.helpers.arrayElement(['positivo', 'negativo', 'restrito']),
          restricoes: faker.datatype.number({ min: 0, max: 15 }),
          dados_detalhados: JSON.stringify({
            protestos: faker.datatype.number({ min: 0, max: 5 }),
            negativacoes: faker.datatype.number({ min: 0, max: 8 }),
            cheques_devolvidos: faker.datatype.number({ min: 0, max: 3 }),
            cartoes_credito: faker.datatype.number({ min: 0, max: 10 }),
            renda_presumida: faker.datatype.number({ min: 2000, max: 100000 }),
            idade_relacionamento: faker.datatype.number({ min: 1, max: 20 }),
            ultima_consulta: faker.date.recent(90).toISOString()
          })
        };
        
        await client.query(`
          INSERT INTO dados_bureaus (
            cliente_id, cpf_cnpj, bureau, score, status,
            restricoes, dados_detalhados, data_consulta, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `, [
          dadosBureau.cliente_id, dadosBureau.cpf_cnpj, dadosBureau.bureau,
          dadosBureau.score, dadosBureau.status, dadosBureau.restricoes,
          dadosBureau.dados_detalhados, 
          faker.date.between('2024-01-01', '2025-09-20'),
          faker.date.recent(30)
        ]);
        
        if ((i + 1) % 100 === 0) {
          console.log(`   ${i + 1}/${quantidade} consultas processadas...`);
        }
      }
      
      await client.query('COMMIT');
      console.log(`✅ ${quantidade} consultas aos bureaus geradas!`);
      
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('❌ Erro ao gerar dados dos bureaus:', error.message);
    } finally {
      client.release();
    }
  }

  // Gerar casos de inadimplência
  async gerarInadimplencias(quantidade = 300, clientes = null) {
    console.log(`⚠️ Gerando ${quantidade} casos de inadimplência...`);
    
    const client = await this.pool.connect();
    
    if (!clientes) {
      const clientesResult = await client.query('SELECT id FROM clientes LIMIT 150');
      clientes = clientesResult.rows;
    }
    
    try {
      await client.query('BEGIN');
      
      for (let i = 0; i < quantidade; i++) {
        const cliente = faker.helpers.arrayElement(clientes);
        const dataVencimento = faker.date.between('2023-01-01', '2025-08-01');
        const diasAtraso = Math.floor((new Date() - dataVencimento) / (1000 * 60 * 60 * 24));
        
        const inadimplencia = {
          cliente_id: cliente.id,
          valor_divida: faker.datatype.number({ min: 500, max: 100000, precision: 0.01 }),
          data_vencimento: dataVencimento,
          dias_atraso: Math.max(0, diasAtraso),
          status: faker.helpers.arrayElement(['pendente', 'negociacao', 'pago', 'cancelado']),
          tipo_divida: faker.helpers.arrayElement([
            'cartao_credito', 'financiamento', 'emprestimo', 'conta_corrente',
            'cheque_especial', 'fornecedor', 'servicos', 'produtos'
          ]),
          juros_mora: faker.datatype.number({ min: 0.5, max: 15, precision: 0.01 }),
          multa: faker.datatype.number({ min: 0, max: 5000, precision: 0.01 })
        };
        
        await client.query(`
          INSERT INTO inadimplencia (
            cliente_id, valor_divida, data_vencimento, dias_atraso,
            status, tipo_divida, juros_mora, multa, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `, [
          inadimplencia.cliente_id, inadimplencia.valor_divida,
          inadimplencia.data_vencimento, inadimplencia.dias_atraso,
          inadimplencia.status, inadimplencia.tipo_divida,
          inadimplencia.juros_mora, inadimplencia.multa,
          faker.date.recent(180)
        ]);
        
        if ((i + 1) % 50 === 0) {
          console.log(`   ${i + 1}/${quantidade} inadimplências processadas...`);
        }
      }
      
      await client.query('COMMIT');
      console.log(`✅ ${quantidade} casos de inadimplência gerados!`);
      
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('❌ Erro ao gerar inadimplências:', error.message);
    } finally {
      client.release();
    }
  }

  // Função principal para gerar TUDO
  async gerarTodosDados(config = {}) {
    const defaultConfig = {
      empresas: 100,
      clientes: 1000,
      transacoes: 10000,
      interacoes: 5000,
      bureaus: 2000,
      inadimplencias: 500
    };
    
    const final = { ...defaultConfig, ...config };
    
    console.log('🚀 MEGA GERAÇÃO DE DADOS FICTÍCIOS');
    console.log('=================================');
    console.log(`📊 ${final.empresas} empresas`);
    console.log(`👥 ${final.clientes} clientes`);
    console.log(`💰 ${final.transacoes} transações`);
    console.log(`📞 ${final.interacoes} interações`);
    console.log(`🏦 ${final.bureaus} consultas bureaus`);
    console.log(`⚠️ ${final.inadimplencias} inadimplências`);
    console.log('=================================\n');
    
    const inicio = Date.now();
    
    // Gerar empresas
    const empresas = await this.gerarEmpresas(final.empresas);
    
    // Gerar clientes
    const clientes = await this.gerarClientes(final.clientes, empresas);
    
    // Gerar transações financeiras
    await this.gerarHistoricoFinanceiro(final.transacoes, clientes);
    
    // Gerar interações
    await this.gerarInteracoes(final.interacoes, clientes);
    
    // Gerar dados bureaus
    await this.gerarDadosBureaus(final.bureaus, clientes);
    
    // Gerar inadimplências
    await this.gerarInadimplencias(final.inadimplencias, clientes);
    
    const tempo = (Date.now() - inicio) / 1000;
    
    console.log('\n🎉 GERAÇÃO COMPLETA!');
    console.log(`⏱️ Tempo total: ${tempo.toFixed(2)}s`);
    console.log('=================================');
  }
}

// CLI Interface
async function main() {
  // Verificar se @faker-js/faker está instalado
  try {
    require('@faker-js/faker');
  } catch (error) {
    console.log('❌ Por favor, instale o @faker-js/faker:');
    console.log('npm install @faker-js/faker');
    return;
  }
  
  const generator = new MegaDataGenerator();
  const args = process.argv.slice(2);
  const comando = args[0];
  
  switch (comando) {
    case 'empresas':
      const qtdEmpresas = parseInt(args[1]) || 50;
      await generator.gerarEmpresas(qtdEmpresas);
      break;
      
    case 'clientes':
      const qtdClientes = parseInt(args[1]) || 500;
      await generator.gerarClientes(qtdClientes);
      break;
      
    case 'transacoes':
      const qtdTransacoes = parseInt(args[1]) || 2000;
      await generator.gerarHistoricoFinanceiro(qtdTransacoes);
      break;
      
    case 'interacoes':
      const qtdInteracoes = parseInt(args[1]) || 1000;
      await generator.gerarInteracoes(qtdInteracoes);
      break;
      
    case 'bureaus':
      const qtdBureaus = parseInt(args[1]) || 500;
      await generator.gerarDadosBureaus(qtdBureaus);
      break;
      
    case 'inadimplencias':
      const qtdInadim = parseInt(args[1]) || 200;
      await generator.gerarInadimplencias(qtdInadim);
      break;
      
    case 'mega':
      const config = {};
      if (args[1]) config.empresas = parseInt(args[1]);
      if (args[2]) config.clientes = parseInt(args[2]);
      if (args[3]) config.transacoes = parseInt(args[3]);
      await generator.gerarTodosDados(config);
      break;
      
    default:
      console.log('\n🎲 MEGA GERADOR DE DADOS FICTÍCIOS\n');
      console.log('📋 COMANDOS DISPONÍVEIS:\n');
      console.log('• node mega-data-generator.js empresas [qtd]     - Gerar empresas');
      console.log('• node mega-data-generator.js clientes [qtd]     - Gerar clientes');
      console.log('• node mega-data-generator.js transacoes [qtd]   - Gerar transações');
      console.log('• node mega-data-generator.js interacoes [qtd]   - Gerar interações');
      console.log('• node mega-data-generator.js bureaus [qtd]      - Gerar dados bureaus');
      console.log('• node mega-data-generator.js inadimplencias [qtd] - Gerar inadimplências');
      console.log('• node mega-data-generator.js mega [emp] [cli] [trans] - Gerar TUDO');
      console.log('\n💡 EXEMPLOS:');
      console.log('• node mega-data-generator.js clientes 1000');
      console.log('• node mega-data-generator.js mega 50 500 5000');
      console.log('\n⚠️ REQUISITO: npm install @faker-js/faker');
  }
  
  process.exit(0);
}

if (require.main === module) {
  main();
}

module.exports = MegaDataGenerator;