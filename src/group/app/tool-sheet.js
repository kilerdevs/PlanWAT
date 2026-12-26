/* ---------- the tool sheet ---------- */
var tool = null, toolOpener = null;
function openTool(title, build) {
  $('toolTitle').textContent = title;
  var body = $('toolBody');
  body.replaceChildren();
  build(body);
  body.scrollTop = 0;
  if (!tool.open) {
    toolOpener = document.activeElement;
    tool.showModal();
    sheetIn(tool);
  }
}
function initTool() {
  tool = $('toolSheet');
  initDialog(tool, $('toolHead'), $('toolClose'), function () {
    var hash = parseHash(location.hash);
    if (hash && hash.kind === 'tool') writeWeekHash(state.weekIndex);  /* the sheet is closed: its link goes away */
    if (toolOpener && document.body.contains(toolOpener)) toolOpener.focus({ preventScroll: true });
    toolOpener = null;
  });
}
function h3(parent, text) { return parent.appendChild(el('h3', null, text)); }
function para(parent, text, cls) { return parent.appendChild(el('p', cls || null, text)); }

/* ---------- the tools' own code ----------
   More than half of the page's script, run only by who opens a tool: a file of its own, loaded with the first one. Its tag
   (with the integrity hash) waits in #toolsCode, so the policy covers it and the worker keeps it for offline use.
   <html data-tools> says where that is: "loading", then "ready" (set in the same task that opens the tool); none before
   the first tool and after a failed download. The browser tests wait for it. */
var toolsReady = null;
function loadTools() {
  if (!toolsReady) {
    root.dataset.tools = 'loading';
    toolsReady = new Promise(function (resolve, reject) {
      var tag = document.importNode($('toolsCode').content.querySelector('script'), true);
      tag.onload = resolve;
      tag.onerror = reject;
      document.head.appendChild(tag);
    }).then(function () {
      root.dataset.tools = 'ready';
      return window.PlanTools({
        $, DAY_ORDER, DOW_PL, DOW_SHORT, EXTRA_KINDS, EXTRA_LIMIT, GAP_MIN, PI, SVGNS, addDays, applyExtras,
        applyFocus, buildingLabel, catchupLine, copyText, dateRow, dowIndex, drawChanges, edgeFade, el, extraDates,
        extrasKey, fmtDayDate, fmtFullDate, groupCode, h3, hasCatchUp, hideKey, icon, isBreakLesson, isReservation,
        isSessionLesson, isShownLesson, isTeaching, isoOf, isoToLocalDate, loadExtras, myRow, noop, nowMinutes, openTool, pad2,
        para, parseHash, planFile, refreshEdge, render, renderList, roomOf, rowTile, safeColor, setWeek, sheetOut,
        shortDate, siteUrl, state, store, subjectLabel, termDates, toMin, toast, todayIso, tool, typeLine,
        typeName, validCatchup, validClock, validExtra, weekIndexOf, weekName, wireTabs
      });
    });
  }
  return toolsReady;
}
function useTool(name, a, b) {
  loadTools().then(function (tools) { tools[name](a, b); }, function () {
    toolsReady = null;  /* the next tap tries again */
    delete root.dataset.tools;
    toast('Nie udało się otworzyć narzędzia. Sprawdź połączenie z internetem');
  });
}
