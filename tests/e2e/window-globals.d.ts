// Globals the e2e tests install inside the page (addInitScript / evaluate) and read back out.
// They exist only while a test runs; the site itself never sees them in production. PlanICS and PlanInsights are the page's own.
interface Window {
  __csp?: any;
  PlanICS?: any;
  PlanInsights?: any;
  __shared?: any;
  __prompted?: number;
  __copied?: any;
}
