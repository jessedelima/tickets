# Observabilidade e Métricas

## 📊 Visão Geral

Sistema completo de observabilidade para o sistema de tickets, incluindo métricas, logging e monitoramento.

## 🎯 Objetivos

1. **Monitoramento em Tempo Real**: Health checks e métricas de performance
2. **Análise Histórica**: Tendências e capacidade
3. **Alertas Proativos**: Detecção antecipada de problemas
4. **Business Intelligence**: Métricas de negócio e SLA

## 📈 Métricas Implementadas

### Métricas de Aplicação (Prometheus)

#### Custom Metrics
```javascript
// Contadores
const ticketsCreated = new client.Counter({
  name: 'tickets_created_total',
  help: 'Total de tickets criados',
  labelNames: ['status']
});

// Gauges
const ticketsByStatus = new client.Gauge({
  name: 'tickets_by_status',
  help: 'Tickets por status',
  labelNames: ['status']
});

// Histograms
const apiResponseTime = new client.Histogram({
  name: 'api_response_time_seconds',
  help: 'Tempo de resposta da API',
  labelNames: ['endpoint', 'method']
});
```

#### Métricas Padrão do Node.js
- `process_cpu_seconds_total`
- `process_resident_memory_bytes`
- `nodejs_eventloop_lag_seconds`
- `nodejs_gc_duration_seconds`

### Métricas de Negócio

#### SLAs Definidos
- **Disponibilidade**: 99.9% uptime
- **Tempo de Resolução**: 95% dos tickets em 24h
- **Performance**: P95 response time < 200ms

#### KPIs Principais
- Tickets criados por dia/semana/mês
- Taxa de resolução (closed/opened)
- Tempo médio de resolução
- Distribuição por prioridade

## 🖥️ Dashboards e Visualização

### Grafana Dashboards

#### 1. Dashboard de Performance
**Objetivo**: Monitorar saúde da aplicação
**Métricas Chave**:
- CPU/Memory usage
- Response time (p50, p95, p99)
- Error rate
- Throughput (RPS)

**Visualizações**:
- Time series graphs
- Gauges para utilização
- Heatmaps de latency

#### 2. Dashboard de Negócio
**Objetivo**: Métricas de negócio e SLA
**Métricas Chave**:
- Tickets por status
- Tempo de resolução
- SLA compliance
- Tendências temporais

**Visualizações**:
- Bar charts por status
- Line charts de tendência
- SLA compliance gauges

#### 3. Dashboard de Infraestrutura
**Objetivo**: Recursos de sistema
**Métricas Chave**:
- CPU/Memory/Disk usage
- Network I/O
- Database connections

### Exemplo de Query Grafana
```sql
-- Tickets criados por hora
SELECT
  time_bucket('1 hour', created_at) as time,
  count(*) as tickets
FROM tickets
GROUP BY 1
ORDER BY 1

-- SLA Compliance
SELECT
  sum(case when resolution_time <= 24 then 1 else 0 end) * 100.0 / count(*) as sla_compliance
FROM tickets
WHERE status = 'closed'
```

## 📋 Logging Estruturado

### Formato dos Logs
```json
{
  "timestamp": "2024-01-15T10:30:00.000Z",
  "level": "error",
  "message": "Erro ao criar ticket",
  "service": "ticket-system",
  "endpoint": "/api/tickets",
  "method": "POST",
  "statusCode": 500,
  "responseTime": 150,
  "userId": "anonymous",
  "ip": "192.168.1.1",
  "error": {
    "message": "Database connection failed",
    "stack": "..."
  }
}
```

### Arquivos de Log
- `logs/combined.log`: Todos os logs
- `logs/error.log`: Apenas erros (level >= error)

### Configuração Winston
```javascript
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ 
      filename: 'logs/error.log', 
      level: 'error' 
    }),
    new winston.transports.File({ 
      filename: 'logs/combined.log' 
    })
  ]
});
```

## 🔔 Sistema de Alertas

### Alertas Configurados

#### Críticos (P1)
- **API Down**: Error rate > 50% por 2min
- **Database Down**: Connection errors > 10/min
- **High Latency**: P95 response time > 1s por 5min

#### Importantes (P2)
- **High Error Rate**: Error rate > 10% por 5min
- **Resource Exhaustion**: Memory > 90% por 5min
- **SLA Breach**: Compliance < 95% por 1h

#### Informativos (P3)
- **Increased Load**: RPS > 2x baseline
- **Warning Logs**: Warning count > 100/hora

### Canais de Notificação
- **Slack**: #alerts-ticket-system
- **Email**: team-tickets@empresa.com
- **SMS**: Apenas para P1 críticos
- **PagerDuty**: Rotação de plantão

### Exemplo de Regra de Alerta
```yaml
# prometheus/alert.rules
groups:
- name: ticket-system
  rules:
  - alert: HighErrorRate
    expr: rate(http_requests_total{status=~"5.."}[5m]) / rate(http_requests_total[5m]) > 0.1
    for: 2m
    labels:
      severity: critical
    annotations:
      summary: "High error rate detected"
      description: "Error rate is above 10% for 2 minutes"
```

## 🛠️ Ferramentas e Integrações

### Stack Principal
1. **Prometheus**: Coleta e armazenamento de métricas
2. **Grafana**: Visualização e dashboards
3. **Splunk**: Log aggregation e análise
4. **Node.js Metrics**: Biblioteca prom-client

### Integrações Específicas

#### Dynatrace
```yaml
# Configuração do agent
env:
  DT_API_URL: https://your-tenant.live.dynatrace.com
  DT_API_TOKEN: your-token
  DT_APPLICATION_ID: ticket-system
```

**Métricas para Dynatrace**:
- Business transactions (endpoints)
- Service metrics (CPU, memory)
- User experience (response time)

#### Splunk
```bash
# Configuração do forwarder
splunk add monitor /app/logs/ -index ticket_system
splunk add forward-server splunk-server:9997
```

**Campos Indexados**:
- timestamp, level, service
- endpoint, method, statusCode
- responseTime, userId, ip

## 📊 Métricas de Business Intelligence

### Definição de SLAs

#### Availability SLA
```promql
# Uptime calculation
avg_over_time(up{instance="backend:3000"}[24h]) * 100
```

#### Performance SLA
```promql
# P95 response time
histogram_quantile(0.95, 
  rate(api_response_time_seconds_bucket[5m])
)
```

#### Resolution SLA
```sql
-- Tickets resolvidos em até 24h
SELECT 
  COUNT(CASE WHEN resolved_at - created_at <= INTERVAL '24 hours' THEN 1 END) * 100.0 / 
  COUNT(*) as sla_compliance
FROM tickets
WHERE status = 'closed'
```

### Dashboard de Business Metrics

#### Visão Executiva
1. **Volume**: Tickets criados (daily/weekly)
2. **Eficiência**: Tempo médio de resolução
3. **Qualidade**: SLA compliance rate
4. **Satisfação**: Customer satisfaction (future)

#### Visualizações Recomendadas
- **Time Series**: Tendências ao longo do tempo
- **Heat Maps**: Horários de pico
- **Geo Maps**: Distribuição por região (com IP)
- **Funnel Analysis**: Conversão por estágio

## 🧪 Testes de Observabilidade

### Testes de Métricas
```bash
# Testar endpoint de métricas
curl http://localhost:3000/metrics

# Verificar métricas específicas
curl http://localhost:3000/metrics | grep tickets_created

# Testar health check
curl http://localhost:3000/health
```

### Testes de Logging
```bash
# Gerar log de teste
curl -X POST http://localhost:3000/api/tickets \
  -H "Content-Type: application/json" \
  -d '{"titulo":"test","descricao":"test"}'

# Verificar logs
tail -f backend/logs/combined.log
```

### Testes de Alertas
```bash
# Simular alta carga
ab -n 1000 -c 10 http://localhost:3000/api/tickets

# Simular erro
curl -X POST http://localhost:3000/api/invalid-endpoint
```

## 🔧 Configuração e Manutenção

### Manutenção Regular
1. **Diário**: Verificar alertas ativos
2. **Semanal**: Revisão de capacidade
3. **Mensal**: Cleanup de dados antigos
4. **Trimestral**: Revisão de SLAs e alertas

### Backup e Retention
```yaml
# Prometheus retention
--storage.tsdb.retention.time=15d

# Splunk retention
[retention]
maxTotalDataSizeMB = 100000
```

### Capacity Planning
```bash
# Calcular crescimento
SELECT 
  date_trunc('month', created_at) as month,
  count(*) as tickets,
  pg_size_pretty(pg_total_relation_size('tickets')) as size
FROM tickets
GROUP BY 1
ORDER BY 1
```

## 📈 Melhorias Futuras

### Short-term (1-2 meses)
- [ ] Implementar tracing distribuído
- [ ] Adicionar user experience metrics
- [ ] Melhorar dashboards de negócio
- [ ] Automated anomaly detection

### Medium-term (3-6 meses)
- [ ] Predictive capacity planning
- [ ] AIOps integration
- [ ] Real-user monitoring
- [ ] Advanced alerting workflows

### Long-term (6+ meses)
- [ ] Full observability maturity
- [ ] Cross-service tracing
- [ ] Automated remediation
- [ ] Business impact analysis

---

**Última Atualização**: $(date +%Y-%m-%d)  
**Próxima Revisão**: $(date -d "+30 days" +%Y-%m-%d)  
**Responsável**: Equipe de SRE