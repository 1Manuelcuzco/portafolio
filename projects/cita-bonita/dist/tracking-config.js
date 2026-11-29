// Public configuration only. NEVER put the admin token or database keys here.
window.PIPO_TRACKING_CONFIG = Object.freeze({
  enabled: true,
  endpoint: '', // Final step: https://YOUR-PRIVATE-COLLECTOR.workers.dev/events
  mode: 'auto', // auto: localhost = test; published site = live. Set test for your trials.
  flowVersion: 'cajamarca-v1'
});
