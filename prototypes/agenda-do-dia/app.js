/**
 * Lógica isolada da tela "Agenda do dia" (Protótipo com dados fictícios).
 * Mantém funções puras exportáveis para testes automatizados e vinculação DOM segura.
 */
(function (root) {
  'use strict';

  var STATUS_META = {
    confirmada: { label: 'Confirmada', className: 'status-badge--confirmada' },
    em_embarque: { label: 'Em embarque', className: 'status-badge--em_embarque' },
    pendente: { label: 'Pendente', className: 'status-badge--pendente' }
  };

  function normalizeText(value) {
    if (value === null || value === undefined) {
      return '';
    }
    var text = String(value).trim().toLowerCase();
    if (typeof text.normalize === 'function') {
      text = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }
    return text;
  }

  function parseTimeToMinutes(horario) {
    if (typeof horario !== 'string') {
      return Number.MAX_SAFE_INTEGER;
    }
    var match = /^(\d{1,2}):(\d{2})$/.exec(horario.trim());
    if (!match) {
      return Number.MAX_SAFE_INTEGER;
    }
    var hours = parseInt(match[1], 10);
    var minutes = parseInt(match[2], 10);
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
      return Number.MAX_SAFE_INTEGER;
    }
    return hours * 60 + minutes;
  }

  function sortDeparturesByTime(departures) {
    if (!Array.isArray(departures)) {
      return [];
    }
    return departures.slice().sort(function (a, b) {
      var diff = parseTimeToMinutes(a.horario) - parseTimeToMinutes(b.horario);
      if (diff !== 0) {
        return diff;
      }
      return String(a.id || '').localeCompare(String(b.id || ''));
    });
  }

  function filterDepartures(departures, filters) {
    var activeFilters = filters || {};
    var query = normalizeText(activeFilters.query || '');
    var resourceType = activeFilters.resourceType || 'todos';
    var status = activeFilters.status || 'todos';

    var sorted = sortDeparturesByTime(departures);

    return sorted.filter(function (item) {
      if (resourceType !== 'todos' && item.recursoTipo !== resourceType) {
        return false;
      }
      if (status !== 'todos' && item.status !== status) {
        return false;
      }
      if (query) {
        var searchable = normalizeText(
          [
            item.id,
            item.horario,
            item.cliente,
            item.recursoNome,
            item.recursoTipoLabel,
            item.recursoCodigo,
            item.passeio,
            item.pontoEncontro
          ].join(' ')
        );
        if (searchable.indexOf(query) === -1) {
          return false;
        }
      }
      return true;
    });
  }

  function computeSummary(departures) {
    var list = Array.isArray(departures) ? departures : [];
    var summary = {
      total: list.length,
      embarcacoes: 0,
      veiculos: 0,
      passageiros: 0
    };

    for (var i = 0; i < list.length; i += 1) {
      var item = list[i];
      if (item.recursoTipo === 'embarcacao') {
        summary.embarcacoes += 1;
      } else if (item.recursoTipo === 'veiculo') {
        summary.veiculos += 1;
      }
      summary.passageiros += Number(item.passageiros) || 0;
    }

    return summary;
  }

  function getStatusMeta(status) {
    return STATUS_META[status] || { label: String(status || 'Indefinido'), className: '' };
  }

  function validateAgendaData(data) {
    if (!data || data.isMockData !== true || !Array.isArray(data.departures)) {
      return { valid: false, reason: 'Conjunto de dados fictícios inválido ou ausente.' };
    }
    for (var i = 0; i < data.departures.length; i += 1) {
      var dep = data.departures[i];
      if (!dep.horario || !dep.cliente || !dep.recursoNome || !dep.recursoTipo) {
        return { valid: false, reason: 'Saída sem campos obrigatórios (horário, cliente ou recurso).' };
      }
    }
    return { valid: true, reason: null };
  }

  function createEl(doc, tagName, className, textContent) {
    var el = doc.createElement(tagName);
    if (className) {
      el.className = className;
    }
    if (textContent !== undefined && textContent !== null) {
      el.textContent = String(textContent);
    }
    return el;
  }

  function appendMobileLabel(doc, cell, labelText) {
    var label = createEl(doc, 'span', 'cell-mobile-label', labelText);
    label.setAttribute('aria-hidden', 'true');
    cell.appendChild(label);
  }

  function renderDepartureRow(doc, item) {
    var tr = doc.createElement('tr');
    tr.setAttribute('role', 'row');
    tr.setAttribute('data-departure-id', item.id || '');
    tr.setAttribute('data-resource-type', item.recursoTipo || '');

    // Horário
    var thTime = createEl(doc, 'th', 'time-cell');
    thTime.setAttribute('scope', 'row');
    thTime.setAttribute('role', 'rowheader');
    appendMobileLabel(doc, thTime, 'Horário');
    thTime.appendChild(createEl(doc, 'span', 'time-badge', item.horario));
    thTime.appendChild(createEl(doc, 'span', 'departure-id', item.id));
    tr.appendChild(thTime);

    // Cliente fictício
    var tdClient = createEl(doc, 'td');
    tdClient.setAttribute('role', 'cell');
    appendMobileLabel(doc, tdClient, 'Cliente (fictício)');
    tdClient.appendChild(createEl(doc, 'div', 'cell-primary', item.cliente));
    var paxLabel = item.passageiros === 1 ? '1 passageiro fictício' : item.passageiros + ' passageiros fictícios';
    tdClient.appendChild(createEl(doc, 'div', 'cell-secondary', paxLabel));
    tr.appendChild(tdClient);

    // Embarcação / Veículo fictício
    var tdResource = createEl(doc, 'td');
    tdResource.setAttribute('role', 'cell');
    appendMobileLabel(doc, tdResource, 'Embarcação / Veículo (fictício)');
    var badgeClass =
      item.recursoTipo === 'embarcacao'
        ? 'resource-badge resource-badge--embarcacao'
        : 'resource-badge resource-badge--veiculo';
    var typeLabel = item.recursoTipoLabel || (item.recursoTipo === 'embarcacao' ? 'Embarcação' : 'Veículo');
    tdResource.appendChild(createEl(doc, 'span', badgeClass, typeLabel));
    tdResource.appendChild(createEl(doc, 'div', 'cell-primary', item.recursoNome));
    if (item.recursoCodigo) {
      tdResource.appendChild(createEl(doc, 'div', 'cell-secondary', 'Código: ' + item.recursoCodigo));
    }
    tr.appendChild(tdResource);

    // Passeio e ponto de encontro
    var tdTour = createEl(doc, 'td');
    tdTour.setAttribute('role', 'cell');
    appendMobileLabel(doc, tdTour, 'Passeio & Ponto de encontro');
    tdTour.appendChild(createEl(doc, 'div', 'cell-primary', item.passeio || 'Roteiro fictício'));
    if (item.pontoEncontro) {
      tdTour.appendChild(createEl(doc, 'div', 'cell-secondary', 'Encontro: ' + item.pontoEncontro));
    }
    if (item.observacao) {
      tdTour.appendChild(createEl(doc, 'div', 'cell-note', item.observacao));
    }
    tr.appendChild(tdTour);

    // Status
    var tdStatus = createEl(doc, 'td');
    tdStatus.setAttribute('role', 'cell');
    appendMobileLabel(doc, tdStatus, 'Status');
    var statusMeta = getStatusMeta(item.status);
    tdStatus.appendChild(createEl(doc, 'span', 'status-badge ' + statusMeta.className, statusMeta.label));
    tr.appendChild(tdStatus);

    return tr;
  }

  function initAgendaApp(doc, data) {
    if (!doc) {
      return null;
    }

    var validation = validateAgendaData(data);
    if (!validation.valid) {
      throw new Error(validation.reason);
    }

    var state = {
      query: '',
      resourceType: 'todos',
      status: 'todos'
    };

    var elements = {
      environmentBadge: doc.getElementById('environment-badge'),
      dateLabel: doc.getElementById('agenda-date-label'),
      visibleCountPill: doc.getElementById('visible-count-pill'),
      kpiTotal: doc.getElementById('kpi-total'),
      kpiTotalHint: doc.getElementById('kpi-total-hint'),
      kpiEmbarcacoes: doc.getElementById('kpi-embarcacoes'),
      kpiVeiculos: doc.getElementById('kpi-veiculos'),
      kpiPassageiros: doc.getElementById('kpi-passageiros'),
      kpiPassageirosHint: doc.getElementById('kpi-passageiros-hint'),
      searchInput: doc.getElementById('search-input'),
      statusFilter: doc.getElementById('status-filter'),
      resourceButtons: doc.querySelectorAll('[data-resource-filter]'),
      resetFiltersBtn: doc.getElementById('reset-filters-btn'),
      emptyResetBtn: doc.getElementById('empty-reset-btn'),
      tableWrapper: doc.getElementById('table-wrapper'),
      tbody: doc.getElementById('departures-tbody'),
      emptyState: doc.getElementById('empty-state')
    };

    if (elements.environmentBadge && data.environmentLabel) {
      elements.environmentBadge.textContent = data.environmentLabel;
    }
    if (elements.dateLabel && data.referenceDateLabel) {
      elements.dateLabel.textContent = data.referenceDateLabel + ' (data fictícia de demonstração)';
    }

    var totalDaySummary = computeSummary(data.departures);
    var totalDayCount = totalDaySummary.total;
    var totalDayPassengers = totalDaySummary.passageiros;

    function hasActiveFilters() {
      return Boolean(state.query.trim()) || state.resourceType !== 'todos' || state.status !== 'todos';
    }

    function render() {
      var filtered = filterDepartures(data.departures, state);
      var summary = computeSummary(filtered);

      if (elements.visibleCountPill) {
        elements.visibleCountPill.textContent =
          summary.total === 1 ? '1 saída exibida' : summary.total + ' saídas exibidas';
      }
      if (elements.kpiTotal) {
        elements.kpiTotal.textContent = String(summary.total);
      }
      if (elements.kpiTotalHint) {
        elements.kpiTotalHint.textContent = 'de ' + totalDayCount + ' programadas no dia';
      }
      if (elements.kpiEmbarcacoes) {
        elements.kpiEmbarcacoes.textContent = String(summary.embarcacoes);
      }
      if (elements.kpiVeiculos) {
        elements.kpiVeiculos.textContent = String(summary.veiculos);
      }
      if (elements.kpiPassageiros) {
        elements.kpiPassageiros.textContent = String(summary.passageiros);
      }
      if (elements.kpiPassageirosHint) {
        elements.kpiPassageirosHint.textContent = 'de ' + totalDayPassengers + ' fictícios no dia';
      }
      if (elements.resetFiltersBtn) {
        elements.resetFiltersBtn.hidden = !hasActiveFilters();
      }

      if (elements.tbody) {
        while (elements.tbody.firstChild) {
          elements.tbody.removeChild(elements.tbody.firstChild);
        }
        for (var i = 0; i < filtered.length; i += 1) {
          elements.tbody.appendChild(renderDepartureRow(doc, filtered[i]));
        }
      }

      var isEmpty = filtered.length === 0;
      if (elements.tableWrapper) {
        elements.tableWrapper.hidden = isEmpty;
      }
      if (elements.emptyState) {
        elements.emptyState.hidden = !isEmpty;
      }
    }

    function resetFilters() {
      state.query = '';
      state.resourceType = 'todos';
      state.status = 'todos';

      if (elements.searchInput) {
        elements.searchInput.value = '';
      }
      if (elements.statusFilter) {
        elements.statusFilter.value = 'todos';
      }
      for (var i = 0; i < elements.resourceButtons.length; i += 1) {
        var btn = elements.resourceButtons[i];
        var active = btn.getAttribute('data-resource-filter') === 'todos';
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
      render();
    }

    if (elements.searchInput) {
      elements.searchInput.addEventListener('input', function (event) {
        state.query = event.target.value || '';
        render();
      });
    }

    if (elements.statusFilter) {
      elements.statusFilter.addEventListener('change', function (event) {
        state.status = event.target.value || 'todos';
        render();
      });
    }

    for (var j = 0; j < elements.resourceButtons.length; j += 1) {
      elements.resourceButtons[j].addEventListener('click', function (event) {
        var clicked = event.currentTarget;
        var selected = clicked.getAttribute('data-resource-filter') || 'todos';
        state.resourceType = selected;

        for (var k = 0; k < elements.resourceButtons.length; k += 1) {
          var btn = elements.resourceButtons[k];
          var isSelected = btn.getAttribute('data-resource-filter') === selected;
          btn.classList.toggle('is-active', isSelected);
          btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
        }
        render();
      });
    }

    if (elements.resetFiltersBtn) {
      elements.resetFiltersBtn.addEventListener('click', resetFilters);
    }
    if (elements.emptyResetBtn) {
      elements.emptyResetBtn.addEventListener('click', resetFilters);
    }

    render();

    return {
      getState: function () {
        return {
          query: state.query,
          resourceType: state.resourceType,
          status: state.status
        };
      },
      resetFilters: resetFilters,
      render: render
    };
  }

  var api = {
    normalizeText: normalizeText,
    parseTimeToMinutes: parseTimeToMinutes,
    sortDeparturesByTime: sortDeparturesByTime,
    filterDepartures: filterDepartures,
    computeSummary: computeSummary,
    getStatusMeta: getStatusMeta,
    validateAgendaData: validateAgendaData,
    initAgendaApp: initAgendaApp
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.AgendaDia = api;
  }

  if (typeof document !== 'undefined' && root && root.MOCK_AGENDA_DATA) {
    var boot = function () {
      initAgendaApp(document, root.MOCK_AGENDA_DATA);
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
