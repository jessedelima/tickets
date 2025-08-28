class TicketSystem {
    constructor() {
        this.apiBaseUrl = 'http://localhost:3000/api';
        this.currentPage = 1;
        this.limit = 10;
        this.currentStatusFilter = '';
        this.currentSearchTerm = '';
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadStats();
        this.loadTickets();
        this.setupModal();
    }

    bindEvents() {
        // Formulário de novo ticket
        document.getElementById('ticket-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createTicket();
        });

        // Filtros
        document.getElementById('status-filter').addEventListener('change', (e) => {
            this.currentStatusFilter = e.target.value;
            this.currentPage = 1;
            this.loadTickets();
        });

        document.getElementById('search').addEventListener('input', (e) => {
            this.currentSearchTerm = e.target.value;
            this.currentPage = 1;
            this.loadTickets();
        });

        // Paginação
        document.getElementById('prev-page').addEventListener('click', () => {
            if (this.currentPage > 1) {
                this.currentPage--;
                this.loadTickets();
            }
        });

        document.getElementById('next-page').addEventListener('click', () => {
            this.currentPage++;
            this.loadTickets();
        });

        // Fechar modal
        document.querySelector('.close').addEventListener('click', () => {
            this.closeModal();
        });

        // Fechar modal clicando fora
        window.addEventListener('click', (e) => {
            const modal = document.getElementById('ticket-modal');
            if (e.target === modal) {
                this.closeModal();
            }
        });
    }

    setupModal() {
        this.modal = document.getElementById('ticket-modal');
        this.ticketDetails = document.getElementById('ticket-details');
    }

    showModal() {
        this.modal.style.display = 'block';
    }

    closeModal() {
        this.modal.style.display = 'none';
    }

    async createTicket() {
        const form = document.getElementById('ticket-form');
        const formData = new FormData(form);
        
        const ticketData = {
            titulo: formData.get('titulo'),
            descricao: formData.get('descricao'),
            prioridade: formData.get('prioridade')
        };

        try {
            const response = await fetch(`${this.apiBaseUrl}/tickets`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(ticketData)
            });

            if (response.ok) {
                const newTicket = await response.json();
                this.showNotification('Ticket criado com sucesso!', 'success');
                form.reset();
                this.loadStats();
                this.loadTickets();
            } else {
                throw new Error('Erro ao criar ticket');
            }
        } catch (error) {
            console.error('Erro:', error);
            this.showNotification('Erro ao criar ticket. Tente novamente.', 'error');
        }
    }

    async loadStats() {
        try {
            // Carregar tickets para calcular estatísticas
            const response = await fetch(`${this.apiBaseUrl}/tickets?limit=1000`);
            if (response.ok) {
                const data = await response.json();
                const tickets = data.tickets;
                
                const openTickets = tickets.filter(t => t.status === 'aberto').length;
                const closedTickets = tickets.filter(t => t.status === 'fechado').length;
                const totalTickets = tickets.length;

                document.getElementById('open-tickets').textContent = openTickets;
                document.getElementById('closed-tickets').textContent = closedTickets;
                document.getElementById('total-tickets').textContent = totalTickets;
                
                // Atualizar dados para os gráficos
                this.updateChartData(tickets);
            }
        } catch (error) {
            console.error('Erro ao carregar estatísticas:', error);
        }
    }
    
    updateChartData(tickets) {
        // Verificar se a classe de gráficos está disponível
        if (typeof businessMetricsCharts === 'undefined') return;
        
        // Dados para o gráfico de tickets por status
        const openCount = tickets.filter(t => t.status === 'aberto').length;
        const closedCount = tickets.filter(t => t.status === 'fechado').length;
        
        // Dados para o gráfico de tickets por prioridade
        const lowPriority = tickets.filter(t => t.prioridade === 'baixa').length;
        const mediumPriority = tickets.filter(t => t.prioridade === 'media').length;
        const highPriority = tickets.filter(t => t.prioridade === 'alta').length;
        const criticalPriority = tickets.filter(t => t.prioridade === 'critica').length;
        
        // Calcular conformidade com SLA (simulação)
        // Assumindo que tickets de alta prioridade devem ser resolvidos em 24h
        // e tickets críticos em 4h
        const highPriorityTickets = tickets.filter(t => t.prioridade === 'alta' || t.prioridade === 'critica');
        let slaCompliantCount = 0;
        
        highPriorityTickets.forEach(ticket => {
            if (ticket.status === 'fechado') {
                const createdDate = new Date(ticket.criado_em);
                const updatedDate = new Date(ticket.atualizado_em);
                const resolutionTime = (updatedDate - createdDate) / (1000 * 60 * 60); // horas
                
                const slaTarget = ticket.prioridade === 'critica' ? 4 : 24;
                if (resolutionTime <= slaTarget) {
                    slaCompliantCount++;
                }
            }
        });
        
        const slaPercentage = highPriorityTickets.length > 0 
            ? Math.round((slaCompliantCount / highPriorityTickets.length) * 100) 
            : 100;
        
        // Calcular tempo médio de resolução por dia (simulação)
        const last7Days = [];
        const today = new Date();
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            last7Days.push(date);
        }
        
        const resolutionTimeByDay = last7Days.map(day => {
            const dayStart = new Date(day.setHours(0, 0, 0, 0));
            const dayEnd = new Date(day.setHours(23, 59, 59, 999));
            
            const dayTickets = tickets.filter(t => {
                const updatedDate = new Date(t.atualizado_em);
                return t.status === 'fechado' && 
                       updatedDate >= dayStart && 
                       updatedDate <= dayEnd;
            });
            
            if (dayTickets.length === 0) return 0;
            
            let totalResolutionTime = 0;
            dayTickets.forEach(ticket => {
                const createdDate = new Date(ticket.criado_em);
                const updatedDate = new Date(ticket.atualizado_em);
                totalResolutionTime += (updatedDate - createdDate) / (1000 * 60 * 60);
            });
            
            return parseFloat((totalResolutionTime / dayTickets.length).toFixed(1));
        });
        
        // Calcular tendência de tickets nos últimos 14 dias
        const last14Days = [];
        
        for (let i = 13; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            last14Days.push(date);
        }
        
        const openedByDay = last14Days.map(day => {
            const dayStart = new Date(day.setHours(0, 0, 0, 0));
            const dayEnd = new Date(day.setHours(23, 59, 59, 999));
            
            return tickets.filter(t => {
                const createdDate = new Date(t.criado_em);
                return createdDate >= dayStart && createdDate <= dayEnd;
            }).length;
        });
        
        const closedByDay = last14Days.map(day => {
            const dayStart = new Date(day.setHours(0, 0, 0, 0));
            const dayEnd = new Date(day.setHours(23, 59, 59, 999));
            
            return tickets.filter(t => {
                const updatedDate = new Date(t.atualizado_em);
                return t.status === 'fechado' && 
                       updatedDate >= dayStart && 
                       updatedDate <= dayEnd;
            }).length;
        });
        
        // Atualizar os gráficos com dados reais
        const statusData = {
            labels: ['Abertos', 'Fechados'],
            datasets: [{
                data: [openCount, closedCount],
                backgroundColor: [businessMetricsCharts.chartColors.red, businessMetricsCharts.chartColors.green],
                borderColor: ['#fff', '#fff'],
                borderWidth: 2
            }]
        };
        
        const priorityData = {
            labels: ['Baixa', 'Média', 'Alta', 'Crítica'],
            datasets: [{
                label: 'Tickets por Prioridade',
                data: [lowPriority, mediumPriority, highPriority, criticalPriority],
                backgroundColor: [
                    businessMetricsCharts.chartColors.green,
                    businessMetricsCharts.chartColors.yellow,
                    businessMetricsCharts.chartColors.red,
                    businessMetricsCharts.chartColors.purple
                ],
                borderWidth: 0
            }]
        };
        
        const resolutionTimeData = {
            labels: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'],
            datasets: [{
                label: 'Tempo Médio (horas)',
                data: resolutionTimeByDay,
                borderColor: businessMetricsCharts.chartColors.blue,
                backgroundColor: businessMetricsCharts.chartColors.blueLight,
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        };
        
        const trendData = {
            labels: last14Days.map(d => d.getDate() + '/' + (d.getMonth() + 1)),
            datasets: [{
                label: 'Tickets Abertos',
                data: openedByDay,
                borderColor: businessMetricsCharts.chartColors.red,
                backgroundColor: 'transparent',
                borderWidth: 2
            }, {
                label: 'Tickets Fechados',
                data: closedByDay,
                borderColor: businessMetricsCharts.chartColors.green,
                backgroundColor: 'transparent',
                borderWidth: 2
            }]
        };
        
        // Atualizar os gráficos
        const statusChart = document.getElementById('tickets-by-status-chart');
        if (statusChart) {
            const ctx = statusChart.getContext('2d');
            businessMetricsCharts.drawPieChart(ctx, statusData);
        }
        
        const priorityChart = document.getElementById('tickets-by-priority-chart');
        if (priorityChart) {
            const ctx = priorityChart.getContext('2d');
            businessMetricsCharts.drawBarChart(ctx, priorityData);
        }
        
        const slaChart = document.getElementById('sla-compliance-chart');
        if (slaChart) {
            const ctx = slaChart.getContext('2d');
            businessMetricsCharts.drawGaugeChart(ctx, slaPercentage);
        }
        
        const resolutionTimeChart = document.getElementById('resolution-time-chart');
        if (resolutionTimeChart) {
            const ctx = resolutionTimeChart.getContext('2d');
            businessMetricsCharts.drawLineChart(ctx, resolutionTimeData);
        }
        
        const trendChart = document.getElementById('ticket-trend-chart');
        if (trendChart) {
            const ctx = trendChart.getContext('2d');
            businessMetricsCharts.drawLineChart(ctx, trendData);
        }
    }

    async loadTickets() {
        try {
            let url = `${this.apiBaseUrl}/tickets?page=${this.currentPage}&limit=${this.limit}`;
            
            if (this.currentStatusFilter) {
                url += `&status=${this.currentStatusFilter}`;
            }

            const response = await fetch(url);
            
            if (response.ok) {
                const data = await response.json();
                this.displayTickets(data.tickets, data.pagination);
            } else {
                throw new Error('Erro ao carregar tickets');
            }
        } catch (error) {
            console.error('Erro:', error);
            this.showNotification('Erro ao carregar tickets.', 'error');
        }
    }

    displayTickets(tickets, pagination) {
        const ticketsList = document.getElementById('tickets-list');
        ticketsList.innerHTML = '';

        if (tickets.length === 0) {
            ticketsList.innerHTML = `
                <div class="no-tickets">
                    <i class="fas fa-inbox" style="font-size: 3rem; color: #868e96; margin-bottom: 1rem;"></i>
                    <p>Nenhum ticket encontrado</p>
                </div>
            `;
            return;
        }

        // Aplicar filtro de busca se houver termo
        const filteredTickets = this.currentSearchTerm 
            ? tickets.filter(ticket => 
                ticket.titulo.toLowerCase().includes(this.currentSearchTerm.toLowerCase()) ||
                ticket.descricao.toLowerCase().includes(this.currentSearchTerm.toLowerCase()))
            : tickets;

        filteredTickets.forEach(ticket => {
            const ticketElement = this.createTicketElement(ticket);
            ticketsList.appendChild(ticketElement);
        });

        this.updatePagination(pagination);
    }

    createTicketElement(ticket) {
        const div = document.createElement('div');
        div.className = `ticket-item ${ticket.status}`;
        div.innerHTML = `
            <div class="ticket-header">
                <div class="ticket-title">${this.escapeHtml(ticket.titulo)}</div>
                <span class="ticket-status status-${ticket.status}">
                    ${ticket.status === 'aberto' ? 'Aberto' : 'Fechado'}
                </span>
            </div>
            <div class="ticket-desc">${this.escapeHtml(ticket.descricao)}</div>
            <div class="ticket-meta">
                <span class="ticket-priority priority-${ticket.prioridade}">
                    Prioridade: ${this.capitalizeFirst(ticket.prioridade)}
                </span>
                <span class="ticket-date">
                    ${this.formatDate(ticket.criado_em)}
                </span>
            </div>
        `;

        div.addEventListener('click', () => {
            this.showTicketDetails(ticket);
        });

        return div;
    }

    async showTicketDetails(ticket) {
        try {
            const response = await fetch(`${this.apiBaseUrl}/tickets/${ticket.id}`);
            if (response.ok) {
                const ticketDetails = await response.json();
                this.displayTicketDetails(ticketDetails);
                this.showModal();
            }
        } catch (error) {
            console.error('Erro ao carregar detalhes:', error);
            this.showNotification('Erro ao carregar detalhes do ticket.', 'error');
        }
    }

    displayTicketDetails(ticket) {
        this.ticketDetails.innerHTML = `
            <div class="ticket-detail">
                <h3>${this.escapeHtml(ticket.titulo)}</h3>
                <div class="detail-row">
                    <strong>Status:</strong>
                    <span class="status-${ticket.status}">${ticket.status === 'aberto' ? 'Aberto' : 'Fechado'}</span>
                </div>
                <div class="detail-row">
                    <strong>Prioridade:</strong>
                    <span class="priority-${ticket.prioridade}">${this.capitalizeFirst(ticket.prioridade)}</span>
                </div>
                <div class="detail-row">
                    <strong>IP do Cliente:</strong>
                    <span>${ticket.cliente_ip || 'Não disponível'}</span>
                </div>
                <div class="detail-row">
                    <strong>Criado em:</strong>
                    <span>${this.formatDate(ticket.criado_em)}</span>
                </div>
                <div class="detail-row">
                    <strong>Atualizado em:</strong>
                    <span>${this.formatDate(ticket.atualizado_em)}</span>
                </div>
                <div class="detail-description">
                    <strong>Descrição:</strong>
                    <p>${this.escapeHtml(ticket.descricao)}</p>
                </div>
            </div>
        `;
    }

    updatePagination(pagination) {
        const pageInfo = document.getElementById('page-info');
        const prevBtn = document.getElementById('prev-page');
        const nextBtn = document.getElementById('next-page');

        pageInfo.textContent = `Página ${pagination.page} de ${pagination.pages}`;
        
        prevBtn.disabled = pagination.page === 1;
        nextBtn.disabled = pagination.page === pagination.pages;
    }

    showNotification(message, type = 'success') {
        const notification = document.getElementById('notification');
        const messageEl = document.getElementById('notification-message');

        notification.className = `notification ${type}`;
        messageEl.textContent = message;

        notification.classList.remove('hidden');

        setTimeout(() => {
            notification.classList.add('hidden');
        }, 3000);
    }

    // Utilitários
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    capitalizeFirst(string) {
        return string.charAt(0).toUpperCase() + string.slice(1);
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return new Intl.DateTimeFormat('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }).format(date);
    }
}

// Inicializar o sistema quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', () => {
    new TicketSystem();
});

// Tratamento de erros globais
window.addEventListener('error', (e) => {
    console.error('Erro global:', e.error);
});

// Verificar se a API está online
async function checkApiHealth() {
    try {
        const response = await fetch('http://localhost:3000/health');
        if (!response.ok) {
            console.warn('API não está respondendo. Verifique se o servidor está rodando.');
        }
    } catch (error) {
        console.warn('Não foi possível conectar com a API:', error);
    }
}

// Verificar saúde da API periodicamente
setInterval(checkApiHealth, 30000);
checkApiHealth();