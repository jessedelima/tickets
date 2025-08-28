# Integração com API Externa - ipify

## 📋 Visão Geral

Este documento detalha a integração com a API externa ipify para captura automática do IP do cliente durante a criação de tickets.

## 🎯 Objetivo

Capturar automaticamente o endereço IP público do cliente para:
- Registro preciso da origem do ticket
- Análise geográfica (futura implementação)
- Prevenção de fraudes
- Métricas de uso por região

## 🔌 API Utilizada

**Serviço**: ipify.org  
**Endpoint**: `https://api.ipify.org?format=json`  
**Método**: GET  
**Resposta**: `{"ip": "192.168.1.1"}`

### Características Técnicas
- **Rate Limit**: 1,000 requests por hora (por IP)
- **Latência**: < 100ms (95th percentile)
- **Disponibilidade**: 99.9% SLA
- **Suporte**: Comunidade (forum/email)

## 🛠️ Implementação

### Código Principal
```javascript
// backend/server.js - Função getClientIp
async function getClientIp() {
  try {
    const response = await axios.get('https://api.ipify.org?format=json', {
      timeout: 5000 // timeout de 5 segundos
    });
    return response.data.ip;
  } catch (error) {
    logger.error('Erro ao obter IP do cliente:', error);
    return 'unknown'; // Fallback value
  }
}
```

### Configurações
- **Timeout**: 5 segundos
- **Retry**: Não implementado (simplicidade)
- **Fallback**: Valor "unknown"
- **Logging**: Erros são registrados no Splunk

## 🧪 Testes da Integração

### Testes Manuais
```bash
# Testar conectividade
curl -s https://api.ipify.org?format=json
# Resposta esperada: {"ip":" seu_ip_publico "}

# Testar timeout
curl -s --max-time 2 https://api.ipify.org?format=json

# Testar com servidor offline
curl -s --connect-timeout 1 http://invalid-domain.com
```

### Testes Automatizados
```javascript
// Exemplo de teste unitário
describe('IP Service', () => {
  it('should get client IP successfully', async () => {
    const ip = await getClientIp();
    expect(ip).toMatch(/^\d+\.\d+\.\d+\.\d+$/);
  });

  it('should handle API failure gracefully', async () => {
    // Mock API failure
    axios.get.mockRejectedValue(new Error('API offline'));
    const ip = await getClientIp();
    expect(ip).toBe('unknown');
  });
});
```

## 🚨 Procedimentos em Caso de Falha

### Sintomas de Problema
1. **Falha na API**: 
   - Tickets criados com IP "unknown"
   - Logs: "Erro ao obter IP do cliente"
   - Aumento de erros 500 no endpoint de criação

2. **Performance Degradada**:
   - Timeout nas requisições
   - Aumento no tempo de resposta

### Ações Imediatas

#### Verificação Rápida
```bash
# 1. Testar conectividade básica
ping api.ipify.org

# 2. Testar endpoint HTTP
curl -s https://api.ipify.org?format=json

# 3. Verificar DNS
nslookup api.ipify.org

# 4. Verificar firewall
telnet api.ipify.org 443
```

#### Análise de Logs
```bash
# Verificar erros recentes
grep "ipify" backend/logs/error.log
grep "Erro ao obter IP" backend/logs/combined.log

# Contar falhas por minuto
grep "unknown" backend/logs/combined.log | wc -l
```

### Contingências Implementadas

#### Fallback Atual
```javascript
// Retorna "unknown" em caso de falha
return 'unknown';
```

#### Fallbacks Sugeridos (Melhorias Futuras)

1. **Header X-Forwarded-For**:
```javascript
function getIpFromHeaders(req) {
  return req.headers['x-forwarded-for'] || 
         req.headers['x-real-ip'] || 
         req.connection.remoteAddress;
}
```

2. **Múltiplos Providers**:
```javascript
async function getClientIpWithFallback() {
  const providers = [
    'https://api.ipify.org',
    'https://icanhazip.com',
    'https://ident.me'
  ];
  
  for (const provider of providers) {
    try {
      const response = await axios.get(provider);
      return response.data.trim();
    } catch (error) {
      continue; // Tenta próximo provider
    }
  }
  return 'unknown';
}
```

3. **Cache Temporário**:
```javascript
// Cache por 5 minutos para mesmo cliente
const ipCache = new Map();

async function getCachedIp(clientKey) {
  if (ipCache.has(clientKey)) {
    return ipCache.get(clientKey);
  }
  
  const ip = await getClientIp();
  ipCache.set(clientKey, ip);
  setTimeout(() => ipCache.delete(clientKey), 300000);
  return ip;
}
```

## 📊 Métricas e Monitoramento

### Métricas Coletadas no Prometheus
- `ipify_requests_total`: Total de requisições à API ipify
- `ipify_errors_total`: Total de erros nas chamadas à API
- `ipify_response_time_seconds`: Tempo de resposta em segundos
- `ipify_timeout_total`: Total de timeouts ocorridos
- `ipify_cache_hit_ratio`: Taxa de acerto do cache (quando implementado)

### Métricas no Dynatrace
- `custom.ipify.requests`: Contador de requisições à API ipify
- `custom.ipify.errors`: Contador de erros nas chamadas à API
- `custom.ipify.response_time`: Tempo de resposta em milissegundos
- `custom.ipify.availability`: Disponibilidade da API em percentual

```javascript
// Exemplo de implementação das métricas no Dynatrace
const dtMetrics = {
  ipifyRequests: dtSDK.metrics.createIntCounterMetric('custom.ipify.requests', 'Requisições à API ipify'),
  ipifyErrors: dtSDK.metrics.createIntCounterMetric('custom.ipify.errors', 'Erros na API ipify'),
  ipifyResponseTime: dtSDK.metrics.createFloatGaugeMetric('custom.ipify.response_time', 'Tempo de resposta da API ipify (ms)'),
  ipifyAvailability: dtSDK.metrics.createFloatGaugeMetric('custom.ipify.availability', 'Disponibilidade da API ipify (%)')
};

// Uso das métricas
async function getClientIp() {
  const startTime = Date.now();
  dtMetrics.ipifyRequests.increment();
  
  try {
    const response = await axios.get('https://api.ipify.org?format=json', {
      timeout: 5000
    });
    
    // Registrar tempo de resposta
    const responseTime = Date.now() - startTime;
    dtMetrics.ipifyResponseTime.set(responseTime);
    
    // Atualizar disponibilidade (100% quando sucesso)
    dtMetrics.ipifyAvailability.set(100);
    
    return response.data.ip;
  } catch (error) {
    // Registrar erro
    dtMetrics.ipifyErrors.increment();
    
    // Atualizar disponibilidade (0% quando falha)
    dtMetrics.ipifyAvailability.set(0);
    
    logger.error('Erro ao obter IP do cliente:', {
      erro: error.message,
      stack: error.stack,
      timeout: error.code === 'ECONNABORTED'
    });
    
    return 'unknown';
  }
}
```

### Logs no Splunk

Os logs relacionados à API ipify são enviados para o Splunk com os seguintes campos:

```javascript
// Exemplo de log de sucesso
logger.info('IP do cliente obtido com sucesso', {
  ip: response.data.ip,
  response_time_ms: responseTime,
  service: 'ipify',
  endpoint: 'https://api.ipify.org',
  ticket_id: ticketId
});

// Exemplo de log de erro
logger.error('Erro ao obter IP do cliente', {
  erro: error.message,
  codigo_erro: error.code,
  timeout: error.code === 'ECONNABORTED',
  service: 'ipify',
  endpoint: 'https://api.ipify.org',
  ticket_id: ticketId
});
```

### Alertas Configurados
- **Error Rate > 10%**: Notificação warning no Dynatrace e Splunk
- **Error Rate > 30%**: Notificação critical no Dynatrace e Splunk
- **Timeout > 2s**: Performance alert no Dynatrace
- **Disponibilidade < 95%**: Alerta critical no Dynatrace
- **Padrão anormal de IPs**: Alerta de segurança no Splunk

### Dashboard Recomendado
1. **Visão Geral**: Success rate, response time, disponibilidade
2. **Geolocalização**: IPs por país/cidade (futuro)
3. **Tendências**: Uso ao longo do tempo
4. **Correlação**: Relação entre falhas da API e problemas no sistema de tickets
5. **Segurança**: Detecção de padrões anormais de IPs

## 🔧 Otimizações e Melhorias

### Implementadas
- ✅ Timeout de 5 segundos
- ✅ Fallback gracefull
- ✅ Logging detalhado
- ✅ Métricas de monitoramento
- ✅ Integração com Dynatrace
- ✅ Envio de logs para Splunk

### Planejadas
- [ ] Circuit breaker pattern
- [ ] Retry com backoff exponencial
- [ ] Múltiplos providers
- [ ] Cache de IPs
- [ ] Rate limiting próprio

### Exemplos de Implementação

#### Circuit Breaker Pattern

```javascript
const { CircuitBreaker } = require('opossum');

// Configuração do circuit breaker
const circuitBreakerOptions = {
  failureThreshold: 50,       // Percentual de falhas para abrir o circuito
  resetTimeout: 30000,        // Tempo para tentar fechar o circuito (30s)
  timeout: 5000,              // Timeout para cada requisição
  errorThresholdPercentage: 50, // Percentual de erros para abrir o circuito
  rollingCountTimeout: 60000, // Janela de tempo para calcular falhas (60s)
  rollingCountBuckets: 10     // Número de buckets para distribuir contagem
};

// Criar o circuit breaker
const ipifyBreaker = new CircuitBreaker(async () => {
  const response = await axios.get('https://api.ipify.org?format=json', {
    timeout: 5000
  });
  return response.data.ip;
}, circuitBreakerOptions);

// Registrar eventos do circuit breaker
ipifyBreaker.on('open', () => {
  logger.warn('Circuit breaker para ipify aberto - muitas falhas detectadas', {
    service: 'ipify',
    circuit_state: 'open'
  });
  
  // Registrar no Dynatrace
  dtMetrics.ipifyCircuitState.set(0); // 0 = aberto
});

ipifyBreaker.on('close', () => {
  logger.info('Circuit breaker para ipify fechado - serviço normalizado', {
    service: 'ipify',
    circuit_state: 'closed'
  });
  
  // Registrar no Dynatrace
  dtMetrics.ipifyCircuitState.set(1); // 1 = fechado
});

ipifyBreaker.on('halfOpen', () => {
  logger.info('Circuit breaker para ipify em half-open - testando serviço', {
    service: 'ipify',
    circuit_state: 'half-open'
  });
  
  // Registrar no Dynatrace
  dtMetrics.ipifyCircuitState.set(0.5); // 0.5 = half-open
});

// Uso do circuit breaker
async function getClientIpWithCircuitBreaker() {
  try {
    return await ipifyBreaker.fire();
  } catch (error) {
    logger.error('Falha ao obter IP (circuit breaker)', {
      erro: error.message,
      circuit_state: ipifyBreaker.status.state,
      service: 'ipify'
    });
    return 'unknown';
  }
}
```

#### Cache de IPs

```javascript
const NodeCache = require('node-cache');

// Configuração do cache
const ipCache = new NodeCache({
  stdTTL: 300,          // Tempo de vida padrão: 5 minutos
  checkperiod: 60,      // Verificar expiração a cada 1 minuto
  useClones: false      // Não clonar objetos para melhor performance
});

// Função para obter IP com cache
async function getClientIpWithCache(req) {
  // Gerar uma chave baseada em algum identificador do cliente
  // Pode ser um cookie, token ou combinação de headers
  const cacheKey = `ip_${req.headers['user-agent']}_${req.headers['accept-language']}`;
  
  // Verificar se existe no cache
  const cachedIp = ipCache.get(cacheKey);
  if (cachedIp) {
    logger.debug('IP obtido do cache', {
      ip: cachedIp,
      cache: 'hit',
      service: 'ipify'
    });
    
    // Registrar hit no cache no Dynatrace
    dtMetrics.ipifyCacheHits.increment();
    
    return cachedIp;
  }
  
  // Registrar miss no cache no Dynatrace
  dtMetrics.ipifyCacheMisses.increment();
  
  // Obter IP da API
  try {
    const ip = await getClientIp();
    
    // Armazenar no cache
    if (ip !== 'unknown') {
      ipCache.set(cacheKey, ip);
      logger.debug('IP armazenado no cache', {
        ip: ip,
        cache: 'store',
        service: 'ipify'
      });
    }
    
    return ip;
  } catch (error) {
    logger.error('Erro ao obter IP para cache', {
      erro: error.message,
      service: 'ipify'
    });
    return 'unknown';
  }
}
```

### Considerações de Segurança
1. **Privacy**: IPs são dados pessoais - seguir GDPR e LGPD
2. **Storage**: Manter apenas pelo tempo necessário (máximo 30 dias)
3. **Access**: Restringir acesso aos logs com IPs
4. **Mascaramento**: Implementar mascaramento parcial de IPs nos logs (ex: 192.168.x.x)
5. **Auditoria**: Registrar todos os acessos aos logs contendo IPs

#### Implementação de Mascaramento de IPs

```javascript
// Função para mascarar parcialmente um IP
function maskIp(ip) {
  if (!ip || ip === 'unknown') return ip;
  
  // Para IPv4
  if (ip.includes('.')) {
    const parts = ip.split('.');
    return `${parts[0]}.${parts[1]}.x.x`;
  }
  
  // Para IPv6
  if (ip.includes(':')) {
    const parts = ip.split(':');
    return `${parts[0]}:${parts[1]}:${parts[2]}:${parts[3]}:xxxx:xxxx:xxxx:xxxx`;
  }
  
  return ip;
}

// Uso nos logs
logger.info('IP do cliente obtido com sucesso', {
  ip_masked: maskIp(response.data.ip),
  response_time_ms: responseTime,
  service: 'ipify'
});
```

#### Integração com Políticas de Segurança

```javascript
// Verificar se o IP está em uma lista de bloqueio
async function isIpBlocked(ip) {
  // Integração com sistema de segurança
  try {
    const response = await axios.post('http://internal-security-api/check-ip', { ip });
    return response.data.blocked;
  } catch (error) {
    logger.error('Erro ao verificar IP na lista de bloqueio', {
      erro: error.message,
      service: 'security-api'
    });
    return false; // Em caso de erro, permitir por padrão
  }
}

// Uso na aplicação
async function handleRequest(req, res) {
  const clientIp = await getClientIp(req);
  
  if (await isIpBlocked(clientIp)) {
    logger.warn('Tentativa de acesso bloqueada - IP suspeito', {
      ip_masked: maskIp(clientIp),
      path: req.path,
      method: req.method
    });
    
    // Alertar no Dynatrace
    dtMetrics.securityBlockedRequests.increment();
    
    return res.status(403).json({ error: 'Acesso negado' });
  }
  
  // Continuar com o processamento normal
}
```

## 🌐 Alternativas de Providers

### Principais Alternativas
1. **icanhazip.com**: Simples, confiável
2. **ident.me**: Open source, privacy-focused
3. **ipinfo.io**: Com informações geográficas
4. **httpbin.org/ip**: Para testes

### Comparação
| Provider | Latência | Features | Limite | 
|----------|----------|----------|---------|
| ipify | ⭐⭐⭐⭐⭐ | Básico | 1k/hora |
| icanhazip | ⭐⭐⭐⭐ | Básico | Ilimitado |
| ipinfo | ⭐⭐⭐ | GeoIP | 50k/mês |
| httpbin | ⭐⭐ | Testes | Ilimitado |

## 📞 Suporte e Contatos

### Status Oficial
- **Status Page**: https://status.ipify.org
- **Documentação**: https://www.ipify.org
- **Forum**: https://forum.ipify.org

### Contato de Emergência
- **Email**: support@ipify.org
- **Response Time**: 24-48 horas (comunidade)
- **Urgência**: Baixa (serviço gratuito)

### Monitoramento Externo
```bash
# Usar uptime monitors externos
# Exemplo com uptimerobot.com ou pingdom.com
```

## 🔄 Integração com Dynatrace e Splunk

### Configuração no Dynatrace

#### Configuração de Métricas Personalizadas

1. **Acesso ao Dynatrace**:
   - URL: https://[seu-tenant].live.dynatrace.com
   - Navegue até: Settings > Custom metrics > Custom metrics ingestion

2. **Configuração de Métricas**:
   ```json
   {
     "metrics": [
       {
         "id": "custom.ipify.requests",
         "displayName": "Requisições à API ipify",
         "description": "Total de requisições feitas à API ipify",
         "unit": "Count",
         "dimensions": ["service", "endpoint"]
       },
       {
         "id": "custom.ipify.errors",
         "displayName": "Erros na API ipify",
         "description": "Total de erros nas chamadas à API ipify",
         "unit": "Count",
         "dimensions": ["service", "endpoint", "error_type"]
       },
       {
         "id": "custom.ipify.response_time",
         "displayName": "Tempo de resposta da API ipify",
         "description": "Tempo de resposta em milissegundos",
         "unit": "MicroSecond",
         "dimensions": ["service", "endpoint"]
       },
       {
         "id": "custom.ipify.availability",
         "displayName": "Disponibilidade da API ipify",
         "description": "Percentual de disponibilidade da API",
         "unit": "Percent",
         "dimensions": ["service"]
       }
     ]
   }
   ```

3. **Configuração de Alertas**:
   - Crie regras de alerta para as métricas acima
   - Configure thresholds para cada métrica (ex: disponibilidade < 95%)
   - Configure notificações por email, Slack ou webhook

### Configuração no Splunk

#### Configuração de Índices e Sourcetypes

1. **Criação de Índice**:
   ```bash
   # Executar no Splunk CLI
   ./splunk add index ipify_api
   ```

2. **Configuração de Sourcetype**:
   ```bash
   # Executar no Splunk CLI
   ./splunk add sourcetype ipify_logs
   ```

3. **Exemplo de Configuração do Winston-Splunk-Transport**:
   ```javascript
   // Em splunk-config.js
   const splunkSettings = {
     token: process.env.SPLUNK_TOKEN,
     url: process.env.SPLUNK_URL,
     source: 'ipify_integration',
     sourceType: 'ipify_logs',
     index: 'ipify_api',
     fields: {
       application: 'tickets-system',
       environment: process.env.NODE_ENV || 'development'
     }
   };
   ```

#### Dashboards no Splunk

1. **Dashboard de Monitoramento da API**:
   ```splunk
   # Exemplo de consulta para dashboard
   index=ipify_api sourcetype=ipify_logs 
   | stats count(eval(message="IP do cliente obtido com sucesso")) as success_count, 
           count(eval(message="Erro ao obter IP do cliente")) as error_count, 
           avg(response_time_ms) as avg_response_time 
   | eval success_rate=round((success_count/(success_count+error_count))*100, 2) 
   | eval avg_response_time=round(avg_response_time, 2) 
   | table success_count, error_count, success_rate, avg_response_time
   ```

2. **Alertas no Splunk**:
   ```splunk
   # Alerta para taxa de erro elevada
   index=ipify_api sourcetype=ipify_logs message="Erro ao obter IP do cliente" 
   | stats count as error_count by _time span=5m 
   | where error_count > 10
   ```

### Correlação entre Dynatrace e Splunk

1. **Exportação de Dados do Dynatrace para Splunk**:
   - Configure o Dynatrace para enviar eventos para o Splunk
   - Use o Dynatrace Splunk Add-on para integração

2. **Correlação de Eventos**:
   ```splunk
   # Exemplo de consulta para correlacionar eventos
   (index=ipify_api sourcetype=ipify_logs) OR (index=dynatrace sourcetype=dynatrace:problem) 
   | sort _time 
   | transaction startswith=(sourcetype="ipify_logs" message="Erro ao obter IP do cliente") 
                 endswith=(sourcetype="dynatrace:problem" problemTitle="*API*") 
                 maxspan=5m 
   | table _time, message, problemTitle, impactedEntity
   ```

## 🔄 Procedimento de Atualização e Manutenção

### Verificar Updates
```bash
# Monitorar changelog do ipify
# Verificar status page regularmente
# Verificar atualizações do SDK do Dynatrace
# Verificar atualizações do Winston Splunk Transport
```

### Plano de Rollback
1. **Problemas com nova versão da API**:
   - Reverter para versão anterior
   - Implementar fallback alternativo
   - Verificar logs no Splunk para diagnóstico
   - Verificar alertas no Dynatrace

2. **API descontinuada**:
   - Migrar para provider alternativo
   - Atualizar endpoint no código
   - Atualizar métricas no Dynatrace
   - Atualizar consultas no Splunk

### Manutenção da Integração com Dynatrace

```bash
# Verificar versão do OneAgent SDK
npm list @dynatrace/oneagent-sdk

# Verificar status do OneAgent
sudo service oneagent status

# Reiniciar OneAgent se necessário
sudo service oneagent restart
```

#### Atualização de Métricas no Dynatrace

```javascript
// Adicionar nova métrica
const newMetric = dtSDK.metrics.createFloatGaugeMetric(
  'custom.ipify.new_metric',
  'Nova métrica para API ipify'
);

// Registrar no objeto de métricas
dtMetrics.newMetric = newMetric;

// Atualizar dashboard no Dynatrace
// Settings > Custom dashboards > Edit dashboard > Add tile
```

### Manutenção da Integração com Splunk

```bash
# Verificar status do Splunk Forwarder
sudo service splunkforwarder status

# Verificar logs do Splunk
tail -f /opt/splunkforwarder/var/log/splunk/splunkd.log

# Testar conexão com Splunk HEC
curl -k https://splunk-server:8088/services/collector/health -H "Authorization: Splunk ${SPLUNK_TOKEN}"
```

#### Atualização de Consultas no Splunk

```splunk
# Verificar volume de logs
| metadata type=sourcetypes index=ipify_api 
| stats sum(totalCount) as count by sourcetype

# Otimizar índice se necessário
| dbinspect index=ipify_api
```

### Verificação Periódica de Integrações

1. **Checklist Mensal**:
   - Verificar dashboards no Dynatrace
   - Verificar alertas no Splunk
   - Validar métricas de disponibilidade
   - Testar fallbacks e circuit breakers

2. **Checklist Trimestral**:
   - Revisar políticas de retenção de logs
   - Atualizar SDKs e bibliotecas
   - Revisar thresholds de alertas
   - Validar procedimentos de emergência

---

**Última Verificação**: $(date +%Y-%m-%d)  
**Próxima Verificação**: $(date -d "+30 days" +%Y-%m-%d)  
**Responsável**: Equipe de Desenvolvimento
**Contatos para Suporte**:
- Dynatrace: equipe-dynatrace@empresa.com
- Splunk: equipe-splunk@empresa.com
- API Externa: equipe-integracao@empresa.com