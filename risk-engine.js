// Módulo de Análise de Risco Avançada
const { Pool } = require('pg');

// Função para calcular risco avançado
async function calcularRiscoAvancado(clienteId, empresaId, pool) {
  const client = await pool.connect();
  
  try {
    // Buscar dados completos do cliente
    const clienteResult = await client.query(`
      SELECT c.*, 
             db.score_serasa, db.score_spc, db.possui_restricoes, db.valor_restricoes,
             COUNT(DISTINCT hf.id) as total_movimentacoes,
             COALESCE(SUM(CASE WHEN hf.tipo_movimento = 'receita' THEN hf.valor END), 0) as total_receitas,
             COALESCE(SUM(CASE WHEN hf.tipo_movimento = 'despesa' THEN hf.valor END), 0) as total_despesas,
             COUNT(DISTINCT inad.id) as total_inadimplencias,
             COALESCE(SUM(inad.valor_em_aberto), 0) as valor_inadimplencia,
             COUNT(DISTINCT inter.id) as total_interacoes
      FROM clientes c
      LEFT JOIN dados_bureaus db ON c.id = db.cliente_id
      LEFT JOIN historico_financeiro hf ON c.id = hf.cliente_id
      LEFT JOIN inadimplencia inad ON c.id = inad.cliente_id AND inad.status = 'em_aberto'
      LEFT JOIN interacoes_clientes inter ON c.id = inter.cliente_id
      WHERE c.id = $1 AND c.empresa_id = $2
      GROUP BY c.id, db.score_serasa, db.score_spc, db.possui_restricoes, db.valor_restricoes
    `, [clienteId, empresaId]);

    if (clienteResult.rows.length === 0) {
      throw new Error('Cliente não encontrado');
    }

    const cliente = clienteResult.rows[0];

    // ===== ALGORITMO AVANÇADO DE SCORE =====
    let score = 600; // Base média
    let fatores = [];
    let scoreDetalhado = {};

    // 1. SCORE DOS BUREAUS (peso: 35%)
    if (cliente.score_serasa) {
      const scoreSerasa = parseInt(cliente.score_serasa);
      const impactoSerasa = (scoreSerasa - 500) * 0.4; // Normalizar para -200 a +120
      score += impactoSerasa;
      fatores.push({ 
        fator: 'Score Serasa', 
        valor: scoreSerasa,
        impacto: Math.round(impactoSerasa),
        peso: '35%'
      });
      scoreDetalhado.score_serasa = scoreSerasa;
    }

    // 2. HISTÓRICO FINANCEIRO (peso: 25%)
    if (cliente.total_movimentacoes > 0) {
      const saldoLiquido = parseFloat(cliente.total_receitas || 0) - parseFloat(cliente.total_despesas || 0);
      
      // Saldo positivo é bom
      if (saldoLiquido > 0) {
        const impactoSaldo = Math.min(50, saldoLiquido / 10000); // Até +50 pontos
        score += impactoSaldo;
        fatores.push({ 
          fator: 'Saldo financeiro positivo', 
          valor: `R$ ${saldoLiquido.toLocaleString()}`,
          impacto: Math.round(impactoSaldo),
          peso: '15%'
        });
      } else {
        const impactoNegativo = Math.max(-80, saldoLiquido / 5000); // Até -80 pontos
        score += impactoNegativo;
        fatores.push({ 
          fator: 'Saldo financeiro negativo', 
          valor: `R$ ${saldoLiquido.toLocaleString()}`,
          impacto: Math.round(impactoNegativo),
          peso: '15%'
        });
      }

      // Volume de movimentação
      const volumeMovimentacao = parseFloat(cliente.total_receitas || 0);
      if (volumeMovimentacao > 100000) {
        score += 30;
        fatores.push({ 
          fator: 'Alto volume de movimentação', 
          valor: `R$ ${volumeMovimentacao.toLocaleString()}`,
          impacto: 30,
          peso: '10%'
        });
      }

      scoreDetalhado.movimentacao_financeira = {
        total_receitas: parseFloat(cliente.total_receitas || 0),
        total_despesas: parseFloat(cliente.total_despesas || 0),
        saldo_liquido: saldoLiquido,
        total_movimentacoes: parseInt(cliente.total_movimentacoes || 0)
      };
    }

    // 3. INADIMPLÊNCIA (peso: 30%)
    if (parseInt(cliente.total_inadimplencias || 0) > 0) {
      const valorInadimplencia = parseFloat(cliente.valor_inadimplencia || 0);
      const impactoInadimplencia = Math.max(-150, -(valorInadimplencia / 1000)); // Até -150 pontos
      score += impactoInadimplencia;
      
      fatores.push({ 
        fator: 'Inadimplência em aberto', 
        valor: `R$ ${valorInadimplencia.toLocaleString()} (${cliente.total_inadimplencias} ocorrências)`,
        impacto: Math.round(impactoInadimplencia),
        peso: '30%'
      });

      scoreDetalhado.inadimplencia = {
        total_dividas: parseInt(cliente.total_inadimplencias || 0),
        valor_total: valorInadimplencia
      };
    } else {
      score += 40; // Bônus por não ter inadimplência
      fatores.push({ 
        fator: 'Sem inadimplência', 
        valor: 'Nenhuma pendência financeira',
        impacto: 40,
        peso: '30%'
      });
    }

    // 4. RESTRIÇÕES CADASTRAIS (peso: 20%)
    if (cliente.possui_restricoes) {
      const valorRestricoes = parseFloat(cliente.valor_restricoes || 0);
      const impactoRestricoes = Math.max(-100, -(valorRestricoes / 2000)); // Até -100 pontos
      score += impactoRestricoes;
      
      fatores.push({ 
        fator: 'Restrições cadastrais', 
        valor: `R$ ${valorRestricoes.toLocaleString()}`,
        impacto: Math.round(impactoRestricoes),
        peso: '20%'
      });
    }

    // 5. RELACIONAMENTO (peso: 10%)
    const tempoRelacionamento = new Date() - new Date(cliente.created_at);
    const mesesRelacionamento = Math.floor(tempoRelacionamento / (1000 * 60 * 60 * 24 * 30));
    
    if (mesesRelacionamento > 12) {
      score += 25;
      fatores.push({ 
        fator: 'Relacionamento longo', 
        valor: `${mesesRelacionamento} meses`,
        impacto: 25,
        peso: '5%'
      });
    } else if (mesesRelacionamento < 3) {
      score -= 15;
      fatores.push({ 
        fator: 'Cliente novo', 
        valor: `${mesesRelacionamento} meses`,
        impacto: -15,
        peso: '5%'
      });
    }

    // Interações ativas
    if (parseInt(cliente.total_interacoes || 0) > 5) {
      score += 15;
      fatores.push({ 
        fator: 'Relacionamento ativo', 
        valor: `${cliente.total_interacoes} interações`,
        impacto: 15,
        peso: '5%'
      });
    }

    // Normalizar score final
    score = Math.max(300, Math.min(850, Math.round(score)));

    // Classificar risco e definir condições
    let classificacao, limiteCredito, taxaJuros, probabilidadeInadimplencia, recomendacoes;
    
    if (score >= 750) {
      classificacao = 'baixo';
      limiteCredito = Math.min(100000, (parseFloat(cliente.faturamento_anual || 0) || 50000) * 0.3);
      taxaJuros = 1.8;
      probabilidadeInadimplencia = 2.5;
      recomendacoes = 'Cliente de excelente perfil. Aprovação recomendada com condições favoráveis.';
    } else if (score >= 600) {
      classificacao = 'medio';
      limiteCredito = Math.min(50000, (parseFloat(cliente.faturamento_anual || 0) || 25000) * 0.2);
      taxaJuros = 3.5;
      probabilidadeInadimplencia = 8.5;
      recomendacoes = 'Perfil intermediário. Recomenda-se análise adicional e acompanhamento próximo.';
    } else if (score >= 450) {
      classificacao = 'alto';
      limiteCredito = Math.min(20000, (parseFloat(cliente.faturamento_anual || 0) || 10000) * 0.1);
      taxaJuros = 5.8;
      probabilidadeInadimplencia = 18.0;
      recomendacoes = 'Perfil de risco elevado. Exigir garantias adicionais e monitoramento constante.';
    } else {
      classificacao = 'muito_alto';
      limiteCredito = 5000;
      taxaJuros = 8.5;
      probabilidadeInadimplencia = 35.0;
      recomendacoes = 'Risco muito alto. Aprovação não recomendada ou apenas com garantias robustas.';
    }

    scoreDetalhado.score_final = score;
    scoreDetalhado.metodologia = 'Modelo proprietário v2.0 - Análise multifatorial';

    return {
      score,
      classificacao,
      limite_credito: limiteCredito,
      taxa_juros: taxaJuros,
      probabilidade_inadimplencia: probabilidadeInadimplencia,
      valor_risco_maximo: limiteCredito * 0.8,
      recomendacoes,
      fatores,
      score_detalhado: scoreDetalhado,
      cliente
    };

  } finally {
    client.release();
  }
}

// Simulador de consulta aos bureaus (Serasa/SPC)
async function consultarBureaus(cpfCnpj, pool) {
  try {
    // Simular consulta externa (em produção seria uma API real)
    const scoreSerasa = Math.floor(Math.random() * 500) + 300; // 300-800
    const scoreSpc = scoreSerasa + (Math.floor(Math.random() * 100) - 50); // ±50 pontos
    const possuiRestricoes = Math.random() < 0.25; // 25% com restrições
    const valorRestricoes = possuiRestricoes ? Math.floor(Math.random() * 50000) + 1000 : 0;
    
    return {
      cpf_cnpj: cpfCnpj,
      score_serasa: scoreSerasa,
      score_spc: Math.max(300, scoreSpc),
      possui_restricoes: possuiRestricoes,
      valor_restricoes: valorRestricoes,
      data_consulta: new Date(),
      fonte: 'Simulação - API Serasa/SPC',
      detalhes: {
        protestos: possuiRestricoes ? ['Protesto por falta de pagamento'] : [],
        cheques_devolvidos: Math.random() < 0.1 ? ['CHQ001234'] : [],
        acoes_judiciais: Math.random() < 0.05 ? ['Ação de cobrança'] : []
      }
    };
  } catch (error) {
    console.error('Erro ao consultar bureaus:', error);
    return null;
  }
}

module.exports = {
  calcularRiscoAvancado,
  consultarBureaus
};