/* Shared by the feed and toolbar checker. Never visits an ad's links. */
globalThis.FeedAdCheck = (() => {
  const rules = [
    [/\b(?:guaranteed (?:daily |weekly |monthly )?(?:profits?|returns?)|risk[- ]free (?:trading|investment)|double your (?:money|bitcoin))\b/i, 'Promises guaranteed investment gains.'],
    [/\b(?:send|enter|share|verify) (?:us |your |the )*(?:seed phrase|wallet recovery phrase|one[- ]time (?:password|code))\b/i, 'Requests a sensitive recovery phrase or security code.'],
    [/\b(?:pay|send) (?:a |the |an )?(?:small |processing |release |delivery )?fee to (?:claim|release|collect)\b/i, 'Requests an upfront fee to collect a reward.'],
    [/\b(?:pay|deposit|send) (?:a |an )?(?:training |registration |starter )?fee (?:to|before you) (?:start (?:work|earning)|get hired)\b/i, 'Requests a fee before you can start earning.'],
    [/\b(?:pay|payment) (?:only )?(?:with|using|by) (?:itunes |apple |google play |steam )?gift cards?\b/i, 'Asks for payment using gift cards.'],
    [/\b(?:investment|trading|crypto|stock tips?)\b/i, 'Moves an investment conversation to a private messaging service.', /\b(?:whatsapp|telegram|private (?:chat|group))\b/i]
  ];
  const trackers = new Set(['l.facebook.com', 'lm.facebook.com', 'l.instagram.com']);
  function destination(raw) {
    try {
      let url = new URL(raw);
      if (trackers.has(url.hostname) && url.searchParams.has('u')) url = new URL(url.searchParams.get('u'));
      if (!['http:', 'https:'].includes(url.protocol)) return null;
      const host = url.hostname.toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
      return /(^|\.)(facebook|instagram)\.com$/.test(host) ? null : host;
    } catch { return null; }
  }
  function assess(text, urls) {
    const hosts = [...new Set(urls.map(destination).filter(Boolean))];
    const matches = hosts.filter(host => Object.hasOwn(warningSnapshot.domains, host));
    const reasons = rules.filter(([pattern, , extra]) => {
      const match = pattern.exec(text);
      if (!match || (extra && !extra.test(text))) return false;
      const prefix = text.slice(Math.max(0, match.index - 55), match.index);
      return !/\b(?:never|do not|don't|don’t|beware of|there are no)\s+(?:ever\s+)?$/i.test(prefix);
    }).map(rule => rule[1]);
    let title = 'No warning signs found';
    let level = 'neutral';
    if (matches.length) {
      title = 'Domain listed in an FCA warning';
      level = 'listed';
    } else if (reasons.length) {
      title = 'Possible scam';
      level = 'caution';
    } else if (!hosts.length) {
      title = 'Limited evidence';
    }
    return { title, level, reasons, matches, hosts };
  }
  function details(result) {
    const box = document.createElement('div');
    function line(value) {
      const p = document.createElement('p');
      p.textContent = value;
      box.append(p);
    }
    for (const host of result.matches) {
      const link = document.createElement('a');
      link.href = warningSnapshot.domains[host];
      link.target = '_blank';
      link.rel = 'noreferrer noopener';
      link.textContent = 'Read the UK FCA warning for ' + host;
      box.append(link);
    }
    result.reasons.forEach(line);
    line(result.hosts.length ? 'Link domains checked: ' + result.hosts.join(', ') : 'No external web address was available to check.');
    line('Compared with ' + Object.keys(warningSnapshot.domains).length + ' selected UK FCA warning domains from ' + warningSnapshot.date + '. Visible English text only. A missed warning is possible.');
    return box;
  }
  return { assess, details };
})();
