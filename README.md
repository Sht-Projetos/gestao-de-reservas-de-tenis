# 🎾 Gestão de Reservas de Tênis

> **⚠️ Aviso — Projeto Temporário**
> Este repositório contém uma solução **temporária** hospedada no GitHub Pages para apoiar o controle diário das quadras de tênis em um único tablet. O projeto tem caráter provisório e poderá ser descontinuado ou substituído por um sistema definitivo futuramente.

Aplicação web estática (PWA) feita em HTML, CSS e JavaScript puro para controle de reservas de quadras de tênis, gestão de fila, pausas por chuva e exportação de relatórios em Excel.

---

## 📁 Estrutura do Projeto

```text
.
├── index.html        # Interface principal (configuração do dia, quadras e reservas)
├── display.html      # Painel de visualização das quadras (sincronizado no mesmo dispositivo)
├── styles.css        # Estilos e layout responsivo da aplicação principal
├── script.js         # Regras de negócio, validações, controle de status e exportação Excel
├── sw.js             # Service Worker para cache offline (PWA)
├── manifest.json     # Configurações de instalação como aplicativo no tablet (PWA)
├── icon.svg          # Ícone vetorial armazenado em cache pelo PWA
├── tennis-icon.png   # Ícone exibido na aba do navegador e na tela inicial do dispositivo
└── README.md         # Documentação do projeto
```

---

## ⚙️ Principais Funcionalidades

- **Configuração Diária:** Definição do operador e da quantidade de quadras (4, 7 ou personalizado de 1 a 20).
- **Status Automático das Quadras:** Atualização automática a cada 30 segundos (*Livre*, *Ocupada*, *Chuva* e *Manutenção*), exibindo previsão e ordem de liberação quando todas estiverem ocupadas.
- **Gestão de Reservas:** Cadastro e edição rápida de jogos de **Simples** (2 jogadores) ou **Dupla** (4 jogadores), com duração de 60 ou 90 minutos e validação contra conflitos de horário e jogadores duplicados.
- **Pausa por Chuva:** Pausa jogos ativos na quadra selecionada e recalcula automaticamente os horários ao retomar.
- **Relatório em Excel (`.xlsx`):** Exportação diária com 3 abas (*Reservas do Dia*, *Lista de Jogadores* e *Informações Acumuladas*), exigida antes de iniciar um novo dia.
- **Virada Automática de Dia:** Detecta mudança de data e recarrega o sistema para evitar mistura de registros.
- **Modo Aplicativo Offline (PWA):** Pode ser instalado na tela inicial do tablet via HTTPS e continua operando sem internet após o primeiro carregamento.

---

## 💾 Armazenamento e Privacidade

- **100% Local (`localStorage`):** Este projeto não possui backend nem banco de dados em nuvem. Todos os dados ficam salvos exclusivamente no navegador do dispositivo em uso.
- **Uso em Dispositivo Único:** Por ser armazenado localmente, o sistema e a tela auxiliar (`display.html`) sincronizam apenas entre abas do **mesmo aparelho e navegador**.
- **Backup Diário:** Evite limpar os dados/cache do navegador do tablet e faça o download do **Relatório Excel** ao final de cada dia.

---

## 🚀 Como Publicar e Usar

1. Envie todos os arquivos listados na estrutura acima para a raiz da branch `main` no GitHub.
2. Acesse **Settings → Pages**, selecione **Deploy from a branch**, escolha a branch `main` e a pasta `/ (root)` e clique em **Save**.
3. Abra o link gerado no navegador do tablet e utilize a opção **Instalar aplicativo** (Chrome) ou **Adicionar à Tela de Início** (Safari).

---

## 🛠️ Tecnologias Utilizadas

- HTML5, CSS3 e JavaScript (Vanilla ES6+)
- [Font Awesome 6.0.0](https://fontawesome.com/) (ícones via CDN)
- [SheetJS (xlsx 0.18.5)](https://sheetjs.com/) (geração de planilhas Excel no navegador via CDN)
