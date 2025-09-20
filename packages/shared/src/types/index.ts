export interface Empresa {
  id: string;
  nome: string;
  cnpj?: string;
  email: string;
  telefone?: string;
  endereco?: string;
  dominio_customizado?: string;
  configuracoes_white_label?: Record<string, any>;
  ativo: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Usuario {
  id: string;
  empresa_id: string;
  nome: string;
  email: string;
  password_hash?: string;
  telefone?: string;
  perfil: 'admin' | 'analista' | 'operador' | 'cliente';
  permissoes?: Record<string, any>;
  avatar_url?: string;
  ultimo_login?: Date;
  ativo: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Cliente {
  id: string;
  empresa_id: string;
  analista_responsavel_id?: string;
  nome: string;
  email?: string;
  telefone?: string;
  cpf_cnpj: string;
  tipo_pessoa: 'fisica' | 'juridica';
  setor?: string;
  segmento?: string;
  faturamento_anual?: number;
  endereco?: Record<string, any>;
  dados_complementares?: Record<string, any>;
  status: 'ativo' | 'inativo' | 'pendente' | 'bloqueado';
  created_at: Date;
  updated_at: Date;
}

export interface ScoreRisco {
  id: string;
  cliente_id: string;
  score_credito: number;
  classificacao_risco: 'baixo' | 'medio' | 'alto';
  limite_credito_sugerido?: number;
  taxa_juros_sugerida?: number;
  fatores_risco?: Record<string, any>;
  dados_bureau?: Record<string, any>;
  data_calculo: Date;
  ativo: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Tarefa {
  id: string;
  cliente_id: string;
  criado_por_id?: string;
  atribuido_para_id?: string;
  titulo: string;
  descricao?: string;
  tipo: 'coleta_documentos' | 'analise_credito' | 'validacao' | 'follow_up' | 'customizada';
  prioridade: 'baixa' | 'media' | 'alta' | 'urgente';
  status: 'pendente' | 'em_andamento' | 'concluida' | 'cancelada';
  data_vencimento?: Date;
  data_conclusao?: Date;
  metadados?: Record<string, any>;
  created_at: Date;
  updated_at: Date;
}

export interface Interacao {
  id: string;
  cliente_id: string;
  usuario_id?: string;
  tipo: 'mensagem' | 'ligacao' | 'email' | 'anotacao';
  direcao: 'entrada' | 'saida';
  conteudo: string;
  anexos?: any[];
  metadados?: Record<string, any>;
  lida: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface HistoricoInadimplencia {
  id: string;
  cliente_id: string;
  valor_devido: number;
  valor_pago: number;
  data_vencimento: Date;
  data_pagamento?: Date;
  dias_atraso: number;
  status: 'em_dia' | 'atrasado' | 'inadimplente' | 'quitado';
  observacoes?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Alerta {
  id: string;
  empresa_id: string;
  cliente_id: string;
  titulo: string;
  descricao: string;
  tipo: 'risco' | 'inadimplencia' | 'tarefa_vencida' | 'oportunidade';
  prioridade: 'baixa' | 'media' | 'alta' | 'critica';
  lido: boolean;
  data_resolucao?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface ConfiguracaoWhiteLabel {
  id: string;
  empresa_id: string;
  logo_url?: string;
  favicon_url?: string;
  cor_primaria: string;
  cor_secundaria: string;
  textos_customizados?: Record<string, any>;
  modulos_ativos?: Record<string, boolean>;
  created_at: Date;
  updated_at: Date;
}