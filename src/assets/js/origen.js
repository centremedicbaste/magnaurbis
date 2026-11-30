// --- De dónde viene quien nos escribe ---------------------------------------
// pekeseo lee tres campos de cada lead que llega por los formularios:
//   pagina-origen   URL de la primera página de la visita (la que lo trajo)
//   origen-canal    instagram_ads | instagram | google_ads | google | web
//   origen-campana  utm_campaign (y utm_content si lo hay)
// Se guarda la PRIMERA página de la visita en sessionStorage: si luego navega
// por la web hasta /contacta/, el origen no se pisa.
// Mismo mecanismo que guilemany.com (public/js/site.js).
(function () {
  var CLAVE = 'mu-origen';

  var ORIGEN = (function () {
    try {
      var guardado = sessionStorage.getItem(CLAVE);
      if (guardado) return JSON.parse(guardado);
    } catch (e) {}

    var p = new URLSearchParams(location.search);
    var g = function (k) { return (p.get(k) || '').toLowerCase().trim(); };
    var fuente = g('utm_source'), medio = g('utm_medium');
    var dePago = Boolean(p.get('fbclid')) || /cpc|ppc|paid|ads|paid_social/.test(medio);
    var refe = '';
    try { refe = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
    // Moverse por la propia web no es venir de ningún sitio
    if (refe === location.hostname.replace(/^www\./, '')) refe = '';

    var canal =
      /instagram|^ig$/.test(fuente)               ? (dePago ? 'instagram_ads' : 'instagram')
      : /facebook|^fb$|meta/.test(fuente)         ? (dePago ? 'instagram_ads' : 'instagram')
      : /google/.test(fuente)                     ? (dePago || p.get('gclid') ? 'google_ads' : 'google')
      : p.get('gclid')                            ? 'google_ads'
      : p.get('fbclid')                           ? 'instagram_ads'
      : fuente                                    ? 'web'
      : /instagram|facebook/.test(refe)           ? 'instagram'
      : /google|bing|duckduckgo|ecosia|yahoo/.test(refe) ? 'google'
      : 'web';

    var campana = [g('utm_campaign'), g('utm_content')].filter(Boolean).join(' · ') ||
                  (refe && !fuente ? refe : '');

    var o = {
      canal: canal,
      campana: campana.slice(0, 160),
      pagina: location.origin + location.pathname
    };
    try { sessionStorage.setItem(CLAVE, JSON.stringify(o)); } catch (e) {}
    return o;
  })();

  // Los campos ocultos ya están en el HTML de cada formulario (Netlify Forms
  // solo guarda los campos que ve al publicar). Si faltara alguno, se crea.
  document.querySelectorAll('form[data-netlify], form[netlify], form input[name="form-name"]').forEach(function (el) {
    var f = el.tagName === 'FORM' ? el : el.form;
    if (!f) return;
    var pon = function (nombre, valor) {
      if (!valor) return;
      var i = f.querySelector('[name="' + nombre + '"]');
      if (!i) {
        i = document.createElement('input');
        i.type = 'hidden'; i.name = nombre;
        f.appendChild(i);
      }
      i.value = valor;
    };
    pon('pagina-origen', ORIGEN.pagina);
    pon('origen-canal', ORIGEN.canal);
    pon('origen-campana', ORIGEN.campana);
  });
})();
