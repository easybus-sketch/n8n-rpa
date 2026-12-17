/**
 * Lógica isolada da tela "Agenda do dia — Central de Operação do Píer"
 * (Protótipo somente leitura com dados 100% fictícios).
 * Mantém funções puras exportáveis para testes automatizados e manipulação DOM acessível.
 */
(function (root) {
  'use strict';

  var STATUS_META = {
    em_embarque: { label: 'Em embarque', className: 'status-badge--em_embarque', symbol: '▶' },
    confirmada: { label: 'Confirmada', className: 'status-badge--confirmada', symbol: '●' },
    pendente: { label: 'Pendente', className: 'status-badge--pendente', symbol: '▲' },
    em_rota: { label: 'Em rota', className: 'status-badge--em_rota', symbol: '✓' }
  };

  var PERIOD_DEFS = [
    { key: 'manha', label: 'Manhã', windowLabel: '06:00 – 11:59' },
    { key: 'tarde', label: 'Tarde', windowLabel: '12:00 – 17:59' },
    { key: 'noite', label: 'Noite', windowLabel: '18:00 – 23:59' }
  ];

  var MODULE_META = {
    agenda: { key: 'agenda', label: 'Agenda', title: 'Agenda do dia' },
    reservas: { key: 'reservas', label: 'Reservas', title: 'Reservas' },
    clientes: { key: 'clientes', label: 'Clientes', title: 'Clientes' },
    embarcacoes: { key: 'embarcacoes', label: 'Embarcações', title: 'Embarcações' },
    financeiro: { key: 'financeiro', label: 'Financeiro', title: 'Financeiro' },
    configuracoes: { key: 'configuracoes', label: 'Configurações', title: 'Configurações' }
  };

  var MODULE_ORDER = ['agenda', 'reservas', 'clientes', 'embarcacoes', 'financeiro', 'configuracoes'];

  function getModuleMeta(moduleKey) {
    return MODULE_META[moduleKey] || MODULE_META.agenda;
  }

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
    if (minutes < 12 * 60) {
      return 'manha';
    }
    if (minutes < 18 * 60) {
      return 'tarde';
    }
    return 'noite';
  }

  function getShiftLabel(shift) {
    if (shift === 'manha') {
      return 'Manhã';
    }
    if (shift === 'tarde') {
      return 'Tarde';
    }
    return 'Noite';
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

  function isPastDeparture(item, referenceClock) {
    if (!item || !referenceClock) {
      return false;
    }
    var itemMin = parseTimeToMinutes(item.horario);
    var refMin = parseTimeToMinutes(referenceClock);
    if (itemMin === Number.MAX_SAFE_INTEGER || refMin === Number.MAX_SAFE_INTEGER) {
      return false;
    }
    return itemMin < refMin;
  }

  function formatCountdown(departureTime, referenceClock) {
    var depMin = parseTimeToMinutes(departureTime);
    var refMin = parseTimeToMinutes(referenceClock);
    if (depMin === Number.MAX_SAFE_INTEGER || refMin === Number.MAX_SAFE_INTEGER) {
      return '';
    }
    var diff = depMin - refMin;
    if (diff <= 0) {
      return 'agora';
    }
    if (diff < 60) {
      return 'em ' + diff + ' min';
    }
    var hours = Math.floor(diff / 60);
    var mins = diff % 60;
    return mins > 0 ? 'em ' + hours + 'h' + (mins < 10 ? '0' + mins : mins) : 'em ' + hours + 'h';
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
            item.passeio,
            item.cliente,
            item.recursoNome,
            item.recursoTipoLabel,
            item.recursoCodigo,
            item.responsavel,
            item.pontoEncontro,
            item.pendencia,
            item.proximaAcao,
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

  function computeOccupancy(item) {
    var pax = Math.max(0, Number(item && item.passageiros) || 0);
    var cap = Math.max(0, Number(item && (item.capacidade || item.capacidadeFicticia)) || 0);
    var vacancies = Math.max(0, cap - pax);
    var pct = cap > 0 ? Math.min(100, Math.round((pax / cap) * 100)) : 0;
    return {
      passageiros: pax,
      capacidade: cap,
      vagas: vacancies,
      percentual: pct,
      lotado: cap > 0 && vacancies === 0
    };
  }

  function computeSummary(departures) {
    var list = Array.isArray(departures) ? departures : [];
    var seenFleet = {};
    var summary = {
      total: list.length,
      embarcacoes: 0,
      veiculos: 0,
      passageiros: 0,
      capacidade: 0,
      vagas: 0,
      ocupacaoPct: 0,
      pendentes: 0,
      shifts: { manha: 0, tarde: 0, noite: 0 }
    };

    for (var i = 0; i < list.length; i += 1) {
      var item = list[i];
      var fleetKey = item.recursoCodigo || item.recursoNome || ('__item_' + i);
      if (!seenFleet[fleetKey]) {
        seenFleet[fleetKey] = true;
        if (item.recursoTipo === 'embarcacao') {
          summary.embarcacoes += 1;
        } else if (item.recursoTipo === 'veiculo') {
          summary.veiculos += 1;
        }
      }
      var occ = computeOccupancy(item);
      summary.passageiros += occ.passageiros;
      summary.capacidade += occ.capacidade;
      summary.vagas += occ.vagas;

      if (item.status === 'pendente' || Boolean(item.pendencia && String(item.pendencia).trim())) {
        summary.pendentes += 1;
      }

      var shift = item.turno || getShiftForTime(item.horario);
      if (Object.prototype.hasOwnProperty.call(summary.shifts, shift)) {
        summary.shifts[shift] += 1;
      }
    }

    summary.ocupacaoPct =
      summary.capacidade > 0 ? Math.min(100, Math.round((summary.passageiros / summary.capacidade) * 100)) : 0;

    return summary;
  }

  function groupByPeriod(departures) {
    var sorted = sortDeparturesByTime(departures);
    var buckets = { manha: [], tarde: [], noite: [] };

    for (var i = 0; i < sorted.length; i += 1) {
      var item = sorted[i];
      var shift = item.turno || getShiftForTime(item.horario);
      if (buckets[shift]) {
        buckets[shift].push(item);
      } else {
        buckets.noite.push(item);
      }
    }

    var groups = [];
    for (var j = 0; j < PERIOD_DEFS.length; j += 1) {
      var def = PERIOD_DEFS[j];
      groups.push({
        key: def.key,
        label: def.label,
        windowLabel: def.windowLabel,
        items: buckets[def.key]
      });
    }
    return groups;
  }

  /**
   * Seleciona a próxima saída estritamente >= ao horário simulado (nunca retorna saída passada).
   * Escolhe sempre a próxima cronologicamente; usa status "em_embarque" apenas como desempate
   * quando houver mais de uma saída no mesmo horário mais próximo.
   */
  function selectNextDeparture(departures, referenceClock) {
    var sorted = sortDeparturesByTime(departures);
    if (sorted.length === 0) {
      return null;
    }

    var refMin = referenceClock ? parseTimeToMinutes(referenceClock) : 0;
    if (refMin === Number.MAX_SAFE_INTEGER) {
      refMin = 0;
    }

    var upcoming = [];
    for (var i = 0; i < sorted.length; i += 1) {
      var depMin = parseTimeToMinutes(sorted[i].horario);
      if (depMin >= refMin && sorted[i].status !== 'em_rota') {
        upcoming.push(sorted[i]);
      }
    }

    if (upcoming.length === 0) {
      return null;
    }

    var earliestMin = parseTimeToMinutes(upcoming[0].horario);
    for (var j = 0; j < upcoming.length; j += 1) {
      if (parseTimeToMinutes(upcoming[j].horario) !== earliestMin) {
        break;
      }
      if (upcoming[j].status === 'em_embarque') {
        return upcoming[j];
      }
    }

    return upcoming[0];
  }

  function getPendingExceptions(departures) {
    var sorted = sortDeparturesByTime(departures);
    var list = [];
    for (var i = 0; i < sorted.length; i += 1) {
      var item = sorted[i];
      if (item.status === 'pendente' || Boolean(item.pendencia && String(item.pendencia).trim())) {
        list.push(item);
      }
    }
    return list;
  }

  function getStatusMeta(status) {
    return STATUS_META[status] || { label: String(status || 'Indefinido'), className: '', symbol: '•' };
  }

  function buildFleetSummary(departures) {
    var sorted = sortDeparturesByTime(departures);
    var byKey = {};
    var order = [];

    for (var i = 0; i < sorted.length; i += 1) {
      var item = sorted[i];
      var key = item.recursoCodigo || item.recursoNome;
      if (!byKey[key]) {
        byKey[key] = {
          codigo: item.recursoCodigo || '',
          nome: item.recursoNome,
          tipo: item.recursoTipo,
          tipoLabel: item.recursoTipoLabel || (item.recursoTipo === 'embarcacao' ? 'Embarcação' : 'Veículo'),
          responsavel: item.responsavel,
          capacidadeUnit: Math.max(0, Number(item.capacidade) || 0),
          passageirosTotal: 0,
          capacidadeTotal: 0,
          saidas: []
        };
        order.push(key);
      }
      var entry = byKey[key];
      var occ = computeOccupancy(item);
      entry.passageirosTotal += occ.passageiros;
      entry.capacidadeTotal += occ.capacidade;
      entry.saidas.push(item);
    }

    var result = [];
    for (var j = 0; j < order.length; j += 1) {
      result.push(byKey[order[j]]);
    }
    return result;
  }

  function formatBRL(value) {
    var num = Math.max(0, Math.round(Number(value) || 0));
    var str = String(num).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return 'R$ ' + str + ',00';
  }

  function buildFinanceSummary(departures) {
    var tarifaEmbarcacao = 180;
    var tarifaVeiculo = 120;
    var sorted = sortDeparturesByTime(departures);
    var totalPrevisto = 0;
    var confirmadoTotal = 0;
    var pendenteTotal = 0;
    var items = [];

    for (var i = 0; i < sorted.length; i += 1) {
      var dep = sorted[i];
      var occ = computeOccupancy(dep);
      var tarifaSimulada = dep.recursoTipo === 'embarcacao' ? tarifaEmbarcacao : tarifaVeiculo;
      var valorSimulado = occ.passageiros * tarifaSimulada;
      var isPending = dep.status === 'pendente' || Boolean(dep.pendencia && String(dep.pendencia).trim());
      totalPrevisto += valorSimulado;
      if (isPending) {
        pendenteTotal += valorSimulado;
      } else {
        confirmadoTotal += valorSimulado;
      }
      items.push({
        id: dep.id,
        horario: dep.horario,
        passeio: dep.passeio,
        cliente: dep.cliente,
        status: dep.status,
        passageiros: occ.passageiros,
        valorSimulado: valorSimulado,
        situacao: isPending ? 'Aguardando conferência' : 'Previsto confirmado',
        isPending: isPending
      });
    }

    return {
      tarifaEmbarcacao: tarifaEmbarcacao,
      tarifaVeiculo: tarifaVeiculo,
      totalPrevisto: totalPrevisto,
      confirmadoTotal: confirmadoTotal,
      pendenteTotal: pendenteTotal,
      items: items
    };
  }

  function validateAgendaData(data) {
    if (!data || data.isMockData !== true || !Array.isArray(data.departures)) {
      return { valid: false, reason: 'Conjunto de dados fictícios inválido ou ausente.' };
    }
    for (var i = 0; i < data.departures.length; i += 1) {
      var dep = data.departures[i];
      if (!dep.horario || !dep.cliente || !dep.recursoNome || !dep.recursoTipo || !dep.responsavel) {
        return {
          valid: false,
          reason: 'Saída sem campos obrigatórios (horário, cliente, recurso ou responsável).'
        };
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

  function buildStatusBadge(doc, status) {
    var meta = getStatusMeta(status);
    var badge = createEl(doc, 'span', 'status-badge ' + meta.className);
    var icon = createEl(doc, 'span', 'status-badge__icon', meta.symbol);
    icon.setAttribute('aria-hidden', 'true');
    badge.appendChild(icon);
    badge.appendChild(createEl(doc, 'span', '', meta.label));
    return badge;
  }

  function formatVacanciesText(occ) {
    if (occ.lotado) {
      return 'Lotado';
    }
    return occ.vagas === 1 ? '1 vaga' : occ.vagas + ' vagas';
  }

  function renderNowMarker(doc, clock) {
    var li = createEl(doc, 'li', 'now-marker');
    li.setAttribute('data-now-marker', 'true');
    li.setAttribute('aria-label', 'Horário simulado atual: ' + clock);
    li.appendChild(createEl(doc, 'span', 'now-marker__pill', clock + ' · Agora'));
    var line = createEl(doc, 'span', 'now-marker__line');
    line.setAttribute('aria-hidden', 'true');
    li.appendChild(line);
    return li;
  }

  function renderDepartureCard(doc, item, options) {
    var isSelected = Boolean(options.selectedId && item.id === options.selectedId);
    var isNext = Boolean(options.nextDepartureId && item.id === options.nextDepartureId);
    var isPast = isPastDeparture(item, options.referenceClock);
    var occ = computeOccupancy(item);

    var liClass = 'timeline-item timeline-item--' + (item.status || 'default');
    if (isNext) {
      liClass += ' timeline-item--next';
    }
    var li = createEl(doc, 'li', liClass);

    var cardClass = 'departure-card departure-card--' + (item.status || 'default');
    if (isNext) {
      cardClass += ' departure-card--next';
    }
    if (isPast) {
      cardClass += ' departure-card--past';
    }
    if (isSelected) {
      cardClass += ' is-selected';
    }

    var btn = createEl(doc, 'button', cardClass);
    btn.setAttribute('type', 'button');
    btn.setAttribute('data-departure-id', item.id || '');
    btn.setAttribute('data-resource-type', item.recursoTipo || '');
    btn.setAttribute('data-status', item.status || '');
    btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');

    if (typeof options.onSelect === 'function') {
      btn.addEventListener('click', function () {
        options.onSelect(item.id, { openDrawer: true, triggerEl: btn });
      });
    }

    // 1. Horário grande
    var timeWrap = createEl(doc, 'span', 'dep-time');
    timeWrap.appendChild(createEl(doc, 'strong', 'dep-time__value', item.horario));
    timeWrap.appendChild(createEl(doc, 'span', 'dep-time__code', item.id));
    btn.appendChild(timeWrap);

    // 2. Status com texto e ícone (+ etiqueta Próxima saída se aplicável)
    var statusWrap = createEl(doc, 'span', 'dep-status');
    statusWrap.appendChild(buildStatusBadge(doc, item.status));
    if (isNext) {
      statusWrap.appendChild(createEl(doc, 'span', 'next-tag', 'Próxima saída'));
    } else if (isPast) {
      statusWrap.appendChild(createEl(doc, 'span', 'past-tag', 'Horário decorrido'));
    }
    btn.appendChild(statusWrap);

    // 3. Passeio e cliente
    var headingWrap = createEl(doc, 'span', 'dep-heading');
    headingWrap.appendChild(createEl(doc, 'strong', 'dep-tour', item.passeio || 'Roteiro operacional'));
    headingWrap.appendChild(createEl(doc, 'span', 'dep-client', item.cliente));
    btn.appendChild(headingWrap);

    // 4. Embarcação/veículo
    var resourceWrap = createEl(doc, 'span', 'dep-resource');
    var resTypeLabel = item.recursoTipoLabel || (item.recursoTipo === 'embarcacao' ? 'Embarcação' : 'Veículo');
    var resTag = createEl(
      doc,
      'span',
      'resource-tag resource-tag--' + (item.recursoTipo === 'embarcacao' ? 'embarcacao' : 'veiculo'),
      resTypeLabel
    );
    resourceWrap.appendChild(resTag);
    resourceWrap.appendChild(createEl(doc, 'span', 'dep-resource__name', item.recursoNome));
    if (item.recursoCodigo) {
      resourceWrap.appendChild(createEl(doc, 'span', 'dep-resource__code', item.recursoCodigo));
    }
    btn.appendChild(resourceWrap);

    // 5. Responsável
    var ownerWrap = createEl(doc, 'span', 'dep-owner');
    ownerWrap.appendChild(createEl(doc, 'span', 'dep-owner__prefix', 'Resp.: '));
    ownerWrap.appendChild(createEl(doc, 'span', 'dep-owner__name', item.responsavel));
    btn.appendChild(ownerWrap);

    // 6. Ocupação/capacidade com barra e vagas
    var occWrap = createEl(doc, 'span', 'dep-occupancy');
    occWrap.appendChild(createEl(doc, 'span', 'occ-numbers', occ.passageiros + '/' + occ.capacidade));
    var track = createEl(doc, 'span', 'occ-track');
    track.setAttribute('aria-hidden', 'true');
    var fill = createEl(doc, 'span', 'occ-fill' + (occ.lotado ? ' occ-fill--full' : ''));
    if (fill.style) {
      fill.style.width = occ.percentual + '%';
    }
    track.appendChild(fill);
    occWrap.appendChild(track);
    occWrap.appendChild(
      createEl(doc, 'span', 'occ-vacancies' + (occ.lotado ? ' occ-vacancies--full' : ''), formatVacanciesText(occ))
    );
    btn.appendChild(occWrap);

    // 7. Ponto de encontro
    var locWrap = createEl(doc, 'span', 'dep-location');
    var locPin = createEl(doc, 'span', 'dep-location__icon', '◉');
    locPin.setAttribute('aria-hidden', 'true');
    locWrap.appendChild(locPin);
    locWrap.appendChild(createEl(doc, 'span', 'dep-location__text', item.pontoEncontro || 'Píer Central'));
    btn.appendChild(locWrap);

    // 8. Pendência e próxima ação (quando aplicável)
    var hasPending = Boolean(item.pendencia && String(item.pendencia).trim());
    var hasAction = Boolean(item.proximaAcao && String(item.proximaAcao).trim());
    if (hasPending || hasAction) {
      var alertWrap = createEl(
        doc,
        'span',
        'dep-alert ' + (hasPending ? 'dep-alert--pending' : 'dep-alert--action')
      );
      if (hasPending) {
        alertWrap.appendChild(createEl(doc, 'span', 'dep-alert__pending', 'Pendência: ' + item.pendencia));
      }
      if (hasAction) {
        alertWrap.appendChild(createEl(doc, 'span', 'dep-alert__action', 'Próxima ação: ' + item.proximaAcao));
      }
      btn.appendChild(alertWrap);
    }

    li.appendChild(btn);
    return li;
  }

  function renderTimeline(doc, container, departures, options) {
    if (!container) {
      return;
    }
    clearChildren(container);

    var groups = groupByPeriod(departures);
    var refClock = options.referenceClock || '';
    var refMin = refClock ? parseTimeToMinutes(refClock) : Number.MAX_SAFE_INTEGER;
    var refShift = refClock ? getShiftForTime(refClock) : '';

    for (var i = 0; i < groups.length; i += 1) {
      var group = groups[i];
      if (!group.items.length) {
        continue;
      }

      var section = createEl(doc, 'section', 'period-group');
      section.setAttribute('data-period-group', group.key);
      var headingId = 'period-heading-' + group.key;
      section.setAttribute('aria-labelledby', headingId);

      var header = createEl(doc, 'div', 'period-group__header');
      var titleWrap = createEl(doc, 'div', 'period-group__title-wrap');
      var h3 = createEl(doc, 'h3', 'period-group__title', group.label);
      h3.id = headingId;
      titleWrap.appendChild(h3);
      titleWrap.appendChild(createEl(doc, 'span', 'period-group__window', group.windowLabel));
      header.appendChild(titleWrap);

      var groupSummary = computeSummary(group.items);
      var countWord = groupSummary.total === 1 ? 'saída' : 'saídas';
      header.appendChild(
        createEl(
          doc,
          'span',
          'period-group__meta',
          groupSummary.total + ' ' + countWord + ' · ' + groupSummary.passageiros + '/' + groupSummary.capacidade + ' pax'
        )
      );
      section.appendChild(header);

      var ol = createEl(doc, 'ol', 'timeline-list');
      var insertedNowMarker = false;
      var shouldInsertNow = Boolean(refClock && group.key === refShift);

      for (var j = 0; j < group.items.length; j += 1) {
        var item = group.items[j];
        var itemMin = parseTimeToMinutes(item.horario);
        if (shouldInsertNow && !insertedNowMarker && itemMin >= refMin) {
          ol.appendChild(renderNowMarker(doc, refClock));
          insertedNowMarker = true;
        }
        ol.appendChild(renderDepartureCard(doc, item, options));
      }

      if (shouldInsertNow && !insertedNowMarker) {
        ol.appendChild(renderNowMarker(doc, refClock));
      }

      section.appendChild(ol);
      container.appendChild(section);
    }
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

    var occ = computeOccupancy(item);

    var top = createEl(doc, 'div', 'inspector-top');
    var timeBlock = createEl(doc, 'div', 'inspector-time-block');
    timeBlock.appendChild(createEl(doc, 'strong', 'inspector-time', item.horario));
    timeBlock.appendChild(createEl(doc, 'span', 'inspector-id', item.id));
    top.appendChild(timeBlock);
    top.appendChild(buildStatusBadge(doc, item.status));
    container.appendChild(top);

    container.appendChild(createEl(doc, 'h3', 'inspector-tour', item.passeio || 'Roteiro operacional'));
    container.appendChild(createEl(doc, 'p', 'inspector-client', item.cliente));

    var hasPending = Boolean(item.pendencia && String(item.pendencia).trim());
    var hasAction = Boolean(item.proximaAcao && String(item.proximaAcao).trim());
    if (hasPending || hasAction) {
      var alertBox = createEl(
        doc,
        'div',
        'inspector-alert-box' + (!hasPending ? ' inspector-alert-box--action-only' : '')
      );
      if (hasPending) {
        alertBox.appendChild(createEl(doc, 'span', 'inspector-alert-box__label', 'Pendência aberta'));
        alertBox.appendChild(createEl(doc, 'p', 'inspector-alert-box__text', item.pendencia));
      }
      if (hasAction) {
        alertBox.appendChild(createEl(doc, 'span', 'inspector-alert-box__label', 'Próxima ação'));
        alertBox.appendChild(createEl(doc, 'p', 'inspector-alert-box__text', item.proximaAcao));
      }
      container.appendChild(alertBox);
    }

    var occBox = createEl(doc, 'div', 'inspector-occupancy');
    var occTop = createEl(doc, 'div', 'inspector-occupancy__top');
    occTop.appendChild(
      createEl(doc, 'strong', '', occ.passageiros + ' / ' + occ.capacidade + ' passageiros (' + occ.percentual + '%)')
    );
    occTop.appendChild(createEl(doc, 'span', '', formatVacanciesText(occ)));
    occBox.appendChild(occTop);

    var occTrack = createEl(doc, 'div', 'inspector-occupancy__track');
    occTrack.setAttribute('aria-hidden', 'true');
    var occFill = createEl(doc, 'div', 'inspector-occupancy__fill' + (occ.lotado ? ' inspector-occupancy__fill--full' : ''));
    if (occFill.style) {
      occFill.style.width = occ.percentual + '%';
    }
    occTrack.appendChild(occFill);
    occBox.appendChild(occTrack);
    container.appendChild(occBox);

    var dl = createEl(doc, 'dl', 'inspector-dl');
    function addRow(label, value) {
      var row = createEl(doc, 'div', 'inspector-dl__row');
      row.appendChild(createEl(doc, 'dt', 'inspector-dl__label', label));
      row.appendChild(createEl(doc, 'dd', 'inspector-dl__value', value));
      dl.appendChild(row);
    }

    var resLabel = item.recursoTipo === 'embarcacao' ? 'Embarcação' : 'Veículo';
    addRow(resLabel, item.recursoNome + (item.recursoCodigo ? ' (' + item.recursoCodigo + ')' : ''));
    addRow('Responsável', item.responsavel);
    addRow('Ponto de encontro', item.pontoEncontro || 'Não informado');
    addRow(
      'Turno e janela de embarque',
      getShiftLabel(item.turno || getShiftForTime(item.horario)) +
        (item.embarqueJanela ? ' • ' + item.embarqueJanela : '')
    );
    container.appendChild(dl);

    if (item.observacao) {
      var note = createEl(doc, 'div', 'inspector-note');
      note.appendChild(createEl(doc, 'span', 'inspector-note__label', 'Observação operacional'));
      note.appendChild(createEl(doc, 'p', 'inspector-note__text', item.observacao));
      container.appendChild(note);
    }
  }

  function renderNextCallout(elements, nextItem, referenceClock) {
    if (!elements.nextCard) {
      return;
    }
    if (!nextItem) {
      elements.nextCard.classList.toggle('is-none', true);
      if (elements.nextKicker) {
        elements.nextKicker.textContent = 'Próxima saída';
      }
      if (elements.nextEta) {
        elements.nextEta.textContent = 'Após ' + (referenceClock || '--:--');
      }
      if (elements.nextTime) {
        elements.nextTime.textContent = '--:--';
      }
      if (elements.nextHeading) {
        elements.nextHeading.textContent = 'Nenhuma próxima saída após ' + (referenceClock || 'o horário atual');
      }
      if (elements.nextMeta) {
        elements.nextMeta.textContent = 'Todas as saídas neste filtro já decorreram ou não há correspondências.';
      }
      if (elements.nextFocusBtn) {
        elements.nextFocusBtn.hidden = true;
        elements.nextFocusBtn.setAttribute('data-focus-departure', '');
      }
      return;
    }

    elements.nextCard.classList.toggle('is-none', false);
    var eta = formatCountdown(nextItem.horario, referenceClock);
    var statusLabel = getStatusMeta(nextItem.status).label;
    if (elements.nextKicker) {
      elements.nextKicker.textContent =
        nextItem.status === 'em_embarque' ? 'Próxima saída • Em embarque' : 'Próxima saída programada';
    }
    if (elements.nextEta) {
      elements.nextEta.textContent = eta ? eta + ' • ' + statusLabel : statusLabel;
    }
    if (elements.nextTime) {
      elements.nextTime.textContent = nextItem.horario;
    }
    if (elements.nextHeading) {
      elements.nextHeading.textContent = nextItem.passeio + ' — ' + nextItem.cliente;
    }
    if (elements.nextMeta) {
      var occ = computeOccupancy(nextItem);
      elements.nextMeta.textContent =
        nextItem.recursoNome +
        ' • ' +
        nextItem.responsavel +
        ' • ' +
        nextItem.pontoEncontro +
        ' • ' +
        occ.passageiros +
        '/' +
        occ.capacidade +
        ' pax';
    }
    if (elements.nextFocusBtn) {
      elements.nextFocusBtn.hidden = false;
      elements.nextFocusBtn.setAttribute('data-focus-departure', nextItem.id);
    }
  }

  function renderExceptionsCallout(doc, listEl, exceptions, onSelect) {
    if (!listEl) {
      return;
    }
    clearChildren(listEl);

    if (!exceptions.length) {
      listEl.appendChild(
        createEl(doc, 'li', 'exceptions-empty', 'Nenhuma pendência aberta no filtro atual.')
      );
      return;
    }

    for (var i = 0; i < exceptions.length; i += 1) {
      var item = exceptions[i];
      var li = createEl(doc, 'li', '');
      var chip = createEl(doc, 'button', 'exception-chip');
      chip.setAttribute('type', 'button');
      chip.setAttribute('data-exception-id', item.id);
      chip.appendChild(createEl(doc, 'span', 'exception-chip__time', item.horario));
      chip.appendChild(
        createEl(
          doc,
          'span',
          'exception-chip__text',
          item.recursoNome + ' — ' + (item.pendencia || 'Pendente')
        )
      );
      (function (depId, chipEl) {
        chipEl.addEventListener('click', function () {
          if (typeof onSelect === 'function') {
            onSelect(depId, { openDrawer: true, focusDepartureCard: true, triggerEl: chipEl });
          }
        });
      })(item.id, chip);
      li.appendChild(chip);
      listEl.appendChild(li);
    }
  }

  function renderReservasView(doc, container, departures, onOpenDeparture) {
    if (!container) {
      return;
    }
    clearChildren(container);
    var sorted = sortDeparturesByTime(departures);
    var summary = computeSummary(sorted);

    var strip = createEl(doc, 'div', 'module-summary-strip');
    strip.appendChild(createEl(doc, 'strong', 'ops-metric__value', summary.total + ' reservas no dia'));
    strip.appendChild(createEl(doc, 'span', 'ops-metric__sub', summary.passageiros + '/' + summary.capacidade + ' passageiros'));
    strip.appendChild(createEl(doc, 'span', 'ops-metric__sub', summary.pendentes + ' com pendência aberta'));
    container.appendChild(strip);

    var ul = createEl(doc, 'ul', 'module-list');
    for (var i = 0; i < sorted.length; i += 1) {
      var item = sorted[i];
      var occ = computeOccupancy(item);
      var li = createEl(doc, 'li', 'module-card');

      var top = createEl(doc, 'div', 'module-card__top');
      top.appendChild(createEl(doc, 'strong', 'dep-time__value', item.horario));
      top.appendChild(buildStatusBadge(doc, item.status));
      li.appendChild(top);

      li.appendChild(createEl(doc, 'h3', 'module-card__title', item.passeio));
      li.appendChild(createEl(doc, 'p', 'module-card__meta', item.cliente + ' • ' + item.id));
      li.appendChild(
        createEl(
          doc,
          'p',
          'module-card__meta',
          item.recursoNome + ' · ' + occ.passageiros + '/' + occ.capacidade + ' pax (' + formatVacanciesText(occ) + ')'
        )
      );

      var foot = createEl(doc, 'div', 'module-card__foot');
      foot.appendChild(createEl(doc, 'span', 'ops-metric__sub', item.pontoEncontro));
      var openBtn = createEl(doc, 'button', 'link-action-btn', 'Abrir na Agenda');
      openBtn.setAttribute('type', 'button');
      openBtn.setAttribute('data-open-departure', item.id);
      (function (depId) {
        openBtn.addEventListener('click', function () {
          if (typeof onOpenDeparture === 'function') {
            onOpenDeparture(depId);
          }
        });
      })(item.id);
      foot.appendChild(openBtn);
      li.appendChild(foot);
      ul.appendChild(li);
    }
    container.appendChild(ul);
  }

  function renderClientesView(doc, container, departures, onOpenDeparture) {
    if (!container) {
      return;
    }
    clearChildren(container);
    var sorted = sortDeparturesByTime(departures);
    var summary = computeSummary(sorted);

    var strip = createEl(doc, 'div', 'module-summary-strip');
    strip.appendChild(createEl(doc, 'strong', 'ops-metric__value', sorted.length + ' grupos e agências'));
    strip.appendChild(createEl(doc, 'span', 'ops-metric__sub', summary.passageiros + ' passageiros previstos'));
    strip.appendChild(createEl(doc, 'span', 'ops-metric__sub', 'Dados 100% fictícios • Sem contato real'));
    container.appendChild(strip);

    var ul = createEl(doc, 'ul', 'module-list');
    for (var i = 0; i < sorted.length; i += 1) {
      var item = sorted[i];
      var occ = computeOccupancy(item);
      var li = createEl(doc, 'li', 'module-card');

      var top = createEl(doc, 'div', 'module-card__top');
      top.appendChild(createEl(doc, 'h3', 'module-card__title', item.cliente));
      top.appendChild(buildStatusBadge(doc, item.status));
      li.appendChild(top);

      li.appendChild(createEl(doc, 'p', 'module-card__meta', item.horario + ' • ' + item.passeio));
      li.appendChild(createEl(doc, 'p', 'module-card__meta', occ.passageiros + ' passageiros • Ponto: ' + item.pontoEncontro));
      li.appendChild(createEl(doc, 'p', 'module-card__meta', 'Responsável: ' + item.responsavel));

      var foot = createEl(doc, 'div', 'module-card__foot');
      foot.appendChild(createEl(doc, 'span', 'ops-metric__sub', item.id));
      var openBtn = createEl(doc, 'button', 'link-action-btn', 'Ver na Agenda');
      openBtn.setAttribute('type', 'button');
      openBtn.setAttribute('data-open-departure', item.id);
      (function (depId) {
        openBtn.addEventListener('click', function () {
          if (typeof onOpenDeparture === 'function') {
            onOpenDeparture(depId);
          }
        });
      })(item.id);
      foot.appendChild(openBtn);
      li.appendChild(foot);
      ul.appendChild(li);
    }
    container.appendChild(ul);
  }

  function renderEmbarcacoesView(doc, container, departures, onOpenDeparture) {
    if (!container) {
      return;
    }
    clearChildren(container);
    var fleet = buildFleetSummary(departures);
    var boats = 0;
    var vehicles = 0;
    for (var f = 0; f < fleet.length; f += 1) {
      if (fleet[f].tipo === 'embarcacao') {
        boats += 1;
      } else {
        vehicles += 1;
      }
    }

    var strip = createEl(doc, 'div', 'module-summary-strip');
    strip.appendChild(createEl(doc, 'strong', 'ops-metric__value', fleet.length + ' recursos em operação'));
    strip.appendChild(createEl(doc, 'span', 'ops-metric__sub', boats + ' embarcações · ' + vehicles + ' veículos'));
    container.appendChild(strip);

    var ul = createEl(doc, 'ul', 'module-list');
    for (var i = 0; i < fleet.length; i += 1) {
      var entry = fleet[i];
      var pct = entry.capacidadeTotal > 0 ? Math.min(100, Math.round((entry.passageirosTotal / entry.capacidadeTotal) * 100)) : 0;
      var li = createEl(doc, 'li', 'module-card');

      var top = createEl(doc, 'div', 'module-card__top');
      top.appendChild(
        createEl(
          doc,
          'span',
          'resource-tag resource-tag--' + (entry.tipo === 'embarcacao' ? 'embarcacao' : 'veiculo'),
          entry.tipoLabel
        )
      );
      top.appendChild(createEl(doc, 'span', 'dep-resource__code', entry.codigo));
      li.appendChild(top);

      li.appendChild(createEl(doc, 'h3', 'module-card__title', entry.nome));
      li.appendChild(createEl(doc, 'p', 'module-card__meta', 'Responsável: ' + entry.responsavel));
      li.appendChild(
        createEl(
          doc,
          'p',
          'module-card__meta',
          'Capacidade unitária: ' + entry.capacidadeUnit + ' pax • Ocupação no dia: ' + entry.passageirosTotal + '/' + entry.capacidadeTotal + ' pax (' + pct + '%)'
        )
      );

      var times = [];
      for (var s = 0; s < entry.saidas.length; s += 1) {
        times.push(entry.saidas[s].horario);
      }
      var foot = createEl(doc, 'div', 'module-card__foot');
      foot.appendChild(createEl(doc, 'span', 'ops-metric__sub', 'Escalas: ' + times.join(' · ')));
      var openBtn = createEl(doc, 'button', 'link-action-btn', 'Ver primeira saída');
      openBtn.setAttribute('type', 'button');
      openBtn.setAttribute('data-open-departure', entry.saidas[0].id);
      (function (depId) {
        openBtn.addEventListener('click', function () {
          if (typeof onOpenDeparture === 'function') {
            onOpenDeparture(depId);
          }
        });
      })(entry.saidas[0].id);
      foot.appendChild(openBtn);
      li.appendChild(foot);
      ul.appendChild(li);
    }
    container.appendChild(ul);
  }

  function renderFinanceiroView(doc, container, departures) {
    if (!container) {
      return;
    }
    clearChildren(container);
    var fin = buildFinanceSummary(departures);

    container.appendChild(
      createEl(
        doc,
        'div',
        'module-notice-banner',
        'Tarifas demonstrativas: ' +
          formatBRL(fin.tarifaEmbarcacao) +
          '/pax em embarcação e ' +
          formatBRL(fin.tarifaVeiculo) +
          '/pax em veículo.'
      )
    );

    var strip = createEl(doc, 'div', 'module-summary-strip');
    strip.appendChild(createEl(doc, 'strong', 'ops-metric__value', 'Previsto simulado: ' + formatBRL(fin.totalPrevisto)));
    strip.appendChild(createEl(doc, 'span', 'ops-metric__sub', 'Confirmado: ' + formatBRL(fin.confirmadoTotal)));
    strip.appendChild(createEl(doc, 'span', 'ops-metric__sub', 'Em conferência: ' + formatBRL(fin.pendenteTotal)));
    container.appendChild(strip);

    var ul = createEl(doc, 'ul', 'module-list');
    for (var i = 0; i < fin.items.length; i += 1) {
      var row = fin.items[i];
      var li = createEl(doc, 'li', 'module-card');

      var top = createEl(doc, 'div', 'module-card__top');
      top.appendChild(createEl(doc, 'strong', 'ops-metric__value', formatBRL(row.valorSimulado)));
      top.appendChild(buildStatusBadge(doc, row.status));
      li.appendChild(top);

      li.appendChild(createEl(doc, 'h3', 'module-card__title', row.horario + ' — ' + row.passeio));
      li.appendChild(createEl(doc, 'p', 'module-card__meta', row.cliente + ' • ' + row.passageiros + ' pax'));
      li.appendChild(createEl(doc, 'p', 'module-card__meta', 'Situação demonstrativa: ' + row.situacao));
      ul.appendChild(li);
    }
    container.appendChild(ul);
  }

  function renderConfiguracoesView(doc, container, data) {
    if (!container) {
      return;
    }
    clearChildren(container);

    container.appendChild(
      createEl(
        doc,
        'div',
        'module-notice-banner',
        'Parâmetros de demonstração exibidos em modo somente leitura. Nenhuma alteração é salva ou enviada a servidor.'
      )
    );

    var grid = createEl(doc, 'div', 'config-grid');
    var entries = [
      { label: 'Central operacional', value: data.pierName || 'Píer Central & Base Terrestre' },
      { label: 'Data de referência', value: data.referenceDateLabel || data.referenceDate || '16/12/2026' },
      { label: 'Horário simulado', value: data.operationalClock || '09:10' },
      { label: 'Condição do píer', value: data.pierConditionLabel || 'Maré calma • Operação ativa' },
      { label: 'Turnos ativos', value: 'Manhã (06:00–11:59) · Tarde (12:00–17:59) · Noite (18:00–23:59)' },
      { label: 'Modo do ambiente', value: 'Protótipo isolado • Somente leitura • Dados fictícios' }
    ];

    for (var i = 0; i < entries.length; i += 1) {
      var card = createEl(doc, 'div', 'config-item');
      card.appendChild(createEl(doc, 'span', 'config-item__label', entries[i].label));
      card.appendChild(createEl(doc, 'strong', 'config-item__value', entries[i].value));
      grid.appendChild(card);
    }
    container.appendChild(grid);
  }

  function initAgendaApp(doc, data) {
    if (!doc) {
      return null;
    }

    var validation = validateAgendaData(data);
    if (!validation.valid) {
      throw new Error(validation.reason);
    }

    var referenceClock = data.operationalClock || '09:10';
    var nextInitial = selectNextDeparture(data.departures, referenceClock);
    var sortedAll = sortDeparturesByTime(data.departures);

    var state = {
      activeModule: 'agenda',
      query: '',
      resourceType: 'todos',
      shift: 'todos',
      status: 'todos',
      selectedId: nextInitial ? nextInitial.id : sortedAll[0] ? sortedAll[0].id : null
    };

    var currentFiltered = [];
    var lastDrawerTrigger = null;
    var inertBackgroundNodes = [];

    var elements = {
      pageTitle: doc.getElementById('page-title'),
      workspaceSearchWrap: doc.getElementById('workspace-search-wrap'),
      environmentBadge: doc.getElementById('environment-badge'),
      readonlyBadge: doc.getElementById('readonly-badge'),
      dateLabel: doc.getElementById('agenda-date-label'),
      pierClockLabel: doc.getElementById('pier-clock-label'),
      pierConditionLabel: doc.getElementById('pier-condition-label'),
      timelineClockNote: doc.getElementById('timeline-clock-note'),
      visibleCountPill: doc.getElementById('visible-count-pill'),
      summaryDepartures: doc.getElementById('summary-departures'),
      summaryShifts: doc.getElementById('summary-shifts'),
      summaryFleet: doc.getElementById('summary-fleet'),
      summaryOccupancy: doc.getElementById('summary-occupancy'),
      summarySeats: doc.getElementById('summary-seats'),
      summaryPendingBox: doc.getElementById('summary-pending-box'),
      summaryPending: doc.getElementById('summary-pending'),
      summaryPendingSub: doc.getElementById('summary-pending-sub'),
      nextCard: doc.getElementById('next-departure-card'),
      nextKicker: doc.getElementById('next-departure-kicker'),
      nextEta: doc.getElementById('next-departure-eta'),
      nextTime: doc.getElementById('next-departure-time'),
      nextHeading: doc.getElementById('next-departure-heading'),
      nextMeta: doc.getElementById('next-departure-meta'),
      nextFocusBtn: doc.getElementById('next-departure-focus-btn'),
      exceptionsList: doc.getElementById('exceptions-list'),
      quickPendingFilterBtn: doc.getElementById('quick-pending-filter-btn'),
      searchInput: doc.getElementById('search-input'),
      shiftButtons: doc.querySelectorAll('[data-shift-filter]'),
      resourceButtons: doc.querySelectorAll('[data-resource-filter]'),
      statusButtons: doc.querySelectorAll('[data-status-filter]'),
      resetFiltersBtn: doc.getElementById('reset-filters-btn'),
      emptyResetBtn: doc.getElementById('empty-reset-btn'),
      timelineContainer: doc.getElementById('timeline-container'),
      emptyState: doc.getElementById('empty-state'),
      detailPanel: doc.getElementById('detail-panel'),
      detailBackdrop: doc.getElementById('detail-backdrop'),
      detailCloseBtn: doc.getElementById('detail-close-btn'),
      inspectorBody: doc.getElementById('inspector-body'),
      navScopeNotice: doc.getElementById('nav-scope-notice'),
      sidebarNav: doc.getElementById('sidebar-nav'),
      navButtons: doc.querySelectorAll('[data-nav-item]'),
      moduleViews: doc.querySelectorAll('[data-module-view]'),
      goModuleButtons: doc.querySelectorAll('[data-go-module]'),
      reservasContent: doc.getElementById('reservas-content'),
      clientesContent: doc.getElementById('clientes-content'),
      embarcacoesContent: doc.getElementById('embarcacoes-content'),
      financeiroContent: doc.getElementById('financeiro-content'),
      configuracoesContent: doc.getElementById('configuracoes-content'),
      mobileNavToggle: doc.getElementById('mobile-nav-toggle'),
      mobileNavDrawer: doc.getElementById('mobile-nav-drawer')
    };

    if (elements.environmentBadge && data.environmentLabel) {
      elements.environmentBadge.textContent = data.environmentLabel;
    }
    if (elements.readonlyBadge && data.readOnlyLabel) {
      elements.readonlyBadge.textContent = data.readOnlyLabel;
    }
    if (elements.dateLabel && data.referenceDateLabel) {
      elements.dateLabel.textContent = data.referenceDateLabel;
    }
    if (elements.pierClockLabel) {
      elements.pierClockLabel.textContent = 'Agora ' + referenceClock;
    }
    if (elements.timelineClockNote) {
      elements.timelineClockNote.textContent = 'Referência simulada: ' + referenceClock;
    }
    if (elements.pierConditionLabel && data.pierConditionLabel) {
      elements.pierConditionLabel.textContent = data.pierConditionLabel;
    }

    var totalDayCount = data.departures.length;

    function isMobileViewport() {
      return typeof root !== 'undefined' && typeof root.innerWidth === 'number' && root.innerWidth < 1024;
    }

    function hasActiveFilters() {
      return (
        Boolean(state.query.trim()) ||
        state.resourceType !== 'todos' ||
        state.shift !== 'todos' ||
        state.status !== 'todos'
      );
    }

    function findDepartureById(list, id) {
      for (var i = 0; i < list.length; i += 1) {
        if (list[i].id === id) {
          return list[i];
        }
      }
      return null;
    }

    function findCardButton(id) {
      if (!elements.timelineContainer || typeof elements.timelineContainer.querySelector !== 'function') {
        if (typeof doc.querySelector === 'function') {
          return doc.querySelector('button[data-departure-id="' + id + '"]');
        }
        return null;
      }
      return elements.timelineContainer.querySelector('button[data-departure-id="' + id + '"]');
    }

    function syncSelectionInPlace() {
      var buttons =
        elements.timelineContainer && typeof elements.timelineContainer.querySelectorAll === 'function'
          ? elements.timelineContainer.querySelectorAll('button[data-departure-id]')
          : typeof doc.querySelectorAll === 'function'
            ? doc.querySelectorAll('button[data-departure-id]')
            : [];

      for (var i = 0; i < buttons.length; i += 1) {
        var btn = buttons[i];
        var isSel = btn.getAttribute('data-departure-id') === state.selectedId;
        btn.classList.toggle('is-selected', isSel);
        btn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
      }
    }

    function isDrawerOpen() {
      return Boolean(elements.detailPanel && elements.detailPanel.classList.contains('is-mobile-open'));
    }

    function setBackgroundInert(shouldInert) {
      if (shouldInert) {
        if (inertBackgroundNodes.length > 0) {
          return;
        }
        var current = elements.detailPanel;
        while (current && current.tagName !== 'BODY' && current.parentNode && current.parentNode !== doc) {
          var parent = current.parentNode;
          var siblings = parent.children || [];
          for (var i = 0; i < siblings.length; i += 1) {
            var sibling = siblings[i];
            if (sibling === current || sibling === elements.detailBackdrop) {
              continue;
            }
            if (sibling.tagName === 'SCRIPT' || sibling.tagName === 'STYLE') {
              continue;
            }
            var alreadyInert =
              Boolean(sibling.inert) ||
              (typeof sibling.hasAttribute === 'function' && sibling.hasAttribute('inert'));
            if (!alreadyInert) {
              sibling.inert = true;
              if (typeof sibling.setAttribute === 'function') {
                sibling.setAttribute('inert', '');
              }
              inertBackgroundNodes.push(sibling);
            }
          }
          current = parent;
        }
        return;
      }

      for (var j = 0; j < inertBackgroundNodes.length; j += 1) {
        var node = inertBackgroundNodes[j];
        node.inert = false;
        if (typeof node.removeAttribute === 'function') {
          node.removeAttribute('inert');
        }
      }
      inertBackgroundNodes = [];
    }

    function getDrawerFocusables() {
      var list = [];
      if (elements.detailPanel && typeof elements.detailPanel.querySelectorAll === 'function') {
        var candidates = elements.detailPanel.querySelectorAll(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        for (var i = 0; i < candidates.length; i += 1) {
          if (!candidates[i].hidden) {
            list.push(candidates[i]);
          }
        }
      }
      if (list.length === 0 && elements.detailCloseBtn) {
        list.push(elements.detailCloseBtn);
      }
      return list;
    }

    function openMobileDrawer(triggerEl) {
      if (!isMobileViewport() || !elements.detailPanel) {
        return;
      }
      if (!isDrawerOpen() || triggerEl) {
        lastDrawerTrigger = triggerEl || doc.activeElement || null;
      }
      elements.detailPanel.classList.toggle('is-mobile-open', true);
      elements.detailPanel.setAttribute('role', 'dialog');
      elements.detailPanel.setAttribute('aria-modal', 'true');
      setBackgroundInert(true);
      if (elements.detailBackdrop) {
        elements.detailBackdrop.hidden = false;
      }
      if (elements.detailCloseBtn && typeof elements.detailCloseBtn.focus === 'function') {
        elements.detailCloseBtn.focus();
      }
    }

    function closeMobileDrawer() {
      if (!elements.detailPanel) {
        return;
      }
      var wasOpen = isDrawerOpen();
      elements.detailPanel.classList.toggle('is-mobile-open', false);
      if (typeof elements.detailPanel.removeAttribute === 'function') {
        elements.detailPanel.removeAttribute('role');
        elements.detailPanel.removeAttribute('aria-modal');
      }
      setBackgroundInert(false);
      if (elements.detailBackdrop) {
        elements.detailBackdrop.hidden = true;
      }
      if (wasOpen && lastDrawerTrigger && typeof lastDrawerTrigger.focus === 'function') {
        lastDrawerTrigger.focus();
      }
      lastDrawerTrigger = null;
    }

    /**
     * Atualiza a saída selecionada sem destruir os elementos da linha do tempo,
     * garantindo preservação absoluta do foco de teclado no desktop.
     */
    function selectDeparture(id, opts) {
      var options = opts || {};
      var target = findDepartureById(currentFiltered, id);
      if (!target) {
        return;
      }
      state.selectedId = id;
      syncSelectionInPlace();
      renderInspector(doc, elements.inspectorBody, target);

      var willOpenMobileDrawer = Boolean(options.openDrawer && isMobileViewport());

      if (options.focusDepartureCard && !willOpenMobileDrawer) {
        var cardBtn = findCardButton(id);
        if (cardBtn && typeof cardBtn.focus === 'function') {
          cardBtn.focus();
        }
      }

      if (willOpenMobileDrawer) {
        var trigger = options.triggerEl || findCardButton(id) || doc.activeElement || null;
        openMobileDrawer(trigger);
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

    function render() {
      var focusedDepartureId = null;
      if (doc.activeElement && typeof doc.activeElement.getAttribute === 'function') {
        focusedDepartureId = doc.activeElement.getAttribute('data-departure-id');
      }

      currentFiltered = filterDepartures(data.departures, state);
      var summary = computeSummary(currentFiltered);
      var nextItem = selectNextDeparture(currentFiltered, referenceClock);
      var exceptions = getPendingExceptions(currentFiltered);

      var selectedItem = findDepartureById(currentFiltered, state.selectedId);
      if (!selectedItem && currentFiltered.length > 0) {
        selectedItem = nextItem || currentFiltered[0];
        state.selectedId = selectedItem.id;
      } else if (currentFiltered.length === 0) {
        state.selectedId = null;
      }

      if (elements.visibleCountPill) {
        elements.visibleCountPill.textContent =
          summary.total === 1 ? '1 saída exibida' : summary.total + ' saídas exibidas';
      }
      if (elements.summaryDepartures) {
        elements.summaryDepartures.textContent = summary.total + ' / ' + totalDayCount;
      }
      if (elements.summaryShifts) {
        elements.summaryShifts.textContent =
          summary.shifts.manha + ' manhã · ' + summary.shifts.tarde + ' tarde · ' + summary.shifts.noite + ' noite';
      }
      if (elements.summaryFleet) {
        elements.summaryFleet.textContent = summary.embarcacoes + ' emb. · ' + summary.veiculos + ' veíc.';
      }
      if (elements.summaryOccupancy) {
        elements.summaryOccupancy.textContent = summary.passageiros + '/' + summary.capacidade + ' pax';
      }
      if (elements.summarySeats) {
        var seatWord = summary.vagas === 1 ? 'vaga livre' : 'vagas livres';
        elements.summarySeats.textContent = summary.ocupacaoPct + '% · ' + summary.vagas + ' ' + seatWord;
      }
      if (elements.summaryPending) {
        elements.summaryPending.textContent = String(summary.pendentes);
      }
      if (elements.summaryPendingSub) {
        elements.summaryPendingSub.textContent =
          summary.pendentes === 0
            ? 'Sem exceções'
            : summary.pendentes === 1
              ? '1 exige atenção'
              : summary.pendentes + ' exigem atenção';
      }
      if (elements.summaryPendingBox) {
        elements.summaryPendingBox.classList.toggle('has-pending', summary.pendentes > 0);
      }

      if (elements.quickPendingFilterBtn) {
        elements.quickPendingFilterBtn.setAttribute('aria-pressed', state.status === 'pendente' ? 'true' : 'false');
      }

      if (elements.resetFiltersBtn) {
        elements.resetFiltersBtn.hidden = !hasActiveFilters();
      }

      renderNextCallout(elements, nextItem, referenceClock);
      renderExceptionsCallout(doc, elements.exceptionsList, exceptions, selectDeparture);

      renderTimeline(doc, elements.timelineContainer, currentFiltered, {
        selectedId: state.selectedId,
        nextDepartureId: nextItem ? nextItem.id : null,
        referenceClock: referenceClock,
        onSelect: selectDeparture
      });

      renderInspector(doc, elements.inspectorBody, selectedItem);

      var isEmpty = currentFiltered.length === 0;
      if (elements.timelineContainer) {
        elements.timelineContainer.hidden = isEmpty;
      }
      if (elements.emptyState) {
        elements.emptyState.hidden = !isEmpty;
      }

      if (focusedDepartureId) {
        var restoredBtn = findCardButton(focusedDepartureId);
        if (restoredBtn && typeof restoredBtn.focus === 'function') {
          restoredBtn.focus();
        }
      }
    }

    function resetFilters() {
      state.query = '';
      state.resourceType = 'todos';
      state.shift = 'todos';
      state.status = 'todos';
      state.selectedId = nextInitial ? nextInitial.id : sortedAll[0] ? sortedAll[0].id : null;

      if (elements.searchInput) {
        elements.searchInput.value = '';
      }
      syncButtonGroup(elements.shiftButtons, 'data-shift-filter', 'todos');
      syncButtonGroup(elements.resourceButtons, 'data-resource-filter', 'todos');
      syncButtonGroup(elements.statusButtons, 'data-status-filter', 'todos');
      render();

      var focusTarget = elements.searchInput || (elements.shiftButtons && elements.shiftButtons[0]) || null;
      if (focusTarget && typeof focusTarget.focus === 'function') {
        focusTarget.focus();
      }
    }

    if (elements.searchInput) {
      elements.searchInput.addEventListener('input', function (event) {
        state.query = event.target.value || '';
        render();
      });
    }

    for (var s = 0; s < elements.shiftButtons.length; s += 1) {
      elements.shiftButtons[s].addEventListener('click', function (event) {
        var selected = event.currentTarget.getAttribute('data-shift-filter') || 'todos';
        state.shift = selected;
        syncButtonGroup(elements.shiftButtons, 'data-shift-filter', selected);
        render();
      });
    }

    for (var r = 0; r < elements.resourceButtons.length; r += 1) {
      elements.resourceButtons[r].addEventListener('click', function (event) {
        var selected = event.currentTarget.getAttribute('data-resource-filter') || 'todos';
        state.resourceType = selected;
        syncButtonGroup(elements.resourceButtons, 'data-resource-filter', selected);
        render();
      });
    }

    for (var st = 0; st < elements.statusButtons.length; st += 1) {
      elements.statusButtons[st].addEventListener('click', function (event) {
        var selected = event.currentTarget.getAttribute('data-status-filter') || 'todos';
        state.status = selected;
        syncButtonGroup(elements.statusButtons, 'data-status-filter', selected);
        render();
      });
    }

    if (elements.quickPendingFilterBtn) {
      elements.quickPendingFilterBtn.addEventListener('click', function () {
        state.status = state.status === 'pendente' ? 'todos' : 'pendente';
        syncButtonGroup(elements.statusButtons, 'data-status-filter', state.status);
        render();
      });
    }

    if (elements.nextFocusBtn) {
      elements.nextFocusBtn.addEventListener('click', function () {
        var targetId = elements.nextFocusBtn.getAttribute('data-focus-departure');
        if (targetId) {
          selectDeparture(targetId, {
            openDrawer: true,
            focusDepartureCard: !isMobileViewport(),
            triggerEl: elements.nextFocusBtn
          });
        }
      });
    }

    if (elements.resetFiltersBtn) {
      elements.resetFiltersBtn.addEventListener('click', resetFilters);
    }
    if (elements.emptyResetBtn) {
      elements.emptyResetBtn.addEventListener('click', resetFilters);
    }

    if (elements.detailCloseBtn) {
      elements.detailCloseBtn.addEventListener('click', closeMobileDrawer);
    }
    if (elements.detailBackdrop) {
      elements.detailBackdrop.addEventListener('click', closeMobileDrawer);
    }

    if (typeof doc.addEventListener === 'function') {
      doc.addEventListener('keydown', function (event) {
        if (!event) {
          return;
        }
        if (event.key === 'Escape') {
          if (isDrawerOpen()) {
            closeMobileDrawer();
            return;
          }
          if (elements.mobileNavDrawer && !elements.mobileNavDrawer.hidden) {
            elements.mobileNavDrawer.hidden = true;
            if (elements.mobileNavToggle) {
              elements.mobileNavToggle.setAttribute('aria-expanded', 'false');
              if (typeof elements.mobileNavToggle.focus === 'function') {
                elements.mobileNavToggle.focus();
              }
            }
          }
          return;
        }
        if (event.key === 'Tab' && isDrawerOpen()) {
          var focusables = getDrawerFocusables();
          if (focusables.length === 0) {
            return;
          }
          var first = focusables[0];
          var last = focusables[focusables.length - 1];
          var active = doc.activeElement;
          var isInside =
            elements.detailPanel &&
            typeof elements.detailPanel.contains === 'function' &&
            active &&
            elements.detailPanel.contains(active);

          if (!isInside || focusables.length === 1) {
            if (typeof event.preventDefault === 'function') {
              event.preventDefault();
            }
            first.focus();
            return;
          }
          if (event.shiftKey && active === first) {
            if (typeof event.preventDefault === 'function') {
              event.preventDefault();
            }
            last.focus();
          } else if (!event.shiftKey && active === last) {
            if (typeof event.preventDefault === 'function') {
              event.preventDefault();
            }
            first.focus();
          }
        }
      });
    }

    var wasMobileViewport = isMobileViewport();
    var lastFocusedNavZone = null;

    if (doc && typeof doc.addEventListener === 'function') {
      doc.addEventListener('focusin', function (event) {
        var target = event && event.target;
        if (!target) {
          return;
        }
        if (
          target === elements.mobileNavToggle ||
          (elements.mobileNavDrawer &&
            typeof elements.mobileNavDrawer.contains === 'function' &&
            elements.mobileNavDrawer.contains(target))
        ) {
          lastFocusedNavZone = 'mobile';
        } else if (
          elements.sidebarNav &&
          typeof elements.sidebarNav.contains === 'function' &&
          elements.sidebarNav.contains(target)
        ) {
          lastFocusedNavZone = 'desktop';
        } else {
          lastFocusedNavZone = null;
        }
      });
      doc.addEventListener('pointerdown', function (event) {
        var target = event && event.target;
        var inMobile =
          target &&
          (target === elements.mobileNavToggle ||
            (elements.mobileNavDrawer &&
              typeof elements.mobileNavDrawer.contains === 'function' &&
              elements.mobileNavDrawer.contains(target)));
        var inDesktop =
          target &&
          elements.sidebarNav &&
          typeof elements.sidebarNav.contains === 'function' &&
          elements.sidebarNav.contains(target);
        if (!inMobile && !inDesktop) {
          lastFocusedNavZone = null;
        }
      });
    }

    if (root && typeof root.addEventListener === 'function') {
      root.addEventListener('resize', function () {
        var nowMobile = isMobileViewport();
        var activeEl = doc.activeElement;
        var activeLostToBody = !activeEl || activeEl === doc.body;

        if (!nowMobile) {
          if (isDrawerOpen()) {
            closeMobileDrawer();
          }
          var hadFocusInMobileNav = Boolean(
            (activeEl &&
              ((elements.mobileNavDrawer &&
                typeof elements.mobileNavDrawer.contains === 'function' &&
                elements.mobileNavDrawer.contains(activeEl)) ||
                activeEl === elements.mobileNavToggle)) ||
              (wasMobileViewport && lastFocusedNavZone === 'mobile' && activeLostToBody)
          );
          if (elements.mobileNavDrawer && !elements.mobileNavDrawer.hidden) {
            elements.mobileNavDrawer.hidden = true;
            if (elements.mobileNavToggle) {
              elements.mobileNavToggle.setAttribute('aria-expanded', 'false');
            }
          }
          if (hadFocusInMobileNav && elements.sidebarNav && typeof elements.sidebarNav.querySelectorAll === 'function') {
            var sidebarItems = elements.sidebarNav.querySelectorAll('[data-nav-item]');
            var activeSidebarItem = null;
            for (var s = 0; s < sidebarItems.length; s += 1) {
              if (sidebarItems[s].getAttribute('data-nav-item') === state.activeModule) {
                activeSidebarItem = sidebarItems[s];
                break;
              }
            }
            if (!activeSidebarItem && sidebarItems.length > 0) {
              activeSidebarItem = sidebarItems[0];
            }
            if (activeSidebarItem && typeof activeSidebarItem.focus === 'function') {
              activeSidebarItem.focus();
              lastFocusedNavZone = 'desktop';
            }
          }
        } else {
          var hadFocusInDesktopNav = Boolean(
            (activeEl &&
              elements.sidebarNav &&
              typeof elements.sidebarNav.contains === 'function' &&
              elements.sidebarNav.contains(activeEl)) ||
              (!wasMobileViewport && lastFocusedNavZone === 'desktop' && activeLostToBody)
          );
          if (hadFocusInDesktopNav && elements.mobileNavToggle && typeof elements.mobileNavToggle.focus === 'function') {
            elements.mobileNavToggle.focus();
            lastFocusedNavZone = 'mobile';
          }
        }
        wasMobileViewport = nowMobile;
      });
    }

    function setActiveModule(moduleKey, opts) {
      var options = opts || {};
      var meta = getModuleMeta(moduleKey);
      state.activeModule = meta.key;

      if (isDrawerOpen()) {
        closeMobileDrawer();
      }

      if (elements.navButtons) {
        for (var i = 0; i < elements.navButtons.length; i += 1) {
          var navBtn = elements.navButtons[i];
          var isCurrent = navBtn.getAttribute('data-nav-item') === meta.key;
          navBtn.classList.toggle('is-active', isCurrent);
          if (isCurrent) {
            navBtn.setAttribute('aria-current', 'page');
          } else if (typeof navBtn.removeAttribute === 'function') {
            navBtn.removeAttribute('aria-current');
          }
        }
      }

      if (elements.moduleViews) {
        for (var v = 0; v < elements.moduleViews.length; v += 1) {
          var view = elements.moduleViews[v];
          var isTargetView = view.getAttribute('data-module-view') === meta.key;
          view.hidden = !isTargetView;
        }
      }

      if (elements.pageTitle) {
        elements.pageTitle.textContent = meta.title;
      }
      if (elements.workspaceSearchWrap) {
        elements.workspaceSearchWrap.hidden = meta.key !== 'agenda';
      }
      if (elements.navScopeNotice && options.announce !== false) {
        elements.navScopeNotice.textContent = 'Módulo ' + meta.label + ' exibido (somente leitura).';
      }

      if (options.closeMobileNav && elements.mobileNavDrawer && !elements.mobileNavDrawer.hidden) {
        elements.mobileNavDrawer.hidden = true;
        if (elements.mobileNavToggle) {
          elements.mobileNavToggle.setAttribute('aria-expanded', 'false');
          if (typeof elements.mobileNavToggle.focus === 'function') {
            elements.mobileNavToggle.focus();
          }
        }
      }
    }

    function openDepartureInAgenda(departureId) {
      if (hasActiveFilters()) {
        state.query = '';
        state.resourceType = 'todos';
        state.shift = 'todos';
        state.status = 'todos';
        if (elements.searchInput) {
          elements.searchInput.value = '';
        }
        syncButtonGroup(elements.shiftButtons, 'data-shift-filter', 'todos');
        syncButtonGroup(elements.resourceButtons, 'data-resource-filter', 'todos');
        syncButtonGroup(elements.statusButtons, 'data-status-filter', 'todos');
      }
      setActiveModule('agenda', { closeMobileNav: true });
      state.selectedId = departureId;
      render();
      selectDeparture(departureId, { openDrawer: true, focusDepartureCard: !isMobileViewport() });
    }

    function bindNavKeyboard(navContainer, isHorizontal) {
      if (!navContainer || typeof navContainer.addEventListener !== 'function') {
        return;
      }
      navContainer.addEventListener('keydown', function (event) {
        if (!event) {
          return;
        }
        var nextKey = isHorizontal ? 'ArrowRight' : 'ArrowDown';
        var prevKey = isHorizontal ? 'ArrowLeft' : 'ArrowUp';
        var keys = [nextKey, prevKey, 'Home', 'End'];
        if (keys.indexOf(event.key) === -1) {
          return;
        }
        var items =
          typeof navContainer.querySelectorAll === 'function'
            ? navContainer.querySelectorAll('[data-nav-item]')
            : [];
        if (!items || items.length === 0) {
          return;
        }
        var activeIdx = -1;
        for (var i = 0; i < items.length; i += 1) {
          if (items[i] === doc.activeElement || items[i] === event.target) {
            activeIdx = i;
            break;
          }
        }
        if (activeIdx === -1) {
          return;
        }
        if (typeof event.preventDefault === 'function') {
          event.preventDefault();
        }
        var targetIdx = activeIdx;
        if (event.key === nextKey) {
          targetIdx = (activeIdx + 1) % items.length;
        } else if (event.key === prevKey) {
          targetIdx = (activeIdx - 1 + items.length) % items.length;
        } else if (event.key === 'Home') {
          targetIdx = 0;
        } else if (event.key === 'End') {
          targetIdx = items.length - 1;
        }
        if (items[targetIdx] && typeof items[targetIdx].focus === 'function') {
          items[targetIdx].focus();
        }
      });
    }

    if (elements.navButtons) {
      for (var n = 0; n < elements.navButtons.length; n += 1) {
        elements.navButtons[n].addEventListener('click', function (event) {
          var targetBtn = event.currentTarget;
          var moduleKey = targetBtn.getAttribute('data-nav-item') || 'agenda';
          var fromMobileDrawer = Boolean(
            elements.mobileNavDrawer &&
              typeof elements.mobileNavDrawer.contains === 'function' &&
              elements.mobileNavDrawer.contains(targetBtn)
          );
          setActiveModule(moduleKey, { closeMobileNav: fromMobileDrawer });
        });
      }
    }

    if (elements.goModuleButtons) {
      for (var g = 0; g < elements.goModuleButtons.length; g += 1) {
        elements.goModuleButtons[g].addEventListener('click', function (event) {
          var targetModule = event.currentTarget.getAttribute('data-go-module') || 'agenda';
          setActiveModule(targetModule, { closeMobileNav: true });
          if (targetModule === 'agenda') {
            if (elements.pageTitle && typeof elements.pageTitle.focus === 'function') {
              elements.pageTitle.focus();
            } else if (elements.navButtons && elements.navButtons[0] && typeof elements.navButtons[0].focus === 'function') {
              elements.navButtons[0].focus();
            }
          }
        });
      }
    }

    bindNavKeyboard(elements.sidebarNav, false);
    bindNavKeyboard(elements.mobileNavDrawer, true);

    if (elements.mobileNavToggle && elements.mobileNavDrawer) {
      elements.mobileNavToggle.addEventListener('click', function () {
        var willOpen = elements.mobileNavDrawer.hidden;
        elements.mobileNavDrawer.hidden = !willOpen;
        elements.mobileNavToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });
    }

    renderReservasView(doc, elements.reservasContent, data.departures, openDepartureInAgenda);
    renderClientesView(doc, elements.clientesContent, data.departures, openDepartureInAgenda);
    renderEmbarcacoesView(doc, elements.embarcacoesContent, data.departures, openDepartureInAgenda);
    renderFinanceiroView(doc, elements.financeiroContent, data.departures);
    renderConfiguracoesView(doc, elements.configuracoesContent, data);

    setActiveModule('agenda', { announce: false });
    render();

    return {
      getState: function () {
        return {
          activeModule: state.activeModule,
          query: state.query,
          resourceType: state.resourceType,
          shift: state.shift,
          status: state.status,
          selectedId: state.selectedId
        };
      },
      setActiveModule: setActiveModule,
      selectDeparture: selectDeparture,
      resetFilters: resetFilters,
      render: render
    };
  }

  var api = {
    MODULE_ORDER: MODULE_ORDER,
    getModuleMeta: getModuleMeta,
    normalizeText: normalizeText,
    parseTimeToMinutes: parseTimeToMinutes,
    getShiftForTime: getShiftForTime,
    getShiftLabel: getShiftLabel,
    sortDeparturesByTime: sortDeparturesByTime,
    isPastDeparture: isPastDeparture,
    formatCountdown: formatCountdown,
    filterDepartures: filterDepartures,
    computeOccupancy: computeOccupancy,
    computeSummary: computeSummary,
    buildFleetSummary: buildFleetSummary,
    buildFinanceSummary: buildFinanceSummary,
    groupByPeriod: groupByPeriod,
    selectNextDeparture: selectNextDeparture,
    getPendingExceptions: getPendingExceptions,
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
