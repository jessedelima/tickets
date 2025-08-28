// Biblioteca de gráficos para métricas de negócio
class BusinessMetricsCharts {
    constructor() {
        this.chartColors = {
            blue: 'rgba(51, 154, 240, 0.7)',
            blueLight: 'rgba(51, 154, 240, 0.3)',
            green: 'rgba(81, 207, 102, 0.7)',
            greenLight: 'rgba(81, 207, 102, 0.3)',
            red: 'rgba(255, 107, 107, 0.7)',
            redLight: 'rgba(255, 107, 107, 0.3)',
            yellow: 'rgba(250, 176, 5, 0.7)',
            yellowLight: 'rgba(250, 176, 5, 0.3)',
            purple: 'rgba(118, 75, 162, 0.7)',
            purpleLight: 'rgba(118, 75, 162, 0.3)',
            gray: 'rgba(73, 80, 87, 0.7)',
            grayLight: 'rgba(73, 80, 87, 0.3)'
        };

        this.init();
    }

    init() {
        // Inicializar os gráficos quando o DOM estiver pronto
        document.addEventListener('DOMContentLoaded', () => {
            this.initCharts();
        });
    }

    initCharts() {
        this.renderTicketsByStatusChart();
        this.renderTicketsByPriorityChart();
        this.renderSLAComplianceChart();
        this.renderResolutionTimeChart();
        this.renderTicketTrendChart();
    }

    // Gráfico de pizza para tickets por status
    renderTicketsByStatusChart() {
        const canvas = document.getElementById('tickets-by-status-chart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        
        // Dados simulados
        const data = {
            labels: ['Abertos', 'Fechados'],
            datasets: [{
                data: [40, 60],
                backgroundColor: [this.chartColors.red, this.chartColors.green],
                borderColor: ['#fff', '#fff'],
                borderWidth: 2
            }]
        };

        this.drawPieChart(ctx, data);
    }

    // Gráfico de barras para tickets por prioridade
    renderTicketsByPriorityChart() {
        const canvas = document.getElementById('tickets-by-priority-chart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        
        // Dados simulados
        const data = {
            labels: ['Baixa', 'Média', 'Alta', 'Crítica'],
            datasets: [{
                label: 'Tickets por Prioridade',
                data: [15, 30, 12, 8],
                backgroundColor: [
                    this.chartColors.green,
                    this.chartColors.yellow,
                    this.chartColors.red,
                    this.chartColors.purple
                ],
                borderWidth: 0
            }]
        };

        this.drawBarChart(ctx, data);
    }

    // Gráfico de medidor para conformidade com SLA
    renderSLAComplianceChart() {
        const canvas = document.getElementById('sla-compliance-chart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        
        // Dados simulados - 85% de conformidade com SLA
        const percentage = 85;
        
        this.drawGaugeChart(ctx, percentage);
    }

    // Gráfico de linha para tempo médio de resolução
    renderResolutionTimeChart() {
        const canvas = document.getElementById('resolution-time-chart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        
        // Dados simulados - últimos 7 dias
        const data = {
            labels: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'],
            datasets: [{
                label: 'Tempo Médio (horas)',
                data: [4.2, 3.8, 5.1, 2.9, 3.4, 2.2, 1.8],
                borderColor: this.chartColors.blue,
                backgroundColor: this.chartColors.blueLight,
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        };

        this.drawLineChart(ctx, data);
    }

    // Gráfico de linha para tendência de tickets
    renderTicketTrendChart() {
        const canvas = document.getElementById('ticket-trend-chart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        
        // Dados simulados - últimos 14 dias
        const labels = Array.from({length: 14}, (_, i) => `Dia ${i+1}`);
        const data = {
            labels: labels,
            datasets: [{
                label: 'Tickets Abertos',
                data: [5, 8, 12, 7, 10, 15, 9, 6, 8, 10, 12, 9, 7, 5],
                borderColor: this.chartColors.red,
                backgroundColor: 'transparent',
                borderWidth: 2
            }, {
                label: 'Tickets Fechados',
                data: [3, 5, 8, 10, 7, 12, 14, 8, 5, 9, 11, 13, 8, 6],
                borderColor: this.chartColors.green,
                backgroundColor: 'transparent',
                borderWidth: 2
            }]
        };

        this.drawLineChart(ctx, data);
    }

    // Métodos de desenho de gráficos
    drawPieChart(ctx, data) {
        // Limpar o canvas
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        
        const total = data.datasets[0].data.reduce((a, b) => a + b, 0);
        let startAngle = -0.5 * Math.PI;
        
        // Desenhar cada fatia
        for (let i = 0; i < data.datasets[0].data.length; i++) {
            const value = data.datasets[0].data[i];
            const sliceAngle = (value / total) * 2 * Math.PI;
            
            ctx.beginPath();
            ctx.moveTo(ctx.canvas.width / 2, ctx.canvas.height / 2);
            ctx.arc(
                ctx.canvas.width / 2, 
                ctx.canvas.height / 2, 
                Math.min(ctx.canvas.width, ctx.canvas.height) / 2 - 10, 
                startAngle, 
                startAngle + sliceAngle
            );
            ctx.closePath();
            
            ctx.fillStyle = data.datasets[0].backgroundColor[i];
            ctx.fill();
            
            ctx.lineWidth = data.datasets[0].borderWidth;
            ctx.strokeStyle = data.datasets[0].borderColor[i];
            ctx.stroke();
            
            startAngle += sliceAngle;
        }
        
        // Adicionar legenda
        const legendY = ctx.canvas.height - 30;
        for (let i = 0; i < data.labels.length; i++) {
            const x = ctx.canvas.width / 2 - 60 + i * 120;
            
            // Quadrado colorido
            ctx.fillStyle = data.datasets[0].backgroundColor[i];
            ctx.fillRect(x, legendY, 15, 15);
            
            // Texto da legenda
            ctx.fillStyle = '#333';
            ctx.font = '12px Arial';
            ctx.fillText(data.labels[i], x + 20, legendY + 12);
            
            // Valor e porcentagem
            const value = data.datasets[0].data[i];
            const percent = Math.round((value / total) * 100);
            ctx.fillText(`${value} (${percent}%)`, x + 20, legendY + 30);
        }
    }

    drawBarChart(ctx, data) {
        // Limpar o canvas
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        
        const barCount = data.labels.length;
        const padding = 40;
        const chartWidth = ctx.canvas.width - padding * 2;
        const chartHeight = ctx.canvas.height - padding * 2;
        const barWidth = chartWidth / barCount / 1.5;
        
        // Encontrar o valor máximo para escala
        const maxValue = Math.max(...data.datasets[0].data) * 1.2;
        
        // Desenhar eixo Y
        ctx.beginPath();
        ctx.moveTo(padding, padding);
        ctx.lineTo(padding, ctx.canvas.height - padding);
        ctx.strokeStyle = '#ccc';
        ctx.stroke();
        
        // Desenhar eixo X
        ctx.beginPath();
        ctx.moveTo(padding, ctx.canvas.height - padding);
        ctx.lineTo(ctx.canvas.width - padding, ctx.canvas.height - padding);
        ctx.strokeStyle = '#ccc';
        ctx.stroke();
        
        // Desenhar barras
        for (let i = 0; i < barCount; i++) {
            const value = data.datasets[0].data[i];
            const barHeight = (value / maxValue) * chartHeight;
            const x = padding + (i * chartWidth / barCount) + (chartWidth / barCount - barWidth) / 2;
            const y = ctx.canvas.height - padding - barHeight;
            
            ctx.fillStyle = data.datasets[0].backgroundColor[i];
            ctx.fillRect(x, y, barWidth, barHeight);
            
            // Adicionar valor acima da barra
            ctx.fillStyle = '#333';
            ctx.font = '12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(value, x + barWidth / 2, y - 5);
            
            // Adicionar rótulo abaixo da barra
            ctx.fillText(data.labels[i], x + barWidth / 2, ctx.canvas.height - padding + 15);
        }
        
        // Adicionar título do gráfico
        ctx.fillStyle = '#333';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(data.datasets[0].label, ctx.canvas.width / 2, 20);
    }

    drawGaugeChart(ctx, percentage) {
        // Limpar o canvas
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        
        const centerX = ctx.canvas.width / 2;
        const centerY = ctx.canvas.height - 30;
        const radius = Math.min(ctx.canvas.width, ctx.canvas.height) / 2 - 20;
        
        // Desenhar arco de fundo
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, Math.PI, 2 * Math.PI);
        ctx.lineWidth = 20;
        ctx.strokeStyle = '#e9ecef';
        ctx.stroke();
        
        // Determinar cor com base na porcentagem
        let color;
        if (percentage >= 90) {
            color = this.chartColors.green;
        } else if (percentage >= 75) {
            color = this.chartColors.yellow;
        } else {
            color = this.chartColors.red;
        }
        
        // Desenhar arco de progresso
        const endAngle = Math.PI + (percentage / 100) * Math.PI;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, Math.PI, endAngle);
        ctx.lineWidth = 20;
        ctx.strokeStyle = color;
        ctx.stroke();
        
        // Adicionar texto de porcentagem
        ctx.fillStyle = '#333';
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`${percentage}%`, centerX, centerY);
        
        // Adicionar rótulo
        ctx.font = '14px Arial';
        ctx.fillText('Conformidade com SLA', centerX, centerY + 30);
        
        // Adicionar marcações
        for (let i = 0; i <= 10; i++) {
            const angle = Math.PI + (i / 10) * Math.PI;
            const x1 = centerX + (radius - 10) * Math.cos(angle);
            const y1 = centerY + (radius - 10) * Math.sin(angle);
            const x2 = centerX + (radius + 10) * Math.cos(angle);
            const y2 = centerY + (radius + 10) * Math.sin(angle);
            
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.lineWidth = i % 5 === 0 ? 3 : 1;
            ctx.strokeStyle = '#aaa';
            ctx.stroke();
            
            // Adicionar números nas marcações principais
            if (i % 5 === 0) {
                const labelX = centerX + (radius + 25) * Math.cos(angle);
                const labelY = centerY + (radius + 25) * Math.sin(angle);
                ctx.fillStyle = '#333';
                ctx.font = '12px Arial';
                ctx.textAlign = 'center';
                ctx.fillText(`${i * 10}%`, labelX, labelY);
            }
        }
    }

    drawLineChart(ctx, data) {
        // Limpar o canvas
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        
        const padding = 40;
        const chartWidth = ctx.canvas.width - padding * 2;
        const chartHeight = ctx.canvas.height - padding * 2;
        
        // Encontrar valores mínimos e máximos para escala
        let minValue = Number.MAX_VALUE;
        let maxValue = Number.MIN_VALUE;
        
        data.datasets.forEach(dataset => {
            const min = Math.min(...dataset.data);
            const max = Math.max(...dataset.data);
            minValue = Math.min(minValue, min);
            maxValue = Math.max(maxValue, max);
        });
        
        // Adicionar margem ao valor máximo
        minValue = Math.max(0, minValue - 1);
        maxValue = maxValue + 1;
        
        // Desenhar eixo Y
        ctx.beginPath();
        ctx.moveTo(padding, padding);
        ctx.lineTo(padding, ctx.canvas.height - padding);
        ctx.strokeStyle = '#ccc';
        ctx.stroke();
        
        // Desenhar eixo X
        ctx.beginPath();
        ctx.moveTo(padding, ctx.canvas.height - padding);
        ctx.lineTo(ctx.canvas.width - padding, ctx.canvas.height - padding);
        ctx.strokeStyle = '#ccc';
        ctx.stroke();
        
        // Desenhar linhas de grade horizontais
        const ySteps = 5;
        for (let i = 0; i <= ySteps; i++) {
            const y = padding + (chartHeight / ySteps) * i;
            const value = maxValue - ((maxValue - minValue) / ySteps) * i;
            
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(ctx.canvas.width - padding, y);
            ctx.strokeStyle = '#eee';
            ctx.stroke();
            
            // Adicionar valores no eixo Y
            ctx.fillStyle = '#333';
            ctx.font = '12px Arial';
            ctx.textAlign = 'right';
            ctx.fillText(value.toFixed(1), padding - 5, y + 4);
        }
        
        // Desenhar rótulos no eixo X
        const xStep = chartWidth / (data.labels.length - 1);
        for (let i = 0; i < data.labels.length; i++) {
            const x = padding + i * xStep;
            
            // Adicionar rótulos no eixo X
            ctx.fillStyle = '#333';
            ctx.font = '12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(data.labels[i], x, ctx.canvas.height - padding + 15);
        }
        
        // Desenhar cada conjunto de dados
        data.datasets.forEach((dataset, datasetIndex) => {
            // Desenhar área preenchida se especificado
            if (dataset.fill) {
                ctx.beginPath();
                for (let i = 0; i < dataset.data.length; i++) {
                    const x = padding + i * xStep;
                    const y = padding + chartHeight - ((dataset.data[i] - minValue) / (maxValue - minValue)) * chartHeight;
                    
                    if (i === 0) {
                        ctx.moveTo(x, y);
                    } else {
                        ctx.lineTo(x, y);
                    }
                }
                
                // Completar o caminho até a base
                ctx.lineTo(padding + (dataset.data.length - 1) * xStep, ctx.canvas.height - padding);
                ctx.lineTo(padding, ctx.canvas.height - padding);
                ctx.closePath();
                
                ctx.fillStyle = dataset.backgroundColor;
                ctx.fill();
            }
            
            // Desenhar linha
            ctx.beginPath();
            for (let i = 0; i < dataset.data.length; i++) {
                const x = padding + i * xStep;
                const y = padding + chartHeight - ((dataset.data[i] - minValue) / (maxValue - minValue)) * chartHeight;
                
                if (i === 0) {
                    ctx.moveTo(x, y);
                } else if (dataset.tension) {
                    // Curva suave se tension estiver definido
                    const prevX = padding + (i - 1) * xStep;
                    const prevY = padding + chartHeight - ((dataset.data[i - 1] - minValue) / (maxValue - minValue)) * chartHeight;
                    
                    const cpX1 = prevX + (x - prevX) * dataset.tension;
                    const cpX2 = x - (x - prevX) * dataset.tension;
                    
                    ctx.bezierCurveTo(cpX1, prevY, cpX2, y, x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            
            ctx.strokeStyle = dataset.borderColor;
            ctx.lineWidth = dataset.borderWidth;
            ctx.stroke();
            
            // Desenhar pontos
            for (let i = 0; i < dataset.data.length; i++) {
                const x = padding + i * xStep;
                const y = padding + chartHeight - ((dataset.data[i] - minValue) / (maxValue - minValue)) * chartHeight;
                
                ctx.beginPath();
                ctx.arc(x, y, 4, 0, 2 * Math.PI);
                ctx.fillStyle = dataset.borderColor;
                ctx.fill();
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        });
        
        // Adicionar legenda
        if (data.datasets.length > 1) {
            const legendY = 20;
            let legendX = padding;
            
            data.datasets.forEach((dataset, i) => {
                // Linha colorida
                ctx.beginPath();
                ctx.moveTo(legendX, legendY);
                ctx.lineTo(legendX + 20, legendY);
                ctx.strokeStyle = dataset.borderColor;
                ctx.lineWidth = 2;
                ctx.stroke();
                
                // Ponto
                ctx.beginPath();
                ctx.arc(legendX + 10, legendY, 3, 0, 2 * Math.PI);
                ctx.fillStyle = dataset.borderColor;
                ctx.fill();
                
                // Texto da legenda
                ctx.fillStyle = '#333';
                ctx.font = '12px Arial';
                ctx.textAlign = 'left';
                ctx.fillText(dataset.label, legendX + 25, legendY + 4);
                
                legendX += ctx.measureText(dataset.label).width + 50;
            });
        }
    }
}

// Inicializar os gráficos
const businessMetricsCharts = new BusinessMetricsCharts();