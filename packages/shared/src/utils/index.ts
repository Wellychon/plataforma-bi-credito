import bcrypt from 'bcryptjs';
import { Knex } from 'knex';

export class DatabaseHelper {
  static async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return bcrypt.hash(password, saltRounds);
  }

  static async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  static generateUUID(): string {
    return crypto.randomUUID();
  }

  static async withTransaction<T>(
    knex: Knex,
    callback: (trx: Knex.Transaction) => Promise<T>
  ): Promise<T> {
    return knex.transaction(callback);
  }

  static paginate(query: Knex.QueryBuilder, page: number = 1, limit: number = 20) {
    const offset = (page - 1) * limit;
    return query.offset(offset).limit(limit);
  }

  static buildDateRangeFilter(
    query: Knex.QueryBuilder,
    field: string,
    startDate?: string,
    endDate?: string
  ) {
    if (startDate) {
      query.where(field, '>=', startDate);
    }
    if (endDate) {
      query.where(field, '<=', endDate);
    }
    return query;
  }
}

export class ScoreCalculator {
  static calculateCreditScore(dados: {
    historicoPagamento: number; // 0-100
    utilizacaoCredito: number; // 0-100
    tempoHistorico: number; // anos
    tiposCredito: number; // quantidade
    consultasRecentes: number; // quantidade últimos 6 meses
    faturamentoAnual?: number;
    setor?: string;
  }): number {
    const {
      historicoPagamento,
      utilizacaoCredito,
      tempoHistorico,
      tiposCredito,
      consultasRecentes,
      faturamentoAnual = 0,
      setor = 'outros'
    } = dados;

    // Pesos para cada fator
    const pesos = {
      historico: 0.35,
      utilizacao: 0.30,
      tempo: 0.15,
      tipos: 0.10,
      consultas: 0.05,
      faturamento: 0.05
    };

    // Score base do histórico de pagamento (35%)
    const scoreHistorico = historicoPagamento * pesos.historico;

    // Score de utilização (30%) - invertido (menor utilização = melhor)
    const scoreUtilizacao = (100 - utilizacaoCredito) * pesos.utilizacao;

    // Score do tempo de histórico (15%)
    const scoreTempo = Math.min(tempoHistorico * 10, 100) * pesos.tempo;

    // Score de tipos de crédito (10%)
    const scoreTipos = Math.min(tiposCredito * 20, 100) * pesos.tipos;

    // Score de consultas recentes (5%) - invertido (menos consultas = melhor)
    const scoreConsultas = Math.max(0, 100 - consultasRecentes * 20) * pesos.consultas;

    // Score de faturamento (5%) - para PJ
    const scoreFaturamento = faturamentoAnual > 0 
      ? Math.min(Math.log10(faturamentoAnual) * 10, 100) * pesos.faturamento
      : 0;

    const scoreTotal = Math.round(
      scoreHistorico + 
      scoreUtilizacao + 
      scoreTempo + 
      scoreTipos + 
      scoreConsultas + 
      scoreFaturamento
    );

    return Math.max(0, Math.min(1000, scoreTotal * 10));
  }

  static getClassificacaoRisco(score: number): 'baixo' | 'medio' | 'alto' {
    if (score >= 700) return 'baixo';
    if (score >= 400) return 'medio';
    return 'alto';
  }

  static calculateTaxaJuros(score: number, setor?: string): number {
    const taxaBase = 0.15; // 15% ao ano
    
    // Ajuste baseado no score
    let ajusteScore = 0;
    if (score >= 800) ajusteScore = -0.05; // -5%
    else if (score >= 600) ajusteScore = -0.02; // -2%
    else if (score >= 400) ajusteScore = 0.03; // +3%
    else ajusteScore = 0.08; // +8%

    // Ajuste por setor
    const ajustesSetor: Record<string, number> = {
      'tecnologia': -0.02,
      'saude': -0.01,
      'educacao': -0.01,
      'construcao': 0.02,
      'varejo': 0.01,
      'outros': 0
    };

    const ajusteSetor = ajustesSetor[setor || 'outros'] || 0;

    return Math.max(0.05, taxaBase + ajusteScore + ajusteSetor);
  }

  static calculateLimiteCredito(score: number, faturamentoAnual: number = 0): number {
    if (score < 300) return 0;
    
    const fatorScore = score / 1000;
    const baseLimit = faturamentoAnual > 0 
      ? Math.min(faturamentoAnual * 0.1, 1000000) // 10% do faturamento, máx 1M
      : 50000; // Limite padrão para PF

    return Math.round(baseLimit * fatorScore);
  }
}

export class AlertHelper {
  static createRiskAlert(cliente: any, novoScore: number, scoreAnterior?: number) {
    if (!scoreAnterior) return null;

    const classificacaoNova = ScoreCalculator.getClassificacaoRisco(novoScore);
    const classificacaoAnterior = ScoreCalculator.getClassificacaoRisco(scoreAnterior);

    if (classificacaoNova === 'alto' && classificacaoAnterior !== 'alto') {
      return {
        titulo: 'Risco Alto Detectado',
        descricao: `Cliente ${cliente.nome} teve seu risco elevado para ALTO (score: ${novoScore})`,
        tipo: 'risco' as const,
        prioridade: 'alta' as const
      };
    }

    if (novoScore < scoreAnterior - 100) {
      return {
        titulo: 'Queda Significativa no Score',
        descricao: `Score do cliente ${cliente.nome} caiu de ${scoreAnterior} para ${novoScore}`,
        tipo: 'risco' as const,
        prioridade: 'media' as const
      };
    }

    return null;
  }

  static createInadimplenciaAlert(cliente: any, diasAtraso: number) {
    if (diasAtraso >= 30) {
      return {
        titulo: 'Inadimplência Crítica',
        descricao: `Cliente ${cliente.nome} está ${diasAtraso} dias em atraso`,
        tipo: 'inadimplencia' as const,
        prioridade: diasAtraso >= 90 ? 'critica' as const : 'alta' as const
      };
    }
    return null;
  }
}