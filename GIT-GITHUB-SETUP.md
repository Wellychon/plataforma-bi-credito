# 📋 GUIA COMPLETO - Configuração Git e GitHub

## 🎯 Passos para subir seu projeto no GitHub

### 1️⃣ Instalar Xcode Command Line Tools (Necessário no macOS)

```bash
# Se ainda não fez, execute:
xcode-select --install

# Aguarde a instalação finalizar (pode demorar alguns minutos)
# Depois verifique se funcionou:
git --version
```

### 2️⃣ Configurar Git Globalmente (Primeira vez apenas)

```bash
# Configure seu nome e email (use os mesmos do GitHub)
git config --global user.name "Seu Nome"
git config --global user.email "seuemail@gmail.com"

# Verificar configuração
git config --list
```

### 3️⃣ Inicializar Repositório Local

```bash
# Na pasta do projeto
cd "/Users/wellyfelix/Desktop/Projeto | Teste Inicial/imagens"

# Inicializar Git
git init

# Adicionar todos os arquivos
git add .

# Fazer commit inicial
git commit -m "feat: initial commit - Plataforma BI completa

- ✅ Microserviços: Auth, CRM, Risk, BI (Node.js + TypeScript)
- ✅ Frontend React SPA com Material-UI
- ✅ Database PostgreSQL com migrações
- ✅ Docker Compose para deployment
- ✅ API Gateway com roteamento
- ✅ Documentação Swagger
- ✅ Sistema multi-tenant
- ✅ JWT + OAuth2 authentication
- ✅ Real-time com Socket.io
- ✅ Scripts de setup automatizado

Módulos implementados:
- 🏢 CRM: Gestão de clientes, tarefas, chat
- 📊 BI: Dashboards, métricas, relatórios  
- 🎯 Risk: Scoring automático, análise de crédito
- 🎨 WhiteLabel: Personalização (em desenvolvimento)

Stack: Node.js, React, PostgreSQL, Redis, Docker"
```

### 4️⃣ Criar Repositório no GitHub

#### Opção A: Via Site (Recomendado)
1. Acesse https://github.com/new
2. Nome: `plataforma-bi-credito` 
3. Descrição: `🚀 Plataforma SaaS white label de BI, CRM e análise de crédito para B2B`
4. ✅ Público (para portfolio) ou 🔒 Privado
5. ❌ NÃO marque "Add a README file" (já temos)
6. ❌ NÃO adicione .gitignore (já temos)
7. Clique **"Create repository"**

#### Opção B: Via CLI (se tiver GitHub CLI)
```bash
# Instalar GitHub CLI se não tiver
brew install gh

# Login no GitHub
gh auth login

# Criar repositório
gh repo create plataforma-bi-credito --public --description "🚀 Plataforma SaaS white label de BI, CRM e análise de crédito para B2B"
```

### 5️⃣ Conectar Local com GitHub

```bash
# Adicionar remote (substitua SEU_USUARIO pelo seu username do GitHub)
git remote add origin https://github.com/SEU_USUARIO/plataforma-bi-credito.git

# Verificar remote
git remote -v

# Fazer push inicial
git branch -M main
git push -u origin main
```

### 6️⃣ Configurar Branch Protection (Opcional - Profissional)

No GitHub, vá em **Settings > Branches** e configure:
- ✅ Protect matching branches
- ✅ Require pull request reviews before merging
- ✅ Require status checks to pass before merging

---

## 🚀 SCRIPT AUTOMÁTICO

Depois de instalar o Xcode Command Line Tools, execute:

```bash
# Execute este script (vai fazer tudo automaticamente)
bash git-setup.sh
```

---

## 📁 Estrutura Final do Repositório

```
plataforma-bi-credito/
├── 📄 README.md              # Documentação principal
├── 📄 SETUP.md              # Guia de instalação
├── 📄 QUICKSTART.md         # Início rápido
├── 📄 package.json          # Configuração do monorepo
├── 📄 docker-compose.yml    # Orquestração Docker
├── 📄 .env.example          # Variáveis de ambiente
├── 📄 .gitignore           # Arquivos ignorados
├── 🔧 setup.sh             # Script de configuração
├── 🔧 start.sh             # Script de execução
└── 📁 packages/            # Microserviços
    ├── 📁 shared/          # Utilitários compartilhados
    ├── 📁 api-gateway/     # Gateway de roteamento
    ├── 📁 auth-service/    # Autenticação JWT
    ├── 📁 crm-service/     # Gestão de clientes
    ├── 📁 risk-service/    # Análise de risco
    ├── 📁 bi-service/      # Business Intelligence
    ├── 📁 whitelabel-service/ # Personalização
    └── 📁 frontend/        # Interface React
```

---

## 🏷️ Tags e Releases

Após o primeiro push, crie uma release:

```bash
# Criar tag da primeira versão
git tag -a v1.0.0 -m "🎉 v1.0.0 - Lançamento inicial da Plataforma BI

✨ Features principais:
- CRM completo com gestão de clientes
- Sistema de análise de risco automático  
- Dashboards BI em tempo real
- Arquitetura microserviços escalável
- Interface React responsiva
- Deploy Docker automatizado"

# Enviar tag para GitHub
git push origin v1.0.0
```

No GitHub, vá em **Releases > Create a new release** e publique!

---

## 🔄 Workflow de Desenvolvimento

```bash
# Para novas features
git checkout -b feature/nova-funcionalidade
git add .
git commit -m "feat: adiciona nova funcionalidade"
git push origin feature/nova-funcionalidade

# Criar Pull Request no GitHub
# Após aprovação, merge na main
```

---

## 🎯 Próximos Passos

1. ✅ **Subir código no GitHub**
2. 🔄 **Configurar GitHub Actions** (CI/CD)
3. 🌐 **Deploy em produção** (Vercel/Railway/AWS)
4. 📊 **Configurar monitoramento** (logs, métricas)
5. 🧪 **Adicionar testes automatizados**

---

## 🆘 Solução de Problemas

### ❌ Git não funciona
```bash
# Verificar instalação
git --version

# Reinstalar Xcode tools se necessário
sudo xcode-select --reset
xcode-select --install
```

### ❌ Erro de autenticação GitHub
```bash
# Configurar token pessoal
# GitHub > Settings > Developer settings > Personal access tokens
# Use o token como senha ao fazer push
```

### ❌ Arquivo muito grande
```bash
# Listar arquivos grandes
find . -name "*.log" -size +50M
find . -name "node_modules" -type d

# Adicionar ao .gitignore se necessário
echo "arquivo-grande.zip" >> .gitignore
```

---

**🎉 Pronto! Seu projeto estará no GitHub com toda a documentação profissional!**