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

  function createFakeDocument() {
    var docRef = {
      activeElement: null,
      listeners: {}
    };

    function collectButtons(root, predicate, out) {
      if (!root || !root.children) {
        return;
      }
      for (var i = 0; i < root.children.length; i += 1) {
        var child = root.children[i];
        if (predicate(child)) {
          out.push(child);
        }
        collectButtons(child, predicate, out);
      }
    }

    function createFakeElement(tagName, id) {
      var attrs = {};
      var listeners = {};
      var classes = [];
      var isHidden = false;

      function containsNode(rootNode, target) {
        if (!rootNode || !target) {
          return false;
        }
        if (rootNode === target) {
          return true;
        }
        for (var i = 0; i < rootNode.children.length; i += 1) {
          if (containsNode(rootNode.children[i], target)) {
            return true;
          }
        }
        return false;
      }

      var el = {
        tagName: tagName.toUpperCase(),
        id: id || '',
        className: '',
        textContent: '',
        value: '',
        inert: false,
        parentNode: null,
        style: {},
        children: [],
        get hidden() {
          return isHidden;
        },
        set hidden(val) {
          isHidden = Boolean(val);
          if (isHidden && docRef.activeElement && containsNode(this, docRef.activeElement)) {
            docRef.activeElement = null;
          }
        },
        get firstChild() {
          return this.children.length > 0 ? this.children[0] : null;
        },
        appendChild: function (child) {
          child.parentNode = this;
          this.children.push(child);
          return child;
        },
        removeChild: function (child) {
          var idx = this.children.indexOf(child);
          if (idx >= 0) {
            this.children.splice(idx, 1);
            child.parentNode = null;
          }
          if (docRef.activeElement && containsNode(child, docRef.activeElement)) {
            docRef.activeElement = null;
          }
          return child;
        },
        contains: function (node) {
          return containsNode(this, node);
        },
        setAttribute: function (k, v) {
          attrs[k] = String(v);
        },
        getAttribute: function (k) {
          return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null;
        },
        hasAttribute: function (k) {
          return Object.prototype.hasOwnProperty.call(attrs, k);
        },
        removeAttribute: function (k) {
          delete attrs[k];
        },
        focus: function () {
          docRef.activeElement = this;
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
        querySelectorAll: function (selector) {
          var found = [];
          if (selector === 'button[data-departure-id]') {
            collectButtons(
              this,
              function (n) {
                return n.tagName === 'BUTTON' && Boolean(n.getAttribute('data-departure-id'));
              },
              found
            );
          } else if (selector === '[data-nav-item]') {
            collectButtons(
              this,
              function (n) {
                return Boolean(n.getAttribute('data-nav-item'));
              },
              found
            );
          } else if (selector === '[data-open-departure]') {
            collectButtons(
              this,
              function (n) {
                return Boolean(n.getAttribute('data-open-departure'));
              },
              found
            );
          } else if (selector.indexOf('button:not([disabled])') !== -1) {
            collectButtons(
              this,
              function (n) {
                return n.tagName === 'BUTTON' && !n.hidden;
              },
              found
            );
          }
          return found;
        },
        querySelector: function (selector) {
          var match = /^button\[data-departure-id="([^"]+)"\]$/.exec(selector);
          if (match) {
            var targetId = match[1];
            var found = [];
            collectButtons(
              this,
              function (n) {
                return n.tagName === 'BUTTON' && n.getAttribute('data-departure-id') === targetId;
              },
              found
            );
            return found[0] || null;
          }
          return null;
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

      return el;
    }

    var byId = {
      'page-title': createFakeElement('h1', 'page-title'),
      'workspace-search-wrap': createFakeElement('div', 'workspace-search-wrap'),
      'environment-badge': createFakeElement('span', 'environment-badge'),
      'readonly-badge': createFakeElement('span', 'readonly-badge'),
      'agenda-date-label': createFakeElement('p', 'agenda-date-label'),
      'pier-clock-label': createFakeElement('span', 'pier-clock-label'),
      'pier-condition-label': createFakeElement('span', 'pier-condition-label'),
      'timeline-clock-note': createFakeElement('span', 'timeline-clock-note'),
      'visible-count-pill': createFakeElement('span', 'visible-count-pill'),
      'summary-departures': createFakeElement('strong', 'summary-departures'),
      'summary-shifts': createFakeElement('span', 'summary-shifts'),
      'summary-fleet': createFakeElement('strong', 'summary-fleet'),
      'summary-occupancy': createFakeElement('strong', 'summary-occupancy'),
      'summary-seats': createFakeElement('span', 'summary-seats'),
      'summary-pending-box': createFakeElement('div', 'summary-pending-box'),
      'summary-pending': createFakeElement('strong', 'summary-pending'),
      'summary-pending-sub': createFakeElement('span', 'summary-pending-sub'),
      'next-departure-card': createFakeElement('article', 'next-departure-card'),
      'next-departure-kicker': createFakeElement('span', 'next-departure-kicker'),
      'next-departure-eta': createFakeElement('span', 'next-departure-eta'),
      'next-departure-time': createFakeElement('strong', 'next-departure-time'),
      'next-departure-heading': createFakeElement('h2', 'next-departure-heading'),
      'next-departure-meta': createFakeElement('p', 'next-departure-meta'),
      'next-departure-focus-btn': createFakeElement('button', 'next-departure-focus-btn'),
      'exceptions-list': createFakeElement('ul', 'exceptions-list'),
      'quick-pending-filter-btn': createFakeElement('button', 'quick-pending-filter-btn'),
      'search-input': createFakeElement('input', 'search-input'),
      'reset-filters-btn': createFakeElement('button', 'reset-filters-btn'),
      'empty-reset-btn': createFakeElement('button', 'empty-reset-btn'),
      'timeline-container': createFakeElement('div', 'timeline-container'),
      'empty-state': createFakeElement('div', 'empty-state'),
      'detail-panel': createFakeElement('aside', 'detail-panel'),
      'detail-backdrop': createFakeElement('div', 'detail-backdrop'),
      'detail-close-btn': createFakeElement('button', 'detail-close-btn'),
      'inspector-body': createFakeElement('div', 'inspector-body'),
      'sidebar-nav': createFakeElement('nav', 'sidebar-nav'),
      'nav-scope-notice': createFakeElement('p', 'nav-scope-notice'),
      'reservas-content': createFakeElement('div', 'reservas-content'),
      'clientes-content': createFakeElement('div', 'clientes-content'),
      'embarcacoes-content': createFakeElement('div', 'embarcacoes-content'),
      'financeiro-content': createFakeElement('div', 'financeiro-content'),
      'configuracoes-content': createFakeElement('div', 'configuracoes-content'),
      'mobile-nav-toggle': createFakeElement('button', 'mobile-nav-toggle'),
      'mobile-nav-drawer': createFakeElement('nav', 'mobile-nav-drawer')
    };

    function makeChipButtons(attr, values) {
      var arr = [];
      for (var i = 0; i < values.length; i += 1) {
        var b = createFakeElement('button');
        b.setAttribute(attr, values[i]);
        arr.push(b);
      }
      return arr;
    }

    var moduleKeys = ['agenda', 'reservas', 'clientes', 'embarcacoes', 'financeiro', 'configuracoes'];
    var shiftButtons = makeChipButtons('data-shift-filter', ['todos', 'manha', 'tarde', 'noite']);
    var resourceButtons = makeChipButtons('data-resource-filter', ['todos', 'embarcacao', 'veiculo']);
    var statusButtons = makeChipButtons('data-status-filter', ['todos', 'em_embarque', 'confirmada', 'pendente', 'em_rota']);
    var desktopNavButtons = makeChipButtons('data-nav-item', moduleKeys);
    var mobileNavButtons = makeChipButtons('data-nav-item', moduleKeys);
    var navButtons = desktopNavButtons.concat(mobileNavButtons);
    var goModuleButtons = [];
    for (var gm = 1; gm < moduleKeys.length; gm += 1) {
      var backBtn = createFakeElement('button');
      backBtn.setAttribute('data-go-module', 'agenda');
      goModuleButtons.push(backBtn);
    }

    for (var dn = 0; dn < desktopNavButtons.length; dn += 1) {
      byId['sidebar-nav'].appendChild(desktopNavButtons[dn]);
    }
    for (var mn = 0; mn < mobileNavButtons.length; mn += 1) {
      byId['mobile-nav-drawer'].appendChild(mobileNavButtons[mn]);
    }
    byId['mobile-nav-drawer'].hidden = true;

    var moduleViews = [];
    for (var mv = 0; mv < moduleKeys.length; mv += 1) {
      var viewEl = createFakeElement(mv === 0 ? 'div' : 'section', 'module-' + moduleKeys[mv]);
      viewEl.setAttribute('data-module-view', moduleKeys[mv]);
      viewEl.hidden = mv !== 0;
      byId['module-' + moduleKeys[mv]] = viewEl;
      moduleViews.push(viewEl);
    }

    var bodyEl = createFakeElement('body', 'body');
    var appShell = createFakeElement('div', 'app-shell');
    var sidebarEl = createFakeElement('aside', 'app-sidebar');
    var workspaceEl = createFakeElement('div', 'app-workspace');
    var mainEl = createFakeElement('main', 'main-content');
    var filtersSection = createFakeElement('section', 'filters-bar');
    var opsSplit = createFakeElement('div', 'ops-split');
    var timelineBoard = createFakeElement('section', 'timeline-board');

    byId['empty-state'].appendChild(byId['empty-reset-btn']);
    timelineBoard.appendChild(byId['timeline-container']);
    timelineBoard.appendChild(byId['empty-state']);
    byId['detail-panel'].appendChild(byId['detail-close-btn']);
    byId['detail-panel'].appendChild(byId['inspector-body']);
    opsSplit.appendChild(timelineBoard);
    opsSplit.appendChild(byId['detail-backdrop']);
    opsSplit.appendChild(byId['detail-panel']);
    byId['module-agenda'].appendChild(filtersSection);
    byId['module-agenda'].appendChild(opsSplit);
    for (var m = 0; m < moduleViews.length; m += 1) {
      mainEl.appendChild(moduleViews[m]);
    }
    workspaceEl.appendChild(byId['mobile-nav-drawer']);
    workspaceEl.appendChild(mainEl);
    sidebarEl.appendChild(byId['sidebar-nav']);
    appShell.appendChild(sidebarEl);
    appShell.appendChild(workspaceEl);
    bodyEl.appendChild(appShell);

    byId['filters-bar'] = filtersSection;
    byId['timeline-board'] = timelineBoard;
    byId['app-sidebar'] = sidebarEl;

    docRef.body = bodyEl;
    docRef.elements = byId;
    docRef.shiftButtons = shiftButtons;
    docRef.resourceButtons = resourceButtons;
    docRef.statusButtons = statusButtons;
    docRef.desktopNavButtons = desktopNavButtons;
    docRef.mobileNavButtons = mobileNavButtons;
    docRef.navButtons = navButtons;
    docRef.goModuleButtons = goModuleButtons;
    docRef.moduleViews = moduleViews;
    docRef.getElementById = function (id) {
      return byId[id] || null;
    };
    docRef.querySelectorAll = function (selector) {
      if (selector === '[data-shift-filter]') return shiftButtons;
      if (selector === '[data-resource-filter]') return resourceButtons;
      if (selector === '[data-status-filter]') return statusButtons;
      if (selector === '[data-nav-item]') return navButtons;
      if (selector === '[data-module-view]') return moduleViews;
      if (selector === '[data-go-module]') return goModuleButtons;
      if (selector === 'button[data-departure-id]') {
        return byId['timeline-container'].querySelectorAll('button[data-departure-id]');
      }
      return [];
    };
    docRef.querySelector = function (selector) {
      return byId['timeline-container'].querySelector(selector);
    };
    docRef.createElement = function (tagName) {
      return createFakeElement(tagName);
    };
    docRef.addEventListener = function (type, handler) {
      docRef.listeners[type] = docRef.listeners[type] || [];
      docRef.listeners[type].push(handler);
    };
    docRef.dispatch = function (type, eventObj) {
      var list = docRef.listeners[type] || [];
      for (var i = 0; i < list.length; i += 1) {
        list[i](eventObj || {});
      }
    };

    return docRef;
  }

  test('dados fictícios cobrem Manhã, Tarde e Noite com campos operacionais completos', function () {
    var validation = AgendaDia.validateAgendaData(MOCK_AGENDA_DATA);
    assert(validation.valid === true, 'Validação dos dados mock deve passar');
    assert(MOCK_AGENDA_DATA.isMockData === true, 'Flag isMockData deve ser true');
    assert(MOCK_AGENDA_DATA.isReadOnly === true, 'Flag isReadOnly deve ser true');
    assertEqual(MOCK_AGENDA_DATA.departures.length, 9, 'Deve listar 9 saídas fictícias no dia');

    var groups = AgendaDia.groupByPeriod(MOCK_AGENDA_DATA.departures);
    assertEqual(groups[0].key, 'manha', 'Primeiro grupo deve ser Manhã');
    assertEqual(groups[0].items.length, 4, 'Manhã deve ter 4 saídas');
    assertEqual(groups[1].key, 'tarde', 'Segundo grupo deve ser Tarde');
    assertEqual(groups[1].items.length, 3, 'Tarde deve ter 3 saídas');
    assertEqual(groups[2].key, 'noite', 'Terceiro grupo deve ser Noite');
    assertEqual(groups[2].items.length, 2, 'Noite deve ter 2 saídas');

    for (var i = 0; i < MOCK_AGENDA_DATA.departures.length; i += 1) {
      var dep = MOCK_AGENDA_DATA.departures[i];
      assert(/^\d{2}:\d{2}$/.test(dep.horario), 'Horário inválido em ' + dep.id);
      assert(dep.responsavel && dep.responsavel.length > 0, 'Responsável obrigatório em ' + dep.id);
      assert(dep.capacidade >= dep.passageiros, 'Capacidade deve ser >= passageiros em ' + dep.id);
    }
  });

  test('selectNextDeparture nunca retorna saída já passada em relação ao horário simulado', function () {
    var nextAt0910 = AgendaDia.selectNextDeparture(MOCK_AGENDA_DATA.departures, '09:10');
    assert(nextAt0910 !== null, 'Deve encontrar próxima saída após 09:10');
    assertEqual(nextAt0910.id, 'SAI-002', 'Próxima saída às 09:10 deve ser SAI-002 (09:20)');

    // Mesmo quando a saída passada tem status confirmada, jamais deve ser escolhida como próxima saída
    var synthetic = [
      { id: 'PAST-1', horario: '08:00', status: 'confirmada' },
      { id: 'FUTURE-1', horario: '10:00', status: 'pendente' }
    ];
    var nextSkipPast = AgendaDia.selectNextDeparture(synthetic, '09:10');
    assertEqual(nextSkipPast.id, 'FUTURE-1', 'Deve ignorar saída das 08:00 já passada');

    // Quando todas as saídas filtradas já passaram do horário simulado, retorna null
    var onlyPast = [{ id: 'PAST-ONLY', horario: '08:00', status: 'confirmada' }];
    var nextNone = AgendaDia.selectNextDeparture(onlyPast, '09:10');
    assertEqual(nextNone, null, 'Não pode retornar saída passada quando não há futuras');

    // Após o último horário do dia, retorna null
    var afterAll = AgendaDia.selectNextDeparture(MOCK_AGENDA_DATA.departures, '22:00');
    assertEqual(afterAll, null, 'Às 22:00 não há mais próxima saída');

    // Ordem cronológica prevalece sobre status em_embarque em horário posterior
    var chronoCase = [
      { id: 'EARLY-CONF', horario: '09:30', status: 'confirmada' },
      { id: 'LATE-BOARD', horario: '11:00', status: 'em_embarque' }
    ];
    var nextChrono = AgendaDia.selectNextDeparture(chronoCase, '09:10');
    assertEqual(nextChrono.id, 'EARLY-CONF', 'Confirmada às 09:30 deve vencer em_embarque às 11:00');

    // Desempate no mesmo horário prioriza status em_embarque
    var tieCase = [
      { id: 'TIE-A', horario: '09:30', status: 'confirmada' },
      { id: 'TIE-B', horario: '09:30', status: 'em_embarque' }
    ];
    var nextTie = AgendaDia.selectNextDeparture(tieCase, '09:10');
    assertEqual(nextTie.id, 'TIE-B', 'No mesmo horário (09:30), em_embarque deve vencer no desempate');
  });

  test('filterDepartures filtra por turno (incluindo Noite), recurso, status e busca sem acento', function () {
    var night = AgendaDia.filterDepartures(MOCK_AGENDA_DATA.departures, { shift: 'noite' });
    assertEqual(night.length, 2, 'Turno da noite deve conter 2 saídas');

    var byOwner = AgendaDia.filterDepartures(MOCK_AGENDA_DATA.departures, { query: 'renata lemos' });
    assertEqual(byOwner.length, 2, 'Busca por responsável Renata Lemos deve encontrar 2 saídas');

    var byAccentFree = AgendaDia.filterDepartures(MOCK_AGENDA_DATA.departures, { query: 'catamara' });
    assertEqual(byAccentFree.length, 1, 'Busca sem acento por Catamarã deve encontrar 1 saída');
    assertEqual(byAccentFree[0].id, 'SAI-002', 'Deve encontrar SAI-002');

    var pending = AgendaDia.filterDepartures(MOCK_AGENDA_DATA.departures, { status: 'pendente' });
    assertEqual(pending.length, 3, 'Deve retornar 3 saídas pendentes');
  });

  test('computeSummary e computeOccupancy calculam resumo compacto operacional e vagas com frota única', function () {
    var summary = AgendaDia.computeSummary(MOCK_AGENDA_DATA.departures);
    var fleet = AgendaDia.buildFleetSummary(MOCK_AGENDA_DATA.departures);
    var fleetBoats = 0;
    var fleetVehicles = 0;
    for (var f = 0; f < fleet.length; f += 1) {
      if (fleet[f].tipo === 'embarcacao') {
        fleetBoats += 1;
      } else if (fleet[f].tipo === 'veiculo') {
        fleetVehicles += 1;
      }
    }

    assertEqual(summary.total, 9, 'Total de saídas deve ser 9');
    assertEqual(summary.embarcacoes, 3, 'Embarcações únicas devem ser 3');
    assertEqual(summary.veiculos, 3, 'Veículos únicos devem ser 3');
    assertEqual(summary.embarcacoes, fleetBoats, 'Contagem de embarcações da Agenda deve coincidir com Embarcações');
    assertEqual(summary.veiculos, fleetVehicles, 'Contagem de veículos da Agenda deve coincidir com Embarcações');
    assertEqual(summary.passageiros, 101, 'Total de passageiros deve ser 101');
    assertEqual(summary.capacidade, 128, 'Capacidade total deve ser 128');
    assertEqual(summary.vagas, 27, 'Vagas livres devem ser 27');
    assertEqual(summary.pendentes, 3, 'Pendências devem ser 3');

    var fullItem = MOCK_AGENDA_DATA.departures[6]; // SAI-007: 8/8
    var occFull = AgendaDia.computeOccupancy(fullItem);
    assertEqual(occFull.lotado, true, 'SAI-007 (8/8) deve marcar lotado=true');
    assertEqual(occFull.vagas, 0, 'SAI-007 deve ter 0 vagas');
  });

  test('linha do tempo respeita ordem de leitura 1..8, marcador de horário simulado e preserva foco de teclado', function () {
    var doc = createFakeDocument();
    var app = AgendaDia.initAgendaApp(doc, MOCK_AGENDA_DATA);

    // Verifica resumo compacto (incluindo frota única coerente com o módulo Embarcações)
    assertEqual(doc.elements['summary-departures'].textContent, '9 / 9', 'Resumo de saídas incorreto');
    assertEqual(doc.elements['summary-shifts'].textContent, '4 manhã · 3 tarde · 2 noite', 'Resumo de turnos incorreto');
    assertEqual(doc.elements['summary-fleet'].textContent, '3 emb. · 3 veíc.', 'Resumo de frota deve contar recursos únicos');
    assertEqual(doc.elements['summary-occupancy'].textContent, '101/128 pax', 'Resumo de ocupação incorreto');
    assertEqual(doc.elements['summary-pending'].textContent, '3', 'Resumo de pendências incorreto');

    // Verifica 3 grupos (Manhã, Tarde, Noite)
    var groups = doc.elements['timeline-container'].children;
    assertEqual(groups.length, 3, 'Linha do tempo deve ter 3 grupos: Manhã, Tarde e Noite');
    assertEqual(groups[0].getAttribute('data-period-group'), 'manha', 'Grupo 1 deve ser Manhã');
    assertEqual(groups[1].getAttribute('data-period-group'), 'tarde', 'Grupo 2 deve ser Tarde');
    assertEqual(groups[2].getAttribute('data-period-group'), 'noite', 'Grupo 3 deve ser Noite');

    // Verifica marcador do horário simulado (09:10) posicionado entre 08:00 (idx 0) e 09:20 (idx 2) na Manhã
    var morningList = groups[0].children[1]; // <ol class="timeline-list">
    assertEqual(morningList.children.length, 5, 'Manhã deve conter 4 saídas + 1 marcador de hora atual');
    assertEqual(
      morningList.children[1].getAttribute('data-now-marker'),
      'true',
      'Marcador 09:10 deve ficar entre 08:00 e 09:20'
    );

    // Verifica ordem estrita de leitura 1..8 no card pendente (SAI-003)
    var pendingBtn = doc.querySelector('button[data-departure-id="SAI-003"]');
    assert(pendingBtn !== null, 'Botão de SAI-003 deve existir');
    var expectedClasses = [
      'dep-time',
      'dep-status',
      'dep-heading',
      'dep-resource',
      'dep-owner',
      'dep-occupancy',
      'dep-location',
      'dep-alert dep-alert--pending'
    ];
    assertEqual(pendingBtn.children.length, expectedClasses.length, 'Card pendente deve ter os 8 blocos na ordem');
    for (var c = 0; c < expectedClasses.length; c += 1) {
      assertEqual(pendingBtn.children[c].className, expectedClasses[c], 'Ordem de leitura incorreta no índice ' + c);
    }

    // Verifica preservação de foco de teclado ao selecionar uma saída (achado do Claude)
    var targetBtn = doc.querySelector('button[data-departure-id="SAI-005"]');
    assert(targetBtn !== null, 'Botão de SAI-005 deve existir');
    targetBtn.focus();
    assertEqual(doc.activeElement, targetBtn, 'Foco inicial deve estar em SAI-005');

    targetBtn.dispatch('click');
    assertEqual(app.getState().selectedId, 'SAI-005', 'Estado deve atualizar para SAI-005');
    assertEqual(
      doc.activeElement,
      targetBtn,
      'Foco de teclado NÃO pode se perder ao selecionar uma saída (deve permanecer na mesma instância do botão)'
    );
    assertEqual(targetBtn.getAttribute('aria-pressed'), 'true', 'Botão selecionado deve ter aria-pressed="true"');

    // Mesmo após um render() completo, foco de teclado deve ser restaurado para o botão da mesma saída
    app.render();
    assert(doc.activeElement !== null, 'Foco deve ser restaurado após render completo');
    assertEqual(
      doc.activeElement.getAttribute('data-departure-id'),
      'SAI-005',
      'Foco restaurado deve apontar para SAI-005'
    );

    // Filtrar apenas "em_rota" (somente 08:00, já passada em relação a 09:10):
    // Próxima saída NÃO pode mostrar 08:00!
    doc.statusButtons[4].dispatch('click');
    assertEqual(doc.elements['next-departure-time'].textContent, '--:--', 'Próxima saída não pode exibir 08:00 passada');
    assert(
      doc.elements['next-departure-heading'].textContent.indexOf('Nenhuma próxima saída') !== -1,
      'Deve informar ausência de próxima saída futura'
    );

    // Reset restaura visão completa e próxima saída SAI-002 (09:20)
    app.resetFilters();
    assertEqual(doc.elements['next-departure-time'].textContent, '09:20', 'Reset deve restaurar próxima saída 09:20');
    assertEqual(app.getState().selectedId, 'SAI-002', 'Reset deve restaurar seleção inicial SAI-002');
  });

  test('limpar filtros pelos dois botões preserva foco em alvo estável (#search-input)', function () {
    var doc = createFakeDocument();
    AgendaDia.initAgendaApp(doc, MOCK_AGENDA_DATA);

    // Caso 1: botão "Limpar filtros" (reset-filters-btn) na barra de filtros
    doc.shiftButtons[2].dispatch('click'); // turno "tarde"
    assertEqual(doc.elements['reset-filters-btn'].hidden, false, 'Botão Limpar filtros deve aparecer com filtro ativo');
    doc.elements['reset-filters-btn'].focus();
    assertEqual(doc.activeElement, doc.elements['reset-filters-btn'], 'Foco deve iniciar em reset-filters-btn');
    doc.elements['reset-filters-btn'].dispatch('click');
    assertEqual(doc.elements['reset-filters-btn'].hidden, true, 'Botão Limpar filtros deve ficar oculto após reset');
    assertEqual(
      doc.activeElement,
      doc.elements['search-input'],
      'Após clicar em Limpar filtros, foco deve ir para #search-input (sem cair no body)'
    );

    // Caso 2: botão "Mostrar todas as saídas" (empty-reset-btn) no estado vazio
    doc.elements['search-input'].value = 'termo-inexistente-xyz';
    doc.elements['search-input'].dispatch('input', { target: doc.elements['search-input'] });
    assertEqual(doc.elements['empty-state'].hidden, false, 'Estado vazio deve estar visível');
    doc.elements['empty-reset-btn'].focus();
    assertEqual(doc.activeElement, doc.elements['empty-reset-btn'], 'Foco deve iniciar em empty-reset-btn');
    doc.elements['empty-reset-btn'].dispatch('click');
    assertEqual(doc.elements['empty-state'].hidden, true, 'Estado vazio deve ocultar após reset');
    assertEqual(
      doc.activeElement,
      doc.elements['search-input'],
      'Após clicar em Mostrar todas as saídas, foco deve ir para #search-input (sem cair no body)'
    );
  });

  test('gaveta de detalhes no mobile usa dialog modal, aplica inert ao fundo, contém Tab e devolve foco ao gatilho', function () {
    var prevWidth = globalThis.innerWidth;
    globalThis.innerWidth = 390;
    try {
      var doc = createFakeDocument();
      AgendaDia.initAgendaApp(doc, MOCK_AGENDA_DATA);

      var cardBtn = doc.querySelector('button[data-departure-id="SAI-005"]');
      assert(cardBtn !== null, 'Botão da saída SAI-005 deve existir');

      // Simula Safari: clique em botão não move activeElement antes do handler
      doc.activeElement = null;
      cardBtn.dispatch('click');

      var panel = doc.elements['detail-panel'];
      assertEqual(panel.classList.contains('is-mobile-open'), true, 'Gaveta mobile deve abrir ao clicar no card');
      assertEqual(panel.getAttribute('role'), 'dialog', 'Gaveta aberta deve ter role="dialog"');
      assertEqual(panel.getAttribute('aria-modal'), 'true', 'Gaveta aberta deve ter aria-modal="true"');
      assertEqual(doc.elements['timeline-board'].inert, true, 'Fundo (timeline-board) deve ficar inert');
      assertEqual(doc.elements['filters-bar'].inert, true, 'Fundo (filters-bar) deve ficar inert');
      assertEqual(doc.elements['app-sidebar'].inert, true, 'Fundo (app-sidebar) deve ficar inert');
      assertEqual(
        doc.activeElement,
        doc.elements['detail-close-btn'],
        'Foco deve ir para o botão Fechar ao abrir a gaveta'
      );

      // Pressionar Tab dentro da gaveta não pode escapar para o fundo
      var tabPrevented = false;
      doc.dispatch('keydown', {
        key: 'Tab',
        shiftKey: false,
        preventDefault: function () {
          tabPrevented = true;
        }
      });
      assertEqual(tabPrevented, true, 'Tab na gaveta deve prevenir saída de foco');
      assertEqual(
        doc.activeElement,
        doc.elements['detail-close-btn'],
        'Foco deve permanecer contido na gaveta ao pressionar Tab'
      );

      // Fechar via Escape remove atributos de diálogo, remove inert e devolve foco ao card gatilho
      doc.dispatch('keydown', { key: 'Escape' });
      assertEqual(panel.classList.contains('is-mobile-open'), false, 'Escape deve fechar a gaveta');
      assertEqual(panel.getAttribute('role'), null, 'role="dialog" deve ser removido ao fechar');
      assertEqual(panel.getAttribute('aria-modal'), null, 'aria-modal deve ser removido ao fechar');
      assertEqual(doc.elements['timeline-board'].inert, false, 'inert deve ser removido do timeline-board ao fechar');
      assertEqual(doc.elements['filters-bar'].inert, false, 'inert deve ser removido do filters-bar ao fechar');
      assertEqual(doc.elements['app-sidebar'].inert, false, 'inert deve ser removido do app-sidebar ao fechar');
      assertEqual(
        doc.activeElement,
        cardBtn,
        'Foco deve voltar ao card gatilho mesmo quando activeElement era null no clique (Safari)'
      );
    } finally {
      if (prevWidth === undefined) {
        delete globalThis.innerWidth;
      } else {
        globalThis.innerWidth = prevWidth;
      }
    }
  });

  test('6 menus clicáveis alternam módulo ativo, aria-current, teclado (setas/Home/End) e abertura na Agenda', function () {
    var doc = createFakeDocument();
    var app = AgendaDia.initAgendaApp(doc, MOCK_AGENDA_DATA);

    assertEqual(app.getState().activeModule, 'agenda', 'Módulo inicial deve ser agenda');
    assertEqual(doc.desktopNavButtons[0].getAttribute('aria-current'), 'page', 'Agenda deve iniciar com aria-current="page"');
    assertEqual(doc.elements['module-agenda'].hidden, false, 'Visão Agenda deve iniciar visível');
    assertEqual(doc.elements['module-reservas'].hidden, true, 'Visão Reservas deve iniciar oculta');

    // Clicar em cada um dos 6 menus desktop atualiza estado ativo, aria-current e visão exibida
    var expectedTitles = {
      agenda: 'Agenda do dia',
      reservas: 'Reservas',
      clientes: 'Clientes',
      embarcacoes: 'Embarcações',
      financeiro: 'Financeiro',
      configuracoes: 'Configurações'
    };

    for (var i = 0; i < doc.desktopNavButtons.length; i += 1) {
      var btn = doc.desktopNavButtons[i];
      var key = btn.getAttribute('data-nav-item');
      btn.focus();
      btn.dispatch('click');

      assertEqual(app.getState().activeModule, key, 'Módulo ativo deve atualizar para ' + key);
      assertEqual(btn.classList.contains('is-active'), true, 'Menu ' + key + ' deve ficar com classe is-active');
      assertEqual(btn.getAttribute('aria-current'), 'page', 'Menu ' + key + ' deve receber aria-current="page"');
      assertEqual(doc.mobileNavButtons[i].classList.contains('is-active'), true, 'Menu mobile ' + key + ' deve sincronizar is-active');
      assertEqual(doc.mobileNavButtons[i].getAttribute('aria-current'), 'page', 'Menu mobile ' + key + ' deve sincronizar aria-current');
      assertEqual(doc.elements['module-' + key].hidden, false, 'Visão ' + key + ' deve ficar visível');
      assertEqual(doc.elements['page-title'].textContent, expectedTitles[key], 'Título deve refletir módulo ' + key);
      assertEqual(doc.activeElement, btn, 'Foco de teclado deve permanecer no botão de menu desktop ao clicar');
    }

    // Navegação por teclado no menu desktop (ArrowDown, ArrowUp, Home, End)
    doc.desktopNavButtons[0].focus();
    doc.elements['sidebar-nav'].dispatch('keydown', { key: 'ArrowDown', target: doc.desktopNavButtons[0], preventDefault: function () {} });
    assertEqual(doc.activeElement, doc.desktopNavButtons[1], 'ArrowDown deve mover foco para Reservas');

    doc.elements['sidebar-nav'].dispatch('keydown', { key: 'End', target: doc.desktopNavButtons[1], preventDefault: function () {} });
    assertEqual(doc.activeElement, doc.desktopNavButtons[5], 'End deve mover foco para Configurações');

    doc.elements['sidebar-nav'].dispatch('keydown', { key: 'Home', target: doc.desktopNavButtons[5], preventDefault: function () {} });
    assertEqual(doc.activeElement, doc.desktopNavButtons[0], 'Home deve voltar foco para Agenda');

    doc.elements['sidebar-nav'].dispatch('keydown', { key: 'ArrowUp', target: doc.desktopNavButtons[0], preventDefault: function () {} });
    assertEqual(doc.activeElement, doc.desktopNavButtons[5], 'ArrowUp no primeiro item deve circular para o último');

    // Menu mobile fecha ao selecionar e devolve foco ao toggle
    doc.elements['mobile-nav-toggle'].dispatch('click');
    assertEqual(doc.elements['mobile-nav-drawer'].hidden, false, 'Menu mobile deve abrir');
    doc.mobileNavButtons[1].dispatch('click'); // Reservas
    assertEqual(app.getState().activeModule, 'reservas', 'Clique mobile deve ativar Reservas');
    assertEqual(doc.elements['mobile-nav-drawer'].hidden, true, 'Menu mobile deve fechar após escolha');
    assertEqual(doc.activeElement, doc.elements['mobile-nav-toggle'], 'Foco deve retornar ao botão Menus ao fechar drawer mobile');

    // Botão "Abrir na Agenda" dentro de Reservas retorna para Agenda e seleciona a saída
    var openBtns = doc.elements['reservas-content'].querySelectorAll('[data-open-departure]');
    assert(openBtns.length === 9, 'Reservas deve renderizar 9 botões de abertura na Agenda');
    openBtns[4].dispatch('click'); // SAI-005
    assertEqual(app.getState().activeModule, 'agenda', 'Abrir na Agenda deve retornar para módulo agenda');
    assertEqual(app.getState().selectedId, 'SAI-005', 'Abrir na Agenda deve selecionar SAI-005');

    // Sumários puros de frota e financeiro demonstrativo + coerência visual
    var fleet = AgendaDia.buildFleetSummary(MOCK_AGENDA_DATA.departures);
    assertEqual(fleet.length, 6, 'Frota deve agregar 6 embarcações/veículos únicos');
    assertEqual(doc.elements['summary-fleet'].textContent, '3 emb. · 3 veíc.', 'Agenda deve exibir 3 emb. · 3 veíc.');
    var fleetStrip = doc.elements['embarcacoes-content'].children[0];
    assertEqual(fleetStrip.children[0].textContent, '6 recursos em operação', 'Embarcações deve exibir 6 recursos');
    assertEqual(fleetStrip.children[1].textContent, '3 embarcações · 3 veículos', 'Embarcações deve exibir 3 embarcações · 3 veículos');

    var finance = AgendaDia.buildFinanceSummary(MOCK_AGENDA_DATA.departures);
    assertEqual(finance.tarifaEmbarcacao, 180, 'Tarifa demonstrativa de embarcação deve ser 180');
    assertEqual(finance.tarifaVeiculo, 120, 'Tarifa demonstrativa de veículo deve ser 120');
    assertEqual(finance.items.length, 9, 'Resumo financeiro simulado deve listar 9 itens');
    assertEqual(finance.totalPrevisto, finance.confirmadoTotal + finance.pendenteTotal, 'Totais financeiros simulados devem fechar');
    assertEqual(finance.items[0].status, 'em_rota', 'Financeiro deve preservar status real em_rota da saída das 08:00');
    assertEqual(finance.items[1].status, 'em_embarque', 'Financeiro deve preservar status real em_embarque da saída das 09:20');
    var financeList = doc.elements['financeiro-content'].children[2];
    assertEqual(
      financeList.children[0].children[0].children[1].children[1].textContent,
      'Em rota',
      'Card financeiro das 08:00 deve exibir selo Em rota coerente com a Agenda'
    );
    assertEqual(
      financeList.children[1].children[0].children[1].children[1].textContent,
      'Em embarque',
      'Card financeiro das 09:20 deve exibir selo Em embarque coerente com a Agenda'
    );
    var financeBanner = doc.elements['financeiro-content'].children[0];
    assert(
      financeBanner.textContent.indexOf('R$ 180,00') !== -1 && financeBanner.textContent.indexOf('R$ 120,00') !== -1,
      'Aviso do Financeiro deve exibir explicitamente as tarifas demonstrativas (R$ 180,00 e R$ 120,00)'
    );
    assert(
      financeBanner.textContent.toLowerCase().indexOf('fictíci') === -1 &&
        financeBanner.textContent.toLowerCase().indexOf('gateway') === -1,
      'Aviso do Financeiro não deve repetir fictício/gateway já informados no subtítulo e topo'
    );
  });

  test('menu mobile suporta setas, Escape e fecha automaticamente ao redimensionar para >= 1024px', function () {
    var prevWidth = globalThis.innerWidth;
    var prevAddEventListener = globalThis.addEventListener;
    var windowListeners = {};
    globalThis.innerWidth = 390;
    globalThis.addEventListener = function (type, handler) {
      windowListeners[type] = windowListeners[type] || [];
      windowListeners[type].push(handler);
    };
    try {
      var doc = createFakeDocument();
      AgendaDia.initAgendaApp(doc, MOCK_AGENDA_DATA);

      // Abrir menu mobile e navegar por setas horizontais + Home/End
      doc.elements['mobile-nav-toggle'].dispatch('click');
      assertEqual(doc.elements['mobile-nav-drawer'].hidden, false, 'Menu mobile deve abrir');
      assertEqual(doc.elements['mobile-nav-toggle'].getAttribute('aria-expanded'), 'true', 'aria-expanded deve ser true');

      doc.mobileNavButtons[0].focus();
      doc.elements['mobile-nav-drawer'].dispatch('keydown', { key: 'ArrowRight', target: doc.mobileNavButtons[0], preventDefault: function () {} });
      assertEqual(doc.activeElement, doc.mobileNavButtons[1], 'ArrowRight no menu mobile deve ir para Reservas');

      doc.elements['mobile-nav-drawer'].dispatch('keydown', { key: 'End', target: doc.mobileNavButtons[1], preventDefault: function () {} });
      assertEqual(doc.activeElement, doc.mobileNavButtons[5], 'End no menu mobile deve ir para Configurações');

      doc.elements['mobile-nav-drawer'].dispatch('keydown', { key: 'Home', target: doc.mobileNavButtons[5], preventDefault: function () {} });
      assertEqual(doc.activeElement, doc.mobileNavButtons[0], 'Home no menu mobile deve voltar para Agenda');

      doc.elements['mobile-nav-drawer'].dispatch('keydown', { key: 'ArrowLeft', target: doc.mobileNavButtons[0], preventDefault: function () {} });
      assertEqual(doc.activeElement, doc.mobileNavButtons[5], 'ArrowLeft no primeiro item mobile deve circular para o último');

      // Escape fecha o menu mobile, ajusta aria-expanded e devolve foco ao toggle
      doc.dispatch('keydown', { key: 'Escape' });
      assertEqual(doc.elements['mobile-nav-drawer'].hidden, true, 'Escape deve fechar o menu mobile');
      assertEqual(doc.elements['mobile-nav-toggle'].getAttribute('aria-expanded'), 'false', 'Escape deve ajustar aria-expanded="false"');
      assertEqual(doc.activeElement, doc.elements['mobile-nav-toggle'], 'Escape deve devolver foco ao botão Menus');

      // Ativar Reservas, reabrir menu mobile, focar chip mobile e simular resize para desktop (1024px)
      doc.desktopNavButtons[1].dispatch('click'); // Reservas ativo
      doc.elements['mobile-nav-toggle'].dispatch('click');
      assertEqual(doc.elements['mobile-nav-drawer'].hidden, false, 'Menu mobile deve reabrir');
      assertEqual(doc.elements['mobile-nav-toggle'].getAttribute('aria-expanded'), 'true', 'aria-expanded deve voltar a true');
      doc.mobileNavButtons[2].focus(); // foco em um chip dentro do menu mobile
      assertEqual(doc.activeElement, doc.mobileNavButtons[2], 'Foco deve estar no chip do menu mobile antes do resize');

      globalThis.innerWidth = 1024;
      var resizeHandlers = windowListeners.resize || [];
      assert(resizeHandlers.length > 0, 'Handler de resize deve estar registrado');
      for (var r = 0; r < resizeHandlers.length; r += 1) {
        resizeHandlers[r]();
      }
      assertEqual(doc.elements['mobile-nav-drawer'].hidden, true, 'Resize para >= 1024px deve fechar o menu mobile');
      assertEqual(doc.elements['mobile-nav-toggle'].getAttribute('aria-expanded'), 'false', 'Resize para >= 1024px deve ajustar aria-expanded="false"');
      assertEqual(
        doc.activeElement,
        doc.desktopNavButtons[1],
        'Resize com foco em chip do menu mobile deve mover foco para o item ativo da sidebar (Reservas)'
      );

      // Sentido inverso: foco na sidebar e resize para mobile (< 1024px) deve mover foco ao botão Menus
      doc.desktopNavButtons[1].focus();
      globalThis.innerWidth = 390;
      for (var r2 = 0; r2 < resizeHandlers.length; r2 += 1) {
        resizeHandlers[r2]();
      }
      assertEqual(
        doc.activeElement,
        doc.elements['mobile-nav-toggle'],
        'Resize para < 1024px com foco na sidebar deve mover foco para o botão Menus'
      );

      // Foco no próprio botão Menus (drawer fechado) e resize para desktop (>= 1024px)
      doc.elements['mobile-nav-toggle'].focus();
      assertEqual(doc.activeElement, doc.elements['mobile-nav-toggle'], 'Foco deve estar no botão Menus antes do resize');
      globalThis.innerWidth = 1024;
      for (var r3 = 0; r3 < resizeHandlers.length; r3 += 1) {
        resizeHandlers[r3]();
      }
      assertEqual(
        doc.activeElement,
        doc.desktopNavButtons[1],
        'Resize para >= 1024px com foco no botão Menus deve mover foco para o item ativo da sidebar (Reservas)'
      );
    } finally {
      if (prevWidth === undefined) {
        delete globalThis.innerWidth;
      } else {
        globalThis.innerWidth = prevWidth;
      }
      if (prevAddEventListener === undefined) {
        delete globalThis.addEventListener;
      } else {
        globalThis.addEventListener = prevAddEventListener;
      }
    }
  });

  test('Voltar para Agenda foca o título sem abrir busca, e Abrir na Agenda no mobile limpa filtros e abre gaveta', function () {
    var prevWidth = globalThis.innerWidth;
    globalThis.innerWidth = 390;
    try {
      var doc = createFakeDocument();
      var app = AgendaDia.initAgendaApp(doc, MOCK_AGENDA_DATA);

      // Ativa filtros na Agenda que ocultam SAI-005 (tarde / embarcação)
      doc.shiftButtons[1].dispatch('click'); // turno "manha"
      doc.elements['search-input'].value = 'inexistente';
      doc.elements['search-input'].dispatch('input', { target: doc.elements['search-input'] });
      assertEqual(app.getState().shift, 'manha', 'Filtro de turno deve estar ativo');
      assertEqual(app.getState().query, 'inexistente', 'Filtro de busca deve estar ativo');

      // Muda para Reservas e usa "Voltar para Agenda"
      doc.desktopNavButtons[1].dispatch('click');
      assertEqual(app.getState().activeModule, 'reservas', 'Deve estar no módulo Reservas');
      doc.goModuleButtons[0].dispatch('click');
      assertEqual(app.getState().activeModule, 'agenda', 'Voltar para Agenda deve reativar módulo Agenda');
      assertEqual(doc.activeElement, doc.elements['page-title'], 'Voltar para Agenda deve focar o título (#page-title)');
      assert(doc.activeElement !== doc.elements['search-input'], 'Voltar para Agenda NÃO pode focar a busca (#search-input)');

      // Volta para Reservas e clica em "Abrir na Agenda" para SAI-005 com filtros ainda ativos e viewport mobile
      doc.desktopNavButtons[1].dispatch('click');
      var openBtns = doc.elements['reservas-content'].querySelectorAll('[data-open-departure]');
      openBtns[4].dispatch('click'); // SAI-005

      assertEqual(app.getState().activeModule, 'agenda', 'Abrir na Agenda deve retornar ao módulo Agenda');
      assertEqual(app.getState().shift, 'todos', 'Abrir na Agenda deve limpar filtro de turno');
      assertEqual(app.getState().query, '', 'Abrir na Agenda deve limpar busca ativa');
      assertEqual(doc.elements['search-input'].value, '', 'Input de busca deve ser limpo');
      assertEqual(app.getState().selectedId, 'SAI-005', 'Abrir na Agenda deve selecionar SAI-005');
      assertEqual(doc.elements['detail-panel'].classList.contains('is-mobile-open'), true, 'No mobile, Abrir na Agenda deve abrir a gaveta de detalhes');
      assertEqual(doc.elements['detail-panel'].getAttribute('role'), 'dialog', 'Gaveta aberta pelo atalho deve ter role="dialog"');
      assertEqual(doc.activeElement, doc.elements['detail-close-btn'], 'Foco deve ir para o botão Fechar na gaveta mobile');
    } finally {
      if (prevWidth === undefined) {
        delete globalThis.innerWidth;
      } else {
        globalThis.innerWidth = prevWidth;
      }
    }
  });

  log('Resumo JS: ' + passed + ' testes passaram.');
})();
