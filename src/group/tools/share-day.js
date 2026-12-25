/* ---------- share one day as text or a PNG card ---------- */
function shareDayText(iso) {
  var text = PI.dayDigest(state.data, iso);
  if (text !== 'Brak zajęć.') return text;
  var d = isoToLocalDate(iso);
  return 'Plan ' + groupCode() + ' · ' + DOW_PL[DAY_ORDER[dowIndex(iso)]].toLowerCase() + ' ' +
    pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + '\nBrak zajęć.';
}
function drawShareCard(canvas, iso) {
  var ctx = canvas.getContext('2d');
  if (!ctx) return;
  var cs = getComputedStyle(document.documentElement);
  var token = function (name, fallback) { var v = cs.getPropertyValue(name).trim(); return v || fallback; };
  var bg = token('--bg', '#0b0b0f'), fg = token('--t1', '#ffffff'), sub = token('--t2', '#a1a1aa');
  var t3 = token('--t3', '#8e8e93'), s2 = token('--s2', '#1c1c1e');
  var accent = token('--accent', '#0a84ff'), line = token('--line-2', 'rgba(255,255,255,.16)');
  var font = token('--font', '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif');
  var W = canvas.width, H = canvas.height, pad = 76, contentW = W - pad * 2, right = W - pad;
  var meta = state.data.meta || {};
  var list = (state.byDate[iso] || []).filter(isShownLesson).slice().sort(function (a, b) {
    return a.start < b.start ? -1 : a.start > b.start ? 1 : a.end < b.end ? -1 : a.end > b.end ? 1 : 0;
  });
  var gaps = PI.gaps(list, GAP_MIN), gapAt = {};
  gaps.forEach(function (g) { gapAt[g.index] = g; });
  var plannedMin = 0, gapMin = 0;
  list.forEach(function (l) { plannedMin += Math.max(0, toMin(l.end) - toMin(l.start)); });
  gaps.forEach(function (g) { gapMin += g.minutes; });

  ctx.clearRect(0, 0, W, H);
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  /* header: who, when, which week, and how fresh the data is */
  ctx.fillStyle = sub;
  ctx.font = '600 24px ' + font;
  ctx.fillText('PlanWAT', pad, 50);
  if (meta.generated) {
    ctx.fillStyle = sub;
    ctx.font = '500 20px ' + font;
    ctx.textAlign = 'right';
    ctx.fillText('plan z ' + fmtFullDate(meta.generated), right, 53);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = fg;
  ctx.font = '700 64px ' + font;
  ctx.fillText(cardClip(ctx, groupCode(), contentW), pad, 88);
  var wi = weekIndexOf(iso);
  var dateLine = DOW_PL[DAY_ORDER[dowIndex(iso)]] + ', ' + fmtFullDate(iso);
  if (wi >= 0) dateLine += ' · ' + weekName(wi).toLowerCase();
  ctx.fillStyle = sub;
  ctx.font = '500 30px ' + font;
  ctx.fillText(cardClip(ctx, dateLine, contentW), pad, 178);
  var faculty = String(meta.faculty || '').trim();
  if (faculty && !/^wydzia[łl]/i.test(faculty)) faculty = 'Wydział ' + faculty;
  var detail = [faculty, String(meta.term || '').trim()].filter(Boolean).join(' · ');
  if (detail) {
    ctx.fillStyle = t3;
    ctx.font = '400 22px ' + font;
    ctx.fillText(cardClip(ctx, detail, contentW), pad, 220);
  }
  var dividerY = detail ? 268 : 238;
  ctx.fillStyle = line;
  ctx.fillRect(pad, dividerY, contentW, 2);

  /* the day in numbers */
  var summaryTop = dividerY + 28, tileH = 96, tileGap = 10;
  var tiles = [
    ['Zajęcia', String(list.length)],
    ['Początek', list.length ? list[0].start : '—'],
    ['Koniec', list.length ? list[list.length - 1].end : '—'],
    ['W planie', list.length ? PI.fmtDuration(plannedMin) : '—'],
    ['Okienka', gaps.length ? PI.fmtDuration(gapMin) : (list.length ? 'brak' : '—')]
  ];
  var tileW = (contentW - tileGap * (tiles.length - 1)) / tiles.length;
  tiles.forEach(function (tile, i) {
    var x = pad + i * (tileW + tileGap);
    ctx.fillStyle = s2;
    cardRoundRect(ctx, x, summaryTop, tileW, tileH, 18);
    ctx.fill();
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    cardRoundRect(ctx, x + 0.5, summaryTop + 0.5, tileW - 1, tileH - 1, 18);
    ctx.stroke();
    ctx.fillStyle = t3;
    ctx.font = '500 20px ' + font;
    ctx.fillText(tile[0], x + 16, summaryTop + 15);
    ctx.fillStyle = fg;
    ctx.font = '700 26px ' + font;
    ctx.fillText(cardClip(ctx, tile[1], tileW - 32), x + 16, summaryTop + 46);
  });
  var listTop = summaryTop + tileH + 44;

  /* the week at a glance fades away when a busy day needs the room */
  var weekInfo = cardWeek(iso);
  var footerLineY = H - 122, contentBottom = footerLineY - 24;
  var weekH = 134, weekGap = 40;
  var configs = [
    { subject: 44, subjectH: 52, subjectLines: 3, meta: 28, metaH: 36, metaLines: 2, time: 36, base: 32, gapRow: 62, gapText: 24, maxExtra: 40 },
    { subject: 37, subjectH: 44, subjectLines: 3, meta: 25, metaH: 32, metaLines: 2, time: 31, base: 22, gapRow: 50, gapText: 21, maxExtra: 50 },
    { subject: 31, subjectH: 37, subjectLines: 3, meta: 21, metaH: 26, metaLines: 2, time: 25, base: 16, gapRow: 42, gapText: 19, maxExtra: 70 },
    { subject: 27, subjectH: 33, subjectLines: 3, meta: 19, metaH: 24, metaLines: 1, time: 23, base: 12, gapRow: 34, gapText: 18, maxExtra: 28 },
    { subject: 24, subjectH: 29, subjectLines: 2, meta: 17, metaH: 22, metaLines: 1, time: 21, base: 8, gapRow: 28, gapText: 16, maxExtra: 18 }
  ];
  function buildRows(cfg) {
    var rowW = contentW - cfg.time * 3 - 44;
    return list.map(function (l) {
      ctx.font = '600 ' + cfg.subject + 'px ' + font;
      var subject = cardLines(ctx, subjectLabel(l), rowW, cfg.subjectLines);
      var second = '';
      if (!isReservation(l)) second = typeLine(l);
      if (l.room && l.room !== '-') second += (second ? ' · ' : '') + l.room;
      var metaLines = [];
      if (second) {
        ctx.font = '400 ' + cfg.meta + 'px ' + font;
        metaLines = cardLines(ctx, second, rowW, cfg.metaLines);
      }
      return {
        l: l,
        subject: subject,
        meta: metaLines,
        height: Math.max(cfg.time * 2.3, subject.length * cfg.subjectH + (metaLines.length ? 6 + metaLines.length * cfg.metaH : 0))
      };
    });
  }
  function fitCard(cfg, withWeek, noGaps) {
    var rows = buildRows(cfg), g = 0;
    var need = 0;
    rows.forEach(function (row, i) { need += row.height; if (!noGaps && gapAt[i]) g++; });
    need += g * cfg.gapRow + Math.max(0, rows.length - 1 - g) * cfg.base;
    var area = (withWeek ? contentBottom - weekH - weekGap : contentBottom) - listTop;
    return { cfg: cfg, rows: rows, need: need, area: area, withWeek: withWeek, noGaps: !!noGaps };
  }
  var fit = null;
  if (weekInfo && list.length <= 7) {
    fit = [0, 1, 2].map(function (k) { return fitCard(configs[k], true, false); }).filter(function (f) { return f.need <= f.area; })[0];
  }
  if (!fit) {
    var lastFit = null;
    for (var ci = 0; ci < configs.length; ci++) {
      lastFit = fitCard(configs[ci], false, false);
      if (lastFit.need <= lastFit.area) { fit = lastFit; break; }
    }
    if (!fit) fit = lastFit;
    if (fit.need > fit.area) fit = fitCard(configs[configs.length - 1], false, true);
  }

  /* the classes, with every name wrapped rather than cut short */
  var y = listTop;
  if (!list.length) {
    y += Math.max(0, (fit.area - 88) / 2);
    ctx.fillStyle = fg;
    ctx.font = '600 40px ' + font;
    ctx.fillText('Brak zajęć', pad, y);
    ctx.fillStyle = sub;
    ctx.font = '400 22px ' + font;
    ctx.fillText('Cały dzień wolny — czas dla siebie.', pad, y + 54);
  } else {
    var pairs = Math.max(0, fit.rows.length - 1);
    var extra = Math.max(0, fit.area - fit.need);
    var perPair = pairs ? Math.min(fit.cfg.maxExtra, extra / pairs) : 0;
    fit.rows.forEach(function (row, i) {
      var l = row.l;
      var size = fit.cfg.time, tx = pad + size * 3 + 44;
      ctx.fillStyle = fg;
      ctx.font = '600 ' + size + 'px ' + font;
      ctx.fillText(l.start, pad, y + 3);
      ctx.fillStyle = sub;
      ctx.font = '400 ' + size * 0.85 + 'px ' + font;
      ctx.fillText(l.end, pad, y + size * 1.3);
      ctx.fillStyle = safeColor(state.data.subjectColors[l.subject_full]);
      cardRoundRect(ctx, tx - 28, y + 2, 8, row.height - 4, 4);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.font = '600 ' + fit.cfg.subject + 'px ' + font;
      row.subject.forEach(function (ln, j) { ctx.fillText(ln, tx, y + j * fit.cfg.subjectH); });
      if (row.meta.length) {
        ctx.fillStyle = sub;
        ctx.font = '400 ' + fit.cfg.meta + 'px ' + font;
        var my = y + row.subject.length * fit.cfg.subjectH + 6;
        row.meta.forEach(function (ln, j) { ctx.fillText(ln, tx, my + j * fit.cfg.metaH); });
      }
      y += row.height;
      if (!fit.noGaps && gapAt[i]) {
        var gapText = 'okienko · ' + PI.fmtDuration(gapAt[i].minutes);
        var walk = window.Campus ? window.Campus.transfer(l.room, list[i + 1].room) : null;
        if (walk) gapText += ' · ~' + walk.minutes + ' min pieszo do ' + buildingLabel(walk.to);
        y += perPair / 2;
        ctx.fillStyle = t3;
        ctx.font = '500 ' + fit.cfg.gapText + 'px ' + font;
        ctx.fillText(cardClip(ctx, gapText, right - tx), tx, y + (fit.cfg.gapRow - fit.cfg.gapText) / 2);
        y += fit.cfg.gapRow + perPair / 2;
      } else if (i < fit.rows.length - 1) {
        y += fit.cfg.base + perPair;
      }
    });
  }

  /* the selected week, so the picture says more than one day */
  if (fit.withWeek && weekInfo) {
    var weekTop = contentBottom - weekH;
    var monday = isoToLocalDate(weekInfo.from), sunday = addDays(monday, 6);
    ctx.fillStyle = t3;
    ctx.font = '500 20px ' + font;
    ctx.fillText('Tydzień · ' + cardRange(monday, sunday), pad, weekTop);
    var cellY = weekTop + 32, cellGap = 10;
    var cellW = (contentW - cellGap * 6) / 7, cellH = 98;
    weekInfo.days.forEach(function (day, i) {
      var x = pad + i * (cellW + cellGap), on = day.iso === iso;
      ctx.fillStyle = on ? accent : s2;
      cardRoundRect(ctx, x, cellY, cellW, cellH, 16);
      ctx.fill();
      if (!on) {
        ctx.strokeStyle = line;
        ctx.lineWidth = 1;
        cardRoundRect(ctx, x + 0.5, cellY + 0.5, cellW - 1, cellH - 1, 16);
        ctx.stroke();
      }
      var d = isoToLocalDate(day.iso);
      ctx.fillStyle = on ? '#ffffff' : t3;
      ctx.font = '500 18px ' + font;
      ctx.fillText(DOW_SHORT[i], x + 14, cellY + 12);
      ctx.fillStyle = on ? '#ffffff' : fg;
      ctx.font = '600 22px ' + font;
      ctx.fillText(d.getDate() + '.' + pad2(d.getMonth() + 1), x + 14, cellY + 37);
      ctx.fillStyle = on ? '#ffffff' : sub;
      ctx.font = '400 17px ' + font;
      ctx.fillText(day.count ? day.count + ' zaj.' : 'wolne', x + 14, cellY + 68);
    });
  }

  /* footer: what this is, and where to find the live plan */
  ctx.fillStyle = line;
  ctx.fillRect(pad, footerLineY, contentW, 1);
  ctx.fillStyle = sub;
  ctx.font = '500 20px ' + font;
  ctx.fillText('PlanWAT · plan dnia', pad, H - 92);
  ctx.textAlign = 'right';
  ctx.fillText('kilerdevs.github.io/PlanWAT', right, H - 92);
  ctx.textAlign = 'left';
}
/* canvas text helpers: the card keeps whole words when it can, and marks only what really does not fit */
function cardClip(ctx, text, maxWidth) {
  var s = String(text == null ? '' : text);
  if (ctx.measureText(s).width <= maxWidth) return s;
  var lo = 0, hi = s.length;
  while (lo < hi) {
    var mid = Math.ceil((lo + hi) / 2);
    if (ctx.measureText(s.slice(0, mid) + '…').width <= maxWidth) lo = mid; else hi = mid - 1;
  }
  return s.slice(0, lo).replace(/\s+$/, '') + '…';
}
function cardLines(ctx, text, maxWidth, maxLines) {
  var words = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().split(' ');
  if (!words[0]) return [];
  var lines = [], line = '';
  for (var i = 0; i < words.length; i++) {
    var word = words[i], next = line ? line + ' ' + word : word;
    if (ctx.measureText(next).width <= maxWidth) { line = next; continue; }
    if (line) { lines.push(line); line = word; }
    else { lines.push(cardClip(ctx, word, maxWidth)); line = ''; }
    if (lines.length === maxLines) {
      var left = line || (i + 1 < words.length ? words[i + 1] : '');
      if (left) lines[lines.length - 1] = cardClip(ctx, lines[lines.length - 1] + ' ' + left, maxWidth);
      return lines;
    }
  }
  if (line) lines.push(cardClip(ctx, line, maxWidth));
  return lines.slice(0, maxLines);
}
function cardRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function cardRange(a, b) {
  var ad = a.getDate() + '.' + pad2(a.getMonth() + 1);
  var bd = b.getDate() + '.' + pad2(b.getMonth() + 1);
  return a.getMonth() === b.getMonth() ? a.getDate() + '–' + bd : ad + '–' + bd;
}
function cardWeek(iso) {
  var wi = weekIndexOf(iso);
  if (wi < 0) return null;
  var from = state.data.weeks[wi].monday, days = [];
  for (var i = 0; i < 7; i++) {
    var dayIso = isoOf(addDays(isoToLocalDate(from), i));
    days.push({ iso: dayIso, count: (state.byDate[dayIso] || []).filter(isShownLesson).length });
  }
  return { from: from, days: days };
}

function downloadShareCard(canvas, iso) {
  var done = function (url) {
    var a = el('a');
    a.href = url;
    a.download = 'plan-' + groupCode().replace(/[^\w.-]+/g, '-') + '-' + iso + '.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('Pobrano obraz PNG');
  };
  if (canvas.toBlob) {
    canvas.toBlob(function (blob) {
      if (!blob) { toast('Nie udało się utworzyć obrazu'); return; }
      var url = URL.createObjectURL(blob);
      done(url);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }, 'image/png');
  } else done(canvas.toDataURL('image/png'));
}
function openShare() {
  var iso = todayIso();
  var min = termDates()[0], max = termDates()[1];
  if (iso < min || iso > max) iso = min;
  openTool('Udostępnij', function (body) {
    para(body, 'Wyślij plan jednego dnia jako wiadomość albo obraz.');
    var dateIn = el('input');
    dateIn.type = 'date';
    dateIn.id = 'shareDate';
    dateIn.min = min;
    dateIn.max = max;
    dateIn.value = iso;
    body.appendChild(field('Dzień', dateIn));
    var quick = body.appendChild(el('div', 'choices'));
    quick.id = 'shareQuick';
    quick.setAttribute('role', 'group');
    quick.setAttribute('aria-label', 'Szybki wybór dnia');
    [['Dziś', todayIso()], ['Jutro', isoOf(addDays(isoToLocalDate(todayIso()), 1))]].forEach(function (x) {
      var b = el('button', 'choice', x[0]);
      b.type = 'button';
      b.setAttribute('data-date', x[1]);
      b.disabled = x[1] < min || x[1] > max;  /* outside the semester */
      b.addEventListener('click', function () {
        iso = x[1];
        dateIn.value = iso;
        refresh();
      });
      quick.appendChild(b);
    });
    h3(body, 'Wiadomość');
    var preview = body.appendChild(el('pre', 'share-preview'));
    preview.id = 'sharePreview';
    var grid = function () { return body.appendChild(el('div', 'share-grid')); };
    var send = grid();
    /* without a system share sheet "share" could only copy, which is the other button */
    if (navigator.share) action(send, 'shareText', 'share', 'Udostępnij', '', function () {
      navigator.share({ title: 'Plan ' + groupCode(), text: shareDayText(iso) }).catch(noop);
    });
    action(send, 'shareCopy', 'copy', 'Kopiuj tekst', '', function () { copyText(shareDayText(iso), 'Skopiowano plan dnia'); });
    h3(body, 'Obraz');
    var canvas = el('canvas', 'share-canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    canvas.id = 'shareCanvas';
    canvas.setAttribute('aria-hidden', 'true');
    body.appendChild(canvas);
    action(grid(), 'shareImage', 'download', 'Pobierz obraz PNG', '', function () { downloadShareCard(canvas, iso); });
    h3(body, 'Cały plan');
    action(grid(), 'shareLink', navigator.share ? 'share' : 'copy', (navigator.share ? 'Udostępnij' : 'Kopiuj') + ' link do planu', '', sharePlan);
    var refresh = function () {
      preview.textContent = shareDayText(iso);
      drawShareCard(canvas, iso);
      var pressed = quick.querySelectorAll('.choice');
      for (var i = 0; i < pressed.length; i++) pressed[i].setAttribute('aria-pressed', String(pressed[i].getAttribute('data-date') === iso));
    };
    refresh();
    dateIn.addEventListener('change', function () {
      if (dateIn.value && dateIn.value >= min && dateIn.value <= max) { iso = dateIn.value; refresh(); }
    });
  });
}
