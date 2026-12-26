/* ---------- share and calendar ---------- */
function sharePlan() {
  var url = location.href.split('#')[0];
  if (navigator.share) {
    navigator.share({ title: document.title, text: 'Plan zajęć ' + groupCode(), url: url }).catch(noop);
    return;
  }
  copyText(url, 'Skopiowano link do planu');
}

/* the downloaded calendar is built in the browser: that is what makes a chosen reminder (or none) possible */
function icsLessons(fromPlan) {
  return PI.lessons(fromPlan || state.data).filter(function (l) {
    return l.date && l.start && l.end && !isBreakLesson(l) && !isSessionLesson(l);
  }).map(function (l) {
    return {
      date: l.date,
      start: l.start,
      end: l.end,
      subject_full: isReservation(l) ? subjectLabel(l) : l.subject_full,
      type_full: isReservation(l) ? '' : l.type_full,
      room: l.room,
      /* "(Wykład 3/15)" in the title, counted over the whole plan like the page and the subscription */
      ordinal: isReservation(l) || l.extra ? null : (state.ord && state.ord[PI.lessonKey(l)]) || null
    };
  });
}
function downloadIcs(lessons, filename, reminders) {
  if (!window.PlanICS || !window.PlanICS.toIcs) { toast('Odśwież stronę, żeby pobrać plik .ics'); return; }
  var text = window.PlanICS.toIcs(lessons, {
    name: 'PlanWAT · ' + groupCode(),
    reminders: reminders || [],
    colors: state.data.subjectColors
  });
  var url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  var a = el('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  toast('Pobrano ' + filename);
}

/* a big button (or link, given an address) with an icon and, if given, a second line */
function action(box, id, ic, title, sub, onClick) {
  var a = box.appendChild(el(onClick ? 'button' : 'a', 'action'));
  if (id) a.id = id;
  var text = el('span', null, title);
  if (sub) text.appendChild(el('small', null, sub));
  a.append(icon(ic), text);
  if (onClick) { a.type = 'button'; a.addEventListener('click', onClick); }
  return a;
}

function openCalendar() {
  var remind = 15;
  openTool('Dodaj do kalendarza', function (body) {
    h3(body, 'Subskrypcja');
    para(body, 'Cały plan grupy w Twoim kalendarzu. Zmiany pojawiają się w nim same, zwykle w ciągu kilku godzin.');
    var chk = body.appendChild(el('label', 'check'));
    var cb = chk.appendChild(el('input'));
    cb.type = 'checkbox';
    cb.id = 'calRemind';
    chk.append('Przypomnienie 15 min przed zajęciami');
    var box = body.appendChild(el('div', 'actions'));
    var g = action(box, 'calGoogle', 'external', 'Google Calendar', ' ');
    g.target = '_blank';
    g.rel = 'noopener noreferrer';
    var ap = action(box, 'calApple', 'calendar-plus', 'Kalendarz Apple', ' ');
    var feed;
    action(box, 'calCopy', 'copy', 'Kopiuj link', 'Outlook i inne: „Dodaj kalendarz z adresu URL”', function () { copyText(feed, 'Skopiowano link subskrypcji'); });
    /* what each calendar does with the reminders is said on its own button */
    function use() {
      var on = cb.checked;
      feed = new URL(on ? planFile.replace(/\.ics$/, '-przypomnienia.ics') : planFile, location.href).href;
      ap.href = feed.replace(/^https?:/, 'webcal:');
      g.href = 'https://calendar.google.com/calendar/render?cid=' + encodeURIComponent(ap.href);
      g.querySelector('small').textContent = on ? 'Przypomnienia ustaw w samym kalendarzu' : 'Otwiera się w nowej karcie';
      ap.querySelector('small').textContent = on ? 'Przy dodawaniu odznacz „Usuń: alerty”' : 'iPhone, iPad i Mac';
    }
    cb.addEventListener('change', use);
    use();

    h3(body, 'Plik .ics');
    para(body, 'Jednorazowa kopia, bez późniejszych zmian. Zawiera to, co widzisz w planie: bez ukrytych przedmiotów, z Twoimi zajęciami.');
    body.appendChild(evenChoices(choices('Przypomnienie w pliku', 'calFileRemind',
      [[0, 'Brak przypomnienia'], [15, '15 min'], [30, '30 min'], [60, '1 h'], [1440, '1 dzień']], remind,
      function (v) { remind = Number(v); }), ['Brak', '15 min', '30 min', '1 h', '1 dzień']));
    action(body, 'calFile', 'download', 'Pobierz plan (.ics)', '', function () {
      var base = ($('icsLink').getAttribute('download') || 'plan.ics').replace(/\.ics$/, '');
      var suffix = remind ? '-przypomnienie-' + remind + 'min' : '';
      downloadIcs(icsLessons(), base + suffix + '.ics', remind ? [remind] : []);
    });
  });
}

/* ---------- QR code: the page's public address, drawn at build time (published builds only) ---------- */
function openQr() {
  var canon = document.querySelector('link[rel="canonical"]');
  var url = canon ? canon.href : location.href.split('#')[0];  /* the code holds the public address, not this copy's */
  openTool('Kod QR', function (body) {
    para(body, 'Po zeskanowaniu telefon otworzy plan tej grupy. Kod możesz też pobrać i wydrukować, np. na tablicę roku.');
    var card = body.appendChild(el('figure', 'qr-card'));
    var img = card.appendChild(el('img'));
    img.src = 'qr.svg';
    img.alt = 'Kod QR z linkiem do planu grupy ' + groupCode();
    img.width = 280;
    img.height = 280;
    card.appendChild(el('b', null, groupCode()));
    var addr = card.appendChild(el('span'));
    /* the address breaks only after a slash, never inside the group's code */
    url.replace(/^https?:\/\//, '').replace(/\/$/, '').split('/').forEach(function (part, k) {
      if (k) addr.append('/', el('wbr'));
      addr.append(part);
    });
    var actions = body.appendChild(el('div', 'share-grid'));
    var dl = action(actions, '', 'download', 'Pobierz kod');
    dl.href = 'qr.svg';
    dl.download = 'plan-' + groupCode() + '-qr.svg';
    dl.title = 'Plik SVG: ostry w każdym rozmiarze wydruku';
    action(actions, '', 'copy', 'Kopiuj link', '', function () { copyText(url, 'Skopiowano link do planu'); });
  });
}
