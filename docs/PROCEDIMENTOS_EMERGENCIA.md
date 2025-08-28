# Procedimentos de Emergência e Escalonamento

## 🚨 Procedimentos de Falha

### 1. API Externa ipify Indisponível

#### Sintomas
- Erro "Erro ao obter IP do cliente" nos logs
- Tickets criados com IP "unknown"
- Aumento de erros 500 no endpoint de criação

#### Ações Imediatas
1. **Verificar Status do ipify**:
   ```bash
   curl -s https://api.ipify.org?format=json
   ping api.ipify.org
   ```

2. **Verificar Logs**:
   ```bash
   tail -f backend/logs/error.log
   grep "ipify" backend/logs/combined.log
   ```

3. **Métricas**:
   - Verificar métrica `api_response_time_seconds` no Prometheus
   - Monitorar rate de erro no endpoint de criação

#### Contingências
1. **Fallback para IP Local**:
   - Usar `req.ip` ou headers como `X-Forwarded-For`
   - Implementar timeout reduzido (2s)

2. **Modo Degradado**:
   - Permitir criação de tickets sem IP
   - Registrar alerta para ação posterior

3. **Circuit Breaker**:
   - Implementar retry com backoff exponencial
   - Fallback para serviço alternativo

### 2. Banco de Dados Indisponível

#### Sintomas
- Erros de conexão com SQLite
- Tickets não são persistidos
- Aumento de erros 500 em todos os endpoints

#### Ações Imediatas
1. **Verificar Espaço em Disco**:
   ```bash
   df -h
   du -sh database/
   ```

2. **Verificar Permissões**:
   ```bash
   ls -la database/tickets.db
   chmod 644 database/tickets.db
   ```

3. **Verificar Logs do Banco**:
   ```bash
   grep "SQLITE" backend/logs/error.log
   ```

#### Contingências
1. **Backup Automático**:
   ```bash
   cp database/tickets.db database/backup/tickets_$(date +%Y%m%d_%H%M%S).db
   ```

2. **Modo de Degradação**:
   - Armazenar tickets em memória temporariamente
   - Sincronizar quando banco voltar

3. **Alerta Imediato**:
   - Notificar equipe via Slack/Email
   - Prioridade alta

### 3. Alta Utilização de Recursos

#### Sintomas
- Response time elevado (>500ms)
- Timeouts nas requisições
- Métricas de CPU/Memória acima de 80%

#### Ações Imediatas
1. **Monitorar Recursos**:
   ```bash
   top
   docker stats
   ```

2. **Verificar Métricas**:
   - CPU usage no Prometheus
   - Memory usage
   - Garbage collection stats

3. **Identificar Causa Raiz**:
   - Queries lentas no banco
   - Memory leaks
   - Picos de tráfego

#### Contingências
1. **Escalar Verticalmente**:
   ```yaml
   # docker-compose.yml
   backend:
     deploy:
       resources:
         limits:
           cpus: '2'
           memory: 2G
   ```

2. **Rate Limiting**:
   - Implementar limitação de requisições
   - Priorizar endpoints críticos

3. **Cache**:
   - Cache de consultas frequentes
   - CDN para assets estáticos

## 📞 Procedimento de Escalonamento

### Nível 1 - Equipe de Desenvolvimento (Primeiras 2 horas)

#### Responsabilidades
- Resolução de bugs funcionais
- Configurações incorretas
- Problemas de deployment

#### Contatos
- **Líder Técnico**: [Nome] - [Telefone] - [Email]
- **Dev On-call**: Rotação semanal

#### Ações
1. Verificar logs e métricas
2. Testar funcionalidades afetadas
3. Implementar hotfix se necessário

### Nível 2 - Equipe de Infraestrutura (Após 2 horas)

#### Responsabilidades
- Problemas de rede e conectividade
- Recursos de sistema (CPU, Memória, Disco)
- Banco de dados e storage

#### Contatos
- **SRE Lead**: [Nome] - [Telefone] - [Email]
- **Infra On-call**: Rotação 24/7

#### Ações
1. Monitoramento de infraestrutura
2. Escalonamento de recursos
3. Backup e recovery

### Nível 3 - Vendor Support (Problemas externos)

#### Casos de Uso
- APIs externas indisponíveis
- Problemas com cloud providers
- Ferramentas de observabilidade

#### Contatos
- **ipify Support**: support@ipify.org
- **Dynatrace Support**: [Número]
- **Splunk Support**: [Número]

## 🛡️ Prevenção de Incidentes

### Monitoramento Proativo
1. **Health Checks**:
   ```bash
   # Verificar saúde da aplicação
   curl http://localhost:3000/health
   ```

2. **Alertas Automáticos**:
   - CPU > 80% por 5 minutos
   - Memory > 85% por 5 minutos
   - Error rate > 5% por 2 minutos

3. **Testes Regulares**:
   - Testes de carga mensais
   - Simulações de falha
   - DR drills trimestrais

### Backup e Recovery
1. **Backup Automático**:
   ```bash
   # Backup diário do banco
   0 2 * * * cp database/tickets.db database/backup/tickets_$(date +\%Y\%m\%d).db
   ```

2. **Procedimento de Restauração**:
   ```bash
   # Parar aplicação
   docker-compose down
   
   # Restaurar backup
   cp database/backup/tickets_20231201.db database/tickets.db
   
   # Reiniciar
   docker-compose up -d
   ```

## 📋 Checklist de Verificação

### Diário
- [ ] Verificar logs de erro
- [ ] Checar métricas de performance
- [ ] Validar backups
- [ ] Testar health checks

### Semanal
- [ ] Revisão de capacidade
- [ ] Análise de tendências
- [ ] Otimização de queries
- [ ] Atualização de dependências

### Mensal
- [ ] Testes de carga
- [ ] Simulação de DR
- [ ] Revisão de SLAs
- [ ] Treinamento da equipe

## 🆘 Contatos de Emergência

### Equipe Interna
| Nome | Cargo | Telefone | Email | Plantão |
|------|-------|----------|-------|---------|
| João Silva | Líder Dev | +55 11 99999-9999 | joao@empresa.com | Seg-Sex 9-18 |
| Maria Santos | SRE | +55 11 98888-8888 | maria@empresa.com | 24/7 |
| Pedro Costa | Infra | +55 11 97777-7777 | pedro@empresa.com | 24/7 |

### Vendors Externos
| Serviço | Suporte | Urgência | Contato |
|---------|---------|----------|---------|
| ipify | Email | Baixa | support@ipify.org |
| Dynatrace | Telefone | Alta | +1-800-XXX-XXXX |
| Splunk | Telefone | Alta | +1-800-XXX-XXXX |

## 📊 Métricas de Incidentes

### SLAs de Resposta
- **Crítico**: Resposta em 15min, resolução em 4h
- **Alto**: Resposta em 1h, resolução em 8h  
- **Médio**: Resposta em 4h, resolução em 24h
- **Baixo**: Resposta em 8h, resolução em 72h

### Definição de Severidade
- **P1-Crítico**: Sistema totalmente indisponível
- **P2-Alto**: Funcionalidade principal afetada
- **P3-Médio**: Funcionalidade secundária afetada
- **P4-Baixo**: Problema cosmético ou sugestão

---

**Última Revisão**: $(date +%Y-%m-%d)
**Próxima Revisão**: $(date -d "+30 days" +%Y-%m-%d)