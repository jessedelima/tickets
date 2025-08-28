# Dashboard Dynatrace para Sistema de Tickets

Este documento descreve a configuração do dashboard no Dynatrace para visualização das métricas do sistema de tickets.

## Visão Geral

O dashboard do Dynatrace foi projetado para fornecer uma visão completa do sistema de tickets, incluindo métricas de infraestrutura, desempenho da aplicação e métricas de negócio. O dashboard é dividido em várias seções para facilitar a visualização e análise das métricas.

## Seções do Dashboard

### 1. Métricas de Infraestrutura

#### CPU e Memória
- **Gráfico de Uso de CPU**: Exibe o uso de CPU ao longo do tempo, com limites de alerta configurados para 70% (aviso) e 85% (crítico).
  - Métrica: `custom.nodejs.cpu.usage`
  - Tipo de Visualização: Gráfico de Linha
  - Período: Últimas 24 horas

- **Gráfico de Uso de Memória**: Exibe o uso de memória em MB ao longo do tempo.
  - Métrica: `custom.nodejs.memory.usage`
  - Tipo de Visualização: Gráfico de Área
  - Período: Últimas 24 horas

- **Uptime da Aplicação**: Exibe o tempo de atividade da aplicação em horas.
  - Métrica: Calculada a partir do processo Node.js
  - Tipo de Visualização: Número Único

### 2. Métricas de Desempenho da Aplicação

#### Tempo de Resposta
- **Tempo de Resposta Médio**: Exibe o tempo médio de resposta da API em milissegundos.
  - Métrica: `api_response_time_seconds` (convertido para ms)
  - Tipo de Visualização: Gráfico de Linha
  - Período: Últimas 24 horas

- **Percentil 95 do Tempo de Resposta**: Exibe o percentil 95 do tempo de resposta da API.
  - Métrica: Calculada a partir de `api_response_time_seconds`
  - Tipo de Visualização: Gráfico de Linha
  - Período: Últimas 24 horas

#### Erros e Falhas
- **Taxa de Erro**: Exibe a taxa de erros (respostas com código 4xx e 5xx) em relação ao total de requisições.
  - Métrica: Calculada a partir das requisições HTTP
  - Tipo de Visualização: Gráfico de Barras
  - Período: Últimas 24 horas

- **Erros por Endpoint**: Exibe a distribuição de erros por endpoint da API.
  - Métrica: Calculada a partir das requisições HTTP com erro
  - Tipo de Visualização: Gráfico de Pizza
  - Período: Últimas 24 horas

### 3. Métricas de Negócio

#### Tickets
- **Total de Tickets**: Exibe o número total de tickets no sistema.
  - Métrica: `custom.tickets.total`
  - Tipo de Visualização: Número Único

- **Tickets por Status**: Exibe a distribuição de tickets por status (aberto/fechado).
  - Métricas: `custom.tickets.abertos` e `custom.tickets.fechados`
  - Tipo de Visualização: Gráfico de Pizza

- **Evolução de Tickets**: Exibe a evolução do número de tickets abertos e fechados ao longo do tempo.
  - Métricas: `custom.tickets.abertos` e `custom.tickets.fechados`
  - Tipo de Visualização: Gráfico de Linha Empilhada
  - Período: Últimos 7 dias

#### SLA e Tempo de Resolução
- **Tempo Médio de Resolução**: Exibe o tempo médio de resolução de tickets em horas.
  - Métrica: `custom.tickets.tempo_resolucao`
  - Tipo de Visualização: Número Único com Tendência

- **Conformidade com SLA**: Exibe o percentual de tickets resolvidos dentro do SLA (24 horas).
  - Métrica: `custom.tickets.sla_compliance`
  - Tipo de Visualização: Medidor (0-100%)
  - Limites: <95% (crítico), 95-98% (aviso), >98% (bom)

- **Tickets por Prioridade**: Exibe a distribuição de tickets por prioridade.
  - Métrica: `custom.tickets.por_prioridade`
  - Tipo de Visualização: Gráfico de Barras Horizontais

## Configuração de Alertas

### Alertas de Infraestrutura
- **Alerta de CPU Alto**: Dispara quando o uso de CPU ultrapassa 85% por mais de 5 minutos.
- **Alerta de Memória Alta**: Dispara quando o uso de memória ultrapassa 80% da memória disponível por mais de 5 minutos.

### Alertas de Desempenho
- **Alerta de Tempo de Resposta**: Dispara quando o tempo médio de resposta ultrapassa 500ms por mais de 3 minutos.
- **Alerta de Taxa de Erro**: Dispara quando a taxa de erro ultrapassa 5% por mais de 3 minutos.

### Alertas de Negócio
- **Alerta de SLA**: Dispara quando a conformidade com SLA cai abaixo de 95%.
- **Alerta de Volume de Tickets**: Dispara quando o número de tickets abertos aumenta mais de 50% em relação à média dos últimos 7 dias.

## Compartilhamento e Acesso

### Grupos de Acesso
- **Equipe de Desenvolvimento**: Acesso completo ao dashboard.
- **Equipe de Operações**: Acesso completo ao dashboard.
- **Gestores**: Acesso somente leitura ao dashboard, com foco nas métricas de negócio.

### Relatórios Automáticos
- **Relatório Diário**: Enviado por e-mail para a equipe de operações às 8h, contendo um resumo das métricas do dia anterior.
- **Relatório Semanal**: Enviado por e-mail para gestores às segundas-feiras às 9h, contendo um resumo das métricas da semana anterior e tendências.

## Integração com Outros Sistemas

### Integração com Splunk
- Os logs enviados para o Splunk são correlacionados com as métricas do Dynatrace para análise de causa raiz.
- Links diretos do dashboard do Dynatrace para consultas específicas no Splunk para investigação detalhada.

### Integração com Sistema de Notificações
- Alertas críticos são enviados para o sistema de notificações da equipe (Slack, e-mail, SMS).
- Possibilidade de configurar diferentes canais de notificação por tipo de alerta e horário.

## Manutenção e Atualização

### Revisão Periódica
- O dashboard deve ser revisado mensalmente para garantir que as métricas continuam relevantes.
- Novas métricas podem ser adicionadas conforme necessário para atender às necessidades do negócio.

### Backup e Versionamento
- A configuração do dashboard é versionada e armazenada no repositório do projeto.
- Backups automáticos são realizados semanalmente.

## Exemplos de Visualizações

### Exemplo de Dashboard de Infraestrutura
```
+----------------------------------+----------------------------------+
|                                  |                                  |
|  Uso de CPU (%)                  |  Uso de Memória (MB)             |
|  [Gráfico de Linha]              |  [Gráfico de Área]               |
|                                  |                                  |
+----------------------------------+----------------------------------+
|                                                                     |
|  Uptime da Aplicação: 15d 7h 23m                                    |
|                                                                     |
+---------------------------------------------------------------------+
```

### Exemplo de Dashboard de Desempenho
```
+----------------------------------+----------------------------------+
|                                  |                                  |
|  Tempo de Resposta (ms)          |  Taxa de Erro (%)                |
|  [Gráfico de Linha]              |  [Gráfico de Barras]             |
|                                  |                                  |
+----------------------------------+----------------------------------+
|                                  |                                  |
|  Erros por Endpoint              |  P95 Tempo de Resposta (ms)      |
|  [Gráfico de Pizza]              |  [Gráfico de Linha]              |
|                                  |                                  |
+----------------------------------+----------------------------------+
```

### Exemplo de Dashboard de Negócio
```
+----------------------------------+----------------------------------+
|                                  |                                  |
|  Total de Tickets: 1,234         |  Tickets por Status              |
|                                  |  [Gráfico de Pizza]              |
|                                  |                                  |
+----------------------------------+----------------------------------+
|                                  |                                  |
|  Tempo Médio de Resolução: 8.5h  |  Conformidade com SLA: 97%       |
|  [Número com Tendência]          |  [Medidor]                       |
|                                  |                                  |
+----------------------------------+----------------------------------+
|                                                                     |
|  Evolução de Tickets (7 dias)                                       |
|  [Gráfico de Linha Empilhada]                                       |
|                                                                     |
+---------------------------------------------------------------------+
|                                                                     |
|  Tickets por Prioridade                                             |
|  [Gráfico de Barras Horizontais]                                    |
|                                                                     |
+---------------------------------------------------------------------+
```

## Conclusão

O dashboard do Dynatrace fornece uma visão completa do sistema de tickets, permitindo monitorar o desempenho da aplicação, identificar problemas rapidamente e tomar decisões baseadas em dados. A combinação de métricas de infraestrutura, desempenho e negócio em um único dashboard facilita a correlação de problemas e a identificação de causas raiz.