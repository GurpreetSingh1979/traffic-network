import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const host = req.headers.get('host') || 'localhost:4000';
  const protocol = host.includes('localhost') ? 'http' : 'https';
  const defaultBaseUrl = `${protocol}://${host}`;

  const jsContent = `
/**
 * AdVortex Programmatic Ad Delivery Tag
 * Version: 3.0.0 (Production Universal Edition)
 */
(function() {
  'use strict';

  function findBaseUrl(currentScript) {
    if (currentScript && currentScript.src) {
      try {
        var parsed = new URL(currentScript.src);
        return parsed.origin;
      } catch(e) {}
    }
    return '${defaultBaseUrl}';
  }

  function initAdVortex() {
    var scripts = document.querySelectorAll('script[data-zone-id]');
    if (!scripts || scripts.length === 0) return;

    scripts.forEach(function(script) {
      if (script.getAttribute('data-advortex-loaded') === 'true') return;
      script.setAttribute('data-advortex-loaded', 'true');

      var baseUrl = findBaseUrl(script);
      var zoneId = script.getAttribute('data-zone-id');
      var containerId = script.getAttribute('data-container');
      var customCountry = script.getAttribute('data-country') || '';
      var customDevice = script.getAttribute('data-device') || '';

      var container = containerId ? document.getElementById(containerId) : null;
      if (!container) {
        container = document.createElement('div');
        container.className = 'advortex-ad-slot';
        script.parentNode.insertBefore(container, script);
      }

      // Fetch ad from server
      var endpoint = baseUrl + '/api/serve?zone_id=' + encodeURIComponent(zoneId);
      if (customCountry) endpoint += '&country=' + encodeURIComponent(customCountry);
      if (customDevice) endpoint += '&device=' + encodeURIComponent(customDevice);

      fetch(endpoint)
        .then(function(res) { return res.json(); })
        .then(function(data) {
          if (!data || !data.found || !data.creative) {
            container.innerHTML = '<div style="font-family:sans-serif;font-size:11px;color:#94a3b8;border:1px dashed #cbd5e1;padding:10px;text-align:center;border-radius:6px;background:#f8fafc;">Ad Space Available (' + zoneId + ')</div>';
            return;
          }

          var cr = data.creative;
          var format = cr.format;

          if (format === 'popunder') {
            var popTriggered = false;
            var popHandler = function() {
              if (popTriggered) return;
              popTriggered = true;
              var win = window.open(cr.click_url, '_blank');
              if (win) {
                win.blur();
                window.focus();
              }
              document.removeEventListener('click', popHandler);
            };
            document.addEventListener('click', popHandler, { once: true });
            container.style.display = 'none';
            return;
          }

          if (format === 'native') {
            container.innerHTML = 
              '<div style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.06);font-family:system-ui,-apple-system,sans-serif;max-width:360px;transition:transform 0.2s;" onmouseover="this.style.transform=\\'translateY(-2px)\\'" onmouseout="this.style.transform=\\'translateY(0)\\'">' +
                '<a href="' + cr.click_url + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;color:inherit;display:block;">' +
                  (cr.image_url ? '<img src="' + cr.image_url + '" alt="' + (cr.headline || 'Ad') + '" style="width:100%;height:180px;object-fit:cover;display:block;" />' : '') +
                  '<div style="padding:14px;">' +
                    '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">' +
                      '<span style="font-size:10px;font-weight:700;text-transform:uppercase;color:#64748b;letter-spacing:0.05em;background:#f1f5f9;padding:2px 6px;border-radius:4px;">Sponsored</span>' +
                      '<span style="font-size:10px;color:#94a3b8;">AdVortex</span>' +
                    '</div>' +
                    '<div style="font-size:15px;font-weight:700;color:#0f172a;line-height:1.3;margin-bottom:6px;">' + (cr.headline || cr.title) + '</div>' +
                    '<div style="font-size:12px;color:#64748b;line-height:1.4;">' + (cr.body_text || '') + '</div>' +
                  '</div>' +
                '</a>' +
              '</div>';
            return;
          }

          var dims = {
            'banner_300x250': { w: '300px', h: '250px' },
            'banner_728x90': { w: '728px', h: '90px' },
            'banner_160x600': { w: '160px', h: '600px' },
            'banner_300x100': { w: '300px', h: '100px' }
          };

          var dim = dims[format] || { w: '100%', h: 'auto' };

          container.innerHTML = 
            '<div style="position:relative;width:' + dim.w + ';height:' + dim.h + ';overflow:hidden;border-radius:8px;box-shadow:0 2px 10px rgba(0,0,0,0.08);background:#0f172a;display:inline-block;font-family:system-ui,-apple-system,sans-serif;">' +
              '<a href="' + cr.click_url + '" target="_blank" rel="noopener noreferrer" style="display:block;width:100%;height:100%;text-decoration:none;position:relative;">' +
                (cr.image_url ? '<img src="' + cr.image_url + '" alt="' + (cr.headline || 'Ad') + '" style="width:100%;height:100%;object-fit:cover;display:block;" />' : '') +
                '<div style="position:absolute;bottom:0;left:0;right:0;background:linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.4) 70%, transparent 100%);padding:8px 10px;color:#ffffff;">' +
                  '<div style="font-size:12px;font-weight:700;line-height:1.2;text-shadow:0 1px 3px rgba(0,0,0,0.8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + (cr.headline || cr.title) + '</div>' +
                '</div>' +
                '<div style="position:absolute;top:4px;right:4px;background:rgba(0,0,0,0.6);backdrop-filter:blur(4px);color:#ffffff;font-size:9px;padding:2px 6px;border-radius:4px;font-weight:600;pointer-events:none;">Ad</div>' +
              '</a>' +
            '</div>';
        })
        .catch(function(err) {
          console.error('[AdVortex] Failed to load ad for zone:', zoneId, err);
        });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAdVortex);
  } else {
    initAdVortex();
  }
})();
`;

  return new NextResponse(jsContent, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
  });
}
