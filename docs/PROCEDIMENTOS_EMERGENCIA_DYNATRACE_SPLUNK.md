# Procedimentos de Emergência para Dynatrace e Splunk

Este documento descreve os procedimentos de emergência específicos para lidar com falhas relacionadas ao Dynatrace e Splunk no sistema de tickets.

## 1. Falhas no Dynatrace

### 1.1. Sintomas de Falha

- Ausência de métricas no dashboard do Dynatrace
- Erros nos logs: "Erro ao atualizar métricas do Dynatrace"
- Alertas de falha de conexão com o Dynatrace
- Métricas desatualizadas (mais de 5 minutos sem atualização)

### 1.2. Ações Imediatas

1. **Verificar Conectividade**
   - Verificar se o serviço do Dynatrace OneAgent está em execução:
     ```
     ps aux | grep dynatrace
     ```
   - Verificar conectividade com o servidor Dynatrace:
     ```
     curl -I https://[seu-tenant].live.dynatrace.com
     ```

2. **Verificar Logs**
   - Examinar logs de erro relacionados ao Dynatrace:
     ```
     grep -i dynatrace logs/error.log | tail -n 50
     ```
   - Verificar logs do OneAgent:
     ```
     cat /var/log/dynatrace/oneagent/log/oneagent.log | grep ERROR
     ```

3. **Verificar Status do SDK**
   - Acessar o endpoint de diagnóstico:
     ```
     curl http://localhost:3000/dynatrace-metrics
     ```
   - Verificar se as métricas estão sendo atualizadas corretamente

### 1.3. Procedimentos de Contingência

1. **Reiniciar o OneAgent**
   ```
   sudo service oneagent restart
   ```

2. **Reiniciar o Serviço da Aplicação**
   ```
   docker-compose restart backend
   ```

3. **Modo de Operação Degradado**
   - Se o Dynatrace continuar indisponível, a aplicação continuará funcionando, mas sem métricas avançadas
   - As métricas do Prometheus continuarão disponíveis em `/metrics`
   - Monitorar logs via Splunk para identificar problemas

### 1.4. Restauração do Serviço

1. **Verificar Restauração**
   - Confirmar que as métricas voltaram a aparecer no dashboard do Dynatrace
   - Verificar se não há erros nos logs relacionados ao Dynatrace

2. **Validar Métricas**
   - Acessar o endpoint `/dynatrace-metrics` e verificar se todas as métricas estão sendo reportadas corretamente
   - Comparar com métricas do Prometheus para garantir consistência

3. **Documentar Incidente**
   - Registrar a duração da indisponibilidade
   - Documentar as ações tomadas e o resultado
   - Analisar causa raiz e propor melhorias

## 2. Falhas no Splunk

### 2.1. Sintomas de Falha

- Erros nos logs: "Erro ao enviar logs para Splunk"
- Ausência de logs recentes no dashboard do Splunk
- Alertas de falha de conexão com o Splunk
- Aumento no uso de disco devido a logs não enviados

### 2.2. Ações Imediatas

1. **Verificar Conectividade**
   - Verificar conectividade com o servidor Splunk:
     ```
     curl -I https://[seu-splunk-hec].splunkcloud.com:8088
     ```
   - Verificar status do token HEC:
     ```
     curl -k https://[seu-splunk-hec].splunkcloud.com:8088/services/collector/health -H "Authorization: Splunk [seu-token]"
     ```

2. **Verificar Logs**
   - Examinar logs de erro relacionados ao Splunk:
     ```
     grep -i splunk logs/error.log | tail -n 50
     ```
   - Verificar tamanho dos arquivos de log para identificar possível acúmulo:
     ```
     ls -lh logs/
     ```

3. **Verificar Configuração**
   - Confirmar que as variáveis de ambiente para Splunk estão configuradas corretamente:
     ```
     echo $SPLUNK_TOKEN
     echo $SPLUNK_URL
     ```

### 2.3. Procedimentos de Contingência

1. **Ativar Buffer Local**
   - Os logs continuarão sendo gravados localmente em `logs/combined.log` e `logs/error.log`
   - Monitorar o espaço em disco para evitar que os logs consumam todo o espaço disponível

2. **Reiniciar o Serviço da Aplicação**
   ```
   docker-compose restart backend
   ```

3. **Envio Manual de Logs**
   - Se necessário, enviar logs manualmente para o Splunk usando o HEC:
     ```
     cat logs/error.log | curl -k https://[seu-splunk-hec].splunkcloud.com:8088/services/collector -H "Authorization: Splunk [seu-token]" -d @-
     ```

### 2.4. Restauração do Serviço

1. **Verificar Restauração**
   - Confirmar que os logs estão sendo enviados corretamente para o Splunk
   - Verificar se não há erros nos logs relacionados ao Splunk

2. **Sincronizar Logs Pendentes**
   - Se houver logs que não foram enviados durante a falha, enviar manualmente ou usar um script de sincronização

3. **Documentar Incidente**
   - Registrar a duração da indisponibilidade
   - Documentar as ações tomadas e o resultado
   - Analisar causa raiz e propor melhorias

## 3. Falha Simultânea de Dynatrace e Splunk

### 3.1. Sintomas de Falha

- Combinação dos sintomas descritos nas seções 1.1 e 2.1
- Possível problema de rede mais amplo afetando múltiplos serviços externos

### 3.2. Ações Imediatas

1. **Verificar Conectividade de Rede**
   - Verificar conectividade geral com serviços externos:
     ```
     ping google.com
     curl -I https://api.github.com
     ```
   - Verificar status da rede interna:
     ```
     docker network inspect tickets_default
     ```

2. **Verificar Logs do Sistema**
   - Examinar logs do sistema para identificar problemas de rede:
     ```
     dmesg | tail -n 100
     ```

3. **Verificar Status dos Contêineres**
   - Verificar status de todos os contêineres:
     ```
     docker-compose ps
     ```

### 3.3. Procedimentos de Contingência

1. **Ativar Modo de Operação Crítico**
   - Focar apenas nas funcionalidades essenciais do sistema
   - Utilizar apenas métricas e logs locais

2. **Monitoramento Manual**
   - Implementar verificações manuais periódicas dos logs e métricas locais
   - Estabelecer procedimento de alerta manual (e.g., verificações a cada hora)

3. **Reiniciar Infraestrutura**
   - Se o problema persistir e for identificado como local:
     ```
     docker-compose down
     docker-compose up -d
     ```

### 3.4. Restauração do Serviço

1. **Verificar Restauração Gradual**
   - Verificar cada serviço separadamente (Dynatrace e Splunk)
   - Seguir os procedimentos de restauração específicos de cada serviço

2. **Validação Completa**
   - Realizar uma verificação completa de todas as métricas e logs
   - Confirmar que todos os serviços estão funcionando corretamente

3. **Análise Post-Mortem**
   - Realizar uma análise detalhada do incidente
   - Identificar pontos de falha e propor melhorias
   - Atualizar este documento com novos procedimentos, se necessário

## 4. Contatos e Escalação

### 4.1. Contatos Dynatrace

- **Suporte Técnico Dynatrace**: support@dynatrace.com ou portal de suporte
- **Gerente de Conta**: [Nome do Gerente] - [email@dynatrace.com]
- **Suporte Emergencial**: +1-888-123-4567

### 4.2. Contatos Splunk

- **Suporte Técnico Splunk**: support@splunk.com ou portal de suporte
- **Gerente de Conta**: [Nome do Gerente] - [email@splunk.com]
- **Suporte Emergencial**: +1-888-765-4321

### 4.3. Escalação Interna

1. **Nível 1**: Equipe de Operações - operations@example.com
2. **Nível 2**: Líder Técnico - techlead@example.com
3. **Nível 3**: Gerente de TI - itmanager@example.com
4. **Nível 4**: CTO - cto@example.com

## 5. Manutenção Preventiva

### 5.1. Verificações Regulares

- **Diárias**:
  - Verificar status das métricas no Dynatrace
  - Verificar envio de logs para o Splunk
  - Verificar espaço em disco para logs locais

- **Semanais**:
  - Verificar configuração do OneAgent
  - Verificar token e configuração do Splunk
  - Analisar tendências de métricas e logs

- **Mensais**:
  - Revisar dashboards e alertas
  - Atualizar OneAgent, se necessário
  - Revisar e ajustar métricas e logs coletados

### 5.2. Testes de Resiliência

- **Trimestrais**:
  - Simular falha do Dynatrace
  - Simular falha do Splunk
  - Verificar funcionamento dos procedimentos de contingência

## 6. Documentação Relacionada

- [OBSERVABILIDADE_METRICAS.md](./OBSERVABILIDADE_METRICAS.md) - Documentação sobre métricas e observabilidade
- [PROCEDIMENTOS_EMERGENCIA.md](./PROCEDIMENTOS_EMERGENCIA.md) - Procedimentos gerais de emergência
- [INTEGRACAO_API_EXTERNA.md](./INTEGRACAO_API_EXTERNA.md) - Documentação sobre integração com APIs externas

---

**Última Atualização**: [Data da última atualização]

**Responsável**: [Nome do responsável]