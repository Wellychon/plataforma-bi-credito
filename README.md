# Plataforma BI - Análise de Crédito, Risco e CRM

Uma solução SaaS white label completa para Business Intelligence (BI), CRM e análise automatizada de risco de crédito para empresas B2B.

## 📋 Índice

- [Visão Geral](#visão-geral)
- [Arquitetura](#arquitetura)
- [Tecnologias](#tecnologias)
- [Instalação](#instalação)
- [Configuração](#configuração)
- [Uso](#uso)
- [API Documentation](#api-documentation)
- [Contribuição](#contribuição)

## 🎯 Visão Geral

A Plataforma BI centraliza o acompanhamento de clientes, avaliação de risco e BI estratégico em um ecossistema modular, personalizável e facilmente escalável. A solução oferece:

### Funcionalidades Principais

- **CRM Completo**: Gestão de clientes, tarefas e comunicação integrada
- **Análise de Risco**: Scoring automatizado com integração a bureaus de crédito
- **Business Intelligence**: Dashboards personalizáveis com métricas estratégicas
- **White Label**: Personalização visual e de marca para cada cliente
- **Multi-tenant**: Isolamento completo de dados por empresa

## 🏗️ Arquitetura

### Estrutura de Microserviços

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │  API Gateway    │    │   PostgreSQL    │
│   React SPA     │◄──►│     :3000       │    │     :5432       │
│     :3100       │    └─────────────────┘    └─────────────────┘
└─────────────────┘            │                       ▲
                                │                       │
                    ┌───────────┼───────────┐          │
                    │           │           │          │
            ┌───────▼──┐ ┌─────▼──┐ ┌─────▼──┐ ┌─────▼──┐
            │   Auth   │ │   CRM  │ │  Risk  │ │   BI   │
            │  :3001   │ │  :3002 │ │ :3003  │ │ :3004  │
            └──────────┘ └────────┘ └────────┘ └────────┘
                               │
                        ┌─────────────┐
                        │    Redis    │
                        │    :6379    │
                        └─────────────┘
```

### Módulos

1. **API Gateway** - Roteamento e proxy para microserviços
2. **Auth Service** - Autenticação JWT + OAuth2, gestão de usuários
3. **CRM Service** - Gestão de clientes, tarefas e comunicação
4. **Risk Service** - Análise de risco e scoring de crédito
5. **BI Service** - Dashboards e relatórios
6. **Frontend** - Interface React responsiva

## 🚀 Tecnologias

### Backend
- **Node.js** + **Express** - Runtime e framework web
- **TypeScript** - Tipagem estática
- **PostgreSQL** - Banco de dados principal
- **Redis** - Cache e sessões
- **Knex.js** - Query builder e migrations
- **JWT** - Autenticação stateless
- **Socket.io** - Comunicação em tempo real

### Frontend
- **React 18** - Library de interface
- **Material-UI** - Componentes e design system
- **Vite** - Build tool e dev server
- **React Query** - Gerenciamento de estado e cache
- **React Hook Form** - Formulários performáticos
- **Recharts** - Gráficos e visualizações

### DevOps
- **Docker** - Containerização
- **Docker Compose** - Orquestração local
- **Swagger** - Documentação de API

## 📦 Instalação

### Pré-requisitos

- **Node.js** 18+
- **Docker** e **Docker Compose**
- **Git**

### 1. Clone o repositório

```bash
git clone <repository-url>
cd plataforma-bi-credito
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Configure o ambiente

```bash
# Copie o arquivo de exemplo
cp .env.example .env

# Configure as variáveis de ambiente
nano .env
```

### 4. Execute com Docker

```bash
# Inicie todos os serviços
docker-compose up -d

# Visualize os logs
docker-compose logs -f
```

### 5. Execute migrations

```bash
# Rode as migrations do banco
npm run migrate
```

## ⚙️ Configuração

### Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
# Database
DATABASE_NAME=plataforma_bi
DATABASE_USER=bi_user
DATABASE_PASSWORD=bi_password
DATABASE_HOST=localhost
DATABASE_PORT=5432

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-super-secure-jwt-secret-key

# OAuth Google (opcional)
OAUTH_GOOGLE_CLIENT_ID=your-google-client-id
OAUTH_GOOGLE_CLIENT_SECRET=your-google-client-secret

# URLs dos serviços
AUTH_SERVICE_URL=http://localhost:3001
CRM_SERVICE_URL=http://localhost:3002
RISK_SERVICE_URL=http://localhost:3003
BI_SERVICE_URL=http://localhost:3004

# APIs externas (mock para MVP)
SERASA_API_KEY=mock-serasa-key
SPC_API_KEY=mock-spc-key

# Frontend
REACT_APP_API_URL=http://localhost:3000
```

### Configuração do Banco

O sistema utiliza PostgreSQL com as seguintes tabelas principais:

- **empresas** - Dados das empresas (multi-tenant)
- **usuarios** - Usuários do sistema
- **clientes** - Clientes das empresas
- **scores_risco** - Scores de crédito calculados
- **tarefas** - Tarefas do CRM
- **interacoes** - Histórico de comunicação
- **historico_inadimplencia** - Histórico de pagamentos
- **alertas** - Alertas do sistema

## 🎮 Uso

### Desenvolvimento

```bash
# Inicia todos os serviços em modo desenvolvimento
npm run dev

# Serviços individuais
npm run dev:auth      # Auth service :3001
npm run dev:crm       # CRM service :3002
npm run dev:risk      # Risk service :3003
npm run dev:bi        # BI service :3004
npm run dev:frontend  # Frontend :3100
```

### Produção

```bash
# Build de todos os serviços
npm run build

# Deploy com Docker
docker-compose -f docker-compose.prod.yml up -d
```

### Endpoints Principais

- **Frontend**: http://localhost:3100
- **API Gateway**: http://localhost:3000
- **Documentação**: http://localhost:3000/docs

### Primeiro Acesso

1. Acesse http://localhost:3100
2. Registre uma nova empresa
3. Faça login com as credenciais criadas
4. Configure a personalização white label
5. Cadastre seus primeiros clientes

## 📚 API Documentation

Cada microserviço possui documentação Swagger acessível em:

- **Auth**: http://localhost:3001/api/docs
- **CRM**: http://localhost:3002/api/docs
- **Risk**: http://localhost:3003/api/docs
- **BI**: http://localhost:3004/api/docs

### Principais Endpoints

#### Autenticação
```bash
POST /api/auth/login          # Login
POST /api/auth/register       # Registro
GET  /api/auth/me             # Perfil do usuário
```

#### CRM
```bash
GET    /api/crm/clientes      # Listar clientes
POST   /api/crm/clientes      # Criar cliente
GET    /api/crm/clientes/:id  # Detalhes do cliente
PUT    /api/crm/clientes/:id  # Atualizar cliente
```

#### Risk Analysis
```bash
POST /api/risk/scoring/calculate/:cliente_id  # Calcular score
GET  /api/risk/scoring/history/:cliente_id    # Histórico de scores
```

#### Business Intelligence
```bash
GET /api/bi/dashboard/overview           # Métricas gerais
GET /api/bi/dashboard/risk-distribution  # Distribuição de risco
GET /api/bi/dashboard/sector-performance # Performance por setor
```

## 🔧 Scripts Disponíveis

```bash
# Desenvolvimento
npm run dev              # Todos os serviços
npm run dev:auth         # Apenas auth service
npm run dev:crm          # Apenas CRM service
npm run dev:risk         # Apenas risk service
npm run dev:bi           # Apenas BI service
npm run dev:frontend     # Apenas frontend

# Build e produção
npm run build            # Build todos os serviços
npm run start           # Start produção

# Docker
npm run docker:up       # Sobe containers
npm run docker:down     # Para containers

# Database
npm run migrate         # Executa migrations
npm run seed           # Popula dados de exemplo
```

## 🏢 White Label

A plataforma oferece personalização completa:

### Personalização Visual
- Upload de logotipo e favicon
- Cores primárias e secundárias
- Textos customizados
- Domínio personalizado

### Gestão de Funcionalidades
- Ativação/desativação de módulos por plano
- Configuração de permissões por perfil
- Limites por tenant

## 📊 Monitoramento

### Health Checks

Todos os serviços possuem endpoints de saúde:

```bash
GET /health  # Status do serviço
```

### Logs

```bash
# Visualizar logs
docker-compose logs -f [service-name]

# Logs específicos
docker-compose logs auth-service
docker-compose logs crm-service
```

## 🧪 Testes

```bash
# Executar testes unitários
npm run test

# Testes por serviço
cd packages/auth-service && npm run test
cd packages/crm-service && npm run test
```

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/nova-feature`)
3. Commit suas mudanças (`git commit -m 'Add nova feature'`)
4. Push para a branch (`git push origin feature/nova-feature`)
5. Abra um Pull Request

### Convenções

- Use **TypeScript** para tipagem
- Siga o padrão **ESLint** configurado
- Escreva testes para novas funcionalidades
- Documente APIs no **Swagger**
- Use **Conventional Commits**

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 🆘 Suporte

Para dúvidas técnicas ou problemas:

1. Verifique a [documentação da API](#api-documentation)
2. Consulte os [logs do sistema](#monitoramento)
3. Abra uma issue no repositório
4. Entre em contato com a equipe de desenvolvimento

---

**Desenvolvido com ❤️ pela equipe da Plataforma BI**