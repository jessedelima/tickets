const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const axios = require('axios');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const winston = require('winston');
const client = require('prom-client');
const { createSplunkTransport } = require('./splunk-config');
const { dtSDK, createDynatraceMetrics, atualizarMetricasDynatrace, createTracer } = require('./dynatrace-config');

// Configuração do aplicativo Express
const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares de segurança e logging
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());

// Configuração de métricas Prometheus
const register = new client.Registry();
client.collectDefaultMetrics({ register });

// Métricas customizadas
const ticketsCreated = new client.Counter({
  name: 'tickets_created_total',
  help: 'Total de tickets criados',
  labelNames: ['status']
});

const ticketsByStatus = new client.Gauge({
  name: 'tickets_by_status',
  help: 'Tickets por status',
  labelNames: ['status']
});

const apiResponseTime = new client.Histogram({
  name: 'api_response_time_seconds',
  help: 'Tempo de resposta da API',
  labelNames: ['endpoint', 'method']
});

register.registerMetric(ticketsCreated);
register.registerMetric(ticketsByStatus);
register.registerMetric(apiResponseTime);

// Inicialização das métricas do Dynatrace
const dtMetrics = createDynatraceMetrics();

// Configuração de logging com Splunk
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: { 
    service: 'ticket-system',
    environment: process.env.NODE_ENV || 'development'
  },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    createSplunkTransport() // Usando a configuração do Splunk do arquivo externo
  ]
});

// Adicionar console transport em ambiente de desenvolvimento
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  }));
}

// Função para atualizar métricas do Dynatrace
function atualizarMetricasDynatraceWrapper() {
  atualizarMetricasDynatrace(db, dtMetrics, logger);
}

// Atualizar métricas do Dynatrace a cada 30 segundos
setInterval(atualizarMetricasDynatraceWrapper, 30000);
// Configuração de logging para Splunk

// Inicialização do banco de dados SQLite
const db = new sqlite3.Database('./database/tickets.db', (err) => {
  if (err) {
    logger.error('Erro ao conectar com o banco de dados:', err);
  } else {
    logger.info('Conectado ao banco de dados SQLite');
    
    // Criar tabela de tickets se não existir
    db.run(`CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      descricao TEXT NOT NULL,
      cliente_ip TEXT,
      status TEXT DEFAULT 'aberto',
      prioridade TEXT DEFAULT 'media',
      criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
      atualizado_em DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
      if (err) {
        logger.error('Erro ao criar tabela:', err);
      } else {
        logger.info('Tabela de tickets criada/verificada');
      }
    });
  }
});

// Middleware para medir tempo de resposta
app.use((req, res, next) => {
  const end = apiResponseTime.startTimer();
  res.on('finish', () => {
    end({ endpoint: req.path, method: req.method });
  });
  next();
});

// Função para obter IP do cliente via ipify
async function getClientIp() {
  try {
    const response = await axios.get('https://api.ipify.org?format=json');
    return response.data.ip;
  } catch (error) {
    logger.error('Erro ao obter IP do cliente:', error);
    return 'unknown';
  }
}

// Endpoint para métricas Prometheus
app.get('/metrics', async (req, res) => {
  // Iniciar rastreamento de transação no Dynatrace
  const tracer = createTracer('GET /metrics');
  tracer.start();
  
  try {
    // Atualizar métricas de tickets por status
    db.all('SELECT status, COUNT(*) as count FROM tickets GROUP BY status', (err, rows) => {
      if (!err) {
        rows.forEach(row => {
          ticketsByStatus.set({ status: row.status }, row.count);
        });
      }
    });
    
    // Forçar atualização das métricas do Dynatrace
    atualizarMetricasDynatraceWrapper();

    // Adicionar métricas do Dynatrace ao response
    const dynatraceMetrics = {
      cpu_usage: process.cpuUsage(),
      memory_usage: process.memoryUsage(),
      uptime: process.uptime(),
      dynatrace_enabled: true
    };
    
    // Log para Splunk
    logger.info('Métricas acessadas', {
      timestamp: new Date().toISOString(),
      ip: req.ip,
      metrics_snapshot: dynatraceMetrics
    });
    
    // Finalizar rastreamento com sucesso
    tracer.end();

    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  } catch (error) {
    logger.error('Erro ao gerar métricas:', { 
      erro: error.message, 
      stack: error.stack 
    });
    
    // Registrar erro no Dynatrace
    tracer.error(error.message);
    tracer.end();
    
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Endpoint para métricas do Dynatrace
app.get('/dynatrace-metrics', (req, res) => {
  // Iniciar rastreamento de transação no Dynatrace
  const tracer = createTracer('GET /dynatrace-metrics');
  tracer.start();
  
  try {
    // Forçar atualização das métricas do Dynatrace
    atualizarMetricasDynatraceWrapper();
    
    // Obter métricas atuais
    db.get('SELECT COUNT(*) as total FROM tickets', [], (err, totalResult) => {
      if (err) {
        logger.error('Erro ao contar tickets para métricas:', { erro: err.message });
        tracer.error('Falha ao buscar métricas');
        tracer.end();
        return res.status(500).json({ error: 'Erro ao gerar métricas' });
      }
      
      db.all('SELECT status, COUNT(*) as count FROM tickets GROUP BY status', [], (err, statusResults) => {
        if (err) {
          logger.error('Erro ao contar tickets por status:', { erro: err.message });
          tracer.error('Falha ao buscar métricas por status');
          tracer.end();
          return res.status(500).json({ error: 'Erro ao gerar métricas' });
        }
        
        // Formatar resultados
        const statusCounts = {};
        statusResults.forEach(row => {
          statusCounts[row.status] = row.count;
        });
        
        // Calcular tempo médio de resolução
        db.get(
          'SELECT AVG((julianday(atualizado_em) - julianday(criado_em)) * 24) as tempo_medio FROM tickets WHERE status = "fechado"',
          [],
          (err, tempoResult) => {
            // Métricas de sistema
            const usage = process.cpuUsage();
            const cpuUsagePercent = (usage.user + usage.system) / 1000000; // Converter para segundos
            
            const memUsage = process.memoryUsage();
            const memUsageMB = memUsage.rss / 1024 / 1024; // Converter para MB
            
            // Resposta com todas as métricas
            const metricas = {
              sistema: {
                cpu_usage_percent: cpuUsagePercent,
                memory_usage_mb: memUsageMB,
                uptime_seconds: process.uptime()
              },
              tickets: {
                total: totalResult.total,
                por_status: statusCounts,
                tempo_medio_resolucao_horas: tempoResult ? tempoResult.tempo_medio || 0 : 0
              },
              dynatrace: {
                enabled: true,
                metrics_count: Object.keys(dtMetrics).length
              }
            };
            
            // Log para Splunk
            logger.info('Métricas Dynatrace acessadas', {
              timestamp: new Date().toISOString(),
              ip: req.ip,
              metrics_snapshot: metricas
            });
            
            // Finalizar rastreamento com sucesso
            tracer.end();
            
            res.json(metricas);
          }
        );
      });
    });
  } catch (error) {
    logger.error('Erro ao gerar métricas Dynatrace:', { 
      erro: error.message, 
      stack: error.stack 
    });
    
    // Registrar erro no Dynatrace
    tracer.error(error.message);
    tracer.end();
    
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Endpoints da API

// Criar novo ticket
app.post('/api/tickets', async (req, res) => {
  // Iniciar rastreamento de transação no Dynatrace
  const tracer = createTracer('POST /api/tickets');
  tracer.start();
  
  try {
    const { titulo, descricao, prioridade = 'media' } = req.body;
    
    if (!titulo || !descricao) {
      logger.warn('Tentativa de criar ticket sem título ou descrição', { ip: req.ip });
      tracer.error('Dados incompletos');
      return res.status(400).json({ error: 'Título e descrição são obrigatórios' });
    }

    const cliente_ip = await getClientIp();
    
    db.run(
      'INSERT INTO tickets (titulo, descricao, cliente_ip, prioridade) VALUES (?, ?, ?, ?)',
      [titulo, descricao, cliente_ip, prioridade],
      function(err) {
        if (err) {
          logger.error('Erro ao criar ticket:', { erro: err.message, stack: err.stack });
          tracer.error('Falha ao inserir no banco');
          tracer.end();
          return res.status(500).json({ error: 'Erro ao criar ticket' });
        }
        
        // Atualizar métricas
        ticketsCreated.inc({ status: 'aberto' });
        dtMetrics.ticketsAbertos.increment();
        dtMetrics.ticketsTotal.increment();
        
        // Log detalhado para Splunk
        logger.info('Ticket criado', { 
          ticketId: this.lastID, 
          titulo, 
          cliente_ip,
          prioridade,
          timestamp: new Date().toISOString(),
          usuario: req.headers['user-agent']
        });
        
        // Finalizar rastreamento com sucesso
        tracer.end();
        
        res.status(201).json({
          id: this.lastID,
          titulo,
          descricao,
          cliente_ip,
          status: 'aberto',
          prioridade,
          criado_em: new Date().toISOString()
        });
      }
    );
  } catch (error) {
    logger.error('Erro no endpoint de criação de ticket:', { 
      erro: error.message, 
      stack: error.stack,
      request: { path: req.path, method: req.method, ip: req.ip }
    });
    
    // Registrar erro no Dynatrace
    tracer.error(error.message);
    tracer.end();
    
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Listar todos os tickets
app.get('/api/tickets', (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;
  
  let query = 'SELECT * FROM tickets';
  let params = [];
  
  if (status) {
    query += ' WHERE status = ?';
    params.push(status);
  }
  
  query += ' ORDER BY criado_em DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);
  
  db.all(query, params, (err, rows) => {
    if (err) {
      logger.error('Erro ao buscar tickets:', err);
      return res.status(500).json({ error: 'Erro ao buscar tickets' });
    }
    
    // Contar total para paginação
    let countQuery = 'SELECT COUNT(*) as total FROM tickets';
    let countParams = [];
    
    if (status) {
      countQuery += ' WHERE status = ?';
      countParams.push(status);
    }
    
    db.get(countQuery, countParams, (err, countResult) => {
      if (err) {
        logger.error('Erro ao contar tickets:', err);
        return res.status(500).json({ error: 'Erro ao contar tickets' });
      }
      
      res.json({
        tickets: rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: countResult.total,
          pages: Math.ceil(countResult.total / limit)
        }
      });
    });
  });
});

// Obter ticket específico
app.get('/api/tickets/:id', (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT * FROM tickets WHERE id = ?', [id], (err, row) => {
    if (err) {
      logger.error('Erro ao buscar ticket:', err);
      return res.status(500).json({ error: 'Erro ao buscar ticket' });
    }
    
    if (!row) {
      return res.status(404).json({ error: 'Ticket não encontrado' });
    }
    
    res.json(row);
  });
});

// Atualizar ticket
app.put('/api/tickets/:id', (req, res) => {
  // Iniciar rastreamento de transação no Dynatrace
  const tracer = createTracer(`PUT /api/tickets/${req.params.id}`);
  tracer.start();
  
  const { id } = req.params;
  const { status, prioridade, descricao } = req.body;
  
  let query = 'UPDATE tickets SET atualizado_em = CURRENT_TIMESTAMP';
  let params = [];
  
  if (status) {
    query += ', status = ?';
    params.push(status);
  }
  
  if (prioridade) {
    query += ', prioridade = ?';
    params.push(prioridade);
  }
  
  if (descricao) {
    query += ', descricao = ?';
    params.push(descricao);
  }
  
  query += ' WHERE id = ?';
  params.push(id);
  
  // Obter estado anterior do ticket para comparação
  db.get('SELECT * FROM tickets WHERE id = ?', [id], (getErr, oldTicket) => {
    if (getErr) {
      logger.error('Erro ao buscar ticket para atualização:', { erro: getErr.message, ticketId: id });
      tracer.error('Falha ao buscar ticket');
      tracer.end();
      return res.status(500).json({ error: 'Erro ao atualizar ticket' });
    }
    
    if (!oldTicket) {
      logger.warn('Tentativa de atualizar ticket inexistente', { ticketId: id, ip: req.ip });
      tracer.error('Ticket não encontrado');
      tracer.end();
      return res.status(404).json({ error: 'Ticket não encontrado' });
    }
    
    // Executar atualização
    db.run(query, params, function(err) {
      if (err) {
        logger.error('Erro ao atualizar ticket:', { 
          erro: err.message, 
          stack: err.stack,
          ticketId: id 
        });
        tracer.error('Falha ao atualizar ticket');
        tracer.end();
        return res.status(500).json({ error: 'Erro ao atualizar ticket' });
      }
      
      if (this.changes === 0) {
        logger.warn('Nenhuma alteração feita ao ticket', { ticketId: id });
        tracer.end();
        return res.status(404).json({ error: 'Ticket não encontrado' });
      }
      
      // Atualizar métricas se o status mudou
      if (status && status !== oldTicket.status) {
        if (status === 'fechado' && oldTicket.status === 'aberto') {
          dtMetrics.ticketsFechados.increment();
          dtMetrics.ticketsAbertos.decrement();
          
          // Calcular tempo de resolução
          const criadoEm = new Date(oldTicket.criado_em);
          const agora = new Date();
          const tempoResolucaoHoras = (agora - criadoEm) / (1000 * 60 * 60); // em horas
          dtMetrics.tempoResolucao.add(tempoResolucaoHoras);
        } else if (status === 'aberto' && oldTicket.status === 'fechado') {
          dtMetrics.ticketsAbertos.increment();
          dtMetrics.ticketsFechados.decrement();
        }
      }
      
      // Log detalhado para Splunk
      logger.info('Ticket atualizado', { 
        ticketId: id, 
        updates: req.body,
        estadoAnterior: oldTicket.status,
        novoEstado: status || oldTicket.status,
        tempoAtualização: new Date().toISOString(),
        usuario: req.headers['user-agent']
      });
      
      // Finalizar rastreamento com sucesso
      tracer.end();
      
      res.json({ 
        message: 'Ticket atualizado com sucesso',
        ticketId: id,
        status: status || oldTicket.status
      });
    });
  });
});

// Deletar ticket
app.delete('/api/tickets/:id', (req, res) => {
  const { id } = req.params;
  
  db.run('DELETE FROM tickets WHERE id = ?', [id], function(err) {
    if (err) {
      logger.error('Erro ao deletar ticket:', err);
      return res.status(500).json({ error: 'Erro ao deletar ticket' });
    }
    
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Ticket não encontrado' });
    }
    
    logger.info('Ticket deletado', { ticketId: id });
    res.json({ message: 'Ticket deletado com sucesso' });
  });
});

// Endpoint de saúde
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Middleware de tratamento de erros
app.use((err, req, res, next) => {
  logger.error('Erro não tratado:', err);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

// Iniciar servidor
app.listen(PORT, () => {
  logger.info(`Servidor rodando na porta ${PORT}`);
  console.log(`Servidor de tickets rodando em http://localhost:${PORT}`);
});

module.exports = app;