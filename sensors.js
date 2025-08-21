/**
 * Bio-Guard - Sistema de Monitoramento de Qualidade da Água
 * Módulo de Processamento de Dados dos Sensores
 * Versão: 3.0
 */

class BioGuardSensors {
  constructor(options = {}) {
    // Configurações
    this.config = {
      limites: CONFIG.LIMITES,
      cores: CONFIG.CORES,
      onDataProcessed: null,
      onStatusChange: null,
      ...options
    };
    
    // Estado
    this.dadosAtuais = {
      nivelContaminacao: null,
      valorRGB: null,
      porcentagemLuz: null,
      timestamp: null
    };
    
    // Histórico de dados (para gráficos)
    this.historico = {
      valorRGB: [],
      porcentagemLuz: [],
      timestamps: []
    };
    
    // Tamanho máximo do histórico
    this.maxHistoricoSize = 50;
    
    // Bind de métodos
    this.processarDados = this.processarDados.bind(this);
    this.classificarContaminacao = this.classificarContaminacao.bind(this);
    this.interpretarDados = this.interpretarDados.bind(this);
    this.obterCorNivel = this.obterCorNivel.bind(this);
    
    // Inicialização
    this.init();
  }
  
  /**
   * Inicializa o módulo de sensores
   */
  init() {
    console.log('Módulo de Sensores inicializado');
    console.log('Limites de contaminação:', this.config.limites);
  }
  
  /**
   * Processa os dados recebidos do dispositivo
   * @param {string} dadosString - String de dados no formato "Nivel,Luz,ValorR"
   * @returns {Object} Dados processados
   */
  processarDados(dadosString) {
    // Formato esperado: "Nivel,Luz,ValorR" (Ex: "Alta,25,300")
    const parts = dadosString.split(",");
    
    if (parts.length === 3) {
      const [nivelRecebido, porcentagemLuzStr, valorRGBStr] = parts;
      
      // Converte para números
      const valorRGB = parseInt(valorRGBStr);
      const porcentagemLuz = parseInt(porcentagemLuzStr);
      
      // Reclassifica o nível com base no valor RGB (para garantir consistência)
      const nivelContaminacao = this.classificarContaminacao(valorRGB);
      
      // Timestamp atual
      const timestamp = new Date();
      
      // Atualiza os dados atuais
      this.dadosAtuais = {
        nivelContaminacao,
        valorRGB,
        porcentagemLuz,
        timestamp
      };
      
      // Adiciona ao histórico
      this.adicionarAoHistorico(valorRGB, porcentagemLuz, timestamp);
      
      // Interpreta os dados
      const interpretacao = this.interpretarDados(nivelContaminacao, valorRGB, porcentagemLuz);
      
      // Dados processados completos
      const dadosProcessados = {
        ...this.dadosAtuais,
        interpretacao,
        corNivel: this.obterCorNivel(nivelContaminacao)
      };
      
      // Callback de dados processados
      if (this.config.onDataProcessed) {
        this.config.onDataProcessed(dadosProcessados);
      }
      
      return dadosProcessados;
    }
    
    console.warn('Formato de dados inválido:', dadosString);
    return null;
  }
  
  /**
   * Classifica o nível de contaminação com base no valor RGB
   * @param {number} valorRGB - Valor do componente vermelho
   * @returns {string} Nível de contaminação (Baixa, Média, Alta)
   */
  classificarContaminacao(valorRGB) {
    const { BAIXO_MAX, MEDIO_MIN, MEDIO_MAX, ALTO_MIN, ALTO_MAX } = this.config.limites;
    
    if (valorRGB >= 0 && valorRGB <= BAIXO_MAX) {
      return "Baixa";
    } else if (valorRGB >= MEDIO_MIN && valorRGB <= MEDIO_MAX) {
      return "Média";
    } else if (valorRGB >= ALTO_MIN && valorRGB <= ALTO_MAX) {
      return "Alta";
    } else {
      return "Indefinido";
    }
  }
  
  /**
   * Interpreta os dados dos sensores
   * @param {string} nivelContaminacao - Nível de contaminação
   * @param {number} valorRGB - Valor do componente vermelho
   * @param {number} porcentagemLuz - Porcentagem de luminosidade
   * @returns {Object} Interpretação dos dados
   */
  interpretarDados(nivelContaminacao, valorRGB, porcentagemLuz) {
    let statusClass, statusText, detalhes, recomendacoes;
    
    if (nivelContaminacao === "Baixa") {
      statusClass = "status-bom";
      statusText = "Qualidade da água: BOA";
      detalhes = `Níveis baixos de contaminação detectados (RGB: ${valorRGB}). A água apresenta condições adequadas para consumo. Luminosidade: ${porcentagemLuz}% - indicando boa transparência da água.`;
      recomendacoes = "Monitoramento regular recomendado. Não são necessárias ações imediatas.";
    } else if (nivelContaminacao === "Média") {
      statusClass = "status-atencao";
      statusText = "Qualidade da água: ATENÇÃO";
      detalhes = `Níveis médios de contaminação detectados (RGB: ${valorRGB}). Recomenda-se monitoramento mais frequente e possível tratamento. Luminosidade: ${porcentagemLuz}% - pode indicar início de turbidez.`;
      recomendacoes = "Aumente a frequência de monitoramento. Considere tratamento básico da água antes do consumo.";
    } else if (nivelContaminacao === "Alta") {
      statusClass = "status-critico";
      statusText = "Qualidade da água: CRÍTICA";
      detalhes = `Altos níveis de contaminação detectados (RGB: ${valorRGB}). AÇÃO IMEDIATA NECESSÁRIA! A água não é adequada para consumo e requer tratamento urgente. Luminosidade: ${porcentagemLuz}% - indicando possível alta turbidez.`;
      recomendacoes = "Evite o consumo. Realize tratamento completo da água. Verifique a fonte de contaminação.";
    } else {
      statusClass = "status-atencao";
      statusText = "Qualidade da água: DADOS INCONSISTENTES";
      detalhes = `Valor RGB fora do intervalo esperado (${valorRGB}). Verifique o funcionamento do sensor e a calibração do sistema.`;
      recomendacoes = "Verifique o funcionamento dos sensores e a calibração do sistema.";
    }
    
    return {
      statusClass,
      statusText,
      detalhes,
      recomendacoes
    };
  }
  
  /**
   * Obtém a cor correspondente ao nível de contaminação
   * @param {string} nivel - Nível de contaminação
   * @returns {string} Código de cor hexadecimal
   */
  obterCorNivel(nivel) {
    switch (nivel) {
      case "Baixa":
        return this.config.cores.BAIXO;
      case "Média":
        return this.config.cores.MEDIO;
      case "Alta":
        return this.config.cores.ALTO;
      default:
        return "#999999"; // Cinza para indefinido
    }
  }
  
  /**
   * Adiciona dados ao histórico
   * @param {number} valorRGB - Valor do componente vermelho
   * @param {number} porcentagemLuz - Porcentagem de luminosidade
   * @param {Date} timestamp - Timestamp da leitura
   */
  adicionarAoHistorico(valorRGB, porcentagemLuz, timestamp) {
    // Adiciona os novos dados
    this.historico.valorRGB.push(valorRGB);
    this.historico.porcentagemLuz.push(porcentagemLuz);
    this.historico.timestamps.push(timestamp);
    
    // Limita o tamanho do histórico
    if (this.historico.valorRGB.length > this.maxHistoricoSize) {
      this.historico.valorRGB.shift();
      this.historico.porcentagemLuz.shift();
      this.historico.timestamps.shift();
    }
  }
  
  /**
   * Obtém os dados atuais dos sensores
   * @returns {Object} Dados atuais
   */
  obterDadosAtuais() {
    return this.dadosAtuais;
  }
  
  /**
   * Obtém o histórico de dados dos sensores
   * @returns {Object} Histórico de dados
   */
  obterHistorico() {
    return this.historico;
  }
  
  /**
   * Limpa o histórico de dados
   */
  limparHistorico() {
    this.historico = {
      valorRGB: [],
      porcentagemLuz: [],
      timestamps: []
    };
  }
  
  /**
   * Gera dados simulados para demonstração
   * @returns {Object} Dados simulados processados
   */
  gerarDadosSimulados() {
    // Gera valores aleatórios realistas
    const valorRGB = Math.floor(Math.random() * 500);
    const porcentagemLuz = Math.floor(Math.random() * 100);
    
    // Classifica o nível de contaminação
    const nivelContaminacao = this.classificarContaminacao(valorRGB);
    
    // Cria a string de dados no formato esperado
    const dadosString = `${nivelContaminacao},${porcentagemLuz},${valorRGB}`;
    
    // Processa os dados simulados
    return this.processarDados(dadosString);
  }
  
  /**
   * Inicia o modo de demonstração com dados simulados
   * @param {number} intervalo - Intervalo em milissegundos entre as atualizações
   * @returns {number} ID do intervalo para poder parar depois
   */
  iniciarModoDemo(intervalo = 2000) {
    console.log('Iniciando modo de demonstração...');
    
    // Gera dados iniciais
    this.gerarDadosSimulados();
    
    // Configura o intervalo para gerar novos dados
    const intervalId = setInterval(() => {
      this.gerarDadosSimulados();
    }, intervalo);
    
    return intervalId;
  }
  
  /**
   * Para o modo de demonstração
   * @param {number} intervalId - ID do intervalo retornado por iniciarModoDemo
   */
  pararModoDemo(intervalId) {
    if (intervalId) {
      clearInterval(intervalId);
      console.log('Modo de demonstração parado');
    }
  }
}

