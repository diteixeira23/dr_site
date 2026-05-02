# DR Cabeleireiros e Estética — Sistema de Marcações

## Stack
- **Backend:** Node.js + Express
- **Base de dados:** PostgreSQL
- **Emails:** Nodemailer (Gmail)
- **Auth:** JWT + Google OAuth 2.0
- **Hosting:** Railway

---

## Estrutura do projeto

```
dr-salao/
├── server.js              ← servidor principal
├── db.js                  ← base de dados e tabelas
├── emails.js              ← templates de email
├── package.json
├── .env.example           ← copia para .env e preenche
└── public/
    ├── index.html
    ├── servicos.html
    ├── marcacoes.html
    ├── contactos.html
    ├── login.html         ← login/registo clientes
    ├── minha-conta.html   ← área do cliente
    ├── admin.html         ← painel da tua mãe
    ├── css/style.css
    ├── JS/script.js
    └── imagens/
```

---

## Setup local

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente
```bash
cp .env.example .env
# Edita o .env com os teus dados
```

### 3. Base de dados local (opcional)
Instala PostgreSQL e cria uma base de dados:
```sql
CREATE DATABASE dr_cabeleireiros;
```
Coloca a connection string no `.env`:
```
DATABASE_URL=postgresql://postgres:password@localhost:5432/dr_cabeleireiros
```

### 4. Arrancar o servidor
```bash
npm run dev   # desenvolvimento (nodemon)
npm start     # produção
```

---

## Configurar Gmail para emails

1. Vai a [myaccount.google.com](https://myaccount.google.com)
2. Segurança → Verificação em 2 passos (ativa se não estiver)
3. Segurança → Passwords de aplicações
4. Cria uma password para "Mail" → copia para `EMAIL_PASS` no `.env`

---

## Configurar Google OAuth

1. Vai a [console.cloud.google.com](https://console.cloud.google.com)
2. Cria um projeto novo
3. APIs & Services → OAuth consent screen → preenche
4. APIs & Services → Credentials → Create OAuth 2.0 Client ID
5. Authorized redirect URIs: `https://teu-site.railway.app/auth/google/callback`
6. Copia Client ID e Client Secret para o `.env`

---

## Deploy no Railway

### 1. Instala o Railway CLI
```bash
npm install -g @railway/cli
railway login
```

### 2. Cria o projeto
```bash
railway init
```

### 3. Adiciona PostgreSQL
No dashboard do Railway: **New → Database → PostgreSQL**
O Railway define automaticamente `DATABASE_URL`.

### 4. Configura as variáveis de ambiente
No dashboard do Railway → Variables → adiciona todas as do `.env`

### 5. Deploy
```bash
railway up
```

---

## Funcionalidades

### Clientes
- Registo com email/password ou Google
- Login e área pessoal
- Ver histórico de marcações (pendente/confirmada/rejeitada)
- Fazer nova marcação com dados pré-preenchidos
- Email automático ao submeter marcação

### Painel Admin (`/admin.html`)
- Login seguro separado
- Dashboard com estatísticas
- Ver todas as marcações filtradas por estado
- Confirmar/rejeitar com um clique → email automático ao cliente
- Botões de confirmar/rejeitar também no email recebido
- Lista de clientes registados
- Atualização automática a cada 60 segundos

### Emails automáticos
| Evento | Destinatário |
|--------|-------------|
| Nova marcação submetida | Cliente (confirmação de receção) |
| Nova marcação submetida | Admin (com botões confirmar/rejeitar) |
| Marcação confirmada | Cliente |
| Marcação rejeitada | Cliente (com motivo opcional) |
| Conta criada | Cliente (boas-vindas) |

---

## Credenciais de admin
Definidas no `.env`:
```
ADMIN_EMAIL=admin@drcabeleireiros.pt
ADMIN_PASSWORD=a_tua_password
```
