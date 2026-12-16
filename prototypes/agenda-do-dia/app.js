/**
 * Lógica isolada da tela "Agenda do dia — Central de Operação do Píer"
 * (Protótipo somente leitura com dados 100% fictícios).
 * Mantém funções puras exportáveis para testes automatizados e vinculação DOM segura.
 */
(function (root) {
  'use strict';

  var STATUS_META = {
    confirmada: { label: 'Confirmada', className: 'status-badge--confirmada', symbol: '●' },
    em_embarque: { label: 'Em embarque', className: 'status-badge--em_embarque', symbol: '▶' },
    pendente: { label: 'Pendente', className: 'status-badge--pendente', symbol: '▲' }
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

  function getShiftForTime(horario) {
    var minutes = parseTimeToMinutes(horario);
    return minutes < 12 * 60 ? 'manha' : 'tarde';
  }

  function getShiftLabel(shift) {
    return shift === 'manha' ? 'Manhã' : 'Tarde';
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
    var shift = activeFilters.shift || 'todos';

    var sorted = sortDeparturesByTime(departures);

    return sorted.filter(function (item) {
      if (resourceType !== 'todos' && item.recursoTipo !== resourceType) {
        return false;
      }
      if (status !== 'todos' && item.status !== status) {
        return false;
      }
      if (shift !== 'todos') {
        var itemShift = item.turno || getShiftForTime(item.horario);
        if (itemShift !== shift) {
          return false;
        }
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
            item.pontoEncontro,
            item.observacao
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

  function computeStatusCounts(departures) {
    var list = Array.isArray(departures) ? departures : [];
    var counts = {
      em_embarque: 0,
      confirmada: 0,
      pendente: 0
    };
    for (var i = 0; i < list.length; i += 1) {
      var st = list[i].status;
      if (Object.prototype.hasOwnProperty.call(counts, st)) {
        counts[st] += 1;
      }
    }
    return counts;
  }

  function computeShiftBreakdown(departures) {
    var list = Array.isArray(departures) ? departures : [];
    var breakdown = {
      manha: { total: 0, passageiros: 0 },
      tarde: { total: 0, passageiros: 0 }
    };
    for (var i = 0; i < list.length; i += 1) {
      var item = list[i];
      var bucket = (item.turno || getShiftForTime(item.horario)) === 'manha' ? 'manha' : 'tarde';
      breakdown[bucket].total += 1;
      breakdown[bucket].passageiros += Number(item.passageiros) || 0;
    }
    return breakdown;
  }

  function groupByLocation(departures) {
    var list = Array.isArray(departures) ? departures : [];
    var map = {};
    var order = [];

    for (var i = 0; i < list.length; i += 1) {
      var item = list[i];
      var loc = item.pontoEncontro || 'Ponto fictício não informado';
      if (!map[loc]) {
        map[loc] = {
          location: loc,
          departuresCount: 0,
          passengers: 0,
          hasBoarding: false
        };
        order.push(loc);
      }
      map[loc].departuresCount += 1;
      map[loc].passengers += Number(item.passageiros) || 0;
      if (item.status === 'em_embarque') {
        map[loc].hasBoarding = true;
      }
    }

    var result = [];
    for (var j = 0; j < order.length; j += 1) {
      result.push(map[order[j]]);
    }

    result.sort(function (a, b) {
      if (b.departuresCount !== a.departuresCount) {
        return b.departuresCount - a.departuresCount;
      }
      if (b.passengers !== a.passengers) {
        return b.passengers - a.passengers;
      }
      return a.location.localeCompare(b.location);
    });

    return result;
  }

  function selectPriorityDeparture(departures) {
    var sorted = sortDeparturesByTime(departures);
    if (sorted.length === 0) {
      return null;
    }
    for (var i = 0; i < sorted.length; i += 1) {
      if (sorted[i].status === 'em_embarque') {
        return sorted[i];
      }
    }
    return sorted[0];
  }

  function getStatusMeta(status) {
    return STATUS_META[status] || { label: String(status || 'Indefinido'), className: '', symbol: '•' };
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

  function clearChildren(node) {
    if (!node) {
      return;
    }
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function appendMobileLabel(doc, cell, labelText) {
    var label = createEl(doc, 'span', 'cell-mobile-label', labelText);
    label.setAttribute('aria-hidden', 'true');
    cell.appendChild(label);
  }

  function renderDepartureRow(doc, item, selectedId, onSelect) {
    var isSelected = selectedId && item.id === selectedId;
    var tr = doc.createElement('tr');
    tr.setAttribute('role', 'row');
    tr.setAttribute('data-departure-id', item.id || '');
    tr.setAttribute('data-resource-type', item.recursoTipo || '');
    tr.setAttribute('data-status', item.status || '');
    tr.className =
      'schedule-row schedule-row--' +
      (item.status || 'default') +
      (isSelected ? ' is-selected' : '');

    if (typeof onSelect === 'function') {
      tr.addEventListener('click', function () {
        onSelect(item.id);
      });
    }

    // Coluna 1: Horário
    var thTime = createEl(doc, 'th', 'time-cell');
    thTime.setAttribute('scope', 'row');
    thTime.setAttribute('role', 'rowheader');
    appendMobileLabel(doc, thTime, 'Horário');

    var selectBtn = createEl(doc, 'button', 'time-select-btn' + (isSelected ? ' is-selected' : ''));
    selectBtn.setAttribute('type', 'button');
    selectBtn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    selectBtn.setAttribute(
      'aria-label',
      'Consultar ficha da saída ' + item.horario + ' — ' + item.cliente
    );
    selectBtn.appendChild(createEl(doc, 'span', 'time-badge', item.horario));
    if (typeof onSelect === 'function') {
      selectBtn.addEventListener('click', function (event) {
        if (event && typeof event.stopPropagation === 'function') {
          event.stopPropagation();
        }
        onSelect(item.id);
      });
    }
    thTime.appendChild(selectBtn);

    var timeMeta = createEl(doc, 'div', 'time-meta');
    timeMeta.appendChild(createEl(doc, 'span', 'departure-id', item.id));
    var shiftName = getShiftLabel(item.turno || getShiftForTime(item.horario));
    timeMeta.appendChild(createEl(doc, 'span', 'shift-chip', shiftName));
    thTime.appendChild(timeMeta);
    tr.appendChild(thTime);

    // Coluna 2: Cliente fictício
    var tdClient = createEl(doc, 'td');
    tdClient.setAttribute('role', 'cell');
    appendMobileLabel(doc, tdClient, 'Cliente (fictício)');
    tdClient.appendChild(createEl(doc, 'div', 'cell-primary', item.cliente));
    var paxLabel = item.passageiros === 1 ? '1 passageiro fictício' : item.passageiros + ' passageiros fictícios';
    tdClient.appendChild(createEl(doc, 'div', 'cell-secondary', paxLabel));
    tr.appendChild(tdClient);

    // Coluna 3: Embarcação / Veículo fictício
    var tdResource = createEl(doc, 'td');
    tdResource.setAttribute('role', 'cell');
    appendMobileLabel(doc, tdResource, 'Embarcação / Veículo (fictício)');
    var badgeClass =
      item.recursoTipo === 'embarcacao'
        ? 'resource-badge resource-badge--embarcacao'
        : 'resource-badge resource-badge--veiculo';
    var typeLabel = item.recursoTipoLabel || (item.recursoTipo === 'embarcacao' ? 'Embarcação' : 'Veículo');
    var resourceBadge = createEl(doc, 'span', badgeClass);
    var resIcon = createEl(
      doc,
      'span',
      'resource-badge__icon resource-badge__icon--' + (item.recursoTipo === 'embarcacao' ? 'sea' : 'land'),
      ''
    );
    resIcon.setAttribute('aria-hidden', 'true');
    resourceBadge.appendChild(resIcon);
    resourceBadge.appendChild(createEl(doc, 'span', '', typeLabel));
    tdResource.appendChild(resourceBadge);
    tdResource.appendChild(createEl(doc, 'div', 'cell-primary', item.recursoNome));
    if (item.recursoCodigo) {
      tdResource.appendChild(createEl(doc, 'div', 'cell-secondary cell-code', 'Código: ' + item.recursoCodigo));
    }
    tr.appendChild(tdResource);

    // Coluna 4: Passeio e ponto de encontro
    var tdTour = createEl(doc, 'td');
    tdTour.setAttribute('role', 'cell');
    appendMobileLabel(doc, tdTour, 'Passeio & Ponto de encontro');
    tdTour.appendChild(createEl(doc, 'div', 'cell-primary', item.passeio || 'Roteiro fictício'));
    if (item.pontoEncontro) {
      tdTour.appendChild(createEl(doc, 'div', 'pier-location-tag', item.pontoEncontro));
    }
    if (item.observacao) {
      tdTour.appendChild(createEl(doc, 'div', 'cell-note', item.observacao));
    }
    tr.appendChild(tdTour);

    // Coluna 5: Status
    var tdStatus = createEl(doc, 'td', 'status-cell');
    tdStatus.setAttribute('role', 'cell');
    appendMobileLabel(doc, tdStatus, 'Status');
    var statusMeta = getStatusMeta(item.status);
    var statusBadge = createEl(doc, 'span', 'status-badge ' + statusMeta.className);
    var statusDot = createEl(doc, 'span', 'status-badge__dot', statusMeta.symbol);
    statusDot.setAttribute('aria-hidden', 'true');
    statusBadge.appendChild(statusDot);
    statusBadge.appendChild(createEl(doc, 'span', '', statusMeta.label));
    tdStatus.appendChild(statusBadge);
    tr.appendChild(tdStatus);

    return tr;
  }

  function renderInspector(doc, container, item) {
    if (!container) {
      return;
    }
    clearChildren(container);

    if (!item) {
      container.appendChild(
        createEl(
          doc,
          'p',
          'inspector-empty',
          'Nenhuma saída disponível para consulta com os filtros aplicados.'
        )
      );
      return;
    }

    var statusMeta = getStatusMeta(item.status);
    var topRow = createEl(doc, 'div', 'inspector-top');
    var timeWrap = createEl(doc, 'div', 'inspector-time-wrap');
    timeWrap.appendChild(createEl(doc, 'strong', 'inspector-time', item.horario));
    timeWrap.appendChild(createEl(doc, 'span', 'inspector-id', item.id));
    topRow.appendChild(timeWrap);

    var stBadge = createEl(doc, 'span', 'status-badge ' + statusMeta.className);
    var stDot = createEl(doc, 'span', 'status-badge__dot', statusMeta.symbol);
    stDot.setAttribute('aria-hidden', 'true');
    stBadge.appendChild(stDot);
    stBadge.appendChild(createEl(doc, 'span', '', statusMeta.label));
    topRow.appendChild(stBadge);
    container.appendChild(topRow);

    container.appendChild(createEl(doc, 'h3', 'inspector-tour', item.passeio || 'Roteiro fictício'));

    var list = createEl(doc, 'dl', 'inspector-dl');

    function addField(label, value, extraClass) {
      var row = createEl(doc, 'div', 'inspector-dl__row');
      row.appendChild(createEl(doc, 'dt', 'inspector-dl__label', label));
      row.appendChild(createEl(doc, 'dd', 'inspector-dl__value' + (extraClass ? ' ' + extraClass : ''), value));
      list.appendChild(row);
    }

    addField('Cliente (fictício)', item.cliente);
    addField(
      item.recursoTipo === 'embarcacao' ? 'Embarcação (fictícia)' : 'Veículo (fictício)',
      item.recursoNome + (item.recursoCodigo ? ' (' + item.recursoCodigo + ')' : '')
    );
    addField('Deck / Ponto de encontro', item.pontoEncontro || 'Não informado');
    if (item.embarqueJanela) {
      addField('Janela de embarque', item.embarqueJanela + ' (' + getShiftLabel(item.turno || getShiftForTime(item.horario)) + ')');
    }

    var paxText = item.capacidadeFicticia
      ? item.passageiros + ' de ' + item.capacidadeFicticia + ' lugares fictícios'
      : item.passageiros + ' passageiros fictícios';
    addField('Ocupação fictícia', paxText);

    container.appendChild(list);

    if (item.capacidadeFicticia && item.capacidadeFicticia > 0) {
      var pct = Math.min(100, Math.round((Number(item.passageiros || 0) / Number(item.capacidadeFicticia)) * 100));
      var meterWrap = createEl(doc, 'div', 'occupancy-meter');
      var meterHead = createEl(doc, 'div', 'occupancy-meter__head');
      meterHead.appendChild(createEl(doc, 'span', '', 'Lotação simulada'));
      meterHead.appendChild(createEl(doc, 'strong', '', pct + '%'));
      meterWrap.appendChild(meterHead);

      var track = createEl(doc, 'div', 'progress-track');
      track.setAttribute('aria-hidden', 'true');
      var fill = createEl(doc, 'div', 'progress-fill progress-fill--occupancy');
      if (fill.style) {
        fill.style.width = pct + '%';
      }
      track.appendChild(fill);
      meterWrap.appendChild(track);
      container.appendChild(meterWrap);
    }

    if (item.observacao) {
      var noteBox = createEl(doc, 'div', 'inspector-note');
      noteBox.appendChild(createEl(doc, 'span', 'inspector-note__label', 'Observação operacional'));
      noteBox.appendChild(createEl(doc, 'p', 'inspector-note__text', item.observacao));
      container.appendChild(noteBox);
    }
  }

  function renderPierLocations(doc, listEl, groupedLocations, totalFiltered) {
    if (!listEl) {
      return;
    }
    clearChildren(listEl);

    if (!groupedLocations.length) {
      listEl.appendChild(
        createEl(doc, 'li', 'location-list__empty', 'Nenhum deck ou ponto de encontro no filtro atual.')
      );
      return;
    }

    var denominator = totalFiltered > 0 ? totalFiltered : 1;
    for (var i = 0; i < groupedLocations.length; i += 1) {
      var entry = groupedLocations[i];
      var li = createEl(
        doc,
        'li',
        'location-item' + (entry.hasBoarding ? ' location-item--boarding' : '')
      );

      var top = createEl(doc, 'div', 'location-item__top');
      top.appendChild(createEl(doc, 'span', 'location-item__name', entry.location));
      var countLabel = entry.departuresCount === 1 ? '1 saída' : entry.departuresCount + ' saídas';
      top.appendChild(
        createEl(doc, 'span', 'location-item__meta', countLabel + ' • ' + entry.passengers + ' pax')
      );
      li.appendChild(top);

      var track = createEl(doc, 'div', 'progress-track progress-track--thin');
      track.setAttribute('aria-hidden', 'true');
      var fill = createEl(
        doc,
        'div',
        'progress-fill ' + (entry.hasBoarding ? 'progress-fill--boarding' : 'progress-fill--location')
      );
      var pct = Math.max(12, Math.round((entry.departuresCount / denominator) * 100));
      if (fill.style) {
        fill.style.width = pct + '%';
      }
      track.appendChild(fill);
      li.appendChild(track);

      listEl.appendChild(li);
    }
  }

  function renderSpotlight(elements, item, hasFilters) {
    if (!elements.spotlightCard) {
      return;
    }
    if (!item) {
      elements.spotlightCard.classList.toggle('is-empty', true);
      if (elements.spotlightKicker) {
        elements.spotlightKicker.textContent = 'Sem saídas no filtro';
      }
      if (elements.spotlightId) {
        elements.spotlightId.textContent = '--';
      }
      if (elements.spotlightTime) {
        elements.spotlightTime.textContent = '--:--';
      }
      if (elements.spotlightWindow) {
        elements.spotlightWindow.textContent = 'Ajuste os filtros abaixo';
      }
      if (elements.spotlightHeading) {
        elements.spotlightHeading.textContent = 'Nenhuma saída corresponde à busca atual';
      }
      if (elements.spotlightClient) {
        elements.spotlightClient.textContent = 'Limpe os filtros para retomar a visão completa da operação do píer.';
      }
      if (elements.spotlightResource) {
        elements.spotlightResource.textContent = 'Filtro ativo';
      }
      if (elements.spotlightLocation) {
        elements.spotlightLocation.textContent = '0 resultados';
      }
      if (elements.spotlightNote) {
        elements.spotlightNote.textContent = '';
      }
      return;
    }

    elements.spotlightCard.classList.toggle('is-empty', false);
    var isBoarding = item.status === 'em_embarque';
    elements.spotlightCard.classList.toggle('is-boarding', isBoarding);

    if (elements.spotlightKicker) {
      if (isBoarding) {
        elements.spotlightKicker.textContent = 'Embarque em andamento agora';
      } else {
        elements.spotlightKicker.textContent = hasFilters ? 'Próxima saída no filtro' : 'Próxima saída programada';
      }
    }
    if (elements.spotlightId) {
      elements.spotlightId.textContent = item.id + ' • ' + getStatusMeta(item.status).label;
    }
    if (elements.spotlightTime) {
      elements.spotlightTime.textContent = item.horario;
    }
    if (elements.spotlightWindow) {
      elements.spotlightWindow.textContent = item.embarqueJanela
        ? 'Janela ' + item.embarqueJanela
        : getShiftLabel(item.turno || getShiftForTime(item.horario));
    }
    if (elements.spotlightHeading) {
      elements.spotlightHeading.textContent = item.passeio || 'Roteiro fictício';
    }
    if (elements.spotlightClient) {
      elements.spotlightClient.textContent =
        item.cliente + ' • ' + item.passageiros + ' passageiros fictícios';
    }
    if (elements.spotlightResource) {
      elements.spotlightResource.textContent =
        item.recursoNome + (item.recursoCodigo ? ' (' + item.recursoCodigo + ')' : '');
    }
    if (elements.spotlightLocation) {
      elements.spotlightLocation.textContent = item.pontoEncontro || 'Píer fictício';
    }
    if (elements.spotlightNote) {
      elements.spotlightNote.textContent = item.observacao || '';
    }
  }

  function renderStatusSummary(doc, container, statusCounts) {
    if (!container) {
      return;
    }
    clearChildren(container);

    var defs = [
      { key: 'em_embarque', label: 'em embarque', cls: 'status-mini--em_embarque' },
      { key: 'confirmada', label: 'confirmadas', cls: 'status-mini--confirmada' },
      { key: 'pendente', label: 'pendentes', cls: 'status-mini--pendente' }
    ];

    for (var i = 0; i < defs.length; i += 1) {
      var def = defs[i];
      var count = statusCounts[def.key] || 0;
      var chip = createEl(doc, 'span', 'status-mini ' + def.cls, count + ' ' + def.label);
      container.appendChild(chip);
    }
  }

  function initAgendaApp(doc, data) {
    if (!doc) {
      return null;
    }

    var validation = validateAgendaData(data);
    if (!validation.valid) {
      throw new Error(validation.reason);
    }

    var priorityInitial = selectPriorityDeparture(data.departures);

    var state = {
      query: '',
      resourceType: 'todos',
      shift: 'todos',
      status: 'todos',
      selectedId: priorityInitial ? priorityInitial.id : null
    };

    var elements = {
      environmentBadge: doc.getElementById('environment-badge'),
      readonlyBadge: doc.getElementById('readonly-badge'),
      dateLabel: doc.getElementById('agenda-date-label'),
      pierClockLabel: doc.getElementById('pier-clock-label'),
      pierConditionLabel: doc.getElementById('pier-condition-label'),
      visibleCountPill: doc.getElementById('visible-count-pill'),
      kpiTotal: doc.getElementById('kpi-total'),
      kpiTotalHint: doc.getElementById('kpi-total-hint'),
      kpiEmbarcacoes: doc.getElementById('kpi-embarcacoes'),
      kpiVeiculos: doc.getElementById('kpi-veiculos'),
      kpiPassageiros: doc.getElementById('kpi-passageiros'),
      kpiPassageirosHint: doc.getElementById('kpi-passageiros-hint'),
      spotlightCard: doc.getElementById('spotlight-card'),
      spotlightKicker: doc.getElementById('spotlight-kicker'),
      spotlightId: doc.getElementById('spotlight-id'),
      spotlightTime: doc.getElementById('spotlight-time'),
      spotlightWindow: doc.getElementById('spotlight-window'),
      spotlightHeading: doc.getElementById('spotlight-heading'),
      spotlightClient: doc.getElementById('spotlight-client'),
      spotlightResource: doc.getElementById('spotlight-resource'),
      spotlightLocation: doc.getElementById('spotlight-location'),
      spotlightNote: doc.getElementById('spotlight-note'),
      searchInput: doc.getElementById('search-input'),
      statusFilter: doc.getElementById('status-filter'),
      resourceButtons: doc.querySelectorAll('[data-resource-filter]'),
      shiftButtons: doc.querySelectorAll('[data-shift-filter]'),
      resetFiltersBtn: doc.getElementById('reset-filters-btn'),
      emptyResetBtn: doc.getElementById('empty-reset-btn'),
      statusCountsSummary: doc.getElementById('status-counts-summary'),
      tableWrapper: doc.getElementById('table-wrapper'),
      tbody: doc.getElementById('departures-tbody'),
      emptyState: doc.getElementById('empty-state'),
      inspectorBody: doc.getElementById('inspector-body'),
      pierLocationsList: doc.getElementById('pier-locations-list'),
      shiftMorningMeta: doc.getElementById('shift-morning-meta'),
      shiftAfternoonMeta: doc.getElementById('shift-afternoon-meta'),
      shiftMorningBar: doc.getElementById('shift-morning-bar'),
      shiftAfternoonBar: doc.getElementById('shift-afternoon-bar')
    };

    if (elements.environmentBadge && data.environmentLabel) {
      elements.environmentBadge.textContent = data.environmentLabel;
    }
    if (elements.readonlyBadge && data.readOnlyLabel) {
      elements.readonlyBadge.textContent = data.readOnlyLabel;
    }
    if (elements.dateLabel && data.referenceDateLabel) {
      elements.dateLabel.textContent = data.referenceDateLabel + ' (data fictícia de demonstração)';
    }
    if (elements.pierClockLabel && data.operationalClock) {
      elements.pierClockLabel.textContent = data.operationalClock + ' (horário fictício)';
    }
    if (elements.pierConditionLabel && data.pierConditionLabel) {
      elements.pierConditionLabel.textContent = data.pierConditionLabel;
    }

    var totalDaySummary = computeSummary(data.departures);
    var totalDayCount = totalDaySummary.total;
    var totalDayPassengers = totalDaySummary.passageiros;

    function hasActiveFilters() {
      return (
        Boolean(state.query.trim()) ||
        state.resourceType !== 'todos' ||
        state.shift !== 'todos' ||
        state.status !== 'todos'
      );
    }

    function selectDeparture(id) {
      state.selectedId = id;
      render();
    }

    function render() {
      var filtered = filterDepartures(data.departures, state);
      var summary = computeSummary(filtered);
      var statusCounts = computeStatusCounts(filtered);
      var shiftBreakdown = computeShiftBreakdown(filtered);
      var locations = groupByLocation(filtered);
      var priorityItem = selectPriorityDeparture(filtered);

      var selectedItem = null;
      for (var s = 0; s < filtered.length; s += 1) {
        if (filtered[s].id === state.selectedId) {
          selectedItem = filtered[s];
          break;
        }
      }
      if (!selectedItem && filtered.length > 0) {
        selectedItem = priorityItem || filtered[0];
        state.selectedId = selectedItem.id;
      }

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

      renderSpotlight(elements, priorityItem, hasActiveFilters());
      renderStatusSummary(doc, elements.statusCountsSummary, statusCounts);

      if (elements.tbody) {
        clearChildren(elements.tbody);
        for (var i = 0; i < filtered.length; i += 1) {
          elements.tbody.appendChild(
            renderDepartureRow(doc, filtered[i], state.selectedId, selectDeparture)
          );
        }
      }

      renderInspector(doc, elements.inspectorBody, selectedItem);
      renderPierLocations(doc, elements.pierLocationsList, locations, summary.total);

      var totalForPct = summary.total > 0 ? summary.total : 1;
      var morningPct = Math.round((shiftBreakdown.manha.total / totalForPct) * 100);
      var afternoonPct = Math.round((shiftBreakdown.tarde.total / totalForPct) * 100);

      if (elements.shiftMorningMeta) {
        elements.shiftMorningMeta.textContent =
          shiftBreakdown.manha.total +
          (shiftBreakdown.manha.total === 1 ? ' saída' : ' saídas') +
          ' • ' +
          shiftBreakdown.manha.passageiros +
          ' pax';
      }
      if (elements.shiftAfternoonMeta) {
        elements.shiftAfternoonMeta.textContent =
          shiftBreakdown.tarde.total +
          (shiftBreakdown.tarde.total === 1 ? ' saída' : ' saídas') +
          ' • ' +
          shiftBreakdown.tarde.passageiros +
          ' pax';
      }
      if (elements.shiftMorningBar && elements.shiftMorningBar.style) {
        elements.shiftMorningBar.style.width = morningPct + '%';
      }
      if (elements.shiftAfternoonBar && elements.shiftAfternoonBar.style) {
        elements.shiftAfternoonBar.style.width = afternoonPct + '%';
      }

      var isEmpty = filtered.length === 0;
      if (elements.tableWrapper) {
        elements.tableWrapper.hidden = isEmpty;
      }
      if (elements.emptyState) {
        elements.emptyState.hidden = !isEmpty;
      }
    }

    function syncButtonGroup(buttons, attrName, activeValue) {
      if (!buttons) {
        return;
      }
      for (var i = 0; i < buttons.length; i += 1) {
        var btn = buttons[i];
        var isActive = btn.getAttribute(attrName) === activeValue;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      }
    }

    function resetFilters() {
      state.query = '';
      state.resourceType = 'todos';
      state.shift = 'todos';
      state.status = 'todos';
      state.selectedId = priorityInitial ? priorityInitial.id : null;

      if (elements.searchInput) {
        elements.searchInput.value = '';
      }
      if (elements.statusFilter) {
        elements.statusFilter.value = 'todos';
      }
      syncButtonGroup(elements.resourceButtons, 'data-resource-filter', 'todos');
      syncButtonGroup(elements.shiftButtons, 'data-shift-filter', 'todos');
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
        syncButtonGroup(elements.resourceButtons, 'data-resource-filter', selected);
        render();
      });
    }

    for (var m = 0; m < elements.shiftButtons.length; m += 1) {
      elements.shiftButtons[m].addEventListener('click', function (event) {
        var clicked = event.currentTarget;
        var selected = clicked.getAttribute('data-shift-filter') || 'todos';
        state.shift = selected;
        syncButtonGroup(elements.shiftButtons, 'data-shift-filter', selected);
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
          shift: state.shift,
          status: state.status,
          selectedId: state.selectedId
        };
      },
      selectDeparture: selectDeparture,
      resetFilters: resetFilters,
      render: render
    };
  }

  var api = {
    normalizeText: normalizeText,
    parseTimeToMinutes: parseTimeToMinutes,
    getShiftForTime: getShiftForTime,
    sortDeparturesByTime: sortDeparturesByTime,
    filterDepartures: filterDepartures,
    computeSummary: computeSummary,
    computeStatusCounts: computeStatusCounts,
    computeShiftBreakdown: computeShiftBreakdown,
    groupByLocation: groupByLocation,
    selectPriorityDeparture: selectPriorityDeparture,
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
