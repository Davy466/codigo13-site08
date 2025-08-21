/**
 * Bio-Guard - Sistema de Monitoramento de Qualidade da Água
 * Módulo de Conexão BLE
 * Versão: 3.0
 */

class BioGuardBLE {
  constructor(options = {}) {
    // Configurações
    this.config = {
      serviceUUID: CONFIG.BLE.SERVICE_UUID,
      characteristicUUID: CONFIG.BLE.CHARACTERISTIC_UUID,
      deviceName: CONFIG.BLE.DEVICE_NAME,
      autoReconnect: true,
      logConsole: null,
      onConnected: null,
      onDisconnected: null,
      onData: null,
      onError: null,
      ...options
    };
    
    // Estado
    this.device = null;
    this.server = null;
    this.service = null;
    this.characteristic = null;
    this.isConnected = false;
    this.isConnecting = false;
    this.isWindows11 = detectarWindows11();
    
    // Bind de métodos
    this.connect = this.connect.bind(this);
    this.disconnect = this.disconnect.bind(this);
    this.handleDisconnection = this.handleDisconnection.bind(this);
    this.handleNotifications = this.handleNotifications.bind(this);
    
    // Inicialização
    this.init();
  }
  
  /**
   * Inicializa o módulo BLE
   */
  init() {
    this.log('Módulo BLE inicializado', 'info');
    
    // Verifica suporte ao BLE
    if (!verificarSuporteBLE()) {
      this.log('Este navegador não suporta Web Bluetooth API. Use Chrome ou Edge.', 'erro');
      if (this.config.onError) {
        this.config.onError(new Error('Bluetooth não suportado'));
      }
      return;
    }
    
    // Verifica ambiente seguro
    if (!verificarAmbienteSeguro()) {
      this.log('O Web Bluetooth API requer HTTPS ou localhost para funcionar corretamente.', 'aviso');
    }
    
    // Dicas específicas para Windows 11
    if (this.isWindows11) {
      this.log('Detectado Windows 11. Certifique-se de que a Localização está ativada nas configurações do Windows.', 'info');
    }
  }
  
  /**
   * Conecta ao dispositivo BLE
   * @returns {Promise} Promessa que resolve quando conectado
   */
  async connect() {
    if (this.isConnected) {
      this.log('Já conectado ao dispositivo', 'info');
      return;
    }
    
    if (this.isConnecting) {
      this.log('Conexão em andamento...', 'info');
      return;
    }
    
    this.isConnecting = true;
    this.log('Iniciando conexão BLE...', 'info');
    
    try {
      // Primeiro, tenta com filtro por serviço (método padrão)
      let requestOptions = {
        filters: [{ services: [this.config.serviceUUID] }]
      };
      
      // Para Windows 11, adiciona uma opção alternativa se a primeira falhar
      if (this.isWindows11) {
        try {
          this.log('Procurando dispositivos com UUID específico...', 'info');
          this.device = await navigator.bluetooth.requestDevice(requestOptions);
        } catch (error) {
          this.log('Método padrão falhou, tentando método alternativo para Windows 11...', 'aviso');
          
          // Método alternativo: aceita todos os dispositivos e solicita o serviço depois
          requestOptions = {
            acceptAllDevices: true,
            optionalServices: [this.config.serviceUUID]
          };
          
          this.device = await navigator.bluetooth.requestDevice(requestOptions);
        }
      } else {
        // Para outros sistemas, usa o método padrão
        this.device = await navigator.bluetooth.requestDevice(requestOptions);
      }
      
      this.log(`Dispositivo encontrado: ${this.device.name || 'Sem nome'}`, 'info');
      
      // Adiciona listener para desconexão
      this.device.addEventListener('gattserverdisconnected', this.handleDisconnection);
      
      // Conecta ao servidor GATT
      this.log('Conectando ao servidor GATT...', 'info');
      this.server = await this.device.gatt.connect();
      
      // Obtém o serviço
      this.log('Obtendo serviço...', 'info');
      this.service = await this.server.getPrimaryService(this.config.serviceUUID);
      
      // Obtém a característica
      this.log('Obtendo característica...', 'info');
      this.characteristic = await this.service.getCharacteristic(this.config.characteristicUUID);
      
      // Inicia as notificações
      this.log('Iniciando notificações...', 'info');
      await this.characteristic.startNotifications();
      this.characteristic.addEventListener('characteristicvaluechanged', this.handleNotifications);
      
      // Atualiza o estado
      this.isConnected = true;
      this.isConnecting = false;
      
      this.log('Conexão BLE estabelecida com sucesso!', 'sucesso');
      
      // Callback de conexão
      if (this.config.onConnected) {
        this.config.onConnected();
      }
      
      return true;
    } catch (error) {
      this.isConnecting = false;
      
      // Tratamento de erros específicos
      let mensagemErro = 'Falha na conexão: ' + error.message;
      
      if (error.name === 'NotFoundError') {
        mensagemErro = 'Dispositivo Bio-Guard não encontrado. Verifique se o ESP32 está ligado.';
      } else if (error.name === 'SecurityError') {
        mensagemErro = 'Erro de segurança. Certifique-se de estar usando HTTPS ou localhost.';
      } else if (error.name === 'NotSupportedError') {
        mensagemErro = 'Bluetooth não suportado neste navegador/dispositivo.';
      }
      
      this.log(mensagemErro, 'erro');
      
      // Sugestões para Windows 11
      if (this.isWindows11) {
        this.log('Dicas para Windows 11:', 'info');
        this.log('1. Verifique se a Localização está ativada nas configurações do Windows', 'info');
        this.log('2. Certifique-se de que o Bluetooth está ligado', 'info');
        this.log('3. NÃO emparelhe o ESP32 nas configurações do Windows antes de usar o site', 'info');
      }
      
      // Callback de erro
      if (this.config.onError) {
        this.config.onError(error);
      }
      
      return false;
    }
  }
  
  /**
   * Desconecta do dispositivo BLE
   */
  disconnect() {
    if (!this.device || !this.isConnected) {
      this.log('Não há dispositivo conectado para desconectar', 'aviso');
      return;
    }
    
    this.log('Desconectando...', 'info');
    
    if (this.device.gatt.connected) {
      this.device.gatt.disconnect();
    } else {
      this.handleDisconnection();
    }
  }
  
  /**
   * Manipula a desconexão do dispositivo
   */
  handleDisconnection() {
    this.isConnected = false;
    this.log('Dispositivo desconectado', 'aviso');
    
    // Callback de desconexão
    if (this.config.onDisconnected) {
      this.config.onDisconnected();
    }
    
    // Limpa as referências
    this.characteristic = null;
    this.service = null;
    this.server = null;
    
    // Reconexão automática (se configurado)
    if (this.config.autoReconnect && this.device) {
      this.log('Tentando reconectar em 5 segundos...', 'info');
      setTimeout(() => {
        if (!this.isConnected && !this.isConnecting) {
          this.connect();
        }
      }, 5000);
    }
  }
  
  /**
   * Manipula as notificações recebidas do dispositivo
   * @param {Event} event - Evento de notificação
   */
  handleNotifications(event) {
    const value = event.target.value;
    const decoder = new TextDecoder('utf-8');
    const dataString = decoder.decode(value).trim();
    
    if (dataString) {
      this.log(`Dados recebidos: ${dataString}`, 'info');
      
      // Callback de dados
      if (this.config.onData) {
        this.config.onData(dataString);
      }
    }
  }
  
  /**
   * Registra mensagens no console
   * @param {string} mensagem - Mensagem a ser registrada
   * @param {string} tipo - Tipo da mensagem (info, erro, aviso, sucesso)
   */
  log(mensagem, tipo = 'info') {
    // Log no console do navegador
    switch (tipo) {
      case 'erro':
        console.error(`[BioGuardBLE] ${mensagem}`);
        break;
      case 'aviso':
        console.warn(`[BioGuardBLE] ${mensagem}`);
        break;
      case 'sucesso':
        console.log(`%c[BioGuardBLE] ${mensagem}`, 'color: green');
        break;
      default:
        console.log(`[BioGuardBLE] ${mensagem}`);
    }
    
    // Log no console da UI (se configurado)
    if (this.config.logConsole) {
      adicionarLog(this.config.logConsole, mensagem, tipo);
    }
  }
  
  /**
   * Verifica se o dispositivo está conectado
   * @returns {boolean} Estado da conexão
   */
  isDeviceConnected() {
    return this.isConnected;
  }
  
  /**
   * Verifica se o dispositivo está em processo de conexão
   * @returns {boolean} Estado do processo de conexão
   */
  isDeviceConnecting() {
    return this.isConnecting;
  }
  
  /**
   * Envia dados para o dispositivo
   * @param {string} data - Dados a serem enviados
   * @returns {Promise} Promessa que resolve quando os dados são enviados
   */
  async sendData(data) {
    if (!this.isConnected || !this.characteristic) {
      this.log('Não é possível enviar dados: dispositivo não conectado', 'erro');
      throw new Error('Dispositivo não conectado');
    }
    
    try {
      const encoder = new TextEncoder();
      const dataBuffer = encoder.encode(data);
      await this.characteristic.writeValue(dataBuffer);
      this.log(`Dados enviados: ${data}`, 'sucesso');
      return true;
    } catch (error) {
      this.log(`Erro ao enviar dados: ${error.message}`, 'erro');
      throw error;
    }
  }
}

