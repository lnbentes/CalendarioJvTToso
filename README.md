# Calendário TOSO - Flask PWA

Este é um projeto de calendário premium transformado em uma aplicação web completa utilizando Flask, com persistência de dados e capacidades de PWA.

## 🚀 Funcionalidades

- **🎨 Interface Premium**: Layout fluido baseado em Canvas com animações GSAP.
- **💾 Persistência**: Todos os eventos e notas são salvos em um banco de dados SQLite local.
- **📱 PWA (Progressive Web App)**: Aplicativo instalável com ícones customizados e funcionamento offline básico.
- **🌓 Temas**: Suporte integrado para modo claro (Light) e escuro (Dark).
- **📝 Gestão de Eventos**: Sistema de agendamento por categorias e notas rápidas na barra lateral.

---

## 🛠️ Como Rodar o Projeto (Windows)

Siga os passos abaixo para configurar seu ambiente local utilizando um ambiente virtual (`.venv`):

### 1. Criar o Ambiente Virtual

Abra o terminal (PowerShell ou CMD) na pasta raiz do projeto e execute:

```powershell
python -m venv .venv
```

### 2. Ativar o Ambiente Virtual

```powershell
.\.venv\Scripts\activate
```

> [!NOTE]
> Após a ativação, você verá `(.venv)` no início da linha de comando do seu terminal.

### 3. Instalar as Dependências

Com o ambiente virtual ativo, instale os pacotes necessários:

```powershell
pip install -r requirements.txt
```

### 4. Iniciar a Aplicação

Execute o script principal:

```powershell
python main.py
```

### 5. Acessar o Calendário

Abra seu navegador e acesse:
[http://127.0.0.1:5000](http://127.0.0.1:5000)

---

## 📁 Estrutura de Diretórios

- **app/back**: Lógica de servidor, modelos SQLAlchemy e endpoints REST.
- **app/front**: Interface do usuário (Templates Jinja2) e ativos (CSS, JS modulares, Imagens).
- **app/testes**: Suíte de testes automatizados com `pytest`.
- **instance**: Pasta contendo o arquivo do banco de dados SQLite (`calendar.db`).

---

## ✅ Testes

Para garantir que o backend está funcionando corretamente, você pode rodar os testes:

```powershell
python -m pytest app/testes/test_routes.py
```
