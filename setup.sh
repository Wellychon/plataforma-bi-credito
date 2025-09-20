#!/bin/bash

# Plataforma BI - Setup Automático
# Este script configura automaticamente o ambiente de desenvolvimento

set -e  # Parar o script se houver erro

echo "🚀 Iniciando setup da Plataforma BI..."
echo ""

# Verificar Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js não encontrado. Por favor instale Node.js 18+ primeiro."
    echo "   👉 https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ Node.js versão $NODE_VERSION encontrada. É necessário Node.js 16+."
    exit 1
fi

echo "✅ Node.js $(node --version) encontrado"

# Verificar Docker
if ! command -v docker &> /dev/null; then
    echo "⚠️  Docker não encontrado. Você pode continuar sem Docker, mas algumas funcionalidades podem não funcionar."
    echo "   👉 Para instalar: https://docs.docker.com/get-docker/"
else
    echo "✅ Docker encontrado"
fi

# Verificar se estamos na raiz do projeto
if [ ! -f "package.json" ]; then
    echo "❌ Execute este script na raiz do projeto (onde está o package.json)"
    exit 1
fi

echo ""
echo "📦 Instalando dependências..."

# Instalar dependências do monorepo
npm install

echo "✅ Dependências instaladas"
echo ""

# Criar arquivo .env se não existir
if [ ! -f ".env" ]; then
    echo "⚙️  Criando arquivo de configuração (.env)..."
    
    if [ -f ".env.example" ]; then
        cp .env.example .env
        echo "✅ Arquivo .env criado a partir do .env.example"
    else
        cat > .env << 'EOL'
# Configuração do Banco de Dados
DATABASE_NAME=plataforma_bi
DATABASE_USER=bi_user
DATABASE_PASSWORD=bi_password
DATABASE_HOST=localhost
DATABASE_PORT=5432

# JWT Secret (MUDE EM PRODUÇÃO!)
JWT_SECRET=your-super-secure-jwt-secret-key-change-in-production

# URLs dos serviços (desenvolvimento local)
AUTH_SERVICE_URL=http://localhost:3001
CRM_SERVICE_URL=http://localhost:3002
RISK_SERVICE_URL=http://localhost:3003
BI_SERVICE_URL=http://localhost:3004
WHITELABEL_SERVICE_URL=http://localhost:3005

# Frontend
REACT_APP_API_URL=http://localhost:3000

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# OAuth (opcional)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Ambiente
NODE_ENV=development
EOL
        echo "✅ Arquivo .env criado com configurações padrão"
    fi
else
    echo "✅ Arquivo .env já existe"
fi

echo ""
echo "🐳 Configurando Docker..."

# Verificar se docker-compose.yml existe
if [ ! -f "docker-compose.yml" ]; then
    echo "⚠️  docker-compose.yml não encontrado. Criando configuração básica..."
    
    cat > docker-compose.yml << 'EOL'
version: '3.8'

services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: plataforma_bi
      POSTGRES_USER: bi_user
      POSTGRES_PASSWORD: bi_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - bi_network

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    networks:
      - bi_network

  api-gateway:
    build:
      context: .
      dockerfile: packages/api-gateway/Dockerfile
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=development
    depends_on:
      - postgres
      - redis
    networks:
      - bi_network

  auth-service:
    build:
      context: .
      dockerfile: packages/auth-service/Dockerfile
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=development
    depends_on:
      - postgres
      - redis
    networks:
      - bi_network

  frontend:
    build:
      context: .
      dockerfile: packages/frontend/Dockerfile
    ports:
      - "3100:3100"
    environment:
      - REACT_APP_API_URL=http://localhost:3000
    networks:
      - bi_network

volumes:
  postgres_data:

networks:
  bi_network:
    driver: bridge
EOL
    echo "✅ docker-compose.yml criado"
else
    echo "✅ docker-compose.yml já existe"
fi

echo ""
echo "🎯 Setup concluído com sucesso!"
echo ""
echo "📋 Próximos passos:"
echo ""
echo "1. 🔧 Edite o arquivo .env com suas configurações:"
echo "   nano .env"
echo ""
echo "2. 🚀 Escolha como executar a aplicação:"
echo ""
echo "   OPÇÃO A - Com Docker (Recomendado):"
echo "   docker-compose up -d"
echo ""
echo "   OPÇÃO B - Desenvolvimento local:"
echo "   npm run dev"
echo ""
echo "3. 🌐 Acesse a aplicação:"
echo "   Frontend: http://localhost:3100"
echo "   API Gateway: http://localhost:3000"
echo ""
echo "4. 📊 Execute as migrações do banco:"
echo "   npm run migrate"
echo ""
echo "🎉 Sua Plataforma BI está pronta para uso!"
echo ""
echo "📚 Para mais detalhes, consulte o arquivo SETUP.md"