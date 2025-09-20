#!/bin/bash

# Git Setup Automático - Plataforma BI
# Script para configurar Git e preparar para GitHub

set -e

echo "🚀 Configurando Git para Plataforma BI..."
echo ""

# Verificar se Git está instalado
if ! command -v git &> /dev/null; then
    echo "❌ Git não encontrado!"
    echo ""
    echo "No macOS, instale as Xcode Command Line Tools:"
    echo "   xcode-select --install"
    echo ""
    echo "Depois execute este script novamente."
    exit 1
fi

echo "✅ Git $(git --version) encontrado"
echo ""

# Verificar configuração do Git
USER_NAME=$(git config --global user.name 2>/dev/null || echo "")
USER_EMAIL=$(git config --global user.email 2>/dev/null || echo "")

if [ -z "$USER_NAME" ] || [ -z "$USER_EMAIL" ]; then
    echo "⚙️  Configurando Git pela primeira vez..."
    echo ""
    
    if [ -z "$USER_NAME" ]; then
        read -p "👤 Digite seu nome completo: " git_name
        git config --global user.name "$git_name"
        echo "✅ Nome configurado: $git_name"
    else
        echo "✅ Nome já configurado: $USER_NAME"
    fi
    
    if [ -z "$USER_EMAIL" ]; then
        read -p "📧 Digite seu email (mesmo do GitHub): " git_email
        git config --global user.email "$git_email"
        echo "✅ Email configurado: $git_email"
    else
        echo "✅ Email já configurado: $USER_EMAIL"
    fi
    
    echo ""
else
    echo "✅ Git já configurado:"
    echo "   Nome: $USER_NAME"
    echo "   Email: $USER_EMAIL"
    echo ""
fi

# Verificar se já é um repositório Git
if [ -d ".git" ]; then
    echo "✅ Repositório Git já inicializado"
    
    # Verificar se há arquivos não commitados
    if [ -n "$(git status --porcelain)" ]; then
        echo ""
        echo "📝 Arquivos não commitados detectados:"
        git status --short
        echo ""
        read -p "Deseja fazer commit de todos os arquivos? (y/n): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            git add .
            git commit -m "feat: update - adiciona documentação e scripts de setup

- 📚 Documentação completa (SETUP.md, QUICKSTART.md)
- 🔧 Scripts automatizados (setup.sh, start.sh)
- 🐳 Configuração Docker aprimorada
- 📋 Guia de Git e GitHub
- 🚀 Pronto para produção"
            echo "✅ Commit realizado"
        fi
    else
        echo "✅ Repositório limpo (nenhum arquivo para commit)"
    fi
else
    echo "🔧 Inicializando repositório Git..."
    git init
    echo "✅ Repositório inicializado"
    
    echo ""
    echo "📦 Adicionando arquivos..."
    git add .
    
    echo ""
    echo "💾 Fazendo commit inicial..."
    git commit -m "feat: initial commit - Plataforma BI completa

🚀 Plataforma SaaS white label de BI, CRM e análise de crédito para B2B

Módulos implementados:
- ✅ Auth Service: JWT + OAuth2, multi-tenant
- ✅ CRM Service: Gestão de clientes, tarefas, chat real-time
- ✅ Risk Service: Scoring automático, análise de crédito
- ✅ BI Service: Dashboards, métricas, relatórios
- ✅ API Gateway: Roteamento centralizado
- ✅ Frontend React: SPA responsivo com Material-UI
- 🔄 WhiteLabel Service: Em desenvolvimento

Stack Tecnológico:
- Backend: Node.js, TypeScript, Express, PostgreSQL
- Frontend: React 18, Material-UI, Vite
- Database: PostgreSQL + Redis
- Deploy: Docker Compose
- Auth: JWT + Passport.js
- Real-time: Socket.io
- Docs: Swagger/OpenAPI

Funcionalidades:
- 🏢 CRM: Gestão completa de clientes e relacionamento
- 📊 BI: Business Intelligence com dashboards interativos  
- 🎯 Risk: Análise automatizada de risco de crédito
- 🔐 Auth: Sistema de autenticação robusto
- 🎨 Multi-tenant: Isolamento completo por empresa
- 🚀 Escalável: Arquitetura microserviços
- 📱 Responsivo: Interface adaptável a todos dispositivos"

    echo "✅ Commit inicial realizado"
fi

echo ""
echo "🔗 Configuração do GitHub..."
echo ""

# Verificar se já tem remote
REMOTE_URL=$(git remote get-url origin 2>/dev/null || echo "")

if [ -n "$REMOTE_URL" ]; then
    echo "✅ Remote já configurado: $REMOTE_URL"
else
    echo "Para conectar ao GitHub, você precisa:"
    echo ""
    echo "1️⃣ Criar repositório no GitHub:"
    echo "   👉 Acesse: https://github.com/new"
    echo "   📝 Nome: plataforma-bi-credito"
    echo "   📖 Descrição: 🚀 Plataforma SaaS white label de BI, CRM e análise de crédito para B2B"
    echo "   🔒 Público ou Privado (sua escolha)"
    echo "   ❌ NÃO marque 'Add a README file'"
    echo "   ✨ Clique 'Create repository'"
    echo ""
    echo "2️⃣ Copie a URL do repositório e execute:"
    echo ""
    read -p "🔗 Cole aqui a URL do seu repositório GitHub (ex: https://github.com/usuario/plataforma-bi-credito.git): " github_url
    
    if [ -n "$github_url" ]; then
        git remote add origin "$github_url"
        echo "✅ Remote configurado: $github_url"
        
        echo ""
        echo "📤 Fazendo push para GitHub..."
        
        # Configurar branch principal como main
        git branch -M main
        
        # Tentar fazer push
        if git push -u origin main; then
            echo "✅ Push realizado com sucesso!"
            echo ""
            echo "🎉 Seu projeto está no GitHub:"
            echo "   $github_url"
        else
            echo "❌ Erro no push. Possíveis causas:"
            echo "   - Repositório não vazio (delete e crie novamente)"
            echo "   - Problema de autenticação (use token pessoal como senha)"
            echo "   - URL incorreta"
            echo ""
            echo "Para tentar novamente:"
            echo "   git push -u origin main"
        fi
    else
        echo "⚠️  URL não fornecida. Configure manualmente:"
        echo "   git remote add origin <URL_DO_SEU_REPO>"
        echo "   git branch -M main"
        echo "   git push -u origin main"
    fi
fi

echo ""
echo "📋 Próximos passos sugeridos:"
echo ""
echo "1. 🌟 Adicionar estrela ao seu repositório"
echo "2. 📝 Editar descrição no GitHub se necessário"  
echo "3. 🏷️  Criar primeira release (v1.0.0)"
echo "4. 🔄 Configurar GitHub Actions para CI/CD"
echo "5. 🌐 Deploy em produção (Vercel, Railway, AWS)"
echo ""
echo "📚 Consulte GIT-GITHUB-SETUP.md para instruções detalhadas"
echo ""
echo "🎉 Git configurado com sucesso!"
echo ""

# Mostrar status final
echo "📊 Status atual:"
git log --oneline -5 2>/dev/null || echo "Nenhum commit ainda"
echo ""
git remote -v 2>/dev/null || echo "Nenhum remote configurado"