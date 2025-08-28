/**
 * Configuração do Dynatrace para o Sistema de Tickets
 */

const dynatrace = require('@dynatrace/oneagent-sdk');

// Inicialização do SDK do Dynatrace
const dtSDK = dynatrace.createInstance();

// Configuração de métricas do Dynatrace
const createDynatraceMetrics = () => {
  return {
    // Métricas de sistema
    cpuUsage: dtSDK.metrics.createFloatCounterMetric('custom.nodejs.cpu.usage', 'Uso de CPU'),
    memoryUsage: dtSDK.metrics.createFloatCounterMetric('custom.nodejs.memory.usage', 'Uso de Memória'),
    
    // Métricas de negócio
    ticketsTotal: dtSDK.metrics.createIntCounterMetric('custom.tickets.total', 'Total de Tickets'),
    ticketsAbertos: dtSDK.metrics.createIntCounterMetric('custom.tickets.abertos', 'Tickets Abertos'),
    ticketsFechados: dtSDK.metrics.createIntCounterMetric('custom.tickets.fechados', 'Tickets Fechados'),
    tempoResolucao: dtSDK.metrics.createFloatCounterMetric('custom.tickets.tempo_resolucao', 'Tempo Médio de Resolução (horas)'),
    
    // Métricas de SLA
    slaCompliance: dtSDK.metrics.createFloatGaugeMetric('custom.tickets.sla_compliance', 'Conformidade com SLA (%)'),
    ticketsPrioridade: dtSDK.metrics.createIntCounterMetric('custom.tickets.por_prioridade', 'Tickets por Prioridade')
  };
};

// Função para atualizar métricas do Dynatrace
const atualizarMetricasDynatrace = (db, dtMetrics, logger) => {
  try {
    // Métricas de CPU e Memória
    const usage = process.cpuUsage();
    const cpuUsagePercent = (usage.user + usage.system) / 1000000; // Converter para segundos
    dtMetrics.cpuUsage.add(cpuUsagePercent);
    
    const memUsage = process.memoryUsage();
    const memUsageMB = memUsage.rss / 1024 / 1024; // Converter para MB
    dtMetrics.memoryUsage.add(memUsageMB);
    
    // Atualizar métricas de tickets
    db.get('SELECT COUNT(*) as total FROM tickets', [], (err, totalResult) => {
      if (!err && totalResult) {
        dtMetrics.ticketsTotal.set(totalResult.total);
      }
    });
    
    db.get('SELECT COUNT(*) as abertos FROM tickets WHERE status = "aberto"', [], (err, abertosResult) => {
      if (!err && abertosResult) {
        dtMetrics.ticketsAbertos.set(abertosResult.abertos);
      }
    });
    
    db.get('SELECT COUNT(*) as fechados FROM tickets WHERE status = "fechado"', [], (err, fechadosResult) => {
      if (!err && fechadosResult) {
        dtMetrics.ticketsFechados.set(fechadosResult.fechados);
      }
    });
    
    // Tempo médio de resolução
    db.get(
      'SELECT AVG((julianday(atualizado_em) - julianday(criado_em)) * 24) as tempo_medio FROM tickets WHERE status = "fechado"',
      [],
      (err, tempoResult) => {
        if (!err && tempoResult && tempoResult.tempo_medio) {
          dtMetrics.tempoResolucao.set(tempoResult.tempo_medio);
        }
      }
    );
    
    // Métricas de SLA
    db.get(
      'SELECT COUNT(*) as total_fechados, COUNT(CASE WHEN (julianday(atualizado_em) - julianday(criado_em)) * 24 <= 24 THEN 1 END) as dentro_sla FROM tickets WHERE status = "fechado"',
      [],
      (err, slaResult) => {
        if (!err && slaResult && slaResult.total_fechados > 0) {
          const slaPercentage = (slaResult.dentro_sla / slaResult.total_fechados) * 100;
          dtMetrics.slaCompliance.set(slaPercentage);
        }
      }
    );
    
    // Tickets por prioridade
    db.all('SELECT prioridade, COUNT(*) as count FROM tickets GROUP BY prioridade', [], (err, prioridadeResults) => {
      if (!err && prioridadeResults) {
        prioridadeResults.forEach(row => {
          dtMetrics.ticketsPrioridade.set({ prioridade: row.prioridade }, row.count);
        });
      }
    });
  } catch (error) {
    logger.error('Erro ao atualizar métricas do Dynatrace:', { 
      erro: error.message, 
      stack: error.stack 
    });
  }
};

// Criar tracer para endpoints
const createTracer = (endpoint) => {
  return dtSDK.traceIncoming(endpoint);
};

module.exports = {
  dtSDK,
  createDynatraceMetrics,
  atualizarMetricasDynatrace,
  createTracer
};