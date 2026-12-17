/**
 * Testes unitários e de renderização DOM da tela "Agenda do dia (Opção 1) — Central do Pier".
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

  function createFakeStorage() {
    var store = {};
    return {
      getItem: function (key) {
        return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null;
      },
      setItem: function (key, value) {
        store[key] = String(value);
      },
      removeItem: function (key) {
        delete store[key];
      },
      dump: function () {
        return Object.assign({}, store);
      }
    };
  }

  function createFakeDocument(opts) {
    var options = opts || {};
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
            docRef.activeElement = docRef.body || null;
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
            docRef.activeElement = docRef.body || null;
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
          docRef.dispatch('focusin', { target: this });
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
          } else if (selector === '[data-logout-btn]') {
            collectButtons(
              this,
              function (n) {
                return Boolean(n.getAttribute('data-logout-btn'));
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
      'environment-badge': createFakeElement('p', 'environment-badge'),
      'readonly-badge': createFakeElement('p', 'readonly-badge'),
      'agenda-date-label': createFakeElement('p', 'agenda-date-label'),
      'pier-clock-label': createFakeElement('span', 'pier-clock-label'),
      'pier-clock-text': createFakeElement('span', 'pier-clock-text'),
      'pier-condition-label': createFakeElement('span', 'pier-condition-label'),
      'visible-count-pill': createFakeElement('span', 'visible-count-pill'),
      'summary-departures': createFakeElement('strong', 'summary-departures'),
      'summary-shifts': createFakeElement('span', 'summary-shifts'),
      'summary-fleet-total': createFakeElement('strong', 'summary-fleet-total'),
      'summary-fleet': createFakeElement('span', 'summary-fleet'),
      'summary-occupancy-pct': createFakeElement('strong', 'summary-occupancy-pct'),
      'summary-occupancy': createFakeElement('span', 'summary-occupancy'),
      'summary-pending-box': createFakeElement('article', 'summary-pending-box'),
      'summary-pending': createFakeElement('strong', 'summary-pending'),
      'summary-pending-sub': createFakeElement('span', 'summary-pending-sub'),
      'quick-pending-filter-btn': createFakeElement('button', 'quick-pending-filter-btn'),
      'search-input': createFakeElement('input', 'search-input'),
      'select-recurso': createFakeElement('select', 'select-recurso'),
      'select-status': createFakeElement('select', 'select-status'),
      'reset-filters-btn': createFakeElement('button', 'reset-filters-btn'),
      'empty-reset-btn': createFakeElement('button', 'empty-reset-btn'),
      'next-departure-notice': createFakeElement('div', 'next-departure-notice'),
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

    byId['select-recurso'].value = 'todos';
    byId['select-status'].value = 'todos';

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
    var timelineBoard = createFakeElement('div', 'timeline-board');

    byId['empty-state'].appendChild(byId['empty-reset-btn']);
    timelineBoard.appendChild(filtersSection);
    timelineBoard.appendChild(byId['next-departure-notice']);
    timelineBoard.appendChild(byId['timeline-container']);
    timelineBoard.appendChild(byId['empty-state']);
    byId['detail-panel'].appendChild(byId['detail-close-btn']);
    byId['detail-panel'].appendChild(byId['inspector-body']);
    opsSplit.appendChild(timelineBoard);
    opsSplit.appendChild(byId['detail-backdrop']);
    opsSplit.appendChild(byId['detail-panel']);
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

    if (options.withLoginGate) {
      var skipLink = createFakeElement('a', 'skip-link');
      skipLink.setAttribute('href', '#main-content');
      var loginView = createFakeElement('section', 'login-view');
      var loginTitle = createFakeElement('h1', 'login-title');
      var loginStatus = createFakeElement('p', 'login-status');
      loginStatus.hidden = true;
      var loginForm = createFakeElement('form', 'login-form');
      var loginEmail = createFakeElement('input', 'login-email');
      var loginPassword = createFakeElement('input', 'login-password');
      var loginError = createFakeElement('p', 'login-error');
      loginError.hidden = true;
      var loginSubmitBtn = createFakeElement('button', 'login-submit-btn');

      loginForm.appendChild(loginEmail);
      loginForm.appendChild(loginPassword);
      loginForm.appendChild(loginError);
      loginForm.appendChild(loginSubmitBtn);
      loginView.appendChild(loginTitle);
      loginView.appendChild(loginStatus);
      loginView.appendChild(loginForm);
      bodyEl.appendChild(loginView);

      appShell.hidden = true;
      byId['skip-link'] = skipLink;
      byId['login-view'] = loginView;
      byId['login-title'] = loginTitle;
      byId['login-status'] = loginStatus;
      byId['login-form'] = loginForm;
      byId['login-email'] = loginEmail;
      byId['login-password'] = loginPassword;
      byId['login-error'] = loginError;
      byId['login-submit-btn'] = loginSubmitBtn;
      byId['app-shell'] = appShell;
    }

    docRef.body = bodyEl;
    docRef.elements = byId;
    docRef.shiftButtons = shiftButtons;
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

    var synthetic = [
      { id: 'PAST-1', horario: '08:00', status: 'confirmada' },
      { id: 'FUTURE-1', horario: '10:00', status: 'pendente' }
    ];
    var nextSkipPast = AgendaDia.selectNextDeparture(synthetic, '09:10');
    assertEqual(nextSkipPast.id, 'FUTURE-1', 'Deve ignorar saída das 08:00 já passada');

    var onlyPast = [{ id: 'PAST-ONLY', horario: '08:00', status: 'confirmada' }];
    assertEqual(AgendaDia.selectNextDeparture(onlyPast, '09:10'), null, 'Não pode retornar saída passada');
    assertEqual(AgendaDia.selectNextDeparture(MOCK_AGENDA_DATA.departures, '22:00'), null, 'Às 22:00 não há próxima saída');

    var chronoCase = [
      { id: 'EARLY-CONF', horario: '09:30', status: 'confirmada' },
      { id: 'LATE-BOARD', horario: '11:00', status: 'em_embarque' }
    ];
    assertEqual(AgendaDia.selectNextDeparture(chronoCase, '09:10').id, 'EARLY-CONF', 'Ordem cronológica prevalece');

    var tieCase = [
      { id: 'TIE-A', horario: '09:30', status: 'confirmada' },
      { id: 'TIE-B', horario: '09:30', status: 'em_embarque' }
    ];
    assertEqual(AgendaDia.selectNextDeparture(tieCase, '09:10').id, 'TIE-B', 'Desempate prioriza em_embarque');
  });

  test('filterDepartures filtra por turno (incluindo Noite), recurso, status e busca sem acento', function () {
    assertEqual(AgendaDia.filterDepartures(MOCK_AGENDA_DATA.departures, { shift: 'noite' }).length, 2, 'Noite deve ter 2 saídas');
    assertEqual(AgendaDia.filterDepartures(MOCK_AGENDA_DATA.departures, { query: 'renata lemos' }).length, 2, 'Busca por responsável');
    var cat = AgendaDia.filterDepartures(MOCK_AGENDA_DATA.departures, { query: 'catamara' });
    assertEqual(cat.length, 1, 'Busca sem acento por Catamarã');
    assertEqual(cat[0].id, 'SAI-002', 'Deve encontrar SAI-002');
    assertEqual(AgendaDia.filterDepartures(MOCK_AGENDA_DATA.departures, { status: 'pendente' }).length, 3, '3 pendentes');
  });

  test('computeSummary e computeOccupancy calculam KPIs limpos com frota única coerente', function () {
    var summary = AgendaDia.computeSummary(MOCK_AGENDA_DATA.departures);
    var fleet = AgendaDia.buildFleetSummary(MOCK_AGENDA_DATA.departures);
    var fleetBoats = 0;
    var fleetVehicles = 0;
    for (var f = 0; f < fleet.length; f += 1) {
      if (fleet[f].tipo === 'embarcacao') fleetBoats += 1;
      else if (fleet[f].tipo === 'veiculo') fleetVehicles += 1;
    }

    assertEqual(summary.total, 9, 'Total de saídas deve ser 9');
    assertEqual(summary.frotaTotal, 6, 'Frota alocada única deve ser 6');
    assertEqual(summary.embarcacoes, 3, 'Embarcações únicas devem ser 3');
    assertEqual(summary.veiculos, 3, 'Veículos únicos devem ser 3');
    assertEqual(summary.embarcacoes, fleetBoats, 'Coerência embarcações Agenda vs Embarcações');
    assertEqual(summary.veiculos, fleetVehicles, 'Coerência veículos Agenda vs Embarcações');
    assertEqual(summary.passageiros, 101, 'Total de passageiros deve ser 101');
    assertEqual(summary.capacidade, 128, 'Capacidade total deve ser 128');
    assertEqual(summary.ocupacaoPct, 79, 'Ocupação total deve ser 79%');
    assertEqual(summary.pendentes, 3, 'Pendências devem ser 3');

    var occFull = AgendaDia.computeOccupancy(MOCK_AGENDA_DATA.departures[6]);
    assertEqual(occFull.lotado, true, 'SAI-007 (8/8) deve marcar lotado=true');
  });

  test('Opção 1 renderiza KPIs, linha do tempo limpa, marcador 09:10 e preserva foco de teclado', function () {
    var doc = createFakeDocument();
    var app = AgendaDia.initAgendaApp(doc, MOCK_AGENDA_DATA);

    assertEqual(doc.elements['summary-departures'].textContent, '9/9', 'Saídas programadas');
    assertEqual(doc.elements['summary-shifts'].textContent, '4M · 3T · 2N', 'Resumo de turnos');
    assertEqual(doc.elements['summary-fleet-total'].textContent, '6', 'Frota alocada total');
    assertEqual(doc.elements['summary-fleet'].textContent, '3 emb. · 3 veíc.', 'Frota detalhada');
    assertEqual(doc.elements['summary-occupancy-pct'].textContent, '79%', 'Ocupação percentual');
    assertEqual(doc.elements['summary-occupancy'].textContent, '101/128 pax', 'Ocupação pax');
    assertEqual(doc.elements['summary-pending'].textContent, '3', 'Pendências');

    var groups = doc.elements['timeline-container'].children;
    assertEqual(groups.length, 3, 'Linha do tempo deve ter 3 grupos: Manhã, Tarde e Noite');
    assertEqual(groups[0].getAttribute('data-period-group'), 'manha', 'Grupo 1 Manhã');
    assertEqual(groups[1].getAttribute('data-period-group'), 'tarde', 'Grupo 2 Tarde');
    assertEqual(groups[2].getAttribute('data-period-group'), 'noite', 'Grupo 3 Noite');

    var morningList = groups[0].children[1];
    assertEqual(morningList.children.length, 5, 'Manhã deve conter 4 saídas + 1 marcador 09:10');
    assertEqual(morningList.children[1].getAttribute('data-now-marker'), 'true', 'Marcador 09:10 entre 08:00 e 09:20');
    assertEqual(morningList.children[1].children[2].textContent, 'Próxima saída em 10 min', 'Marcador indica próxima saída em 10 min');

    // Seleção preserva foco sem reconstruir botão
    var targetBtn = doc.querySelector('button[data-departure-id="SAI-005"]');
    assert(targetBtn !== null, 'Botão de SAI-005 deve existir');
    targetBtn.focus();
    targetBtn.dispatch('click');
    assertEqual(app.getState().selectedId, 'SAI-005', 'Estado deve atualizar para SAI-005');
    assertEqual(doc.activeElement, targetBtn, 'Foco deve permanecer no botão SAI-005');
    assertEqual(targetBtn.getAttribute('aria-pressed'), 'true', 'Botão selecionado deve ter aria-pressed="true"');

    // Render completo restaura foco no mesmo botão
    app.render();
    assertEqual(doc.activeElement.getAttribute('data-departure-id'), 'SAI-005', 'Foco restaurado em SAI-005');

    // Filtrar apenas em_rota (somente 08:00 passada): marcador informa ausência de próxima saída futura
    doc.elements['select-status'].value = 'em_rota';
    doc.elements['select-status'].dispatch('change', { target: doc.elements['select-status'] });
    var filteredMorning = doc.elements['timeline-container'].children[0].children[1];
    var markerEl = filteredMorning.children[1];
    assertEqual(markerEl.getAttribute('data-now-marker'), 'true', 'Marcador 09:10 continua visível após 08:00');
    assert(
      markerEl.children[2].textContent.indexOf('Nenhuma próxima saída') !== -1,
      'Marcador não deve anunciar 08:00 passada como próxima saída'
    );

    // Atalho Filtrar pendências alterna filtro pendente
    doc.elements['quick-pending-filter-btn'].dispatch('click');
    assertEqual(app.getState().status, 'pendente', 'Botão Filtrar deve filtrar pendentes');
    assertEqual(doc.elements['select-status'].value, 'pendente', 'Select de status deve sincronizar');

    // Reset restaura tudo
    app.resetFilters();
    assertEqual(app.getState().status, 'todos', 'Reset limpa status');
    assertEqual(app.getState().selectedId, 'SAI-002', 'Reset restaura seleção inicial SAI-002');
  });

  test('limpar filtros pelos dois botões preserva foco em alvo estável (#search-input)', function () {
    var doc = createFakeDocument();
    AgendaDia.initAgendaApp(doc, MOCK_AGENDA_DATA);

    doc.shiftButtons[2].dispatch('click');
    assertEqual(doc.elements['reset-filters-btn'].hidden, false, 'Botão Limpar filtros deve aparecer');
    doc.elements['reset-filters-btn'].focus();
    doc.elements['reset-filters-btn'].dispatch('click');
    assertEqual(doc.elements['reset-filters-btn'].hidden, true, 'Botão Limpar filtros oculta após reset');
    assertEqual(doc.activeElement, doc.elements['search-input'], 'Foco deve ir para #search-input');

    doc.elements['search-input'].value = 'termo-inexistente-xyz';
    doc.elements['search-input'].dispatch('input', { target: doc.elements['search-input'] });
    assertEqual(doc.elements['empty-state'].hidden, false, 'Estado vazio deve estar visível');
    doc.elements['empty-reset-btn'].focus();
    doc.elements['empty-reset-btn'].dispatch('click');
    assertEqual(doc.elements['empty-state'].hidden, true, 'Estado vazio oculta após reset');
    assertEqual(doc.activeElement, doc.elements['search-input'], 'Foco deve ir para #search-input');
  });

  test('gaveta de detalhes no mobile usa dialog modal, aplica inert ao fundo, contém Tab e devolve foco ao gatilho', function () {
    var prevWidth = globalThis.innerWidth;
    globalThis.innerWidth = 390;
    try {
      var doc = createFakeDocument();
      AgendaDia.initAgendaApp(doc, MOCK_AGENDA_DATA);

      var cardBtn = doc.querySelector('button[data-departure-id="SAI-005"]');
      doc.activeElement = null;
      cardBtn.dispatch('click');

      var panel = doc.elements['detail-panel'];
      assertEqual(panel.classList.contains('is-mobile-open'), true, 'Gaveta mobile deve abrir');
      assertEqual(panel.getAttribute('role'), 'dialog', 'Gaveta aberta deve ter role="dialog"');
      assertEqual(panel.getAttribute('aria-modal'), 'true', 'Gaveta aberta deve ter aria-modal="true"');
      assertEqual(doc.elements['timeline-board'].inert, true, 'Fundo (timeline-board) deve ficar inert');
      assertEqual(doc.elements['app-sidebar'].inert, true, 'Fundo (app-sidebar) deve ficar inert');
      assertEqual(doc.activeElement, doc.elements['detail-close-btn'], 'Foco deve ir para Fechar');

      var tabPrevented = false;
      doc.dispatch('keydown', {
        key: 'Tab',
        shiftKey: false,
        preventDefault: function () {
          tabPrevented = true;
        }
      });
      assertEqual(tabPrevented, true, 'Tab deve ficar contido na gaveta');
      assertEqual(doc.activeElement, doc.elements['detail-close-btn'], 'Foco permanece na gaveta');

      doc.dispatch('keydown', { key: 'Escape' });
      assertEqual(panel.classList.contains('is-mobile-open'), false, 'Escape fecha gaveta');
      assertEqual(panel.getAttribute('role'), null, 'role="dialog" removido');
      assertEqual(doc.elements['timeline-board'].inert, false, 'inert removido');
      assertEqual(doc.activeElement, cardBtn, 'Foco volta ao card gatilho');
    } finally {
      if (prevWidth === undefined) delete globalThis.innerWidth;
      else globalThis.innerWidth = prevWidth;
    }
  });

  test('6 menus clicáveis alternam módulo ativo, aria-current, teclado e abertura na Agenda', function () {
    var doc = createFakeDocument();
    var app = AgendaDia.initAgendaApp(doc, MOCK_AGENDA_DATA);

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

      assertEqual(app.getState().activeModule, key, 'Módulo ativo: ' + key);
      assertEqual(btn.classList.contains('is-active'), true, 'Classe is-active em ' + key);
      assertEqual(btn.getAttribute('aria-current'), 'page', 'aria-current="page" em ' + key);
      assertEqual(doc.mobileNavButtons[i].classList.contains('is-active'), true, 'Mobile sincronizado em ' + key);
      assertEqual(doc.elements['module-' + key].hidden, false, 'Visão ' + key + ' visível');
      assertEqual(doc.elements['page-title'].textContent, expectedTitles[key], 'Título do módulo ' + key);
      assertEqual(doc.activeElement, btn, 'Foco mantido no menu desktop');
    }

    // Teclado desktop
    doc.desktopNavButtons[0].focus();
    doc.elements['sidebar-nav'].dispatch('keydown', { key: 'ArrowDown', target: doc.desktopNavButtons[0], preventDefault: function () {} });
    assertEqual(doc.activeElement, doc.desktopNavButtons[1], 'ArrowDown -> Reservas');
    doc.elements['sidebar-nav'].dispatch('keydown', { key: 'End', target: doc.desktopNavButtons[1], preventDefault: function () {} });
    assertEqual(doc.activeElement, doc.desktopNavButtons[5], 'End -> Configurações');
    doc.elements['sidebar-nav'].dispatch('keydown', { key: 'Home', target: doc.desktopNavButtons[5], preventDefault: function () {} });
    assertEqual(doc.activeElement, doc.desktopNavButtons[0], 'Home -> Agenda');
    doc.elements['sidebar-nav'].dispatch('keydown', { key: 'ArrowUp', target: doc.desktopNavButtons[0], preventDefault: function () {} });
    assertEqual(doc.activeElement, doc.desktopNavButtons[5], 'ArrowUp circular -> Configurações');

    // Mobile menu seleciona e fecha
    doc.elements['mobile-nav-toggle'].dispatch('click');
    doc.mobileNavButtons[1].dispatch('click');
    assertEqual(app.getState().activeModule, 'reservas', 'Clique mobile ativa Reservas');
    assertEqual(doc.elements['mobile-nav-drawer'].hidden, true, 'Drawer mobile fecha');
    assertEqual(doc.activeElement, doc.elements['mobile-nav-toggle'], 'Foco retorna ao botão Menus');

    // Abrir na Agenda a partir de Reservas
    var openBtns = doc.elements['reservas-content'].querySelectorAll('[data-open-departure]');
    assertEqual(openBtns.length, 9, 'Reservas tem 9 atalhos');
    openBtns[4].dispatch('click');
    assertEqual(app.getState().activeModule, 'agenda', 'Retorna para Agenda');
    assertEqual(app.getState().selectedId, 'SAI-005', 'Seleciona SAI-005');

    // Coerência Frota & Financeiro
    var fleet = AgendaDia.buildFleetSummary(MOCK_AGENDA_DATA.departures);
    assertEqual(fleet.length, 6, '6 recursos únicos');
    var fleetStrip = doc.elements['embarcacoes-content'].children[0];
    assertEqual(fleetStrip.children[0].textContent, '6 recursos em operação', 'Embarcações strip');
    assertEqual(fleetStrip.children[1].textContent, '3 embarcações · 3 veículos', 'Embarcações sub');

    var finance = AgendaDia.buildFinanceSummary(MOCK_AGENDA_DATA.departures);
    assertEqual(finance.totalPrevisto, finance.confirmadoTotal + finance.pendenteTotal, 'Totais fecham');
    assertEqual(finance.items[0].status, 'em_rota', 'Status real em_rota preservado');
    assertEqual(finance.items[1].status, 'em_embarque', 'Status real em_embarque preservado');
    var financeBanner = doc.elements['financeiro-content'].children[0];
    assert(
      financeBanner.textContent.indexOf('R$ 180,00') !== -1 && financeBanner.textContent.indexOf('R$ 120,00') !== -1,
      'Aviso Financeiro exibe tarifas demonstrativas'
    );
  });

  test('resize preserva foco nos dois sentidos mesmo quando o navegador derruba activeElement para body', function () {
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
      var resizeHandlers = windowListeners.resize || [];
      assert(resizeHandlers.length > 0, 'Handler de resize registrado');

      // 1. Navegação mobile por setas + Escape
      doc.elements['mobile-nav-toggle'].dispatch('click');
      doc.mobileNavButtons[0].focus();
      doc.elements['mobile-nav-drawer'].dispatch('keydown', { key: 'ArrowRight', target: doc.mobileNavButtons[0], preventDefault: function () {} });
      assertEqual(doc.activeElement, doc.mobileNavButtons[1], 'ArrowRight -> Reservas');
      doc.dispatch('keydown', { key: 'Escape' });
      assertEqual(doc.elements['mobile-nav-drawer'].hidden, true, 'Escape fecha drawer');
      assertEqual(doc.activeElement, doc.elements['mobile-nav-toggle'], 'Escape devolve foco a Menus');

      // 2. Drawer mobile aberto + foco no chip + navegador derruba foco ao body no resize para 1024px
      doc.desktopNavButtons[1].dispatch('click'); // Reservas ativo
      doc.elements['mobile-nav-toggle'].dispatch('click');
      doc.mobileNavButtons[2].focus();
      // Simula comportamento real do WebKit/Chrome ao ocultar elemento focado via media query antes do resize
      doc.activeElement = doc.body;
      globalThis.innerWidth = 1024;
      for (var r1 = 0; r1 < resizeHandlers.length; r1 += 1) resizeHandlers[r1]();
      assertEqual(doc.elements['mobile-nav-drawer'].hidden, true, 'Resize >= 1024px fecha drawer');
      assertEqual(doc.elements['mobile-nav-toggle'].getAttribute('aria-expanded'), 'false', 'aria-expanded false');
      assertEqual(doc.activeElement, doc.desktopNavButtons[1], 'Foco recuperado no item ativo da sidebar (Reservas)');

      // 3. Sentido inverso: foco na sidebar + navegador derruba foco ao body ao ocultar sidebar em 390px
      doc.desktopNavButtons[1].focus();
      doc.activeElement = doc.body;
      globalThis.innerWidth = 390;
      for (var r2 = 0; r2 < resizeHandlers.length; r2 += 1) resizeHandlers[r2]();
      assertEqual(doc.activeElement, doc.elements['mobile-nav-toggle'], 'Foco recuperado no botão Menus em 390px');

      // 4. Foco no botão Menus + resize para desktop com activeElement derrubado no body
      doc.elements['mobile-nav-toggle'].focus();
      doc.activeElement = doc.body;
      globalThis.innerWidth = 1024;
      for (var r3 = 0; r3 < resizeHandlers.length; r3 += 1) resizeHandlers[r3]();
      assertEqual(doc.activeElement, doc.desktopNavButtons[1], 'Foco recuperado na sidebar ao voltar para 1024px');
    } finally {
      if (prevWidth === undefined) delete globalThis.innerWidth;
      else globalThis.innerWidth = prevWidth;
      if (prevAddEventListener === undefined) delete globalThis.addEventListener;
      else globalThis.addEventListener = prevAddEventListener;
    }
  });

  test('Voltar para Agenda foca título e Abrir na Agenda no mobile limpa filtros e abre gaveta', function () {
    var prevWidth = globalThis.innerWidth;
    globalThis.innerWidth = 390;
    try {
      var doc = createFakeDocument();
      var app = AgendaDia.initAgendaApp(doc, MOCK_AGENDA_DATA);

      doc.shiftButtons[1].dispatch('click');
      doc.elements['search-input'].value = 'inexistente';
      doc.elements['search-input'].dispatch('input', { target: doc.elements['search-input'] });

      doc.desktopNavButtons[1].dispatch('click');
      doc.goModuleButtons[0].dispatch('click');
      assertEqual(app.getState().activeModule, 'agenda', 'Voltar para Agenda ativa Agenda');
      assertEqual(doc.activeElement, doc.elements['page-title'], 'Foco vai para #page-title');

      doc.desktopNavButtons[1].dispatch('click');
      var openBtns = doc.elements['reservas-content'].querySelectorAll('[data-open-departure]');
      openBtns[4].dispatch('click');
      assertEqual(app.getState().activeModule, 'agenda', 'Abrir na Agenda volta à Agenda');
      assertEqual(app.getState().shift, 'todos', 'Limpa filtro de turno');
      assertEqual(app.getState().query, '', 'Limpa busca');
      assertEqual(app.getState().selectedId, 'SAI-005', 'Seleciona SAI-005');
      assertEqual(doc.elements['detail-panel'].classList.contains('is-mobile-open'), true, 'Abre gaveta mobile');
      assertEqual(doc.activeElement, doc.elements['detail-close-btn'], 'Foco vai para Fechar');
    } finally {
      if (prevWidth === undefined) delete globalThis.innerWidth;
      else globalThis.innerWidth = prevWidth;
    }
  });

  test('validateDemoLogin valida e-mail e senha não vazia sem retornar nem salvar senha', function () {
    assertEqual(AgendaDia.validateDemoLogin('', 'abc').valid, false, 'Rejeita e-mail vazio');
    assertEqual(AgendaDia.validateDemoLogin('', 'abc').field, 'email', 'Campo de erro email');
    assertEqual(AgendaDia.validateDemoLogin('sem-arroba', 'abc').valid, false, 'Rejeita e-mail inválido');
    assertEqual(AgendaDia.validateDemoLogin('operacao@pier.example', '').valid, false, 'Rejeita senha vazia');
    assertEqual(AgendaDia.validateDemoLogin('operacao@pier.example', '   ').valid, false, 'Rejeita senha só espaços');
    assertEqual(AgendaDia.validateDemoLogin('operacao@pier.example', '   ').field, 'password', 'Campo de erro password');

    var ok = AgendaDia.validateDemoLogin('  Operacao@Pier.Example ', 'SenhaDemo123');
    assertEqual(ok.valid, true, 'Aceita e-mail válido e senha não vazia');
    assertEqual(ok.email, 'operacao@pier.example', 'Normaliza e-mail');
    assert(!('password' in ok), 'Resultado de validação nunca expõe senha');

    var storage = createFakeStorage();
    var saved = AgendaDia.saveDemoSession(storage, ok.email);
    assertEqual(saved.authenticated, true, 'Sessão marcada como autenticada');
    assertEqual(saved.email, 'operacao@pier.example', 'Sessão guarda e-mail');
    var raw = storage.getItem(AgendaDia.DEMO_SESSION_STORAGE_KEY);
    assert(raw && raw.indexOf('SenhaDemo123') === -1, 'Storage nunca grava a senha');
    assert(raw.indexOf('password') === -1, 'Storage não tem campo password');

    var loaded = AgendaDia.loadDemoSession(storage);
    assertEqual(loaded.authenticated, true, 'loadDemoSession restaura sessão válida');
    assertEqual(loaded.email, 'operacao@pier.example', 'loadDemoSession restaura e-mail');

    AgendaDia.clearDemoSession(storage);
    assertEqual(AgendaDia.loadDemoSession(storage), null, 'clearDemoSession remove sessão');
  });

  test('sem sessão abre no login, entra para Agenda e 6 menus, e Sair em Configurações limpa sessão', function () {
    var storage = createFakeStorage();
    var doc = createFakeDocument({ withLoginGate: true });
    var app = AgendaDia.initAgendaApp(doc, MOCK_AGENDA_DATA, { storage: storage });

    // 1. Sem sessão -> primeira tela é login
    assertEqual(app.getState().authenticated, false, 'Inicia sem sessão');
    assertEqual(doc.elements['login-view'].hidden, false, 'Tela de login visível');
    assertEqual(doc.elements['app-shell'].hidden, true, 'App oculto sem sessão');
    assertEqual(doc.elements['skip-link'].getAttribute('href'), '#login-email', 'Skip link aponta para login');

    // 2. Validação com e-mail inválido
    doc.elements['login-email'].value = 'invalido';
    doc.elements['login-password'].value = 'demo123';
    doc.elements['login-form'].dispatch('submit', { preventDefault: function () {} });
    assertEqual(app.getState().authenticated, false, 'Continua deslogado com e-mail inválido');
    assertEqual(doc.elements['login-error'].hidden, false, 'Exibe erro de e-mail');
    assertEqual(doc.elements['login-email'].getAttribute('aria-invalid'), 'true', 'Marca aria-invalid no e-mail');
    assertEqual(doc.elements['login-email'].getAttribute('aria-describedby'), 'login-error', 'Liga aria-describedby ao #login-error no e-mail');
    assertEqual(doc.elements['login-password'].getAttribute('aria-describedby'), null, 'Sem aria-describedby no campo senha');
    assertEqual(doc.activeElement, doc.elements['login-email'], 'Foca campo e-mail');

    // 3. Validação com senha vazia
    doc.elements['login-email'].value = 'operacao@pier.example';
    doc.elements['login-password'].value = '   ';
    doc.elements['login-form'].dispatch('submit', { preventDefault: function () {} });
    assertEqual(app.getState().authenticated, false, 'Continua deslogado com senha vazia');
    assertEqual(doc.elements['login-error'].hidden, false, 'Exibe erro de senha');
    assertEqual(doc.elements['login-password'].getAttribute('aria-invalid'), 'true', 'Marca aria-invalid na senha');
    assertEqual(doc.elements['login-password'].getAttribute('aria-describedby'), 'login-error', 'Liga aria-describedby ao #login-error na senha');
    assertEqual(doc.elements['login-email'].getAttribute('aria-describedby'), null, 'Remove aria-describedby do e-mail');
    assertEqual(doc.activeElement, doc.elements['login-password'], 'Foca campo senha');

    // Digitar limpa aria-invalid e aria-describedby
    doc.elements['login-password'].dispatch('input');
    assertEqual(doc.elements['login-password'].getAttribute('aria-invalid'), null, 'Input limpa aria-invalid na senha');
    assertEqual(doc.elements['login-password'].getAttribute('aria-describedby'), null, 'Input limpa aria-describedby na senha');

    // 4. Login válido entra na Agenda sem salvar senha
    doc.elements['login-password'].value = 'SegredoDemo99';
    doc.elements['login-form'].dispatch('submit', { preventDefault: function () {} });
    assertEqual(app.getState().authenticated, true, 'Sessão autenticada após login');
    assertEqual(app.getState().sessionEmail, 'operacao@pier.example', 'E-mail ativo no estado');
    assertEqual(doc.elements['login-view'].hidden, true, 'Login oculto após entrar');
    assertEqual(doc.elements['app-shell'].hidden, false, 'App visível após entrar');
    assertEqual(doc.elements['login-password'].value, '', 'Campo senha limpo após entrar');
    assertEqual(doc.activeElement, doc.elements['page-title'], 'Foco vai para título da Agenda');
    assertEqual(doc.elements['skip-link'].getAttribute('href'), '#main-content', 'Skip link aponta para #main-content');

    var storedRaw = storage.getItem(AgendaDia.DEMO_SESSION_STORAGE_KEY);
    assert(storedRaw && storedRaw.indexOf('operacao@pier.example') !== -1, 'Sessão local salva com e-mail');
    assert(storedRaw.indexOf('SegredoDemo99') === -1, 'Senha nunca salva no storage');
    assertEqual(doc.querySelectorAll('button[data-departure-id]').length, 9, 'Agenda renderiza 9 saídas após entrar');

    // 5. Os 6 menus clicáveis continuam funcionando após login
    for (var m = 0; m < doc.desktopNavButtons.length; m += 1) {
      doc.desktopNavButtons[m].dispatch('click');
      var mKey = doc.desktopNavButtons[m].getAttribute('data-nav-item');
      assertEqual(app.getState().activeModule, mKey, 'Menu clicável funciona após login: ' + mKey);
    }

    // 6. Em Configurações, botão Sair está presente e limpa a sessão voltando ao login
    assertEqual(app.getState().activeModule, 'configuracoes', 'Último menu ativou Configurações');
    var logoutBtns = doc.elements['configuracoes-content'].querySelectorAll('[data-logout-btn]');
    assertEqual(logoutBtns.length, 1, 'Botão Sair presente dentro de Configurações');
    assertEqual(logoutBtns[0].id, 'logout-btn', 'ID #logout-btn presente');

    logoutBtns[0].dispatch('click');
    assertEqual(app.getState().authenticated, false, 'Sessão encerrada ao clicar em Sair');
    assertEqual(storage.getItem(AgendaDia.DEMO_SESSION_STORAGE_KEY), null, 'Sessão local limpa no storage');
    assertEqual(doc.elements['login-view'].hidden, false, 'Volta para tela de login');
    assertEqual(doc.elements['app-shell'].hidden, true, 'App oculto após Sair');
    assertEqual(doc.elements['login-status'].hidden, false, 'Exibe confirmação de sessão encerrada');
    assertEqual(doc.activeElement, doc.elements['login-email'], 'Foco retorna ao campo e-mail');

    // 7. Recarregar sem sessão abre no login; com sessão ativa abre direto na Agenda
    var docReloadOut = createFakeDocument({ withLoginGate: true });
    var appReloadOut = AgendaDia.initAgendaApp(docReloadOut, MOCK_AGENDA_DATA, { storage: storage });
    assertEqual(appReloadOut.getState().authenticated, false, 'Recarregar após Sair permanece no login');

    AgendaDia.saveDemoSession(storage, 'guia@pier.example');
    var docReloadIn = createFakeDocument({ withLoginGate: true });
    var appReloadIn = AgendaDia.initAgendaApp(docReloadIn, MOCK_AGENDA_DATA, { storage: storage });
    assertEqual(appReloadIn.getState().authenticated, true, 'Com sessão salva abre autenticado');
    assertEqual(docReloadIn.elements['login-view'].hidden, true, 'Login oculto quando há sessão');
    assertEqual(docReloadIn.elements['app-shell'].hidden, false, 'Agenda visível quando há sessão');
  });

  log('Resumo JS: ' + passed + ' testes passaram.');
})();
