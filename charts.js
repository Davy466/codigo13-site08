/**
 * Bio-Guard - Sistema de Monitoramento de Qualidade da Água
 * Módulo de Visualização de Gráficos
 * Versão: 3.0
 */

class BioGuardCharts {
  constructor(options = {}) {
    // Configurações
    this.config = {
      rgbChartId: 'rgbChart',
      luzChartId: 'luzChart',
      maxDataPoints: 20,
      cores: CONFIG.CORES,
      ...options
    };
    
    // Referências aos gráficos
    this.rgbChart = null;
    this.luzChart = null;
    
    // Dados dos gráficos
    this.dadosRGB = {
      labels: [],
      datasets: [{
        label: 'Valor RGB (Contaminação)',
        data: [],
        borderColor: this.config.cores.MEDIO,
        backgroundColor: this.hexToRgba(this.config.cores.MEDIO, 0.2),
        borderWidth: 2,
        tension: 0.4,
        pointRadius: 3
      }]
    };
    
    this.dadosLuz = {
      labels: [],
      datasets: [{
        label: 'Luminosidade (%)',
        data: [],
        borderColor: '#FF9800',
        backgroundColor: this.hexToRgba('#FF9800', 0.2),
        borderWidth: 2,
        tension: 0.4,
        pointRadius: 3
      }]
    };
    
    // Opções comuns dos gráficos
    this.opcoesComuns = {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 500
      },
      scales: {
        x: {
          grid: {
            display: false
          },
          ticks: {
            maxRotation: 0,
            maxTicksLimit: 5
          }
        },
        y: {
          beginAtZero: true,
          grid: {
            color: 'rgba(0, 0, 0, 0.05)'
          }
        }
      },
      plugins: {
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          mode: 'index',
          intersect: false,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          padding: 10,
          cornerRadius: 4,
          titleFont: {
            size: 14,
            weight: 'bold'
          },
          bodyFont: {
            size: 13
          }
        }
      },
      interaction: {
        mode: 'nearest',
        axis: 'x',
        intersect: false
      }
    };
    
    // Inicialização
    this.init();
  }
  
  /**
   * Inicializa os gráficos
   */
  init() {
    // Verifica se o Chart.js está disponível
    if (typeof Chart === 'undefined') {
      console.error('Chart.js não está disponível. Certifique-se de incluir a biblioteca.');
      return;
    }
    
    // Inicializa os gráficos quando o DOM estiver pronto
    document.addEventListener('DOMContentLoaded', () => {
      this.criarGraficos();
    });
  }
  
  /**
   * Cria os gráficos
   */
  criarGraficos() {
    // Obtém os elementos canvas
    const rgbCanvas = document.getElementById(this.config.rgbChartId);
    const luzCanvas = document.getElementById(this.config.luzChartId);
    
    // Verifica se os elementos existem
    if (!rgbCanvas || !luzCanvas) {
      console.warn('Elementos canvas não encontrados. Os gráficos não serão criados.');
      return;
    }
    
    // Configurações específicas para o gráfico RGB
    const opcoesRGB = {
      ...this.opcoesComuns,
      scales: {
        ...this.opcoesComuns.scales,
        y: {
          ...this.opcoesComuns.scales.y,
          suggestedMax: 400,
          title: {
            display: true,
            text: 'Valor RGB'
          }
        }
      }
    };
    
    // Configurações específicas para o gráfico de luminosidade
    const opcoesLuz = {
      ...this.opcoesComuns,
      scales: {
        ...this.opcoesComuns.scales,
        y: {
          ...this.opcoesComuns.scales.y,
          suggestedMax: 100,
          title: {
            display: true,
            text: 'Luminosidade (%)'
          }
        }
      }
    };
    
    // Cria os gráficos
    this.rgbChart = new Chart(rgbCanvas, {
      type: 'line',
      data: this.dadosRGB,
      options: opcoesRGB
    });
    
    this.luzChart = new Chart(luzCanvas, {
      type: 'line',
      data: this.dadosLuz,
      options: opcoesLuz
    });
    
    console.log('Gráficos inicializados com sucesso');
  }
  
  /**
   * Atualiza os gráficos com novos dados
   * @param {Object} dados - Dados dos sensores
   */
  atualizarGraficos(dados) {
    if (!this.rgbChart || !this.luzChart) {
      console.warn('Gráficos não inicializados');
      return;
    }
    
    const { valorRGB, porcentagemLuz, timestamp, corNivel } = dados;
    
    // Formata o timestamp para exibição
    const label = this.formatarTimestamp(timestamp);
    
    // Atualiza os dados do gráfico RGB
    this.dadosRGB.labels.push(label);
    this.dadosRGB.datasets[0].data.push(valorRGB);
    this.dadosRGB.datasets[0].borderColor = corNivel;
    this.dadosRGB.datasets[0].backgroundColor = this.hexToRgba(corNivel, 0.2);
    
    // Atualiza os dados do gráfico de luminosidade
    this.dadosLuz.labels.push(label);
    this.dadosLuz.datasets[0].data.push(porcentagemLuz);
    
    // Limita o número de pontos nos gráficos
    if (this.dadosRGB.labels.length > this.config.maxDataPoints) {
      this.dadosRGB.labels.shift();
      this.dadosRGB.datasets[0].data.shift();
      this.dadosLuz.labels.shift();
      this.dadosLuz.datasets[0].data.shift();
    }
    
    // Atualiza os gráficos
    this.rgbChart.update();
    this.luzChart.update();
  }
  
  /**
   * Formata um timestamp para exibição no gráfico
   * @param {Date} timestamp - Timestamp a ser formatado
   * @returns {string} Timestamp formatado (HH:MM:SS)
   */
  formatarTimestamp(timestamp) {
    if (!timestamp) return '';
    
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  
  /**
   * Converte uma cor hexadecimal para RGBA
   * @param {string} hex - Cor em formato hexadecimal
   * @param {number} alpha - Valor de transparência (0-1)
   * @returns {string} Cor em formato RGBA
   */
  hexToRgba(hex, alpha) {
    // Remove o # se existir
    hex = hex.replace('#', '');
    
    // Converte para RGB
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    
    // Retorna como RGBA
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  
  /**
   * Limpa os dados dos gráficos
   */
  limparGraficos() {
    if (!this.rgbChart || !this.luzChart) return;
    
    // Limpa os dados
    this.dadosRGB.labels = [];
    this.dadosRGB.datasets[0].data = [];
    this.dadosLuz.labels = [];
    this.dadosLuz.datasets[0].data = [];
    
    // Atualiza os gráficos
    this.rgbChart.update();
    this.luzChart.update();
  }
  
  /**
   * Exporta os dados dos gráficos como CSV
   * @returns {string} Dados em formato CSV
   */
  exportarDadosCSV() {
    // Cabeçalho do CSV
    let csv = 'Timestamp,Valor RGB,Luminosidade (%)\n';
    
    // Adiciona os dados
    for (let i = 0; i < this.dadosRGB.labels.length; i++) {
      const timestamp = this.dadosRGB.labels[i];
      const valorRGB = this.dadosRGB.datasets[0].data[i];
      const luminosidade = this.dadosLuz.datasets[0].data[i];
      
      csv += `${timestamp},${valorRGB},${luminosidade}\n`;
    }
    
    return csv;
  }
  
  /**
   * Cria um link de download para os dados CSV
   */
  downloadDadosCSV() {
    const csv = this.exportarDadosCSV();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const hoje = new Date().toISOString().split('T')[0];
    const nomeArquivo = `bio-guard-dados-${hoje}.csv`;
    
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', nomeArquivo);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

