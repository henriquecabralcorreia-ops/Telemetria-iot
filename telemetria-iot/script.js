class Sensor {
    constructor(nome, tipo, valor) {
        this.nome = nome;
        this.tipo = tipo; 
        this.valor = parseFloat(valor);
    }

    get status() {
        switch (this.tipo) {
            case 'TEMPERATURA':
                return this.valor > 50 ? 'CRÍTICO' : 'NORMAL';
            case 'PRESSAO':
                return this.valor > 100 ? 'CRÍTICO' : 'NORMAL';
            case 'UMIDADE':
                return (this.valor < 30 || this.valor > 80) ? 'CRÍTICO' : 'NORMAL';
            default:
                return 'NORMAL';
        }
    }
}

let barramentoSensores = [];
let chartMediasInstance = null;

document.addEventListener("DOMContentLoaded", () => {
    inicializarGrafico();
    recuperarDadosLocalStorage();
});

function adicionarSensor() {
    const inputNome = document.getElementById("nome");
    const inputTipo = document.getElementById("tipo");
    const inputValor = document.getElementById("valor");

    const nomeHigienizado = inputNome.value.trim().toUpperCase();
    const tipoDefinido = inputTipo.value;
    const valorLido = inputValor.value;

    if (!nomeHigienizado || !valorLido) return;

    const novoSensor = new Sensor(nomeHigienizado, tipoDefinido, valorLido);

    barramentoSensores.push(novoSensor);

    sincronizarLocalStorage();

    atualizarPainelOperacional();

    inputNome.value = "";
    inputValor.value = "";
    inputNome.focus();
}

function sincronizarLocalStorage() {
    localStorage.setItem("scada_sensores", JSON.stringify(barramentoSensores));
}

function recuperarDadosLocalStorage() {
    const dadosLocais = localStorage.getItem("scada_sensores");
    if (dadosLocais) {
        const objetosBrutos = JSON.parse(dadosLocais);
        barramentoSensores = objetosBrutos.map(obj => new Sensor(obj.nome, obj.tipo, obj.valor));
    } else {
        barramentoSensores = [
            new Sensor("TERMOPAR TIPO K - FORNO 01", "TEMPERATURA", 450),    
            new Sensor("TRANSMISSOR DE PRESSÃO - TUBULAÇÃO A2", "PRESSAO", 120), 
            new Sensor("HIGRÔMETRO DIGITAL - ALMOXARIFADO", "UMIDADE", 25),      
            new Sensor("SENSOR TÉRMICO DE MANCAL - ESTAÇÃO 3", "TEMPERATURA", 38), 
            new Sensor("MANÔMETRO DE LINHA - SUPRIMENTO", "PRESSAO", 45)      
        ];
        sincronizarLocalStorage();
    }
    atualizarPainelOperacional();
}

function atualizarPainelOperacional() {
    const containerGrid = document.getElementById("grid-sensores");
    containerGrid.innerHTML = "";

    barramentoSensores.forEach((sensor, index) => {
        const isCritico = sensor.status === 'CRÍTICO';
        const card = document.createElement("div");
        
        card.className = `card-sensor ${isCritico ? 'card-critico' : ''}`;
        
        let sulfixo = sensor.tipo === 'TEMPERATURA' ? '°C' : (sensor.tipo === 'PRESSAO' ? ' Bar' : '%');

        card.innerHTML = `
            <div class="card-header-sensor">
                <span class="badge-tipo">${sensor.tipo}</span>
                <span class="${isCritico ? 'status-critico' : 'status-normal'}">●</span>
            </div>
            <h4>${sensor.nome}</h4>
            <div class="valor-display ${isCritico ? 'status-critico' : ''}">
                ${sensor.valor.toFixed(1)}${sulfixo}
            </div>
            <span class="status-badge ${isCritico ? 'status-critico-bg' : 'status-normal-bg'}">
                ${sensor.status}
            </span>
        `;
        containerGrid.appendChild(card);
    });

    processarMetricasGraficas();
}

function calcularMediaPorCategoria(categoria) {
    const ativosFiltrados = barramentoSensores.filter(s => s.tipo === categoria);
    
    if (ativosFiltrados.length === 0) return 0;

    const somaTotal = ativosFiltrados.reduce((acumulador, sensor) => acumulador + sensor.valor, 0);
    
    return parseFloat((somaTotal / ativosFiltrados.length).toFixed(2));
}

function processarMetricasGraficas() {
    const mediaTemp = calcularMediaPorCategoria('TEMPERATURA');
    const mediaPres = calcularMediaPorCategoria('PRESSAO');
    const mediaUmid = calcularMediaPorCategoria('UMIDADE');

    if (chartMediasInstance) {
        chartMediasInstance.data.datasets[0].data = [mediaTemp, mediaPres, mediaUmid];
        chartMediasInstance.update();
    }
}

function inicializarGrafico() {
    const ctx = document.getElementById('chartMedias').getContext('2d');
    chartMediasInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Média Temperatura (°C)', 'Média Pressão (Bar)', 'Média Umidade (%)'],
            datasets: [{
                label: 'Média de Leitura Atual',
                data: [0, 0, 0],
                backgroundColor: [
                    'rgba(0, 123, 255, 0.6)',
                    'rgba(230, 126, 34, 0.6)',
                    'rgba(46, 204, 113, 0.6)'
                ],
                borderColor: [
                    '#007bff',
                    '#e67e22',
                    '#2ecc71'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: '#2f3647' },
                    ticks: { color: '#8b95a5' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#8b95a5' }
                }
            },
            plugins: {
                legend: { display: false }
            }
        }
    });
}