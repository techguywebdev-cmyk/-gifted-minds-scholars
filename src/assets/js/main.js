(() => {
  const d = document;

  // Protected email: the address is never in the HTML (stops scraper bots); it is decoded here for real visitors
  const emAddr = (() => { try { return atob((window.GMS || {}).em || '').split('').reverse().join(''); } catch { return ''; } })();
  if (emAddr) d.querySelectorAll('[data-em]').forEach((a) => {
    a.href = `mailto:${emAddr}`;
    a.querySelectorAll('[data-em-show]').forEach((s) => { s.textContent = emAddr; });
    if (a.matches('[data-em-show]')) a.textContent = emAddr;
  });

  // Sticky header shadow
  const header = d.querySelector('[data-header]');
  const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Mobile nav
  const toggle = d.querySelector('[data-nav-toggle]');
  const nav = d.querySelector('[data-nav]');
  if (toggle && nav) {
    const set = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      d.body.style.overflow = open ? 'hidden' : '';
    };
    toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    window.matchMedia('(min-width: 901px)').addEventListener('change', (m) => m.matches && set(false));
  }

  // Reveal on scroll
  const items = d.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && items.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('is-in'));
  }

  // Count-up numbers
  const counters = d.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const co = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target; const end = +el.dataset.count; const t0 = performance.now();
      const tick = (t) => { const k = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick); co.unobserve(el);
    }), { threshold: 0.6 });
    counters.forEach((el) => co.observe(el));
  }

  // Mobile quick-action bar appears after the hero
  const mcta = d.querySelector('.mobile-cta');
  if (mcta) {
    const showBar = () => mcta.classList.toggle('is-visible', window.scrollY > 520 && (window.innerHeight + window.scrollY) < d.body.scrollHeight - 260);
    showBar(); window.addEventListener('scroll', showBar, { passive: true });
  }

  // Footer year
  d.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  // Enrollment form
  const form = d.querySelector('[data-enroll-form]');
  if (!form) return;
  const status = form.querySelector('[data-status]');
  const btn = form.querySelector('button[type="submit"]');
  const cfg = window.GMS || {};

  const show = (type, msg) => { status.className = `form-status ${type}`; status.textContent = msg; status.focus(); };

  const toText = (fd) => {
    const get = (k) => fd.getAll(k).filter(Boolean).join(', ') || '—';
    return [
      `Parent/guardian: ${get('parent_name')}`,
      `Email: ${get('email')}`,
      `Phone: ${get('phone')}`,
      `Child's first name: ${get('child_name')}`,
      `Grade: ${get('grade')}`,
      `Subjects: ${get('subjects')}`,
      `Format: ${get('format')}`,
      `Preferred days: ${get('days')}`,
      '',
      'Notes:',
      get('message'),
    ].join('\n');
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    if (fd.get('company')) return; // honeypot

    if (!cfg.endpoint) {
      const subject = `Enrollment inquiry — ${fd.get('child_name') || 'new scholar'} (${fd.get('grade') || 'grade'})`;
      window.location.href = `mailto:${emAddr}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(toText(fd))}`;
      show('ok', 'Your email app should open with your inquiry filled in — just press send. If it didn\'t open, please call or email us directly.');
      return;
    }

    btn.disabled = true;
    const label = btn.innerHTML;
    btn.textContent = 'Sending…';
    try {
      const subject = `Enrollment inquiry — ${fd.get('child_name') || 'new scholar'} (${fd.get('grade') || 'grade'})`;
      let res;
      if (cfg.w3k) {
        // Web3Forms: send one JSON object; checkbox groups are joined so no choice is lost
        const data = {};
        for (const [k, v] of fd.entries()) { if (k === 'company') continue; data[k] = data[k] ? `${data[k]}, ${v}` : v; }
        Object.assign(data, { access_key: cfg.w3k, subject, from_name: 'Gifted Minds Scholars website', botcheck: '' });
        res = await fetch(cfg.endpoint, { method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'application/json', Accept: 'application/json' } });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || out.success === false) throw new Error(out.message || String(res.status));
      } else {
        fd.append('_subject', subject);
        res = await fetch(cfg.endpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(String(res.status));
      }
      form.reset();
      show('ok', 'Thank you! Your inquiry has been received. Mrs. Bonnick will contact you about scheduling and availability.');
    } catch (err) {
      show('err', `Sorry, something went wrong sending your inquiry. Please call ${'(770) 648-3356'} or email ${emAddr}.`);
    } finally {
      btn.disabled = false;
      btn.innerHTML = label;
    }
  });
})();
