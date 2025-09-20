// Sistema de Geração de Relatórios - Plataforma BI
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const fs = require('fs');
const path = require('path');

class ReportsGenerator {
  constructor(pool) {
    this.pool = pool;
    this.reportsDir = path.join(__dirname, 'reports');
    
    // Criar diretório de relatórios se não existir
    if (!fs.existsSync(this.reportsDir)) {
      fs.mkdirSync(this.reportsDir, { recursive: true });
    }
  }

  // Relatório de Clientes em PDF
  async gerarRelatorioClientesPDF(empresaId, filtros = {}) {
    try {
      const client = await this.pool.connect();
      
      let query = `
        SELECT c.*, 
               COUNT(sr.id) as total_analises,
               AVG(sr.score_credito) as score_medio,
               SUM(hf.valor) as volume_transacional
        FROM clientes c
        LEFT JOIN scores_risco sr ON c.id = sr.cliente_id
        LEFT JOIN historico_financeiro hf ON c.id = hf.cliente_id
        WHERE c.empresa_id = $1
      `;
      
      const params = [empresaId];
      
      if (filtros.setor) {
        query += ` AND c.setor = $${params.length + 1}`;
        params.push(filtros.setor);
      }
      
      query += ` GROUP BY c.id ORDER BY c.nome`;
      
      const result = await client.query(query, params);
      client.release();

      // Criar PDF
      const doc = new PDFDocument({ margin: 50 });
      const filename = `relatorio-clientes-${Date.now()}.pdf`;
      const filepath = path.join(this.reportsDir, filename);
      
      doc.pipe(fs.createWriteStream(filepath));

      // Cabeçalho
      doc.fontSize(20)
         .text('Relatório de Clientes', { align: 'center' });
      
      doc.fontSize(12)
         .text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, { align: 'center' })
         .moveDown();

      // Resumo
      doc.fontSize(14)
         .text('Resumo Executivo', { underline: true })
         .moveDown();
      
      doc.fontSize(12)
         .text(`Total de Clientes: ${result.rows.length}`)
         .text(`Score Médio: ${this.calcularScoreMedio(result.rows).toFixed(0)}`)
         .text(`Volume Transacional Total: R$ ${this.calcularVolumeTotal(result.rows).toLocaleString('pt-BR')}`)
         .moveDown();

      // Lista de clientes
      doc.fontSize(14)
         .text('Lista de Clientes', { underline: true })
         .moveDown();

      result.rows.forEach((cliente, index) => {
        if (doc.y > 700) {
          doc.addPage();
        }

        doc.fontSize(12)
           .text(`${index + 1}. ${cliente.nome}`)
           .text(`   Email: ${cliente.email}`)
           .text(`   Telefone: ${cliente.telefone || 'N/A'}`)
           .text(`   Setor: ${cliente.setor}`)
           .text(`   Score Médio: ${cliente.score_medio ? Math.round(cliente.score_medio) : 'N/A'}`)
           .text(`   Total de Análises: ${cliente.total_analises}`)
           .text(`   Volume Transacional: R$ ${(cliente.volume_transacional || 0).toLocaleString('pt-BR')}`)
           .moveDown();
      });

      doc.end();

      return {
        filename,
        filepath,
        tipo: 'pdf',
        totalClientes: result.rows.length
      };

    } catch (error) {
      throw new Error(`Erro ao gerar relatório PDF: ${error.message}`);
    }
  }

  // Relatório de Análise de Risco em Excel
  async gerarRelatorioRiscoExcel(empresaId, filtros = {}) {
    try {
      const client = await this.pool.connect();
      
      const query = `
        SELECT c.nome, c.email, c.setor, c.telefone,
               sr.score_credito, sr.classificacao_risco,
               sr.limite_credito_sugerido, sr.taxa_juros_sugerida,
               sr.created_at as data_analise,
               COUNT(i.id) as total_inadimplencias,
               AVG(hf.valor) as ticket_medio
        FROM clientes c
        LEFT JOIN scores_risco sr ON c.id = sr.cliente_id
        LEFT JOIN inadimplencia i ON c.id = i.cliente_id
        LEFT JOIN historico_financeiro hf ON c.id = hf.cliente_id
        WHERE c.empresa_id = $1
        GROUP BY c.id, sr.id
        ORDER BY sr.score_credito DESC
      `;
      
      const result = await client.query(query, [empresaId]);
      client.release();

      // Criar Excel
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Análise de Risco');

      // Cabeçalhos
      worksheet.columns = [
        { header: 'Cliente', key: 'nome', width: 25 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Setor', key: 'setor', width: 15 },
        { header: 'Telefone', key: 'telefone', width: 15 },
        { header: 'Score', key: 'score_credito', width: 10 },
        { header: 'Classificação', key: 'classificacao_risco', width: 15 },
        { header: 'Limite Sugerido', key: 'limite_credito_sugerido', width: 15 },
        { header: 'Taxa Juros %', key: 'taxa_juros_sugerida', width: 12 },
        { header: 'Data Análise', key: 'data_analise', width: 15 },
        { header: 'Inadimplências', key: 'total_inadimplencias', width: 12 },
        { header: 'Ticket Médio', key: 'ticket_medio', width: 15 }
      ];

      // Estilizar cabeçalhos
      worksheet.getRow(1).font = { bold: true };
      worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' }
      };

      // Adicionar dados
      result.rows.forEach(row => {
        worksheet.addRow({
          nome: row.nome,
          email: row.email,
          setor: row.setor,
          telefone: row.telefone,
          score_credito: row.score_credito,
          classificacao_risco: row.classificacao_risco,
          limite_credito_sugerido: row.limite_credito_sugerido ? `R$ ${row.limite_credito_sugerido.toLocaleString('pt-BR')}` : '',
          taxa_juros_sugerida: row.taxa_juros_sugerida ? `${row.taxa_juros_sugerida}%` : '',
          data_analise: row.data_analise ? new Date(row.data_analise).toLocaleDateString('pt-BR') : '',
          total_inadimplencias: row.total_inadimplencias,
          ticket_medio: row.ticket_medio ? `R$ ${Math.round(row.ticket_medio).toLocaleString('pt-BR')}` : ''
        });
      });

      // Colorir células baseado na classificação de risco
      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1) {
          const classificacao = row.getCell(6).value;
          let cor = 'FF90EE90'; // Verde (baixo)
          
          if (classificacao === 'medio') cor = 'FFFFFF00'; // Amarelo
          if (classificacao === 'alto') cor = 'FFFF6B6B'; // Vermelho
          
          row.getCell(6).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: cor }
          };
        }
      });

      const filename = `relatorio-risco-${Date.now()}.xlsx`;
      const filepath = path.join(this.reportsDir, filename);
      
      await workbook.xlsx.writeFile(filepath);

      return {
        filename,
        filepath,
        tipo: 'excel',
        totalRegistros: result.rows.length
      };

    } catch (error) {
      throw new Error(`Erro ao gerar relatório Excel: ${error.message}`);
    }
  }

  // Relatório de Inadimplência
  async gerarRelatorioInadimplencia(empresaId) {
    try {
      const client = await this.pool.connect();
      
      const query = `
        SELECT c.nome, c.email, c.setor,
               i.valor_divida, i.dias_atraso, i.status,
               i.data_vencimento, i.created_at as data_registro,
               sr.score_credito, sr.classificacao_risco
        FROM inadimplencia i
        JOIN clientes c ON i.cliente_id = c.id
        LEFT JOIN scores_risco sr ON c.id = sr.cliente_id
        WHERE c.empresa_id = $1
        ORDER BY i.dias_atraso DESC, i.valor_divida DESC
      `;
      
      const result = await client.query(query, [empresaId]);
      client.release();

      // Criar PDF específico para inadimplência
      const doc = new PDFDocument({ margin: 50 });
      const filename = `relatorio-inadimplencia-${Date.now()}.pdf`;
      const filepath = path.join(this.reportsDir, filename);
      
      doc.pipe(fs.createWriteStream(filepath));

      // Cabeçalho
      doc.fontSize(20)
         .text('Relatório de Inadimplência', { align: 'center' });
      
      doc.fontSize(12)
         .text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, { align: 'center' })
         .moveDown();

      // Estatísticas
      const totalDividas = result.rows.reduce((sum, row) => sum + parseFloat(row.valor_divida), 0);
      const mediaAtraso = result.rows.reduce((sum, row) => sum + row.dias_atraso, 0) / result.rows.length;

      doc.fontSize(14)
         .text('Resumo de Inadimplência', { underline: true })
         .moveDown();
      
      doc.fontSize(12)
         .text(`Total de Casos: ${result.rows.length}`)
         .text(`Valor Total em Atraso: R$ ${totalDividas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`)
         .text(`Média de Dias em Atraso: ${Math.round(mediaAtraso)} dias`)
         .moveDown();

      // Lista detalhada
      doc.fontSize(14)
         .text('Detalhamento por Cliente', { underline: true })
         .moveDown();

      result.rows.forEach((item, index) => {
        if (doc.y > 650) {
          doc.addPage();
        }

        const statusColor = item.status === 'pendente' ? 'red' : 'green';
        
        doc.fontSize(12)
           .text(`${index + 1}. ${item.nome}`)
           .text(`   Email: ${item.email}`)
           .text(`   Setor: ${item.setor}`)
           .text(`   Valor da Dívida: R$ ${parseFloat(item.valor_divida).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`)
           .text(`   Dias em Atraso: ${item.dias_atraso} dias`)
           .fillColor(statusColor)
           .text(`   Status: ${item.status.toUpperCase()}`)
           .fillColor('black')
           .text(`   Data Vencimento: ${new Date(item.data_vencimento).toLocaleDateString('pt-BR')}`)
           .text(`   Score: ${item.score_credito || 'N/A'} (${item.classificacao_risco || 'N/A'})`)
           .moveDown();
      });

      doc.end();

      return {
        filename,
        filepath,
        tipo: 'pdf',
        totalCasos: result.rows.length,
        valorTotal: totalDividas
      };

    } catch (error) {
      throw new Error(`Erro ao gerar relatório de inadimplência: ${error.message}`);
    }
  }

  // Métodos auxiliares
  calcularScoreMedio(clientes) {
    const scoresValidos = clientes.filter(c => c.score_medio).map(c => parseFloat(c.score_medio));
    return scoresValidos.length > 0 ? scoresValidos.reduce((a, b) => a + b, 0) / scoresValidos.length : 0;
  }

  calcularVolumeTotal(clientes) {
    return clientes.reduce((total, cliente) => {
      return total + (parseFloat(cliente.volume_transacional) || 0);
    }, 0);
  }

  // Listar relatórios disponíveis
  async listarRelatorios() {
    try {
      const files = fs.readdirSync(this.reportsDir);
      return files.map(file => {
        const filepath = path.join(this.reportsDir, file);
        const stats = fs.statSync(filepath);
        return {
          nome: file,
          caminho: filepath,
          tamanho: stats.size,
          dataModificacao: stats.mtime,
          tipo: path.extname(file).slice(1)
        };
      });
    } catch (error) {
      return [];
    }
  }

  // Remover relatório
  async removerRelatorio(filename) {
    try {
      const filepath = path.join(this.reportsDir, filename);
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
        return true;
      }
      return false;
    } catch (error) {
      throw new Error(`Erro ao remover relatório: ${error.message}`);
    }
  }
}

module.exports = ReportsGenerator;