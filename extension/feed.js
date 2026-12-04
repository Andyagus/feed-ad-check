(() => {
  const cards = 'article, [role="article"], [data-pagelet^="FeedUnit"], [role="feed"] > div';
  const labels = /^(sponsored|paid partnership(?: with .+)?|sponsorisé(?:e)?|patrocinado|publicidad|gesponsert|sponsorizzato)$/i;
  const seen = new WeakMap();
  const pending = new Set();
  let scheduled = false;

  function isSponsored(card) {
    return [...card.querySelectorAll('span, a, [aria-label], [aria-labelledby], [title]')].some(el => {
      if (el.closest(cards) !== card || !el.getClientRects().length || el.closest('[aria-hidden="true"]')) return false;
      const references = (el.getAttribute('aria-labelledby') || '').split(/\s+/).map(id => document.getElementById(id)?.textContent || '').join(' ');
      return [references, el.getAttribute('aria-label'), el.title, el.textContent].some(value =>
        value && value.length < 80 && labels.test(value.trim().replace(/[\u200b-\u200d]/g, '')));
    });
  }
  function adText(card) {
    // A nested article can contain a viewer's comment or a separate post.
    if (!card.querySelector(cards)) return card.innerText;
    const pieces = [];
    function visit(element) {
      for (const child of element.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) pieces.push(child.textContent);
        else if (child.nodeType === Node.ELEMENT_NODE && !child.matches(cards) && child.getClientRects().length) {
          if (child.querySelector(cards)) visit(child);
          else pieces.push(child.innerText || '');
        }
      }
    }
    visit(card);
    return pieces.join(' ');
  }
  function examine(card) {
    const old = seen.get(card);
    if (!card.isConnected) return;
    if (!isSponsored(card)) {
      old?.badge.remove();
      seen.delete(card);
      return;
    }
    const anchors = [...card.querySelectorAll('a[href]')].filter(a => a.closest(cards) === card && a.getClientRects().length);
    const result = FeedAdCheck.assess(adText(card), anchors.map(a => a.href));
    const signature = JSON.stringify(result);
    if (old?.signature === signature && old.badge.parentNode === card) return;
    old?.badge.remove();
    const badge = document.createElement('div');
    badge.dataset.feedAdCheck = result.level;
    const root = badge.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = ':host{display:block!important;margin:8px 12px!important;color-scheme:light}details{font:14px/1.45 system-ui;color:#173634;background:#eff6f4;border:1px solid #b4c9c3;border-radius:8px;padding:8px 12px}details.caution{background:#fff5db;color:#644110}details.listed{background:#fff0ed;color:#7d271d}summary{cursor:pointer;font-weight:650}p{margin:7px 0;overflow-wrap:anywhere}a{display:block;color:inherit;text-decoration:underline}';
    const panel = document.createElement('details');
    panel.className = result.level;
    const summary = document.createElement('summary');
    summary.textContent = 'Ad check · ' + result.title;
    panel.append(summary, FeedAdCheck.details(result));
    root.append(style, panel);
    seen.set(card, { badge, signature });
    card.prepend(badge);
  }
  function queue(node) {
    const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    const owner = element?.closest(cards);
    if (owner) pending.add(owner);
  }
  function discover(element) {
    if (element.nodeType !== Node.ELEMENT_NODE) return;
    if (element.matches(cards)) pending.add(element);
    element.querySelectorAll(cards).forEach(card => pending.add(card));
  }
  function flush() {
    scheduled = false;
    pending.forEach(examine);
    pending.clear();
  }
  new MutationObserver(records => {
    for (const record of records) {
      queue(record.target);
      record.addedNodes.forEach(discover);
    }
    if (pending.size && !scheduled) {
      scheduled = true;
      setTimeout(flush, 100);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['href', 'aria-labelledby', 'aria-label', 'title', 'role', 'data-pagelet', 'aria-hidden'] });
  discover(document.body);
  flush();
})();
