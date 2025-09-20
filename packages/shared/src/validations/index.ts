import Joi from 'joi';

// Validações para Empresa
export const empresaSchema = Joi.object({
  nome: Joi.string().min(2).max(255).required(),
  cnpj: Joi.string().length(14).pattern(/^\d+$/),
  email: Joi.string().email().required(),
  telefone: Joi.string().min(10).max(15),
  endereco: Joi.string().max(500),
  dominio_customizado: Joi.string().domain()
});

// Validações para Usuário
export const usuarioSchema = Joi.object({
  nome: Joi.string().min(2).max(255).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(128),
  telefone: Joi.string().min(10).max(15),
  perfil: Joi.string().valid('admin', 'analista', 'operador', 'cliente').required()
});

// Validações para Cliente
export const clienteSchema = Joi.object({
  nome: Joi.string().min(2).max(255).required(),
  email: Joi.string().email(),
  telefone: Joi.string().min(10).max(15),
  cpf_cnpj: Joi.string().required(),
  tipo_pessoa: Joi.string().valid('fisica', 'juridica').required(),
  setor: Joi.string().max(100),
  segmento: Joi.string().max(100),
  faturamento_anual: Joi.number().positive(),
  endereco: Joi.object(),
  dados_complementares: Joi.object()
});

// Validações para Tarefa
export const tarefaSchema = Joi.object({
  titulo: Joi.string().min(3).max(255).required(),
  descricao: Joi.string().max(1000),
  tipo: Joi.string().valid('coleta_documentos', 'analise_credito', 'validacao', 'follow_up', 'customizada').required(),
  prioridade: Joi.string().valid('baixa', 'media', 'alta', 'urgente').default('media'),
  data_vencimento: Joi.date().iso(),
  atribuido_para_id: Joi.string().uuid()
});

// Validações para Interação
export const interacaoSchema = Joi.object({
  tipo: Joi.string().valid('mensagem', 'ligacao', 'email', 'anotacao').required(),
  direcao: Joi.string().valid('entrada', 'saida').required(),
  conteudo: Joi.string().min(1).max(5000).required(),
  anexos: Joi.array(),
  metadados: Joi.object()
});

// Validações para Score de Risco
export const scoreRiscoSchema = Joi.object({
  score_credito: Joi.number().min(0).max(1000).required(),
  classificacao_risco: Joi.string().valid('baixo', 'medio', 'alto').required(),
  limite_credito_sugerido: Joi.number().positive(),
  taxa_juros_sugerida: Joi.number().min(0).max(1),
  fatores_risco: Joi.object(),
  dados_bureau: Joi.object()
});

// Validações para Login
export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required()
});

// Validações para Configuração White Label
export const whiteLabelSchema = Joi.object({
  logo_url: Joi.string().uri(),
  favicon_url: Joi.string().uri(),
  cor_primaria: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/),
  cor_secundaria: Joi.string().pattern(/^#[0-9A-Fa-f]{6}$/),
  textos_customizados: Joi.object(),
  modulos_ativos: Joi.object()
});