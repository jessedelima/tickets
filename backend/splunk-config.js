/**
 * Configuração do Splunk para o Sistema de Tickets
 */

const SplunkLogger = require('winston-splunk-httplogger');

// Configurações do Splunk
const splunkConfig = {
  // Configurações de conexão
  token: process.env.SPLUNK_TOKEN || 'seu-token-splunk',
  url: process.env.SPLUNK_URL || 'https://splunk-hec.example.com:8088',
  
  // Metadados
  source: 'ticket-system',
  sourcetype: 'ticket_logs',
  index: 'ticket_system_index',
  
  // Configurações avançadas
  maxRetries: 3,
  batchInterval: 1000, // 1 segundo
  batchCount: 10, // Número máximo de eventos por batch
  
  // Campos padrão para todos os logs
  defaultFields: {
    application: 'sistema-tickets',
    environment: process.env.NODE_ENV || 'development',
    version: process.env.APP_VERSION || '1.0.0'
  }
};

// Configuração de formatação de logs para Splunk
const splunkFormat = {
  // Função para formatar os logs antes de enviar para o Splunk
  formatLog: (log) => {
    // Adicionar timestamp se não existir
    if (!log.timestamp) {
      log.timestamp = new Date().toISOString();
    }
    
    // Adicionar informações de host
    log.host = process.env.HOSTNAME || 'unknown-host';
    
    // Formatar erros
    if (log.error && typeof log.error === 'object') {
      log.error = {
        message: log.error.message || 'Erro desconhecido',
        stack: log.error.stack || '',
        code: log.error.code || ''
      };
    }
    
    return log;
  }
};

// Criar transporte para o Splunk
const createSplunkTransport = () => {
  return new SplunkLogger({
    splunk: splunkConfig,
    level: 'info',
    format: splunkFormat
  });
};

// Exportar configurações
module.exports = {
  splunkConfig,
  createSplunkTransport
};