# Plataforma BI - Análise de Crédito, Risco e CRM

## 🎯 Visão Geral

Plataforma SaaS white label de Business Intelligence (BI), CRM e análise automatizada de risco de crédito para empresas B2B. Centraliza o acompanhamento de clientes, avaliação de risco e BI estratégico em um ecossistema modular, personalizável e escalável.

## 🏗️ Arquitetura

### Microserviços
- **API Gateway** (`:3000`) - Roteamento e proxy reverso
- **Auth Service** (`:3001`) - Autenticação JWT + OAuth2
- **CRM Service** (`:3002`) - Gestão de clientes, tarefas e comunicação
- **Risk Service** (`:3003`) - Análise de risco e scoring de crédito
- **BI Service** (`:3004`) - Dashboards, métricas e relatórios
- **WhiteLabel Service** (`:3005`) - Personalização visual e configurações
- **Frontend** (`:3100`) - Interface React SPA

### Tecnologias
- **Backend**: Node.js, TypeScript, Express, PostgreSQL, Redis
- **Frontend**: React 18, Material-UI, TypeScript, Vite
- **DevOps**: Docker, Docker Compose, Nginx
- **Autenticação**: JWT, Passport.js, OAuth2
- **Real-time**: Socket.io
- **Documentação**: Swagger/OpenAPI

## 🚀 Instalação e Execução

### Pré-requisitos
- Node.js 18+
- Docker e Docker Compose
- Git

### 1. Configuração Inicial

```bash
# Instalar dependências do monorepo
npm install

# Copiar arquivo de ambiente
cp .env.example .env
```

### 2. Configurar Variáveis de Ambiente

Edite o arquivo `.env` com suas configurações:

```env
# Database
DATABASE_NAME=plataforma_bi
DATABASE_USER=bi_user
DATABASE_PASSWORD=bi_password

# JWT Secret (IMPORTANTE: Mude em produção)
JWT_SECRET=your-super-secure-jwt-secret-key

# URLs dos serviços (para desenvolvimento local)
AUTH_SERVICE_URL=http://localhost:3001
CRM_SERVICE_URL=http://localhost:3002
RISK_SERVICE_URL=http://localhost:3003
BI_SERVICE_URL=http://localhost:3004

# Frontend
REACT_APP_API_URL=http://localhost:3000
```

### 3. Executar com Docker

```bash
# Subir todos os serviços
docker-compose up -d

# Verificar status dos containers
docker-compose ps

# Ver logs em tempo real
docker-compose logs -f
```

### 4. Executar Migrações do Banco

```bash
# Executar migrações
npm run migrate

# (Opcional) Executar seeds de dados iniciais
npm run seed
```

### 5. Desenvolvimento Local

```bash
# Executar todos os serviços em modo desenvolvimento
npm run dev

# Ou executar serviços individualmente:
npm run dev:api-gateway
npm run dev:auth
npm run dev:crm
npm run dev:risk
npm run dev:bi
npm run dev:frontend
```

## 📱 Acesso à Aplicação

Após a configuração:

- **Frontend**: http://localhost:3100
- **API Gateway**: http://localhost:3000
- **Documentação Swagger**: 
  - Auth: http://localhost:3001/api/docs
  - CRM: http://localhost:3002/api/docs
  - Risk: http://localhost:3003/api/docs
  - BI: http://localhost:3004/api/docs

## 🔐 Usuário Padrão

Para testes iniciais, você pode criar um usuário via API:

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "nome": "Admin Teste",
    "email": "admin@teste.com",
    "password": "123456789",
    "empresa_nome": "Empresa Teste",
    "cnpj": "12345678901234"
  }'
```

## 📊 Funcionalidades Principais

### 🏢 CRM
- ✅ Gestão completa de clientes
- ✅ Sistema de tarefas dinâmicas
- ✅ Chat em tempo real
- ✅ Histórico de interações
- ✅ Dashboard personalizado por cliente

### 📈 Análise de Risco
- ✅ Scoring automático de crédito
- ✅ Integração com bureaus (mock para MVP)
- ✅ Classificação de risco (baixo/médio/alto)
- ✅ Sugestão de limite e taxa de juros
- ✅ Alertas automáticos
- ✅ Histórico de inadimplência

### 📊 Business Intelligence
- ✅ Dashboard executivo
- ✅ Métricas em tempo real
- ✅ Gráficos interativos
- ✅ Drill-down por setor/segmento
- ✅ Relatórios exportáveis
- ✅ Performance por analista

### 🎨 White Label
- ✅ Personalização visual (cores, logos)
- ✅ Domínios customizados
- ✅ Módulos ativados por plano
- ✅ Textos personalizáveis
- ✅ Multi-tenant completo

## 🛠️ Desenvolvimento

### Estrutura do Projeto

```
plataforma-bi-credito/
├── packages/
│   ├── shared/           # Modelos e utilitários compartilhados
│   ├── api-gateway/      # Gateway de roteamento
│   ├── auth-service/     # Serviço de autenticação
│   ├── crm-service/      # Serviço de CRM
│   ├── risk-service/     # Serviço de análise de risco
│   ├── bi-service/       # Serviço de BI
│   ├── whitelabel-service/ # Serviço de personalização
│   └── frontend/         # Interface React
├── docker-compose.yml    # Configuração Docker
├── package.json          # Configuração do monorepo
└── README.md            # Documentação
```

### Scripts Disponíveis

```bash
# Desenvolvimento
npm run dev                 # Executar todos os serviços
npm run dev:frontend        # Apenas frontend
npm run dev:auth           # Apenas serviço de auth

# Build e deploy
npm run build              # Build de todos os pacotes
npm run docker:up          # Subir containers
npm run docker:down        # Parar containers

# Banco de dados
npm run migrate            # Executar migrações
npm run migrate:rollback   # Reverter migrações
npm run seed              # Dados iniciais

# Testes
npm run test              # Executar testes
```

## 🔒 Segurança

- ✅ Autenticação JWT com refresh tokens
- ✅ Middleware de autorização por perfil
- ✅ Rate limiting por IP
- ✅ Validação rigorosa de entrada
- ✅ Isolamento multi-tenant
- ✅ Headers de segurança (Helmet)
- ✅ CORS configurado
- ✅ Logs auditáveis

## 📈 Performance

- ✅ Cache Redis para sessões
- ✅ Queries otimizadas com índices
- ✅ Paginação em todas as listagens
- ✅ Lazy loading no frontend
- ✅ Compressão de assets
- ✅ CDN ready

## 🚀 Deploy em Produção

### Variáveis Importantes para Produção

```env
NODE_ENV=production
JWT_SECRET=<chave-super-segura-512-bits>
DATABASE_URL=<url-postgres-produção>
REDIS_URL=<url-redis-produção>
ALLOWED_ORIGINS=https://seudominio.com
```

### Docker Compose para Produção

```bash
# Build para produção
docker-compose -f docker-compose.prod.yml up -d

# Com SSL/HTTPS
docker-compose -f docker-compose.prod.yml -f docker-compose.ssl.yml up -d
```

## 🧪 Testes

```bash
# Executar todos os testes
npm run test

# Testes com coverage
npm run test:coverage

# Testes de integração
npm run test:integration
```

## 📚 API Endpoints Principais

### Autenticação
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Registro
- `GET /api/auth/me` - Perfil do usuário

### CRM
- `GET /api/crm/clientes` - Listar clientes
- `POST /api/crm/clientes` - Criar cliente
- `GET /api/crm/clientes/:id` - Detalhes do cliente

### Risk Analysis
- `POST /api/risk/scoring/calculate/:id` - Calcular score
- `GET /api/risk/scoring/history/:id` - Histórico de scores

### Business Intelligence
- `GET /api/bi/dashboard/overview` - Métricas gerais
- `GET /api/bi/dashboard/risk-distribution` - Distribuição de risco

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch: `git checkout -b feature/nova-feature`
3. Commit: `git commit -m 'feat: adiciona nova feature'`
4. Push: `git push origin feature/nova-feature`
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo `LICENSE` para mais detalhes.

## 🆘 Suporte

Para suporte técnico ou dúvidas:

- 📧 Email: suporte@plataformabi.com
- 📱 WhatsApp: (11) 99999-9999
- 🌐 Documentação: https://docs.plataformabi.com

---

⚡ **Desenvolvido com ❤️ para revolucionar a análise de crédito B2B**