/**
 * Bio-Guard - Sistema de Monitoramento de Qualidade da Água
 * JavaScript Principal
 * Versão: 3.0
 */

// ===== CONFIGURAÇÕES GLOBAIS =====
const CONFIG = {
  // UUIDs do BLE (devem ser os mesmos do firmware ESP32)
  BLE: {
    SERVICE_UUID: "4fafc201-1fb5-459e-8fcc-c5c9c331914b",
    CHARACTERISTIC_UUID: "beb5483e-36e1-4688-b7f5-ea07361b26a8",
    DEVICE_NAME: "Bio-Guard"
  },
  
  // Limites de contaminação
  LIMITES: {
    BAIXO_MAX: 235,
    MEDIO_MIN: 236,
    MEDIO_MAX: 330,
    ALTO_MIN: 331,
    ALTO_MAX: 5000
  },
  
  // Cores para os níveis de contaminação
  CORES: {
    BAIXO: "#4CAF50",
    MEDIO: "#FF9800",
    ALTO: "#F44336"
  }
};

// ===== FUNÇÕES DE UTILIDADE =====

/**
 * Verifica se o navegador suporta Web Bluetooth
 * @returns {boolean} True se suporta, false caso contrário
 */
function verificarSuporteBLE() {
  return !!navigator.bluetooth;
}

/**
 * Verifica se o navegador está em um ambiente seguro (HTTPS ou localhost)
 * @returns {boolean} True se está em ambiente seguro, false caso contrário
 */
function verificarAmbienteSeguro() {
  return location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
}

/**
 * Verifica se o sistema operacional é Windows 11
 * @returns {boolean} True se for Windows 11, false caso contrário
 */
function detectarWindows11() {
  const userAgent = navigator.userAgent;
  return userAgent.indexOf("Windows NT 10.0") !== -1 && 
         userAgent.indexOf("Windows NT 10.0; Win64") !== -1;
}

/**
 * Formata um timestamp para exibição
 * @returns {string} Timestamp formatado (HH:MM:SS)
 */
function obterTimestamp() {
  const agora = new Date();
  return agora.toLocaleTimeString();
}

/**
 * Adiciona uma mensagem ao console de log
 * @param {HTMLElement} consoleElement - Elemento HTML do console
 * @param {string} mensagem - Mensagem a ser adicionada
 * @param {string} tipo - Tipo da mensagem (info, erro, sucesso)
 */
function adicionarLog(consoleElement, mensagem, tipo = 'info') {
  if (!consoleElement) return;
  
  const timestamp = obterTimestamp();
  const classeCSS = `log-${tipo}`;
  
  const logItem = document.createElement('div');
  logItem.className = `log-item ${classeCSS}`;
  logItem.innerHTML = `<span class="log-time">[${timestamp}]</span> ${mensagem}`;
  
  consoleElement.appendChild(logItem);
  consoleElement.scrollTop = consoleElement.scrollHeight;
  
  // Limita o número de mensagens no console (mantém as últimas 100)
  while (consoleElement.children.length > 100) {
    consoleElement.removeChild(consoleElement.firstChild);
  }
}

/**
 * Exibe uma notificação na interface
 * @param {string} mensagem - Mensagem da notificação
 * @param {string} tipo - Tipo da notificação (success, warning, error, info)
 * @param {number} duracao - Duração em milissegundos
 */
function exibirNotificacao(mensagem, tipo = 'info', duracao = 5000) {
  // Cria o elemento de notificação se não existir
  let notificacaoContainer = document.getElementById('notificacao-container');
  
  if (!notificacaoContainer) {
    notificacaoContainer = document.createElement('div');
    notificacaoContainer.id = 'notificacao-container';
    notificacaoContainer.className = 'notificacao-container';
    document.body.appendChild(notificacaoContainer);
  }
  
  // Cria a notificação
  const notificacao = document.createElement('div');
  notificacao.className = `notificacao notificacao-${tipo}`;
  notificacao.innerHTML = `
    <div class="notificacao-conteudo">
      <span class="notificacao-icone">${obterIconeNotificacao(tipo)}</span>
      <span class="notificacao-mensagem">${mensagem}</span>
    </div>
    <button class="notificacao-fechar">&times;</button>
  `;
  
  // Adiciona a notificação ao container
  notificacaoContainer.appendChild(notificacao);
  
  // Adiciona evento para fechar a notificação
  const botaoFechar = notificacao.querySelector('.notificacao-fechar');
  botaoFechar.addEventListener('click', () => {
    notificacao.classList.add('notificacao-fechando');
    setTimeout(() => {
      notificacaoContainer.removeChild(notificacao);
    }, 300);
  });
  
  // Remove a notificação após a duração especificada
  setTimeout(() => {
    if (notificacao.parentNode === notificacaoContainer) {
      notificacao.classList.add('notificacao-fechando');
      setTimeout(() => {
        if (notificacao.parentNode === notificacaoContainer) {
          notificacaoContainer.removeChild(notificacao);
        }
      }, 300);
    }
  }, duracao);
}

/**
 * Obtém o ícone para a notificação
 * @param {string} tipo - Tipo da notificação
 * @returns {string} HTML do ícone
 */
function obterIconeNotificacao(tipo) {
  switch (tipo) {
    case 'success':
      return '✓';
    case 'warning':
      return '⚠';
    case 'error':
      return '✕';
    case 'info':
    default:
      return 'ℹ';
  }
}

/**
 * Inicializa o menu mobile
 */
function inicializarMenuMobile() {
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  
  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      navLinks.classList.toggle('active');
    });
  }
}

/**
 * Inicializa as animações de entrada
 */
function inicializarAnimacoes() {
  const elementosAnimados = document.querySelectorAll('.fade-in, .slide-in-up');
  
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.visibility = 'visible';
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    
    elementosAnimados.forEach(el => {
      el.style.visibility = 'hidden';
      observer.observe(el);
    });
  } else {
    // Fallback para navegadores que não suportam IntersectionObserver
    elementosAnimados.forEach(el => {
      el.style.visibility = 'visible';
    });
  }
}

/**
 * Inicializa a página
 */
function inicializarPagina() {
  inicializarMenuMobile();
  inicializarAnimacoes();
  
  // Verifica ambiente seguro
  if (!verificarAmbienteSeguro()) {
    console.warn('O Web Bluetooth API requer HTTPS ou localhost para funcionar corretamente.');
  }
  
  // Verifica suporte ao BLE
  if (!verificarSuporteBLE()) {
    console.error('Este navegador não suporta Web Bluetooth API. Use Chrome ou Edge.');
  }
}

// Inicializa a página quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', inicializarPagina);

