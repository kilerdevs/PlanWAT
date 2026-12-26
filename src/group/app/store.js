/* ================= tools: everything below is free and works without an account ================= */
var PI = window.PlanInsights;
var MONTHS_PL = ['Styczeń','Luty','Marzec','Kwiecień','Maj','Czerwiec','Lipiec','Sierpień','Wrzesień','Październik','Listopad','Grudzień'];
var DOW_SHORT = ['pon', 'wt', 'śr', 'czw', 'pt', 'sob', 'nd'];
var DOW_MONTH = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];

/* the browser's own storage: favourites, recent groups, the last view, the plan seen on the last visit */
var store = {
  get: function (k, fallback) {
    try { var v = window.localStorage.getItem('planwat:' + k); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
  },
  set: function (k, v) {
    try { window.localStorage.setItem('planwat:' + k, JSON.stringify(v)); } catch (e) { /* private mode or full: the tools still work */ }
  }
};

function groupCode() { return state.data.meta.group || $('groupName').textContent; }
function nowMinutes() { var n = window.PlanICS.now(); return n.getHours() * 60 + n.getMinutes(); }
function dowIndex(iso) { return (isoToLocalDate(iso).getDay() + 6) % 7; }
function shortDate(iso) { var d = isoToLocalDate(iso); return DOW_SHORT[dowIndex(iso)] + ' ' + pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1); }
/* own dates may add weeks on either side of the semester: they are not counted in it */
function weekName(i) {
  var n = i - state.data.before + 1, of = state.official.weeks.length;
  return n > 0 && n <= of ? 'Tydzień ' + n + ' z ' + of : 'Poza semestrem';
}
/* the semester's first and last day */
function termDates() {
  var m = state.official.meta || {}, weeks = state.official.weeks;
  return [m.semesterStart || weeks[0].monday, m.semesterEnd || isoOf(addDays(isoToLocalDate(weeks[weeks.length - 1].monday), 6))];
}
function weekIndexOf(iso) {
  var weeks = state.data.weeks;
  for (var i = 0; i < weeks.length; i++) {
    if (iso >= weeks[i].monday && iso <= isoOf(addDays(isoToLocalDate(weeks[i].monday), 6))) return i;
  }
  return -1;
}
