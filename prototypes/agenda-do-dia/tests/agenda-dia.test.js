/**
 * Testes unitários e de renderização DOM da tela "Agenda do dia — Central de Operação do Píer".
 * Compatível com JavaScriptCore (jsc) e Node.js, sem dependências externas.
 */
(function () {
  'use strict';

  var log = typeof console !== 'undefined' && console.log ? console.log.bind(console) : print;

  var MOCK_AGENDA_DATA;
  var AgendaDia;

  if (typeof require === 'function') {
    MOCK_AGENDA_DATA = require('../data/mock-departures.js');
    AgendaDia = require('../app.js');
  } else if (typeof load === 'function') {
    load('prototypes/agenda-do-dia/data/mock-departures.js');
    load('prototypes/agenda-do-dia/app.js');
    MOCK_AGENDA_DATA = globalThis.MOCK_AGENDA_DATA;
    AgendaDia = globalThis.AgendaDia;
  } else {
    throw new Error('Ambiente JS sem require() nem load().');
  }

  var passed = 0;

  function assert(condition, message) {
    if (!condition) {
      throw new Error('Falha na asserção: ' + message);
    }
  }

  function assertEqual(actual, expected, message) {
    if (actual !== expected) {
      throw new Error(message + ' (esperado: ' + expected + ', obtido: ' + actual + ')');
    }
  }

  function test(name, fn) {
    fn();
    passed += 1;
    log('OK - ' + name);
  }

  function createFakeElement(tagName, id) {
    var attrs = {};
    var listeners = {};
    var classes = [];

    return {
      tagName: tagName.toUpperCase(),
      id: id || '',
      className: '',
      textContent: '',
      value: '',
      hidden: false,
      style: {},
      children: [],
      get firstChild() {
        return this.children.length > 0 ? this.children[0] : null;
      },
      appendChild: function (child) {
        this.children.push(child);
        return child;
      },
      removeChild: function (child) {
        var idx = this.children.indexOf(child);
        if (idx >= 0) {
          this.children.splice(idx, 1);
        }
        return child;
      },
      setAttribute: function (k, v) {
        attrs[k] = String(v);
      },
      getAttribute: function (k) {
        return attrs[k];
      },
      addEventListener: function (type, handler) {
        listeners[type] = listeners[type] || [];
        listeners[type].push(handler);
      },
      dispatch: function (type, eventObj) {
        var list = listeners[type] || [];
        for (var i = 0; i < list.length; i += 1) {
          list[i](eventObj || { target: this, currentTarget: this });
        }
      },
      classList: {
        toggle: function (cls, force) {
          var idx = classes.indexOf(cls);
          if (force === true && idx === -1) {
            classes.push(cls);
          } else if (force === false && idx !== -1) {
            classes.splice(idx, 1);
          }
        },
        contains: function (cls) {
          return classes.indexOf(cls) !== -1;
        }
      }
    };
  }

  function createFakeDocument() {
    var byId = {
      'environment-badge': createFakeElement('span', 'environment-badge'),
      'readonly-badge': createFakeElement('span', 'readonly-badge'),
      'agenda-date-label': createFakeElement('p', 'agenda-date-label'),
      'pier-clock-label': createFakeElement('strong', 'pier-clock-label'),
      'pier-condition-label': createFakeElement('strong', 'pier-condition-label'),
      'visible-count-pill': createFakeElement('span', 'visible-count-pill'),
      'kpi-total': createFakeElement('strong', 'kpi-total'),
      'kpi-total-hint': createFakeElement('span', 'kpi-total-hint'),
      'kpi-embarcacoes': createFakeElement('strong', 'kpi-embarcacoes'),
      'kpi-veiculos': createFakeElement('strong', 'kpi-veiculos'),
      'kpi-passageiros': createFakeElement('strong', 'kpi-passageiros'),
      'kpi-passageiros-hint': createFakeElement('span', 'kpi-passageiros-hint'),
      'spotlight-card': createFakeElement('article', 'spotlight-card'),
      'spotlight-kicker': createFakeElement('span', 'spotlight-kicker'),
      'spotlight-id': createFakeElement('span', 'spotlight-id'),
      'spotlight-time': createFakeElement('strong', 'spotlight-time'),
      'spotlight-window': createFakeElement('span', 'spotlight-window'),
      'spotlight-heading': createFakeElement('h2', 'spotlight-heading'),
      'spotlight-client': createFakeElement('p', 'spotlight-client'),
      'spotlight-resource': createFakeElement('span', 'spotlight-resource'),
      'spotlight-location': createFakeElement('span', 'spotlight-location'),
      'spotlight-note': createFakeElement('p', 'spotlight-note'),
      'search-input': createFakeElement('input', 'search-input'),
      'status-filter': createFakeElement('select', 'status-filter'),
      'reset-filters-btn': createFakeElement('button', 'reset-filters-btn'),
      'empty-reset-btn': createFakeElement('button', 'empty-reset-btn'),
      'status-counts-summary': createFakeElement('div', 'status-counts-summary'),
      'table-wrapper': createFakeElement('div', 'table-wrapper'),
      'departures-tbody': createFakeElement('tbody', 'departures-tbody'),
      'empty-state': createFakeElement('div', 'empty-state'),
      'inspector-body': createFakeElement('div', 'inspector-body'),
      'pier-locations-list': createFakeElement('ul', 'pier-locations-list'),
      'shift-morning-meta': createFakeElement('span', 'shift-morning-meta'),
      'shift-afternoon-meta': createFakeElement('span', 'shift-afternoon-meta'),
      'shift-morning-bar': createFakeElement('div', 'shift-morning-bar'),
      'shift-afternoon-bar': createFakeElement('div', 'shift-afternoon-bar')
    };

    var btnTodos = createFakeElement('button');
    btnTodos.setAttribute('data-resource-filter', 'todos');
    var btnEmb = createFakeElement('button');
    btnEmb.setAttribute('data-resource-filter', 'embarcacao');
    var btnVei = createFakeElement('button');
    btnVei.setAttribute('data-resource-filter', 'veiculo');
    var resourceButtons = [btnTodos, btnEmb, btnVei];

    var btnShiftTodos = createFakeElement('button');
    btnShiftTodos.setAttribute('data-shift-filter', 'todos');
    var btnShiftManha = createFakeElement('button');
    btnShiftManha.setAttribute('data-shift-filter', 'manha');
    var btnShiftTarde = createFakeElement('button');
    btnShiftTarde.setAttribute('data-shift-filter', 'tarde');
    var shiftButtons = [btnShiftTodos, btnShiftManha, btnShiftTarde];

    return {
      elements: byId,
      resourceButtons: resourceButtons,
      shiftButtons: shiftButtons,
      getElementById: function (id) {
        return byId[id] || null;
      },
      querySelectorAll: function (selector) {
        if (selector === '[data-resource-filter]') {
          return resourceButtons;
        }
        if (selector === '[data-shift-filter]') {
          return shiftButtons;
        }
        return [];
      },
      createElement: function (tagName) {
        return createFakeElement(tagName);
      }
    };
  }

  test('dados fictícios estão marcados como mock/somente leitura e possuem campos obrigatórios', function () {
    var validation = AgendaDia.validateAgendaData(MOCK_AGENDA_DATA);
    assert(validation.valid === true, 'Validação dos dados mock deve passar');
    assert(MOCK_AGENDA_DATA.isMockData === true, 'Flag isMockData deve ser true');
    assert(MOCK_AGENDA_DATA.isReadOnly === true, 'Flag isReadOnly deve ser true');
    assert(MOCK_AGENDA_DATA.departures.length >= 5, 'Deve listar múltiplas saídas do dia');

    var hasEmbarcacao = false;
    var hasVeiculo = false;
    for (var i = 0; i < MOCK_AGENDA_DATA.departures.length; i += 1) {
      var dep = MOCK_AGENDA_DATA.departures[i];
      assert(/^\d{2}:\d{2}$/.test(dep.horario), 'Horário inválido em ' + dep.id);
      assert(dep.cliente.length > 0, 'Cliente fictício obrigatório em ' + dep.id);
      assert(dep.recursoNome.length > 0, 'Nome da embarcação/veículo obrigatório em ' + dep.id);
      if (dep.recursoTipo === 'embarcacao') {
        hasEmbarcacao = true;
      }
      if (dep.recursoTipo === 'veiculo') {
        hasVeiculo = true;
      }
    }
    assert(hasEmbarcacao, 'Deve conter ao menos uma embarcação fictícia');
    assert(hasVeiculo, 'Deve conter ao menos um veículo fictício');
  });

  test('sortDeparturesByTime ordena saídas em ordem cronológica', function () {
    var unsorted = [
      { id: 'B', horario: '14:30' },
      { id: 'A', horario: '08:00' },
      { id: 'C', horario: '09:15' }
    ];
    var sorted = AgendaDia.sortDeparturesByTime(unsorted);
    assertEqual(sorted[0].horario, '08:00', 'Primeiro horário deve ser 08:00');
    assertEqual(sorted[1].horario, '09:15', 'Segundo horário deve ser 09:15');
    assertEqual(sorted[2].horario, '14:30', 'Terceiro horário deve ser 14:30');
  });

  test('filterDepartures filtra por tipo de recurso, turno, status e texto sem acento', function () {
    var embarcacoes = AgendaDia.filterDepartures(MOCK_AGENDA_DATA.departures, {
      resourceType: 'embarcacao'
    });
    assert(embarcacoes.length > 0, 'Filtro por embarcação deve retornar resultados');
    for (var i = 0; i < embarcacoes.length; i += 1) {
      assertEqual(embarcacoes[i].recursoTipo, 'embarcacao', 'Todos itens devem ser embarcação');
    }

    var veiculos = AgendaDia.filterDepartures(MOCK_AGENDA_DATA.departures, {
      resourceType: 'veiculo'
    });
    assert(veiculos.length > 0, 'Filtro por veículo deve retornar resultados');
    for (var j = 0; j < veiculos.length; j += 1) {
      assertEqual(veiculos[j].recursoTipo, 'veiculo', 'Todos itens devem ser veículo');
    }

    var morning = AgendaDia.filterDepartures(MOCK_AGENDA_DATA.departures, {
      shift: 'manha'
    });
    assertEqual(morning.length, 4, 'Turno da manhã deve conter 4 saídas');

    var afternoon = AgendaDia.filterDepartures(MOCK_AGENDA_DATA.departures, {
      shift: 'tarde'
    });
    assertEqual(afternoon.length, 3, 'Turno da tarde deve conter 3 saídas');

    var byAccentFreeQuery = AgendaDia.filterDepartures(MOCK_AGENDA_DATA.departures, {
      query: 'catamara'
    });
    assertEqual(byAccentFreeQuery.length, 1, 'Busca sem acento por Catamarã deve encontrar 1 saída');
    assertEqual(byAccentFreeQuery[0].id, 'SAI-003', 'Deve retornar a saída SAI-003');

    var byStatus = AgendaDia.filterDepartures(MOCK_AGENDA_DATA.departures, {
      status: 'pendente'
    });
    assertEqual(byStatus.length, 2, 'Deve retornar 2 saídas pendentes');
  });

  test('computeSummary, groupByLocation, computeShiftBreakdown e selectPriorityDeparture calculam métricas do píer', function () {
    var summary = AgendaDia.computeSummary(MOCK_AGENDA_DATA.departures);
    assertEqual(summary.total, 7, 'Total de saídas fictícias deve ser 7');
    assertEqual(summary.embarcacoes, 4, 'Total de embarcações deve ser 4');
    assertEqual(summary.veiculos, 3, 'Total de veículos deve ser 3');
    assertEqual(summary.passageiros, 74, 'Total de passageiros fictícios deve ser 74');

    var priority = AgendaDia.selectPriorityDeparture(MOCK_AGENDA_DATA.departures);
    assertEqual(priority.id, 'SAI-002', 'Saída prioritária deve ser a que está em embarque (SAI-002)');

    var locations = AgendaDia.groupByLocation(MOCK_AGENDA_DATA.departures);
    assertEqual(locations[0].location, 'Píer Central - Deck 2', 'Deck com mais saídas deve vir primeiro');
    assertEqual(locations[0].departuresCount, 2, 'Píer Central - Deck 2 deve agregar 2 saídas');
    assertEqual(locations[0].passengers, 22, 'Píer Central - Deck 2 deve somar 22 passageiros');

    var shifts = AgendaDia.computeShiftBreakdown(MOCK_AGENDA_DATA.departures);
    assertEqual(shifts.manha.total, 4, 'Manhã deve ter 4 saídas');
    assertEqual(shifts.manha.passageiros, 44, 'Manhã deve ter 44 passageiros');
    assertEqual(shifts.tarde.total, 3, 'Tarde deve ter 3 saídas');
    assertEqual(shifts.tarde.passageiros, 30, 'Tarde deve ter 30 passageiros');
  });

  test('initAgendaApp renderiza central do píer, reage a filtros, turno, seleção somente leitura e reset', function () {
    var doc = createFakeDocument();
    var app = AgendaDia.initAgendaApp(doc, MOCK_AGENDA_DATA);

    assertEqual(doc.elements['departures-tbody'].children.length, 7, 'Deve renderizar 7 linhas inicialmente');
    assertEqual(doc.elements['kpi-total'].textContent, '7', 'KPI total deve iniciar em 7');
    assertEqual(doc.elements['kpi-passageiros'].textContent, '74', 'KPI passageiros no filtro deve iniciar em 74');
    assertEqual(
      doc.elements['kpi-passageiros-hint'].textContent,
      'de 74 fictícios no dia',
      'Subtítulo de passageiros deve indicar o total fictício do dia'
    );
    assertEqual(doc.elements['spotlight-time'].textContent, '08:30', 'Spotlight deve destacar a saída em embarque 08:30');
    assertEqual(app.getState().selectedId, 'SAI-002', 'Saída selecionada inicial deve ser SAI-002');
    assert(doc.elements['pier-locations-list'].children.length >= 5, 'Lista de decks/pontos deve ser populada');
    assertEqual(doc.elements['shift-morning-meta'].textContent, '4 saídas • 44 pax', 'Resumo turno manhã incorreto');
    assertEqual(doc.elements['shift-afternoon-meta'].textContent, '3 saídas • 30 pax', 'Resumo turno tarde incorreto');
    assertEqual(doc.elements['empty-state'].hidden, true, 'Estado vazio deve estar oculto');

    // Seleciona manualmente outra saída para consulta somente leitura
    app.selectDeparture('SAI-005');
    assertEqual(app.getState().selectedId, 'SAI-005', 'Seleção deve atualizar para SAI-005');
    assert(doc.elements['inspector-body'].children.length > 0, 'Ficha da saída deve ser renderizada');

    // Filtra apenas turno da tarde
    doc.shiftButtons[2].dispatch('click');
    assertEqual(doc.elements['departures-tbody'].children.length, 3, 'Turno tarde deve exibir 3 linhas');
    assertEqual(doc.elements['kpi-passageiros'].textContent, '30', 'Passageiros da tarde devem ser 30');
    assertEqual(doc.elements['reset-filters-btn'].hidden, false, 'Botão limpar filtros deve aparecer');

    // Volta turno para todos e filtra apenas veículos
    doc.shiftButtons[0].dispatch('click');
    doc.resourceButtons[2].dispatch('click');
    assertEqual(doc.elements['departures-tbody'].children.length, 3, 'Filtro Veículos deve exibir 3 linhas');
    assertEqual(doc.elements['kpi-veiculos'].textContent, '3', 'KPI veículos deve ser 3');
    assertEqual(doc.elements['kpi-passageiros'].textContent, '40', 'KPI passageiros no filtro de veículos deve ser 40');
    assertEqual(
      doc.elements['kpi-passageiros-hint'].textContent,
      'de 74 fictícios no dia',
      'Subtítulo de passageiros deve manter o total do dia durante filtro'
    );

    // Busca sem resultado -> estado vazio
    doc.elements['search-input'].value = 'termo-inexistente-xyz';
    doc.elements['search-input'].dispatch('input');
    assertEqual(doc.elements['departures-tbody'].children.length, 0, 'Busca sem match deve exibir 0 linhas');
    assertEqual(doc.elements['kpi-passageiros'].textContent, '0', 'KPI passageiros sem resultados deve ser 0');
    assertEqual(doc.elements['empty-state'].hidden, false, 'Estado vazio deve ficar visível');
    assertEqual(doc.elements['table-wrapper'].hidden, true, 'Tabela deve ficar oculta no estado vazio');

    // Reset restaura todas as saídas
    app.resetFilters();
    assertEqual(doc.elements['departures-tbody'].children.length, 7, 'Reset deve restaurar 7 linhas');
    assertEqual(doc.elements['kpi-passageiros'].textContent, '74', 'Reset deve restaurar 74 passageiros no filtro');
    assertEqual(doc.elements['empty-state'].hidden, true, 'Estado vazio deve voltar a ficar oculto');
    assertEqual(app.getState().selectedId, 'SAI-002', 'Reset deve restaurar seleção prioritária SAI-002');
  });

  test('linhas renderizadas preservam papéis ARIA de tabela e rótulos mobile aria-hidden', function () {
    var doc = createFakeDocument();
    AgendaDia.initAgendaApp(doc, MOCK_AGENDA_DATA);

    var rows = doc.elements['departures-tbody'].children;
    assert(rows.length > 0, 'Deve haver ao menos uma linha renderizada');

    var firstRow = rows[0];
    assertEqual(firstRow.tagName, 'TR', 'Linha deve ser elemento TR');
    assertEqual(firstRow.getAttribute('role'), 'row', 'Linha deve declarar role="row"');
    assertEqual(firstRow.children.length, 5, 'Linha deve conter 5 células');

    var rowHeader = firstRow.children[0];
    assertEqual(rowHeader.tagName, 'TH', 'Primeira célula deve ser TH');
    assertEqual(rowHeader.getAttribute('scope'), 'row', 'Primeira célula deve declarar scope="row"');
    assertEqual(rowHeader.getAttribute('role'), 'rowheader', 'Primeira célula deve declarar role="rowheader"');

    var expectedLabels = [
      'Horário',
      'Cliente (fictício)',
      'Embarcação / Veículo (fictício)',
      'Passeio & Ponto de encontro',
      'Status'
    ];

    for (var i = 0; i < firstRow.children.length; i += 1) {
      var cell = firstRow.children[i];
      if (i > 0) {
        assertEqual(cell.tagName, 'TD', 'Célula ' + i + ' deve ser TD');
        assertEqual(cell.getAttribute('role'), 'cell', 'Célula ' + i + ' deve declarar role="cell"');
      }
      var mobileLabel = cell.children[0];
      assert(mobileLabel, 'Célula ' + i + ' deve conter rótulo mobile');
      assertEqual(mobileLabel.className, 'cell-mobile-label', 'Rótulo mobile deve usar classe cell-mobile-label');
      assertEqual(mobileLabel.getAttribute('aria-hidden'), 'true', 'Rótulo mobile deve ter aria-hidden="true"');
      assertEqual(mobileLabel.textContent, expectedLabels[i], 'Texto do rótulo mobile incorreto na coluna ' + i);
    }
  });

  log('Resumo JS: ' + passed + ' testes passaram.');
})();
