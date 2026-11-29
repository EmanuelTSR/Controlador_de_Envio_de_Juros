/* Octopus v2 — sessão simulada, layout e navegação. */
(function () {
  'use strict';
  const O = window.O; const { $, esc, icon, toast, confirmDialog } = O.ui;
  const SESSION = 'octopus.v2.session'; const SIDE = 'octopus.v2.sidebar';

  const ROUTES = {
    'e/home': { role: 'emanuel', title: 'Home', screen: 'emanuelHome', icon: 'home' },
    'e/importacoes': { role: 'emanuel', title: 'Importações', screen: 'importacoes', icon: 'upload' },
    'e/lancamentos': { role: 'emanuel', title: 'Lançamentos', screen: 'lancamentos', icon: 'table' },
    'e/retornos': { role: 'emanuel', title: 'Retornos de e-mail', screen: 'retornos', icon: 'inbox' },
    'e/contatos': { role: 'emanuel', title: 'Cadastro de e-mails', screen: 'contatos', icon: 'users' },
    'g/home': { role: 'gustavo', title: 'Home', screen: 'gestorHome', icon: 'home' },
    'g/envio': { role: 'gustavo', title: 'Enviar e-mails', screen: 'envio', icon: 'send' },
    'g/lancamentos': { role: 'gustavo', title: 'Lançamentos', screen: 'lancamentos', icon: 'table' },
    'g/retornos': { role: 'gustavo', title: 'Retornos de e-mail', screen: 'retornos', icon: 'inbox' }
  };

  const session = {
    get() { try { return JSON.parse(sessionStorage.getItem(SESSION) || localStorage.getItem(SESSION) || 'null'); } catch (e) { return null; } },
    set(u) { const s = { id: u.id, nome: u.nome, perfil: u.perfil, cargo: u.cargo }; localStorage.setItem(SESSION, JSON.stringify(s)); },
    clear() { localStorage.removeItem(SESSION); sessionStorage.removeItem(SESSION); }
  };
  const user = () => session.get();
  const home = p => (p === 'gustavo' ? '#/g/home' : '#/e/home');

  function parse() {
    const raw = location.hash.replace(/^#\/?/, ''); const [path, qs] = raw.split('?');
    return { path, params: Object.fromEntries(new URLSearchParams(qs || '')) };
  }
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }

  function badges(role) {
    const s = O.db.state; const R = O.rules;
    if (role === 'emanuel') return {
      'e/lancamentos': s.lancamentos.filter(l => R.status(l) === 'pendente').length,
      'e/retornos': s.cobrancas.filter(c => c.revisao && c.revisao.status === 'pendente').length,
      'e/contatos': s.contatos.filter(c => !c.email).length
    };
    return { 'g/envio': R.grupos().length, 'g/retornos': s.cobrancas.filter(c => c.status === 'aguardando').length };
  }

  const LOGO = (variant = 'light') => `<span class="logo logo-${variant}"><svg class="logo-mark" aria-hidden="true"><use href="#logo-mark"/></svg><span class="logo-word">Octopus</span></span>`;

  function layout(u) {
    const role = u.perfil; const b = badges(role);
    const nav = Object.entries(ROUTES).filter(([, r]) => r.role === role).map(([k, r]) =>
      `<a class="nav-item" href="#/${k}" data-nav="${k}">${icon(r.icon)}<span>${esc(r.title)}</span>${b[k] ? `<span class="nav-badge">${b[k]}</span>` : ''}</a>`).join('');
    const collapsed = localStorage.getItem(SIDE) === '1';
    $('#root').innerHTML = `<div class="shell${collapsed ? ' side-collapsed' : ''}">
      <aside class="sidebar">
        <div class="side-brand">${LOGO('dark')}<span class="side-module">Gestão de juros</span></div>
        <div class="side-label">${role === 'gustavo' ? 'Área do gestor' : 'Área operacional'}</div>
        <nav class="side-nav">${nav}</nav>
        <div class="side-foot">
          <div class="side-user"><span class="avatar">${esc(u.nome[0])}</span><div><strong>${esc(u.nome)}</strong><small>${esc(u.cargo)}</small></div></div>
          <button class="side-btn" data-act="reset">${icon('refresh')}<span>Restaurar demonstração</span></button>
          <button class="side-btn" data-act="logout">${icon('exit')}<span>Sair</span></button>
        </div>
      </aside>
      <main class="main">
        <header class="topbar"><div class="crumbs"><button class="icon-btn side-toggle" data-act="side" title="Recolher/expandir menu" aria-label="Recolher ou expandir menu lateral">${icon('menu')}</button><span>Octopus</span>${icon('chev', 'ic-xs')}<span>${role === 'gustavo' ? 'Gestor' : 'Operacional'}</span>${icon('chev', 'ic-xs')}<strong id="crumb"></strong></div>
          <div class="top-right"><span class="env-pill" title="Envios simulados para ${esc(O.db.TEST_EMAIL)}">${icon('flask', 'ic-xs')}Ambiente de teste · e-mails simulados</span><span class="version">v2.0.1</span></div></header>
        <div class="content" id="content"></div>
      </main></div>`;
    $('#root').querySelector('[data-act="logout"]').addEventListener('click', () => { session.clear(); O.ui.closeDrawer(); go('#/login'); });
    $('#root').querySelector('[data-act="reset"]').addEventListener('click', () => confirmDialog('Restaurar dados de demonstração',
      'Todos os lançamentos, cadastros, cobranças e retornos simulados voltarão ao estado inicial. Esta ação afeta apenas este navegador.',
      () => { O.db.reset(); O.ui.closeDrawer(); toast('Dados de demonstração restaurados.'); route(); }, { confirm: 'Restaurar', danger: true }));
    $('#root').querySelector('[data-act="side"]').addEventListener('click', () => {
      const sh = $('#root').querySelector('.shell'); const c = sh.classList.toggle('side-collapsed'); localStorage.setItem(SIDE, c ? '1' : '0');
    });
    $('#root').querySelectorAll('.nav-item').forEach(a => a.title = a.textContent.trim());
    $('#root').dataset.role = role;
  }

  function route() {
    const { path, params } = parse(); const u = user();
    if (!u || path === 'login' || !path) { if (u && !path) return go(home(u.perfil)); return O.screens.login($('#root')); }
    const r = ROUTES[path];
    if (!r || r.role !== u.perfil) return go(home(u.perfil));
    if ($('#root').dataset.role !== u.perfil || !$('#content')) layout(u);
    refreshNav();
    document.querySelectorAll('.nav-item').forEach(a => a.classList.toggle('active', a.dataset.nav === path));
    $('#crumb').textContent = r.title; document.title = r.title + ' · Octopus';
    const el = $('#content'); el.scrollTop = 0;
    O.screens[r.screen](el, { params, role: u.perfil, readOnly: u.perfil === 'gustavo' });
  }
  function refreshNav() {
    const u = user(); if (!u) return; const b = badges(u.perfil);
    document.querySelectorAll('.nav-item').forEach(a => {
      let s = a.querySelector('.nav-badge'); const n = b[a.dataset.nav];
      if (n) { if (!s) { s = document.createElement('span'); s.className = 'nav-badge'; a.appendChild(s); } s.textContent = n; } else if (s) s.remove();
    });
  }
  // Re-renderiza a tela atual após mutações, preservando filtros (guardados em cada tela).
  function refresh() { O.db.save(); refreshNav(); const { path, params } = parse(); const r = ROUTES[path]; const u = user(); if (r && u) O.screens[r.screen]($('#content'), { params, role: u.perfil, readOnly: u.perfil === 'gustavo' }); }

  O.screens.login = function (root) {
    root.dataset.role = '';
    root.innerHTML = `<div class="login">
      <section class="login-brand">
        <div>${LOGO('dark')}</div>
        <div class="login-hero"><h1>Nada passa despercebido dos tentáculos financeiros.</h1><p>Plataforma modular de automação financeira. Módulo ativo: <strong>Gestão de juros</strong>.</p>
          <ul class="login-flow">${['Importação', 'Conciliação', 'Conferência', 'Envio', 'Retorno'].map((s, i) => `<li><span>${i + 1}</span>${s}</li>`).join('')}</ul></div>
        <small>Octopus v2.0.1 · protótipo com dados fictícios</small>
      </section>
      <section class="login-form-wrap"><form class="login-form" novalidate>
        <h2>Entrar</h2><p class="muted">Acesse com seu e-mail corporativo.</p>
        <label class="field"><span>E-mail</span><input name="email" type="email" autocomplete="username" required></label>
        <label class="field"><span>Senha</span><input name="senha" type="password" autocomplete="current-password" required></label>
        <p class="form-error" id="login-err" role="alert"></p>
        <button class="btn btn-primary btn-block" type="submit">Entrar</button>
        <div class="demo-creds"><span class="muted">Credenciais de demonstração</span>
          ${O.db.USERS.map(u => `<button type="button" class="demo-cred" data-email="${u.email}" data-senha="${u.senha}"><strong>${u.nome}</strong><span>${u.email} · ${u.senha}</span><em>${u.cargo}</em></button>`).join('')}</div>
        <p class="muted tiny">Autenticação simulada, sem validação real de identidade.</p>
      </form></section></div>`;
    const f = root.querySelector('form');
    root.querySelectorAll('.demo-cred').forEach(b => b.addEventListener('click', () => { f.email.value = b.dataset.email; f.senha.value = b.dataset.senha; f.requestSubmit(); }));
    f.addEventListener('submit', e => {
      e.preventDefault();
      const u = O.db.USERS.find(x => x.email === f.email.value.trim().toLowerCase() && x.senha === f.senha.value);
      if (!u) { $('#login-err').textContent = 'E-mail ou senha inválidos.'; return; }
      session.set(u); go(home(u.perfil));
    });
  };

  O.app = { route, refresh, go, user, ROUTES };
  window.addEventListener('hashchange', route);
  document.addEventListener('DOMContentLoaded', route);
})();
