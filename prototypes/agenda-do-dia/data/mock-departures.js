/**
 * Dados 100% fictícios e isolados para o protótipo da tela "Agenda do dia"
 * (Central de Operação do Píer — modo somente leitura).
 * Não utiliza banco de dados real, APIs externas ou dados reais de clientes.
 */
(function (root) {
  'use strict';

  var MOCK_AGENDA_DATA = Object.freeze({
    isMockData: true,
    isReadOnly: true,
    environmentLabel: 'Protótipo isolado • Dados fictícios',
    readOnlyLabel: 'Somente leitura',
    pierName: 'Píer Central & Base Terrestre (Fictício)',
    operationalClock: '08:25',
    pierConditionLabel: 'Maré calma • Operação simulada em curso',
    referenceDate: '2026-12-16',
    referenceDateLabel: 'Quarta-feira, 16 de dezembro de 2026',
    departures: Object.freeze([
      Object.freeze({
        id: 'SAI-001',
        horario: '08:00',
        turno: 'manha',
        embarqueJanela: '07:45 – 08:00',
        cliente: 'Grupo Aurora Fictício (Família Silva-Exemplo)',
        passageiros: 6,
        capacidadeFicticia: 8,
        recursoTipo: 'embarcacao',
        recursoTipoLabel: 'Embarcação',
        recursoNome: 'Lancha Brisa Azul (Fictícia)',
        recursoCodigo: 'EMB-101',
        passeio: 'Passeio Ilhas do Norte',
        pontoEncontro: 'Píer Central - Deck 2',
        status: 'confirmada',
        observacao: 'Embarque antecipado 15 min antes da saída.'
      }),
      Object.freeze({
        id: 'SAI-002',
        horario: '08:30',
        turno: 'manha',
        embarqueJanela: '08:15 – 08:30',
        cliente: 'Agência Horizonte Demo Ltda.',
        passageiros: 12,
        capacidadeFicticia: 15,
        recursoTipo: 'veiculo',
        recursoTipoLabel: 'Veículo',
        recursoNome: 'Van Mirante 04 (Fictícia)',
        recursoCodigo: 'VEI-204',
        passeio: 'City Tour Histórico & Mirantes',
        pontoEncontro: 'Recepção Hotel Exemplo Praia',
        status: 'em_embarque',
        observacao: 'Checklist de embarque em andamento.'
      }),
      Object.freeze({
        id: 'SAI-003',
        horario: '09:15',
        turno: 'manha',
        embarqueJanela: '09:00 – 09:15',
        cliente: 'Casal Mendes Fictício',
        passageiros: 2,
        capacidadeFicticia: 12,
        recursoTipo: 'embarcacao',
        recursoTipoLabel: 'Embarcação',
        recursoNome: 'Catamarã Vento Sul (Fictício)',
        recursoCodigo: 'EMB-105',
        passeio: 'Travessia Enseada Clara',
        pontoEncontro: 'Marina Sul - Vaga B4',
        status: 'confirmada',
        observacao: 'Solicitou kit snorkel de demonstração.'
      }),
      Object.freeze({
        id: 'SAI-004',
        horario: '10:00',
        turno: 'manha',
        embarqueJanela: '09:40 – 10:00',
        cliente: 'Excursão Colégio Modelo Fictício',
        passageiros: 24,
        capacidadeFicticia: 28,
        recursoTipo: 'veiculo',
        recursoTipoLabel: 'Veículo',
        recursoNome: 'Micro-ônibus Serra Verde (Fictício)',
        recursoCodigo: 'VEI-308',
        passeio: 'Rota das Cachoeiras',
        pontoEncontro: 'Terminal Turístico - Plataforma 1',
        status: 'pendente',
        observacao: 'Aguardando confirmação final da lista de passageiros.'
      }),
      Object.freeze({
        id: 'SAI-005',
        horario: '13:30',
        turno: 'tarde',
        embarqueJanela: '13:10 – 13:30',
        cliente: 'Turma Litoral Imaginário',
        passageiros: 10,
        capacidadeFicticia: 18,
        recursoTipo: 'embarcacao',
        recursoTipoLabel: 'Embarcação',
        recursoNome: 'Escuna Maré Mansa (Fictícia)',
        recursoCodigo: 'EMB-112',
        passeio: 'Roteiro Grutas & Praias',
        pontoEncontro: 'Píer Central - Deck 1',
        status: 'confirmada',
        observacao: 'Parada prevista de 40 min na praia principal.'
      }),
      Object.freeze({
        id: 'SAI-006',
        horario: '15:00',
        turno: 'tarde',
        embarqueJanela: '14:45 – 15:00',
        cliente: 'Visitante Teste — Mariana Fictícia',
        passageiros: 4,
        capacidadeFicticia: 6,
        recursoTipo: 'veiculo',
        recursoTipoLabel: 'Veículo',
        recursoNome: 'SUV Trilha Dourada 4x4 (Fictício)',
        recursoCodigo: 'VEI-402',
        passeio: 'Expedição Dunas do Pôr do Sol',
        pontoEncontro: 'Praça da Orla - Ponto 3',
        status: 'confirmada',
        observacao: 'Retorno estimado às 18:15.'
      }),
      Object.freeze({
        id: 'SAI-007',
        horario: '16:45',
        turno: 'tarde',
        embarqueJanela: '16:25 – 16:45',
        cliente: 'Evento Corporativo Sol Nascente Demo',
        passageiros: 16,
        capacidadeFicticia: 20,
        recursoTipo: 'embarcacao',
        recursoTipoLabel: 'Embarcação',
        recursoNome: 'Lancha Brisa Azul (Fictícia)',
        recursoCodigo: 'EMB-101',
        passeio: 'Navegação Pôr do Sol na Baía',
        pontoEncontro: 'Píer Central - Deck 2',
        status: 'pendente',
        observacao: 'Verificar condições de vento 1h antes.'
      })
    ])
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MOCK_AGENDA_DATA;
  }
  if (root) {
    root.MOCK_AGENDA_DATA = MOCK_AGENDA_DATA;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
