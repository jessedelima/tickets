# Sistema de Tickets para Problemas de Internet

Sistema completo de gerenciamento de tickets para problemas de internet com observabilidade integrada.

## 📋 Funcionalidades

### 🎯 Funcionalidades Principais
- **Frontend**: Interface web responsiva para criação e gerenciamento de tickets
- **Backend API**: REST API com Node.js/Express para gerenciamento de tickets
- **Banco de Dados**: SQLite para armazenamento persistente
- **Integração com API Externa**: Captura automática de IP do cliente via ipify.org

### 📊 Observabilidade
- **Métricas**: Coleta de métricas de CPU, memória e métricas customizadas
- **Dashboard**: Visualização de métricas via Prometheus + Grafana
- **Logging**: Logs estruturados para Splunk
- **Métricas de Negócio**: SLA, tickets abertos/fechados, tempo de resolução

## 🚀 Como Executar

### Pré-requisitos
- Docker e Docker Compose
- Node.js 18+ (para desenvolvimento)

### Execução com Docker Compose
```bash
# Clonar o repositório
git clone <repository-url>
cd ticket-system

# Executar todos os serviços
docker-compose up -d

# Ou para desenvolvimento
docker-compose -f docker-compose.dev.yml up -d
```

### Serviços Disponíveis
- **Frontend**: http://localhost:80
- **Backend API**: http://localhost:3000
- **Prometheus**: http://localhost:9090
- **Grafana**: http://localhost:3001 (admin/admin)

### Execução Manual (Desenvolvimento)
```bash
# Backend
cd backend
npm install
npm run dev

# Frontend
cd frontend
# Servir com nginx ou servidor estático
```

## 📚 Documentação da API

### Endpoints Principais

#### Criar Ticket
```http
POST /api/tickets
Content-Type: application/json

{
  "titulo": "Internet lenta",
  "descricao": "A internet está muito lenta desde ontem",
  "prioridade": "alta"
}
```

#### Listar Tickets
```http
GET /api/tickets?status=aberto&page=1&limit=10
```

#### Obter Ticket Específico
```http
GET /api/tickets/{id}
```

#### Atualizar Ticket
```http
PUT /api/tickets/{id}
Content-Type: application/json

{
  "status": "fechado",
  "prioridade": "media"
}
```

#### Deletar Ticket
```http
DELETE /api/tickets/{id}
```

#### Métricas
```http
GET /metrics
```

#### Health Check
```http
GET /health
```

## 🛠️ Estrutura do Projeto

```
ticket-system/
├── backend/                 # API Node.js
│   ├── server.js           # Servidor principal
│   ├── package.json        # Dependências
│   ├── Dockerfile          # Containerização
│   ├── dynatrace-config.js # Configuração do Dynatrace
│   ├── splunk-config.js    # Configuração do Splunk
│   └── logs/               # Logs da aplicação
├── frontend/               # Interface web
│   ├── index.html          # Página principal
│   ├── styles.css          # Estilos
│   ├── script.js           # Lógica frontend
│   ├── charts.js           # Gráficos de métricas de negócio
│   ├── Dockerfile          # Containerização
│   └── nginx.conf          # Configuração Nginx
├── database/               # Banco de dados SQLite
├── docs/                   # Documentação
│   ├── DYNATRACE_DASHBOARD.md    # Configuração do dashboard Dynatrace
│   ├── OBSERVABILIDADE_METRICAS.md # Métricas e observabilidade
│   ├── INTEGRACAO_API_EXTERNA.md   # Integração com APIs externas
│   └── PROCEDIMENTOS_EMERGENCIA_DYNATRACE_SPLUNK.md # Procedimentos para Dynatrace e Splunk
├── docker-compose.yml      # Orquestração de containers
├── prometheus.yml          # Configuração Prometheus
└── README.md              # Este arquivo
```

## 📊 Métricas e Observabilidade

### Métricas Coletadas
- `tickets_created_total`: Total de tickets criados
- `tickets_by_status`: Tickets por status (aberto/fechado)
- `api_response_time_seconds`: Tempo de resposta da API
- Métricas padrão do Node.js (CPU, memória, etc.)

### Dashboard Recomendado
1. **Visão Geral**: Tickets por status, taxa de criação
2. **Performance**: Tempo de resposta da API, erro rate
3. **SLA**: Tempo médio de resolução, tickets dentro do SLA

### Integração com Dynatrace
O sistema utiliza o Dynatrace OneAgent SDK para monitoramento avançado de performance e métricas de negócio:

- **Métricas de Infraestrutura**: CPU, memória, uptime da aplicação
- **Métricas de Desempenho**: Tempo de resposta (médio e P95), taxa de erro, erros por endpoint
- **Métricas de Negócio**: Total de tickets, distribuição por status/prioridade, SLA compliance, tempo médio de resolução
- **Alertas Configurados**: CPU alto (>85%), memória alta (>80%), tempo de resposta elevado (>500ms), taxa de erro (>5%), SLA abaixo de 95%

```javascript
// Exemplo de configuração no backend (dynatrace-config.js)
const dynatrace = require('@dynatrace/oneagent-sdk');
const dtsdk = dynatrace.createInstance();

// Registrar métrica customizada
dtsdk.addCustomMetric('custom.tickets.total', tickets.length);
```

### Integração com Splunk
O sistema utiliza Winston Splunk Transport para envio estruturado de logs:

- **Configuração**: Logs enviados via HTTP Event Collector (HEC)
- **Índices**: `ticket_system_logs` (geral), `ticket_system_errors` (erros)
- **Sourcetypes**: `ticket_system:app`, `ticket_system:api`
- **Dashboards**: Visualização de erros, performance da API, métricas de negócio
- **Alertas**: Configurados para erros críticos, falhas de API externa, violações de SLA

```javascript
// Exemplo de configuração no backend (splunk-config.js)
const winston = require('winston');
const SplunkTransport = require('winston-splunk-httplogger');

const logger = winston.createLogger({
  transports: [
    new SplunkTransport({
      token: process.env.SPLUNK_TOKEN,
      host: process.env.SPLUNK_HOST,
      source: 'ticket_system',
      sourcetype: 'ticket_system:app'
    })
  ]
});
```

## 🚨 Procedimentos de Emergência

### API Externa Indisponível (ipify)
1. **Sintoma**: Erro ao criar tickets, IP aparece como "unknown"
2. **Ação Imediata**: 
   - Verificar status em https://www.ipify.org/
   - Implementar fallback para IP local
3. **Contingência**: 
   - Usar header X-Forwarded-For se disponível
   - Registrar tentativa sem IP

### Banco de Dados Indisponível
1. **Sintoma**: Erros 500, tickets não são salvos
2. **Ação Imediata**:
   - Verificar espaço em disco
   - Checar permissões do arquivo SQLite
3. **Contingência**:
   - Modo de degradação graciosa
   - Filas temporárias em memória

### Alta Utilização de Recursos
1. **Sintoma**: Lentidão, timeouts
2. **Ação Imediata**:
   - Escalar verticalmente (mais CPU/memória)
   - Verificar queries lentas
3. **Contingência**:
   - Implementar rate limiting
   - Cache de consultas frequentes

### Dynatrace OneAgent Indisponível
1. **Sintoma**: Ausência de métricas no dashboard Dynatrace, alertas de conexão
2. **Ação Imediata**:
   - Verificar status do serviço OneAgent (`sudo service oneagent status`)
   - Reiniciar o serviço se necessário (`sudo service oneagent restart`)
3. **Contingência**:
   - Utilizar métricas do Prometheus como backup
   - Verificar logs do OneAgent em `/var/log/dynatrace/oneagent/`

### Splunk Forwarder Indisponível
1. **Sintoma**: Logs não aparecem no Splunk, erros de conexão no Winston
2. **Ação Imediata**:
   - Verificar status do Splunk Forwarder
   - Confirmar conectividade com o Splunk HEC (HTTP Event Collector)
   - Validar token de autenticação
3. **Contingência**:
   - Armazenar logs localmente em `/backend/logs/`
   - Implementar buffer de logs para reenvio posterior

## 📞 Escalonamento

### Nível 1 - Equipe de Desenvolvimento
- Problemas de funcionalidade
- Bugs na aplicação
- Configurações incorretas
- Alertas de métricas de negócio no Dynatrace
- Problemas com queries no Splunk

### Nível 2 - Infraestrutura
- Problemas de rede
- Recursos de sistema
- Banco de dados
- Configuração do OneAgent Dynatrace
- Configuração do Splunk Forwarder

### Nível 3 - Vendor Support
- Problemas com APIs externas
- Issues com ferramentas de observabilidade
- Suporte Dynatrace: support@dynatrace.com ou portal de suporte
- Suporte Splunk: support@splunk.com ou portal de suporte

## 🧪 Testes

### Testes da API
```bash
cd backend
npm test
```

### Testes de Integração
1. Testar criação de ticket com IP real
2. Validar métricas no Prometheus
3. Verificar logs no Splunk
4. Confirmar métricas customizadas no Dynatrace
5. Validar alertas configurados no Dynatrace e Splunk

### Testes de Observabilidade
```bash
# Verificar conexão com Dynatrace
node -e "const dt = require('@dynatrace/oneagent-sdk'); console.log(dt.createInstance().isAgentAvailable())"

# Verificar conexão com Splunk HEC
curl -k https://<splunk-host>:8088/services/collector/health -H "Authorization: Splunk <token>"
```

### Testes de Performance
- Load testing com Artillery ou k6
- Monitorar métricas durante testes
- Verificar dashboards no Dynatrace para análise de performance
- Analisar logs de erro no Splunk durante testes de carga

## 🔧 Configurações

### Variáveis de Ambiente
```bash
# Backend
PORT=3000
NODE_ENV=production

# Frontend
API_BASE_URL=http://localhost:3000

# Dynatrace
DYNATRACE_TENANT_URL=https://abc12345.live.dynatrace.com
DYNATRACE_API_TOKEN=dt0c01.EXAMPLE123456
DYNATRACE_METRICS_INGEST=true

# Splunk
SPLUNK_HOST=splunk-hec.example.com
SPLUNK_PORT=8088
SPLUNK_TOKEN=12345-abcde-67890-fghij
SPLUNK_SOURCE=ticket_system
SPLUNK_SOURCETYPE=ticket_system:app
```

### Configuração do Banco
O sistema usa SQLite por padrão. Para produção, considere:
- PostgreSQL ou MySQL
- Connection pooling
- Backup automático

### Configuração do Dynatrace
O arquivo `dynatrace-config.js` contém as configurações para o OneAgent SDK:
- Métricas customizadas para tickets
- Monitoramento de transações de negócio
- Configuração de alertas baseados em thresholds

### Configuração do Splunk
O arquivo `splunk-config.js` contém as configurações para o Winston Splunk Transport:
- Formato de logs estruturados
- Níveis de log configuráveis
- Metadados adicionais para correlação

## 📈 Métricas de Negócio

### SLAs Definidos
- **Tempo de Resolução**: 95% dos tickets em até 24h
- **Disponibilidade**: 99.9% uptime
- **Performance**: P95 response time < 200ms

### KPIs Importantes
- Tickets criados por dia
- Taxa de resolução
- Satisfação do cliente (se disponível)
- Custo por ticket

### Visualização de Métricas

#### Dashboard no Dynatrace
O dashboard no Dynatrace oferece visualizações em tempo real das métricas de negócio:
- **Gráficos de Tendência**: Evolução de tickets abertos/fechados ao longo do tempo
- **Medidores de SLA**: Conformidade com SLA em tempo real
- **Gráficos de Distribuição**: Tickets por status e prioridade
- **Alertas Automáticos**: Notificações quando métricas ultrapassam thresholds

#### Análise no Splunk
O Splunk permite análises avançadas através de queries personalizadas:
- **Pesquisas Predefinidas**: Análise de tendências e padrões
- **Dashboards Customizados**: Visualizações específicas para diferentes equipes
- **Correlação de Eventos**: Relacionamento entre logs de erro e métricas de negócio
- **Exportação de Relatórios**: Geração automática de relatórios periódicos

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature
3. Commit suas mudanças
4. Push para a branch
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob licença MIT. Veja o arquivo LICENSE para detalhes.

## 🆘 Suporte

Para issues e dúvidas:
1. Verifique a documentação
2. Consulte as métricas de observabilidade
3. Abra uma issue no repositório
4. Contate a equipe de desenvolvimento

### Suporte Específico para Observabilidade

#### Dynatrace
- **Documentação**: Consulte `docs/DYNATRACE_DASHBOARD.md`
- **Verificação Rápida**: Acesse o dashboard em https://[seu-tenant].live.dynatrace.com
- **Problemas Comuns**: Verifique a conectividade do OneAgent e permissões de API
- **Contato**: Equipe de Infraestrutura ou suporte Dynatrace

#### Splunk
- **Documentação**: Consulte os arquivos em `docs/` relacionados ao Splunk
- **Verificação Rápida**: Acesse o dashboard em http://[splunk-server]:8000
- **Problemas Comuns**: Verifique a configuração do HEC e tokens de autenticação
- **Contato**: Equipe de Infraestrutura ou suporte Splunk

---

**Última atualização**: 2023-07-15