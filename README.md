# ⚖️ LexERP — Sistema Financeiro Jurídico

ERP financeiro para escritórios de advocacia com:

- 📊 Dashboard com saldo por conta bancária (BS2, C6, Itaú, BTG)
- 📋 Gestão de despesas (Fixas, Variáveis, Retiradas, Salários CLT)
- 🧾 DRE com Lucro Presumido
- 📈 Fluxo de Caixa multi-conta com projeções editáveis
- 💰 Controle de receitas por processo
- 👥 Ficha do cliente com contratos de honorários (fixo + êxito + parcelas)
- ⚖️ Gestão de processos

## Deploy no Vercel

### Pré-requisitos
- [Node.js](https://nodejs.org) 18+
- [Git](https://git-scm.com)
- Conta no [GitHub](https://github.com)
- Conta no [Vercel](https://vercel.com)

### Passo a passo

1. **Instalar dependências localmente**
   ```bash
   npm install
   npm run dev   # testa em http://localhost:5173
   ```

2. **Subir para o GitHub**
   ```bash
   git init
   git add .
   git commit -m "feat: LexERP v1.0"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/lexerp.git
   git push -u origin main
   ```

3. **Deploy no Vercel**
   - Acesse [vercel.com](https://vercel.com) → **Add New Project**
   - Importe o repositório `lexerp` do GitHub
   - Clique em **Deploy** — sem alterar nada nas configurações

4. **Pronto!** URL gerada automaticamente: `https://lexerp.vercel.app`

## Próximos passos sugeridos
- Adicionar banco de dados (Supabase) para persistência dos dados
- Autenticação por usuário (cada advogado com seu acesso)
- Integração com Outlook e SharePoint via Microsoft 365
