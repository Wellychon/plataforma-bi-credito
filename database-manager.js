// Gerenciador de Base de Dados - Plataforma BI
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'plataforma_bi',
  user: 'bi_user',
  password: 'bi_password',
});

class DatabaseManager {
  constructor() {
    this.pool = pool;
  }

  // Listar todas as tabelas e suas contagens
  async listarTabelas() {
    try {
      const client = await this.pool.connect();
      
      const result = await client.query(`
        SELECT 
          t.table_name,
          (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as colunas,
          COALESCE(pg_stat.n_tup_ins, 0) as registros_inseridos,
          COALESCE(pg_stat.n_tup_upd, 0) as registros_atualizados,
          COALESCE(pg_stat.n_tup_del, 0) as registros_deletados,
          pg_size_pretty(pg_total_relation_size(pgc.oid)) as tamanho
        FROM information_schema.tables t
        LEFT JOIN pg_class pgc ON pgc.relname = t.table_name
        LEFT JOIN pg_stat_user_tables pg_stat ON pg_stat.relname = t.table_name
        WHERE t.table_schema = 'public'
          AND t.table_type = 'BASE TABLE'
        ORDER BY t.table_name
      `);

      client.release();
      return result.rows;
    } catch (error) {
      console.error('Erro ao listar tabelas:', error.message);
      return [];
    }
  }

  // Contar registros em cada tabela
  async contarRegistros() {
    try {
      const client = await this.pool.connect();
      
      const tabelas = ['usuarios', 'empresas', 'clientes', 'scores_risco', 
                      'historico_financeiro', 'inadimplencia', 
                      'interacoes_clientes', 'dados_bureaus'];
      
      const contagens = {};
      
      for (const tabela of tabelas) {
        try {
          const result = await client.query(`SELECT COUNT(*) as total FROM ${tabela}`);
          contagens[tabela] = parseInt(result.rows[0].total);
        } catch (error) {
          contagens[tabela] = `Erro: ${error.message}`;
        }
      }
      
      client.release();
      return contagens;
    } catch (error) {
      console.error('Erro ao contar registros:', error.message);
      return {};
    }
  }

  // Ver dados de uma tabela específica
  async verTabela(nomeTabela, limite = 10) {
    try {
      const client = await this.pool.connect();
      
      const result = await client.query(`
        SELECT * FROM ${nomeTabela} 
        ORDER BY created_at DESC NULLS LAST 
        LIMIT $1
      `, [limite]);

      client.release();
      return result.rows;
    } catch (error) {
      console.error(`Erro ao ver tabela ${nomeTabela}:`, error.message);
      return [];
    }
  }

  // Exportar dados para JSON
  async exportarTabelaJSON(nomeTabela, arquivo = null) {
    try {
      const client = await this.pool.connect();
      
      const result = await client.query(`SELECT * FROM ${nomeTabela}`);
      client.release();

      const dados = {
        tabela: nomeTabela,
        total_registros: result.rows.length,
        exportado_em: new Date().toISOString(),
        dados: result.rows
      };

      const nomeArquivo = arquivo || `${nomeTabela}_export_${Date.now()}.json`;
      const caminhoArquivo = path.join(__dirname, 'exports', nomeArquivo);

      // Criar diretório se não existir
      const dirExports = path.join(__dirname, 'exports');
      if (!fs.existsSync(dirExports)) {
        fs.mkdirSync(dirExports, { recursive: true });
      }

      fs.writeFileSync(caminhoArquivo, JSON.stringify(dados, null, 2));
      
      return {
        sucesso: true,
        arquivo: caminhoArquivo,
        registros: result.rows.length
      };
    } catch (error) {
      console.error(`Erro ao exportar ${nomeTabela}:`, error.message);
      return { sucesso: false, erro: error.message };
    }
  }

  // Buscar clientes por critérios
  async buscarClientes(filtros = {}) {
    try {
      const client = await this.pool.connect();
      
      let query = `
        SELECT c.*, 
               e.nome as empresa_nome,
               (SELECT COUNT(*) FROM scores_risco sr WHERE sr.cliente_id = c.id) as total_analises,
               (SELECT AVG(score_credito) FROM scores_risco sr WHERE sr.cliente_id = c.id) as score_medio,
               (SELECT SUM(valor) FROM historico_financeiro hf WHERE hf.cliente_id = c.id) as volume_transacional
        FROM clientes c
        LEFT JOIN empresas e ON c.empresa_id = e.id
        WHERE 1=1
      `;
      
      const params = [];
      let paramCount = 0;
      
      if (filtros.setor) {
        paramCount++;
        query += ` AND c.setor = $${paramCount}`;
        params.push(filtros.setor);
      }
      
      if (filtros.status) {
        paramCount++;
        query += ` AND c.status = $${paramCount}`;
        params.push(filtros.status);
      }
      
      if (filtros.empresa_id) {
        paramCount++;
        query += ` AND c.empresa_id = $${paramCount}`;
        params.push(filtros.empresa_id);
      }
      
      query += ` ORDER BY c.created_at DESC LIMIT 50`;
      
      const result = await client.query(query, params);
      client.release();
      
      return result.rows;
    } catch (error) {
      console.error('Erro ao buscar clientes:', error.message);
      return [];
    }
  }

  // Estatísticas gerais
  async estatisticasGerais() {
    try {
      const client = await this.pool.connect();
      
      const stats = {
        clientes: {},
        financeiro: {},
        risco: {},
        inadimplencia: {}
      };

      // Estatísticas de clientes
      const clientesStats = await client.query(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN status = 'ativo' THEN 1 END) as ativos,
          COUNT(CASE WHEN tipo_pessoa = 'pessoa_fisica' THEN 1 END) as pf,
          COUNT(CASE WHEN tipo_pessoa = 'pessoa_juridica' THEN 1 END) as pj,
          setor,
          COUNT(*) as por_setor
        FROM clientes 
        GROUP BY setor
      `);

      // Estatísticas financeiras
      const financeiroStats = await client.query(`
        SELECT 
          COUNT(*) as total_transacoes,
          SUM(valor) as volume_total,
          AVG(valor) as ticket_medio,
          MAX(valor) as maior_transacao,
          MIN(valor) as menor_transacao
        FROM historico_financeiro
      `);

      // Estatísticas de risco
      const riscoStats = await client.query(`
        SELECT 
          classificacao_risco,
          COUNT(*) as quantidade,
          AVG(score_credito) as score_medio,
          SUM(limite_credito_sugerido) as limite_total
        FROM scores_risco
        GROUP BY classificacao_risco
      `);

      // Estatísticas de inadimplência
      const inadimplenciaStats = await client.query(`
        SELECT 
          COUNT(*) as total_casos,
          SUM(valor_divida) as valor_total,
          AVG(dias_atraso) as media_atraso,
          COUNT(CASE WHEN status = 'pendente' THEN 1 END) as pendentes,
          COUNT(CASE WHEN status = 'pago' THEN 1 END) as pagos
        FROM inadimplencia
      `);

      client.release();

      return {
        clientes: clientesStats.rows,
        financeiro: financeiroStats.rows[0] || {},
        risco: riscoStats.rows,
        inadimplencia: inadimplenciaStats.rows[0] || {}
      };
    } catch (error) {
      console.error('Erro ao gerar estatísticas:', error.message);
      return {};
    }
  }

  // Backup completo do banco
  async backupCompleto() {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const nomeBackup = `backup_completo_${timestamp}.json`;
      
      const tabelas = ['usuarios', 'empresas', 'clientes', 'scores_risco', 
                      'historico_financeiro', 'inadimplencia', 
                      'interacoes_clientes', 'dados_bureaus'];
      
      const backup = {
        criado_em: new Date().toISOString(),
        versao: '1.0.0',
        tabelas: {}
      };

      const client = await this.pool.connect();
      
      for (const tabela of tabelas) {
        try {
          const result = await client.query(`SELECT * FROM ${tabela}`);
          backup.tabelas[tabela] = {
            total_registros: result.rows.length,
            dados: result.rows
          };
        } catch (error) {
          backup.tabelas[tabela] = {
            erro: error.message
          };
        }
      }
      
      client.release();

      // Salvar backup
      const dirBackup = path.join(__dirname, 'backups');
      if (!fs.existsSync(dirBackup)) {
        fs.mkdirSync(dirBackup, { recursive: true });
      }

      const caminhoBackup = path.join(dirBackup, nomeBackup);
      fs.writeFileSync(caminhoBackup, JSON.stringify(backup, null, 2));
      
      return {
        sucesso: true,
        arquivo: caminhoBackup,
        tamanho: fs.statSync(caminhoBackup).size
      };
    } catch (error) {
      console.error('Erro ao fazer backup:', error.message);
      return { sucesso: false, erro: error.message };
    }
  }
}

// CLI Interface
async function main() {
  const dbManager = new DatabaseManager();
  
  console.log('🗄️  GERENCIADOR DE BASE DE DADOS - PLATAFORMA BI');
  console.log('================================================');
  
  const args = process.argv.slice(2);
  const comando = args[0];
  
  try {
    switch (comando) {
      case 'tabelas':
        console.log('\n📊 LISTANDO TODAS AS TABELAS:\n');
        const tabelas = await dbManager.listarTabelas();
        console.table(tabelas);
        break;
        
      case 'contar':
        console.log('\n🔢 CONTAGEM DE REGISTROS:\n');
        const contagens = await dbManager.contarRegistros();
        console.table(contagens);
        break;
        
      case 'ver':
        const tabela = args[1];
        const limite = args[2] || 10;
        if (!tabela) {
          console.log('❌ Uso: node database-manager.js ver <nome_tabela> [limite]');
          return;
        }
        console.log(`\n👀 VISUALIZANDO TABELA: ${tabela} (${limite} registros)\n`);
        const dados = await dbManager.verTabela(tabela, limite);
        console.table(dados);
        break;
        
      case 'clientes':
        console.log('\n👥 BUSCANDO CLIENTES:\n');
        const filtros = {};
        if (args[1]) filtros.setor = args[1];
        const clientes = await dbManager.buscarClientes(filtros);
        console.table(clientes.map(c => ({
          id: c.id,
          nome: c.nome,
          email: c.email,
          setor: c.setor,
          status: c.status,
          score_medio: Math.round(c.score_medio || 0),
          volume: `R$ ${(c.volume_transacional || 0).toLocaleString('pt-BR')}`
        })));
        break;
        
      case 'stats':
        console.log('\n📈 ESTATÍSTICAS GERAIS:\n');
        const stats = await dbManager.estatisticasGerais();
        console.log('FINANCEIRO:');
        console.table([stats.financeiro]);
        console.log('\nRISCO:');
        console.table(stats.risco);
        console.log('\nINADIMPLÊNCIA:');
        console.table([stats.inadimplencia]);
        break;
        
      case 'exportar':
        const tabelaExport = args[1];
        if (!tabelaExport) {
          console.log('❌ Uso: node database-manager.js exportar <nome_tabela>');
          return;
        }
        console.log(`\n💾 EXPORTANDO TABELA: ${tabelaExport}\n`);
        const resultExport = await dbManager.exportarTabelaJSON(tabelaExport);
        console.log(resultExport);
        break;
        
      case 'backup':
        console.log('\n💾 FAZENDO BACKUP COMPLETO:\n');
        const resultBackup = await dbManager.backupCompleto();
        console.log(resultBackup);
        break;
        
      default:
        console.log('\n📋 COMANDOS DISPONÍVEIS:\n');
        console.log('• node database-manager.js tabelas              - Listar todas as tabelas');
        console.log('• node database-manager.js contar               - Contar registros em cada tabela');
        console.log('• node database-manager.js ver <tabela> [limit] - Ver dados de uma tabela');
        console.log('• node database-manager.js clientes [setor]     - Buscar clientes com filtros');
        console.log('• node database-manager.js stats                - Estatísticas gerais');
        console.log('• node database-manager.js exportar <tabela>    - Exportar tabela para JSON');
        console.log('• node database-manager.js backup               - Backup completo');
        console.log('\n💡 EXEMPLOS:');
        console.log('• node database-manager.js ver clientes 20');
        console.log('• node database-manager.js clientes tecnologia');
        console.log('• node database-manager.js exportar scores_risco');
    }
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    process.exit(0);
  }
}

if (require.main === module) {
  main();
}

module.exports = DatabaseManager;