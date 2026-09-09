/* ---------- Theme toggle ---------- */
const body = document.body;
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');

function applyTheme(theme) {
  body.setAttribute('data-theme', theme);
  themeIcon.textContent = theme === 'dark' ? '☀' : '☾';
  localStorage.setItem('theme', theme);
}

applyTheme(localStorage.getItem('theme') || 'dark');

themeToggle.addEventListener('click', () => {
  const next = body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  applyTheme(next);
});

/* ---------- Spotlight + mouse-trail particles (native cursor kept) ---------- */
const spotlight = document.getElementById('spotlight');
const fine = window.matchMedia('(pointer: fine)').matches;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let mouseX = window.innerWidth / 2, mouseY = window.innerHeight / 2;

if (fine) {
  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    document.documentElement.style.setProperty('--sx', mouseX + 'px');
    document.documentElement.style.setProperty('--sy', mouseY + 'px');
  });
}

const particleCanvas = document.getElementById('particleCanvas');

if (particleCanvas && fine && !reducedMotion) {
  const ctx = particleCanvas.getContext('2d');
  const LINK_DIST = 120;
  const MAX_LINKS = 3; // cap connections per particle so it never tangles into a knot
  const MOUSE_RADIUS = 170;
  const DENSITY = 24000; // one particle per this many px^2 (fewer, calmer particles)
  const MAX_PARTICLES = 55;

  let width, height, particles;

  function accentRgb() {
    const hex = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#e6b800';
    const clean = hex.replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    const num = parseInt(full, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }
  let [ar, ag, ab] = accentRgb();

  function initParticles() {
    const count = Math.min(MAX_PARTICLES, Math.round((width * height) / DENSITY));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
    }));
  }

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    particleCanvas.width = width * devicePixelRatio;
    particleCanvas.height = height * devicePixelRatio;
    particleCanvas.style.width = width + 'px';
    particleCanvas.style.height = height + 'px';
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    initParticles();
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  window.addEventListener('mouseleave', () => { mouseX = -9999; mouseY = -9999; });

  // pick up theme changes so the particle color follows the accent
  const themeObserver = new MutationObserver(() => { [ar, ag, ab] = accentRgb(); });
  themeObserver.observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });

  function tickParticles() {
    ctx.clearRect(0, 0, width, height);

    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x <= 0 || p.x >= width) p.vx *= -1;
      if (p.y <= 0 || p.y >= height) p.vy *= -1;

      const dx = mouseX - p.x, dy = mouseY - p.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      if (dist < MOUSE_RADIUS) {
        const comfortDist = 55; // preferred orbit distance from the cursor
        const nx = dx / dist, ny = dy / dist;
        const radialPull = (dist - comfortDist) / MOUSE_RADIUS * 0.014;
        const swirl = 0.018 * (1 - dist / MOUSE_RADIUS); // gentle tangential drift = soft orbit, not a knot
        p.vx += nx * radialPull - ny * swirl;
        p.vy += ny * radialPull + nx * swirl;
        p.vx *= 0.97;
        p.vy *= 0.97;
      }

      const speed = Math.hypot(p.vx, p.vy);
      const maxSpeed = 0.5;
      if (speed > maxSpeed) {
        p.vx = (p.vx / speed) * maxSpeed;
        p.vy = (p.vy / speed) * maxSpeed;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, 0.8)`;
      ctx.fill();
    });

    for (let i = 0; i < particles.length; i++) {
      const neighbors = [];
      for (let j = 0; j < particles.length; j++) {
        if (i === j) continue;
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.hypot(dx, dy);
        if (dist < LINK_DIST) neighbors.push({ j, dist });
      }
      neighbors.sort((a, b) => a.dist - b.dist);
      neighbors.slice(0, MAX_LINKS).forEach(({ j, dist }) => {
        if (j < i) return; // each link drawn once
        ctx.beginPath();
        ctx.moveTo(particles[i].x, particles[i].y);
        ctx.lineTo(particles[j].x, particles[j].y);
        ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, ${0.14 * (1 - dist / LINK_DIST)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      const dxm = particles[i].x - mouseX, dym = particles[i].y - mouseY;
      const distm = Math.hypot(dxm, dym);
      if (distm < MOUSE_RADIUS) {
        ctx.beginPath();
        ctx.moveTo(particles[i].x, particles[i].y);
        ctx.lineTo(mouseX, mouseY);
        ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, ${0.3 * (1 - distm / MOUSE_RADIUS)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    requestAnimationFrame(tickParticles);
  }
  tickParticles();
}

/* ---------- Magnetic buttons ---------- */
if (fine && !reducedMotion) {
  document.querySelectorAll('.magnetic').forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const rect = el.getBoundingClientRect();
      const relX = e.clientX - rect.left - rect.width / 2;
      const relY = e.clientY - rect.top - rect.height / 2;
      el.style.transform = `translate(${relX * 0.25}px, ${relY * 0.25}px)`;
    });
    el.addEventListener('mouseleave', () => { el.style.transform = 'translate(0, 0)'; });
  });
}

/* ---------- Mobile hamburger nav ---------- */
const navToggle = document.getElementById('navToggle');
const navLinksEl = document.getElementById('navLinks');
const navOverlay = document.getElementById('navOverlay');

function setNavOpen(open) {
  navLinksEl.classList.toggle('open', open);
  navOverlay.classList.toggle('open', open);
  navToggle.classList.toggle('active', open);
  navToggle.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
}

navToggle.addEventListener('click', () => setNavOpen(!navLinksEl.classList.contains('open')));
navOverlay.addEventListener('click', () => setNavOpen(false));

navLinksEl.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    const target = document.querySelector(a.getAttribute('href'));
    setNavOpen(false);
    if (target) {
      setTimeout(() => target.scrollIntoView({ behavior: 'smooth' }), 280);
    }
  });
});

navLinksEl.querySelectorAll('.nav-terminal-btn').forEach((btn) => {
  btn.addEventListener('click', () => setNavOpen(false));
});

/* ---------- Fixed nav scrolled state + active link ---------- */
const siteNav = document.getElementById('siteNav');
window.addEventListener('scroll', () => {
  siteNav.classList.toggle('scrolled', window.scrollY > 20);
});

/* ---------- Scroll reveal ---------- */
const revealEls = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in-view');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });
revealEls.forEach((el) => revealObserver.observe(el));

/* ---------- Hero role typing effect ---------- */
const roles = ['small tools.', 'C projects.', 'web front ends.', 'my portfolio.'];
const roleText = document.getElementById('roleText');
let roleIndex = 0, charIndex = 0, deleting = false;

function typeLoop() {
  const current = roles[roleIndex];
  if (!deleting) {
    charIndex++;
    roleText.textContent = current.slice(0, charIndex);
    if (charIndex === current.length) { deleting = true; setTimeout(typeLoop, 1400); return; }
  } else {
    charIndex--;
    roleText.textContent = current.slice(0, charIndex);
    if (charIndex === 0) { deleting = false; roleIndex = (roleIndex + 1) % roles.length; }
  }
  setTimeout(typeLoop, deleting ? 40 : 70);
}
if (roleText) typeLoop();

/* ---------- Popup terminal ---------- */
const terminalModal = document.getElementById('terminalModal');
const terminalWindowEl = document.querySelector('.terminal-window');
const terminalTitlebar = document.querySelector('.terminal-titlebar');
const terminalBody = document.getElementById('terminalBody');
const terminalInput = document.getElementById('terminalInput');
const terminalInputRow = document.getElementById('terminalInputRow');
const terminalPrompt = document.getElementById('terminalPrompt');
const SHELL_PROMPT_HTML = terminalPrompt.innerHTML;
let history = [];
let historyIndex = -1;

function setPrompt(html) {
  terminalPrompt.innerHTML = html;
}

function setTerminalState(state) {
  terminalModal.classList.remove('state-docked', 'state-maximized', 'state-minimized', 'state-closed');
  terminalModal.classList.add(`state-${state}`);
  terminalModal.setAttribute('aria-hidden', state === 'closed' ? 'true' : 'false');
  if (state === 'maximized') setTimeout(() => terminalInput.focus(), 260);
  // Any manual drag position only applies to the current docked/maximized
  // window — switching state (minimize, close, re-maximize) goes back to
  // that state's normal CSS-driven position instead of reopening wherever
  // it was last dragged to.
  terminalWindowEl.style.left = '';
  terminalWindowEl.style.top = '';
  terminalWindowEl.style.right = '';
  terminalWindowEl.style.bottom = '';
  terminalWindowEl.style.transform = '';
}

function openTerminal() { setTerminalState('maximized'); }
function closeTerminal() { setTerminalState('closed'); }
function minimizeTerminal() { setTerminalState('minimized'); }
function restoreDocked() { setTerminalState('docked'); }

/* ---- drag the window by its titlebar (docked and maximized states only —
   the minimized state is just a small round button, dragging it isn't useful) ---- */
(function enableTerminalDrag() {
  let dragging = false;
  let offsetX = 0;
  let offsetY = 0;

  terminalTitlebar.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.win-btn')) return; // don't start a drag from the min/max/close buttons
    if (!terminalModal.classList.contains('state-docked') && !terminalModal.classList.contains('state-maximized')) return;
    const rect = terminalWindowEl.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
    dragging = true;
    terminalWindowEl.classList.add('dragging');
    // switch from whatever anchor (right/bottom docked, or centered transform
    // maximized) to an explicit left/top so the pointer can drive it directly
    terminalWindowEl.style.left = `${rect.left}px`;
    terminalWindowEl.style.top = `${rect.top}px`;
    terminalWindowEl.style.right = 'auto';
    terminalWindowEl.style.bottom = 'auto';
    terminalWindowEl.style.transform = 'none';
    terminalTitlebar.setPointerCapture(e.pointerId);
  });

  terminalTitlebar.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const rect = terminalWindowEl.getBoundingClientRect();
    const newLeft = Math.max(4, Math.min(window.innerWidth - rect.width - 4, e.clientX - offsetX));
    const newTop = Math.max(4, Math.min(window.innerHeight - rect.height - 4, e.clientY - offsetY));
    terminalWindowEl.style.left = `${newLeft}px`;
    terminalWindowEl.style.top = `${newTop}px`;
  });

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    terminalWindowEl.classList.remove('dragging');
    try { terminalTitlebar.releasePointerCapture(e.pointerId); } catch (_) { /* already released */ }
  }
  terminalTitlebar.addEventListener('pointerup', endDrag);
  terminalTitlebar.addEventListener('pointercancel', endDrag);
})();
function toggleMaximize() {
  const isMaximized = terminalModal.classList.contains('state-maximized');
  setTerminalState(isMaximized ? 'docked' : 'maximized');
}

document.querySelectorAll('[data-action="open-terminal"]').forEach((el) => {
  el.addEventListener('click', openTerminal);
});
document.querySelectorAll('[data-action="close-terminal"]').forEach((el) => {
  el.addEventListener('click', closeTerminal);
});
document.querySelectorAll('[data-action="minimize-terminal"]').forEach((el) => {
  el.addEventListener('click', minimizeTerminal);
});
document.querySelectorAll('[data-action="maximize-terminal"]').forEach((el) => {
  el.addEventListener('click', toggleMaximize);
});
document.querySelectorAll('[data-action="dismiss-terminal"]').forEach((el) => {
  el.addEventListener('click', restoreDocked);
});

document.addEventListener('keydown', (e) => {
  if (vimState) return;
  if (e.key === 'Escape' && terminalModal.classList.contains('state-maximized')) restoreDocked();
  if (e.key.toLowerCase() === 't' && !terminalModal.classList.contains('state-maximized')) {
    const active = document.activeElement;
    const typing = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA');
    if (!typing) openTerminal();
  }
});

document.querySelectorAll('.terminal-quickrow button').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (pyRepl) return; // don't leak shell commands into an open Python REPL
    terminalInput.value = btn.dataset.cmd;
    runCommand(terminalInput.value);
    terminalInput.value = '';
    refreshCmdHighlight();
  });
});

// ---- fake-but-stateful filesystem for the code editor ----
// C "compilation" is faked entirely in-browser by a tiny interpreter (see fakeCompileAndRunC
// below) — no external compiler API or key needed. It only understands a beginner-level
// subset of C (declarations, printf, if/for/while, arithmetic) which is plenty for a
// portfolio demo, but it is not a real compiler.
let currentDir = '~'; // '~', '~/code', or '~/code/<nested/path>'
const vfs = {}; // relative-path-from-code-root -> content, e.g. 'main.c' or 'utils/helper.c'
const vdirs = new Set(); // relative-path-from-code-root of each directory, e.g. 'utils'
let pyodideInstance = null;

function isInsideCode() { return currentDir === '~/code' || currentDir.startsWith('~/code/'); }
function codeRelDir() { return currentDir === '~/code' ? '' : currentDir.slice('~/code/'.length); }
function joinRel(base, name) { return base ? `${base}/${name}` : name; }

const commands = {
  help: () => `<span class="cmd">help</span> — show this list
<span class="cmd">whoami</span> — quick intro
<span class="cmd">about</span> — who I am
<span class="cmd">skills</span> — tech I work with
<span class="cmd">projects</span> — what I've built
<span class="cmd">experience</span> — where I've studied / worked
<span class="cmd">goto &lt;section&gt;</span> — jump to a page section
<span class="cmd">contact</span> — reach out
<span class="cmd">cv</span> — request my CV
<span class="cmd">social</span> — find me online
<span class="cmd">neofetch</span> — system info
<span class="cmd">theme</span> — toggle light / dark
<span class="cmd">ls</span> — list page sections
<span class="cmd">pwd</span> — print working "directory"
<span class="cmd">cat &lt;file&gt;</span> — print a section as a file
<span class="cmd">echo &lt;text&gt;</span> — repeat text back
<span class="cmd">date</span> — current date and time
<span class="cmd">uname -a</span> — system identification
<span class="cmd">hostname</span> — print the hostname
<span class="cmd">uptime</span> — how long this "session" has been up
<span class="cmd">top</span> — a very honest process list
<span class="cmd">cd &lt;section&gt;</span> — jump to a section, cd-style
<span class="cmd">history</span> — commands you've run this session
<span class="cmd">man &lt;command&gt;</span> — manual page for a command
<span class="cmd">sudo &lt;anything&gt;</span> — try it and see
<span class="cmd">mkdir &lt;dir&gt;</span> — create a folder (inside ~/code)
<span class="cmd">rm [-r] &lt;name&gt;</span> — remove a file, or a folder with -r (inside ~/code)
<span class="cmd">curl</span> — politely refuses
<span class="cmd">touch &lt;file&gt;</span> — create a file (inside ~/code)
<span class="cmd">cd code</span> — go into the code folder to write real programs
<span class="cmd">vim &lt;file&gt;</span> — edit a file (i: insert, Esc: normal, :w save, :wq save &amp; quit, :q quit)
<span class="cmd">gcc &lt;file.c&gt;</span> — compile &amp; run a simple C file (built-in mini-interpreter, no external API)
<span class="cmd">python</span> — open an interactive Python REPL (via Pyodide, in-browser)
<span class="cmd">python &lt;file.py&gt;</span> — run a Python file (via Pyodide, in-browser)
<span class="cmd">run &lt;file&gt;</span> — same as gcc/python, picked by extension
<span class="cmd">exit</span> / <span class="cmd">logout</span> — close the terminal
<span class="cmd">clear</span> — clear the screen`,

  whoami: () => 'visitor — but you\'re here to learn about Dineth, a Computer Science student.',
  about: () => 'First-year Computer Science undergraduate at the University of Colombo School of Computing (UCSC). Exploring Full-Stack Development, Linux environments, Cloud Engineering, and modern software workflows.',
  skills: () => 'Languages: C, JavaScript, Python, HTML/CSS\nFramworkd & Libraries: React, Node Js, Spring Boot\nDevOps Tools, Databases, Cloud & Version Control, Linux Enviroments.',
  projects: () => '1. Web GNU Terminal\n2. PulseWave — Web Synthesizer\n3.E-commerce site\n4.DirectDrop — P2P File Tunnel\nType "goto projects" to see the full section.',
  experience: () => 'BSc in Computer Science, University of Colombo School of Computing (2026 — present).\nType "goto experience" for the full timeline.',
  contact: () => 'Email: contact@dinethsilva.com\nType "goto contact" to use the contact form.',
  cv: () => 'CV requests: email contact@dinethsilva.com with the subject "CV request".',
  social: () => 'GitHub: github.com/dinethk1364\nLinkedIn: linkedin.com/in/dineth-kaveeshwara-16a0a11b2',
  blog: () => 'No articles published yet — check back soon.',
  articles: () => 'No articles published yet — check back soon.\nType "goto articles" to see the section.',
  neofetch: () => `dinethsilva@web
-------------------------
OS: DinethOS (student build)
Languages: C, JavaScript, Python
Currently: BSc Computer Science
Uptime: still learning
Shell: this terminal`,
  theme: () => {
    const next = body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    return `theme set to ${next}`;
  },
  clear: () => {
    Array.from(terminalBody.children).forEach((child) => {
      if (child !== terminalInputRow) child.remove();
    });
    return null;
  },

  pwd: () => {
    if (!isInsideCode()) return '/home/dinethsilva/portfolio';
    const rel = codeRelDir();
    return `/home/dinethsilva/portfolio/code${rel ? '/' + rel : ''}`;
  },

  ls: () => {
    if (isInsideCode()) {
      const prefix = codeRelDir() ? codeRelDir() + '/' : '';
      const dirNames = new Set();
      vdirs.forEach((d) => {
        if (d.startsWith(prefix)) {
          const remainder = d.slice(prefix.length);
          if (remainder && !remainder.includes('/')) dirNames.add(remainder);
        }
      });
      const fileNames = [];
      Object.keys(vfs).forEach((f) => {
        if (f.startsWith(prefix)) {
          const remainder = f.slice(prefix.length);
          if (remainder && !remainder.includes('/')) fileNames.push(remainder);
        }
      });
      const entries = [...dirNames].sort().map((d) => `${d}/`).concat(fileNames.sort());
      return entries.length ? entries.join('  ') : '(empty — try: touch hello.c or mkdir sub)';
    }
    return 'about.txt  skills.txt  projects.txt  articles.txt  experience.txt  contact.txt  code/';
  },

  cat: (args) => {
    const file = args[0] || '';
    if (!file) return 'usage: cat <file>';
    if (isInsideCode()) {
      const rel = joinRel(codeRelDir(), file);
      if (vdirs.has(rel)) return `cat: ${escapeHtml(file)}: Is a directory`;
      if (Object.prototype.hasOwnProperty.call(vfs, rel)) return escapeHtml(vfs[rel]) || '(empty file)';
      return `cat: ${escapeHtml(file)}: No such file or directory`;
    }
    const fileMap = { about: 'about', skills: 'skills', projects: 'projects', articles: 'articles', experience: 'experience', contact: 'contact' };
    const key = file.toLowerCase().replace(/\.txt$/, '');
    if (fileMap[key]) return commands[fileMap[key]]();
    return `cat: ${escapeHtml(file)}: No such file or directory`;
  },

  echo: (args) => args.join(' '),

  date: () => new Date().toString(),

  'uname': () => 'DinethOS 1.0 portfolio-terminal x86_64',

  history: () => (history.length ? history.map((h, i) => `${i + 1}  ${h}`).join('\n') : 'no commands yet'),

  man: (args) => {
    const key = (args[0] || '').toLowerCase();
    const pages = {
      help: 'help — lists every available command in this terminal.',
      goto: 'goto <section> — scrolls the page to the given section (about, skills, projects, articles, experience, contact).',
      ls: 'ls — lists the page sections as if they were files.',
      cat: 'cat <file> — prints the content of a section "file", e.g. cat about.txt',
      echo: 'echo <text> — prints the text you give it back to the terminal.',
      sudo: 'sudo <command> — attempts to run a command as root. Almost certainly won\'t work here.',
      vim: 'vim <file> — opens the editor. i: insert, Esc: normal mode, :w save, :wq save & quit, :q quit.',
      gcc: 'gcc <file.c> — "compiles" and runs a C file with a small built-in interpreter (needs cd code first). Handles declarations, printf, if/for/while and basic arithmetic — not a real compiler, no arrays/pointers/multiple functions.',
      touch: 'touch <file> — creates an empty file (needs cd code first).',
      mkdir: 'mkdir <dir> — creates a folder inside ~/code.',
      rm: 'rm [-r] <name> — removes a file, or a folder (with its contents) using -r. Only works inside ~/code.',
      python: 'python — opens a real interactive Python REPL in-browser via Pyodide. python <file.py> — runs a Python file (needs cd code first).',
      cd: 'cd <target> — cd code to enter the code folder, cd .. to leave, or cd <section> to jump the page.',
    };
    if (!key) return 'usage: man <command>';
    return pages[key] || `No manual entry for ${escapeHtml(key)}`;
  },

  sudo: () => 'dinethsilva is not in the sudoers file. This incident will be reported. (not really.)',

  hostname: () => 'web',

  uptime: () => 'up since you opened this page — still learning, 0 crashes today',

  top: () => 'PID   COMMAND\n1     studying\n2     debugging\n3     drinking coffee\n4     this terminal',

  cd: (args) => {
    const raw = args[0] || '';
    if (!raw || raw === '~') { currentDir = '~'; return commands.pwd(); }
    if (raw === '..') {
      if (currentDir === '~') return commands.pwd();
      if (currentDir === '~/code') { currentDir = '~'; return commands.pwd(); }
      const parts = currentDir.split('/');
      parts.pop();
      currentDir = parts.join('/');
      return commands.pwd();
    }
    if (!isInsideCode()) {
      const target = raw.toLowerCase().replace(/^~\/?/, '');
      if (target === 'code') { currentDir = '~/code'; return commands.pwd(); }
      const el = document.getElementById(target);
      if (el) {
        minimizeTerminal();
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 150);
        return `cd: moved to ${target}`;
      }
      return `cd: no such file or directory: ${escapeHtml(raw)}`;
    }
    if (raw.includes('/')) return 'cd: nested paths not supported — cd one folder at a time';
    const rel = joinRel(codeRelDir(), raw);
    if (vdirs.has(rel)) { currentDir = `~/code/${rel}`; return commands.pwd(); }
    if (Object.prototype.hasOwnProperty.call(vfs, rel)) return `cd: ${escapeHtml(raw)}: Not a directory`;
    return `cd: no such file or directory: ${escapeHtml(raw)}`;
  },

  mkdir: (args) => {
    if (!isInsideCode()) return 'mkdir: cannot create directory — try: cd code';
    const name = args[0];
    if (!name) return 'usage: mkdir <dirname>';
    if (name.includes('/') || name === '.' || name === '..') return 'mkdir: invalid directory name';
    const rel = joinRel(codeRelDir(), name);
    if (vdirs.has(rel) || Object.prototype.hasOwnProperty.call(vfs, rel)) {
      return `mkdir: cannot create directory '${escapeHtml(name)}': File exists`;
    }
    vdirs.add(rel);
    return null;
  },

  touch: (args) => {
    if (!isInsideCode()) return 'touch: cannot touch — read-only filesystem. (works inside ~/code — try: cd code)';
    const name = args[0];
    if (!name) return 'usage: touch <filename>';
    if (name.includes('/')) return 'touch: nested paths not supported — cd into the folder first';
    const rel = joinRel(codeRelDir(), name);
    if (vdirs.has(rel)) return `touch: cannot touch '${escapeHtml(name)}': Is a directory`;
    if (!Object.prototype.hasOwnProperty.call(vfs, rel)) vfs[rel] = '';
    return null;
  },

  rm: (args) => {
    if (!isInsideCode()) {
      return args.join(' ').includes('-rf') ? 'nice try — this isn\'t a real filesystem.' : 'rm: read-only filesystem. (works inside ~/code — try: cd code)';
    }
    const flags = args.filter((a) => a.startsWith('-'));
    const targets = args.filter((a) => !a.startsWith('-'));
    const recursive = flags.some((f) => f.includes('r'));
    const name = targets[0];
    if (!name) return 'usage: rm [-r] <name>';
    if (name.includes('/')) return 'rm: nested paths not supported — cd into the folder first';
    const rel = joinRel(codeRelDir(), name);
    if (vdirs.has(rel)) {
      if (!recursive) return `rm: cannot remove '${escapeHtml(name)}': Is a directory (use rm -r)`;
      const prefix = rel + '/';
      vdirs.delete(rel);
      [...vdirs].forEach((d) => { if (d.startsWith(prefix)) vdirs.delete(d); });
      Object.keys(vfs).forEach((f) => { if (f.startsWith(prefix)) delete vfs[f]; });
      return null;
    }
    if (Object.prototype.hasOwnProperty.call(vfs, rel)) {
      delete vfs[rel];
      return null;
    }
    return `rm: cannot remove '${escapeHtml(name)}': No such file or directory`;
  },
  curl: () => 'curl: (6) could not resolve host — no real network access from this terminal.',

  vim: (args) => {
    if (!isInsideCode()) return 'vim: you can only edit files in ~/code — try: cd code';
    const file = args[0];
    if (!file) return 'usage: vim <filename>';
    if (file.includes('/')) return 'vim: nested paths not supported — cd into the folder first';
    const rel = joinRel(codeRelDir(), file);
    if (vdirs.has(rel)) return `vim: ${escapeHtml(file)}: Is a directory`;
    openVimEditor(rel);
    return null;
  },

  run: (args) => {
    if (!isInsideCode()) return 'run: only files in ~/code can be executed — try: cd code';
    const file = args[0];
    if (!file) return 'usage: run <file.c|file.py>';
    const rel = joinRel(codeRelDir(), file);
    if (!Object.prototype.hasOwnProperty.call(vfs, rel)) return `run: ${escapeHtml(file)}: No such file`;
    if (rel.endsWith('.c')) { runC(rel); return null; }
    if (rel.endsWith('.py')) { runPython(rel); return null; }
    return 'run: unsupported file type — use .c or .py';
  },

  gcc: (args) => {
    if (!isInsideCode()) return 'gcc: only files in ~/code can be compiled — try: cd code';
    const file = args[0];
    if (!file) return 'usage: gcc <file.c>';
    if (!file.endsWith('.c')) return 'gcc: expected a .c file';
    const rel = joinRel(codeRelDir(), file);
    if (!Object.prototype.hasOwnProperty.call(vfs, rel)) return `gcc: ${escapeHtml(file)}: No such file`;
    runC(rel);
    return null;
  },

  python: (args) => {
    const file = args[0];
    if (!file) { enterPythonRepl(); return null; }
    if (!isInsideCode()) return 'python: only files in ~/code can be run — try: cd code';
    if (!file.endsWith('.py')) return 'python: expected a .py file';
    const rel = joinRel(codeRelDir(), file);
    if (!Object.prototype.hasOwnProperty.call(vfs, rel)) return `python: ${escapeHtml(file)}: No such file`;
    runPython(rel);
    return null;
  },

  exit: () => { minimizeTerminal(); return 'logging out...'; },
  logout: () => { minimizeTerminal(); return 'logging out...'; },
};

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`failed to load ${src}`));
    document.head.appendChild(s);
  });
}

async function getPyodide() {
  if (pyodideInstance) return pyodideInstance;
  appendLine('Loading Python runtime (first run only, a few seconds)...');
  terminalBody.scrollTop = terminalBody.scrollHeight;
  if (!window.loadPyodide) {
    await loadScript('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js');
  }
  pyodideInstance = await window.loadPyodide();
  return pyodideInstance;
}

function runC(filename) {
  appendLine(`gcc ${escapeHtml(filename)} -o a.out &amp;&amp; ./a.out`);
  const { output, error } = fakeCompileAndRunC(vfs[filename] || '');
  if (error) {
    appendLine(`gcc: ${escapeHtml(error)}`);
  } else {
    appendLine(escapeHtml(output || '(no output)'));
  }
  terminalBody.scrollTop = terminalBody.scrollHeight;
}

/* =========================================================================
   Tiny "fake C compiler" — interprets a beginner-level subset of C directly
   in the browser (declarations, printf, if/for/while, +-*\/%, ++/--, +=...).
   It is NOT a real compiler: no arrays, pointers, structs, or extra functions.
   Good enough to make simple class-exercise style programs look genuinely
   compiled and run, without needing any external API or key.
   ========================================================================= */

function splitTopLevelArgs(str) {
  const args = [];
  let depth = 0, cur = '', inStr = false, strCh = '';
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if (inStr) {
      cur += c;
      if (c === '\\') { cur += str[++i] || ''; continue; }
      if (c === strCh) inStr = false;
      continue;
    }
    if (c === '"' || c === "'") { inStr = true; strCh = c; cur += c; continue; }
    if (c === '(') depth++;
    if (c === ')') depth--;
    if (c === ',' && depth === 0) { args.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  if (cur.trim()) args.push(cur.trim());
  return args;
}

function unescapeCString(s) {
  return s
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'")
    .replace(/\\0/g, '\0')
    .replace(/\\\\/g, '\\');
}

function isIntType(t) { return t === 'int' || t === 'long' || t === 'short' || t === 'unsigned' || t === 'char'; }

function evalCExpr(expr, vars) {
  let e = expr.trim();
  if (!e) throw new Error('expected an expression');
  // char literals -> their ASCII code, so arithmetic/comparisons on chars just work
  e = e.replace(/'(\\n|\\t|\\0|\\.|[^'\\])'/g, (m, ch) => {
    let real = ch;
    if (ch === '\\n') real = '\n';
    else if (ch === '\\t') real = '\t';
    else if (ch === '\\0') real = '\0';
    else if (ch.length === 2 && ch[0] === '\\') real = ch[1];
    return String(real.charCodeAt(0));
  });
  // substitute known variables (longest names first so prefixes don't clash)
  const names = Object.keys(vars).sort((a, b) => b.length - a.length);
  for (const name of names) {
    e = e.replace(new RegExp('\\b' + name + '\\b', 'g'), '(' + Number(vars[name].value) + ')');
  }
  if (/[a-zA-Z_]/.test(e.replace(/\b(true|false)\b/g, ''))) {
    throw new Error(`unknown identifier in expression: ${expr}`);
  }
  try {
    // eslint-disable-next-line no-new-func
    return Function('"use strict"; return (' + e + ');')();
  } catch (err) {
    throw new Error(`cannot evaluate expression: ${expr}`);
  }
}

function execPrintf(argsStr, vars, out) {
  const args = splitTopLevelArgs(argsStr);
  if (!args.length) return;
  let fmt = args[0].trim();
  if (!(fmt.startsWith('"') && fmt.endsWith('"'))) throw new Error('printf format must be a string literal');
  fmt = unescapeCString(fmt.slice(1, -1));
  const restArgs = args.slice(1);
  let argIdx = 0;
  const rendered = fmt.replace(/%[-+ 0#]*\d*(\.\d+)?(l{1,2}[du]|[diouxXeEfFgGcsp%])/g, (m, prec, conv) => {
    if (conv === '%') return '%';
    const argExpr = restArgs[argIdx++];
    if (argExpr === undefined) return m;
    if (conv === 's') {
      const v = argExpr.trim();
      if (v.startsWith('"') && v.endsWith('"')) return unescapeCString(v.slice(1, -1));
      return String(evalCExpr(argExpr, vars));
    }
    const val = evalCExpr(argExpr, vars);
    if (conv === 'c') return String.fromCharCode(Math.trunc(Number(val)));
    if (/^l{0,2}[diu]$/.test(conv)) return String(Math.trunc(Number(val)));
    if (/^[fFeEgG]$/.test(conv)) return Number(val).toFixed(prec ? parseInt(prec.slice(1), 10) : 6);
    if (conv === 'x') return Math.trunc(Number(val)).toString(16);
    if (conv === 'X') return Math.trunc(Number(val)).toString(16).toUpperCase();
    if (conv === 'o') return Math.trunc(Number(val)).toString(8);
    return String(val);
  });
  out.push(rendered);
}

function execStmt(text, vars, out) {
  text = text.trim();
  if (!text) return;

  const declMatch = text.match(/^(int|float|double|char|long|short|unsigned)\s+(.+)$/);
  if (declMatch) {
    const baseType = declMatch[1];
    const rest = declMatch[2];
    if (/\[\s*\d*\s*\]/.test(rest)) throw new Error('arrays are not supported by this mini-interpreter');
    if (rest.includes('*')) throw new Error('pointers are not supported by this mini-interpreter');
    for (const d of splitTopLevelArgs(rest)) {
      const eq = d.indexOf('=');
      const name = (eq === -1 ? d : d.slice(0, eq)).trim();
      if (!/^[a-zA-Z_]\w*$/.test(name)) throw new Error(`bad declaration: ${d}`);
      let value = 0;
      if (eq !== -1) value = evalCExpr(d.slice(eq + 1), vars);
      if (isIntType(baseType)) value = Math.trunc(Number(value));
      vars[name] = { type: baseType, value };
    }
    return;
  }

  if (/^printf\s*\(/.test(text)) {
    execPrintf(text.slice(text.indexOf('(') + 1, text.lastIndexOf(')')), vars, out);
    return;
  }
  if (/^scanf\s*\(/.test(text) || /^return\b/.test(text)) return;

  let m = text.match(/^(\w+)\s*(\+\+|--)$/);
  if (m) {
    if (!vars[m[1]]) throw new Error(`unknown variable: ${m[1]}`);
    vars[m[1]].value += m[2] === '++' ? 1 : -1;
    return;
  }
  m = text.match(/^(\+\+|--)\s*(\w+)$/);
  if (m) {
    if (!vars[m[2]]) throw new Error(`unknown variable: ${m[2]}`);
    vars[m[2]].value += m[1] === '++' ? 1 : -1;
    return;
  }

  m = text.match(/^(\w+)\s*(\+=|-=|\*=|\/=|%=)\s*(.+)$/);
  if (m) {
    const v = vars[m[1]];
    if (!v) throw new Error(`unknown variable: ${m[1]}`);
    const rhs = evalCExpr(m[3], vars);
    const ops = { '+=': (a, b) => a + b, '-=': (a, b) => a - b, '*=': (a, b) => a * b, '/=': (a, b) => a / b, '%=': (a, b) => a % b };
    let nv = ops[m[2]](v.value, rhs);
    if (isIntType(v.type)) nv = Math.trunc(nv);
    v.value = nv;
    return;
  }

  m = text.match(/^(\w+)\s*=\s*(.+)$/);
  if (m) {
    if (!vars[m[1]]) throw new Error(`unknown variable: ${m[1]}`);
    let nv = evalCExpr(m[2], vars);
    if (isIntType(vars[m[1]].type)) nv = Math.trunc(Number(nv));
    vars[m[1]].value = nv;
    return;
  }

  throw new Error(`this mini-interpreter doesn't understand: ${text}`);
}

function parseCBlock(code) {
  const stmts = [];
  let i = 0;
  const n = code.length;
  const skipWs = () => { while (i < n && /\s/.test(code[i])) i++; };
  const readBraceOrSingle = () => {
    skipWs();
    if (code[i] === '{') {
      let depth = 1;
      const start = ++i;
      while (depth > 0 && i < n) { if (code[i] === '{') depth++; else if (code[i] === '}') depth--; i++; }
      return code.slice(start, i - 1);
    }
    const start = i;
    let depth = 0;
    while (i < n && !(code[i] === ';' && depth === 0)) { if (code[i] === '(') depth++; else if (code[i] === ')') depth--; i++; }
    i++;
    return code.slice(start, i);
  };

  while (i < n) {
    skipWs();
    if (i >= n) break;
    const kwMatch = code.slice(i).match(/^(if|for|while)\s*\(/);
    if (kwMatch) {
      const kw = kwMatch[1];
      i += kwMatch[0].length;
      let depth = 1;
      const start = i;
      while (depth > 0 && i < n) { if (code[i] === '(') depth++; else if (code[i] === ')') depth--; i++; }
      const cond = code.slice(start, i - 1);
      const body = readBraceOrSingle();
      let elseBody = null;
      if (kw === 'if') {
        const save = i;
        skipWs();
        if (code.slice(i, i + 4) === 'else' && /[\s{]/.test(code[i + 4] || ' ')) {
          i += 4;
          elseBody = readBraceOrSingle();
        } else {
          i = save;
        }
      }
      stmts.push({ type: kw, cond, body, elseBody });
    } else {
      const start = i;
      let depth = 0;
      while (i < n && !(code[i] === ';' && depth === 0)) { if (code[i] === '(') depth++; else if (code[i] === ')') depth--; i++; }
      const stmt = code.slice(start, i).trim();
      i++;
      if (stmt) stmts.push({ type: 'stmt', text: stmt });
    }
  }
  return stmts;
}

function execCBlock(stmts, vars, out) {
  const GUARD = 100000;
  for (const s of stmts) {
    if (s.type === 'stmt') {
      execStmt(s.text, vars, out);
    } else if (s.type === 'if') {
      if (evalCExpr(s.cond, vars)) execCBlock(parseCBlock(s.body), vars, out);
      else if (s.elseBody) execCBlock(parseCBlock(s.elseBody), vars, out);
    } else if (s.type === 'while') {
      let guard = 0;
      while (evalCExpr(s.cond, vars) && guard++ < GUARD) execCBlock(parseCBlock(s.body), vars, out);
      if (guard >= GUARD) throw new Error('while loop looked infinite — stopped it');
    } else if (s.type === 'for') {
      const [initPart, condPart, updPart] = s.cond.split(';').map((p) => p.trim());
      if (initPart) execStmt(initPart, vars, out);
      let guard = 0;
      while ((!condPart || evalCExpr(condPart, vars)) && guard++ < GUARD) {
        execCBlock(parseCBlock(s.body), vars, out);
        if (updPart) execStmt(updPart, vars, out);
      }
      if (guard >= GUARD) throw new Error('for loop looked infinite — stopped it');
    }
  }
}

function fakeCompileAndRunC(source) {
  try {
    let code = source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');

    const defines = {};
    code = code.replace(/^\s*#define\s+(\w+)\s+(.+)$/gm, (m, name, val) => { defines[name] = val.trim(); return ''; });
    for (const [name, val] of Object.entries(defines)) {
      code = code.replace(new RegExp('\\b' + name + '\\b', 'g'), val);
    }
    code = code.replace(/^\s*#include\s*[<"].*?[>"]\s*$/gm, '');

    const mainMatch = code.match(/\bmain\s*\([^)]*\)\s*\{/);
    if (!mainMatch) return { error: 'error: no main() function found' };
    const braceStart = mainMatch.index + mainMatch[0].length;
    let depth = 1, i = braceStart;
    while (depth > 0 && i < code.length) { if (code[i] === '{') depth++; else if (code[i] === '}') depth--; i++; }
    const body = code.slice(braceStart, i - 1);

    const vars = {};
    const out = [];
    execCBlock(parseCBlock(body), vars, out);
    return { output: out.join('') };
  } catch (err) {
    return { error: `${err.message} (this is a small built-in interpreter, not a real compiler — it handles declarations, printf, if/for/while and basic arithmetic)` };
  }
}

let pyRepl = null; // { pyodide } while an interactive Python session is open, else null

async function enterPythonRepl() {
  let pyodide;
  try {
    pyodide = await getPyodide();
  } catch (err) {
    appendLine('python: could not load the Python runtime — check your connection.');
    terminalBody.scrollTop = terminalBody.scrollHeight;
    return;
  }

  // A real CPython interactive console running inside Pyodide — same compile/exec
  // semantics as a local `python` REPL (multi-line blocks, auto-printed expression
  // results, real SyntaxError/traceback text), just with stdout/stderr captured.
  await pyodide.runPythonAsync(
    "import sys\n" +
    "from code import InteractiveConsole\n" +
    "\n" +
    "class _WebRecorder:\n" +
    "    def __init__(self):\n" +
    "        self.data = ''\n" +
    "    def write(self, s):\n" +
    "        self.data += s\n" +
    "    def flush(self):\n" +
    "        pass\n" +
    "\n" +
    "class _WebQuitter:\n" +
    "    def __init__(self, name):\n" +
    "        self._name = name\n" +
    "    def __call__(self, code=None):\n" +
    "        raise SystemExit(code)\n" +
    "    def __repr__(self):\n" +
    "        return f'Use {self._name}() or Ctrl-D (i.e. EOF) to exit'\n" +
    "\n" +
    "_web_console_ns = {'__name__': '__console__', '__doc__': None}\n" +
    "_web_console_ns['exit'] = _WebQuitter('exit')\n" +
    "_web_console_ns['quit'] = _WebQuitter('quit')\n" +
    "_web_console = InteractiveConsole(_web_console_ns)\n" +
    "_web_rec = _WebRecorder()\n" +
    "\n" +
    "def _web_repl_feed(line):\n" +
    "    _web_rec.data = ''\n" +
    "    _old_out, _old_err = sys.stdout, sys.stderr\n" +
    "    sys.stdout = sys.stderr = _web_rec\n" +
    "    exited = False\n" +
    "    try:\n" +
    "        more = _web_console.push(line)\n" +
    "    except SystemExit:\n" +
    "        more = False\n" +
    "        exited = True\n" +
    "    finally:\n" +
    "        sys.stdout, sys.stderr = _old_out, _old_err\n" +
    "    return [more, _web_rec.data, exited]\n" +
    "\n" +
    "def _web_repl_reset():\n" +
    "    _web_console.resetbuffer()\n"
  );

  const version = pyodide.runPython('import sys; sys.version.split()[0]');
  appendLine(`Python ${version} (Pyodide, in-browser) on web\nType "exit()" or "quit()" to leave the REPL.`);
  pyRepl = { pyodide, more: false };
  setPrompt('<span class="prompt-py">&gt;&gt;&gt;</span>');
  terminalBody.scrollTop = terminalBody.scrollHeight;
}

async function pythonReplSubmit(line) {
  const promptHtml = pyRepl.more ? '<span class="prompt-py">...</span>' : '<span class="prompt-py">&gt;&gt;&gt;</span>';
  const echo = document.createElement('div');
  echo.className = 'terminal-line';
  echo.innerHTML = `${promptHtml} <span class="echo-cmd-valid">${escapeHtml(line)}</span>`;
  terminalBody.insertBefore(echo, terminalInputRow);

  history.push(line);
  historyIndex = history.length;

  const feed = pyRepl.pyodide.globals.get('_web_repl_feed');
  const resultProxy = feed(line);
  const [more, output, exited] = resultProxy.toJs ? resultProxy.toJs() : resultProxy;
  if (resultProxy.destroy) resultProxy.destroy();
  feed.destroy && feed.destroy();

  if (exited) {
    pyRepl = null;
    setPrompt(SHELL_PROMPT_HTML);
    appendLine('(exited Python REPL)');
  } else {
    pyRepl.more = more;
    if (output) appendLine(escapeHtml(output));
    setPrompt(more ? '<span class="prompt-py">...</span>' : '<span class="prompt-py">&gt;&gt;&gt;</span>');
  }
  terminalBody.scrollTop = terminalBody.scrollHeight;
}

function abortPythonReplLine() {
  if (!pyRepl) return;
  pyRepl.pyodide.runPython('_web_repl_reset()');
  pyRepl.more = false;
  appendLine('KeyboardInterrupt');
  setPrompt('<span class="prompt-py">&gt;&gt;&gt;</span>');
  terminalBody.scrollTop = terminalBody.scrollHeight;
}

async function runPython(filename) {
  try {
    const pyodide = await getPyodide();
    let output = '';
    pyodide.setStdout({ batched: (s) => { output += s + '\n'; } });
    pyodide.setStderr({ batched: (s) => { output += s + '\n'; } });
    try {
      await pyodide.runPythonAsync(vfs[filename]);
    } catch (pyErr) {
      output += String(pyErr);
    }
    appendLine(escapeHtml(output || '(no output)'));
  } catch (err) {
    appendLine('run: could not load the Python runtime — check your connection.');
  }
  terminalBody.scrollTop = terminalBody.scrollHeight;
}

/* ---------- vim-style editor overlay ---------- */
const vimOverlay = document.getElementById('vimOverlay');
const vimTextarea = document.getElementById('vimTextarea');
const vimHighlight = document.getElementById('vimHighlight');
const vimHighlightCode = document.getElementById('vimHighlightCode');
const vimMode = document.getElementById('vimMode');
const vimFilename = document.getElementById('vimFilename');
const vimCmdline = document.getElementById('vimCmdline');
const vimStatusTop = document.getElementById('vimStatusTop');
const vimEditorWrap = document.querySelector('.vim-editor-wrap');
let vimState = null;

/* ---- tiny syntax highlighter (just enough to make vim look like a real editor) ---- */
function vimLangFor(filename) {
  if (/\.(c|h)$/i.test(filename)) return 'c';
  if (/\.py$/i.test(filename)) return 'python';
  return null;
}

const VIM_TOKEN_PATTERNS = {
  c: /(\/\/.*$|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(^\s*#\s*\w+.*$)|\b(int|char|float|double|void|if|else|for|while|return|struct|typedef|const|static|unsigned|signed|long|short|break|continue|switch|case|default|sizeof|do|enum|union|extern|volatile|goto|auto|register|NULL)\b|\b(\d+\.?\d*f?)\b|\b([a-zA-Z_]\w*)(?=\s*\()/gm,
  python: /(#.*$)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(^\s*@\w+.*$)|\b(def|return|if|elif|else|for|while|import|from|as|class|try|except|finally|with|pass|break|continue|in|is|not|and|or|None|True|False|lambda|yield|global|nonlocal|raise|assert|del|async|await|print)\b|\b(\d+\.?\d*)\b|\b([a-zA-Z_]\w*)(?=\s*\()/gm,
};

function highlightVimCode(code, lang) {
  const pattern = VIM_TOKEN_PATTERNS[lang];
  if (!pattern) return escapeHtml(code);
  let result = '';
  let lastIndex = 0;
  pattern.lastIndex = 0;
  let m;
  while ((m = pattern.exec(code)) !== null) {
    const [full, comment, string, preproc, keyword, number, fname] = m;
    result += escapeHtml(code.slice(lastIndex, m.index));
    if (comment) result += `<span class="tok-com">${escapeHtml(comment)}</span>`;
    else if (string) result += `<span class="tok-str">${escapeHtml(string)}</span>`;
    else if (preproc) result += `<span class="tok-pre">${escapeHtml(preproc)}</span>`;
    else if (keyword) result += `<span class="tok-kw">${escapeHtml(keyword)}</span>`;
    else if (number) result += `<span class="tok-num">${escapeHtml(number)}</span>`;
    else if (fname) result += `<span class="tok-fn">${escapeHtml(fname)}</span>`;
    lastIndex = m.index + full.length;
    if (full.length === 0) pattern.lastIndex++; // guard against zero-width matches
  }
  result += escapeHtml(code.slice(lastIndex));
  return result;
}

function refreshVimHighlight() {
  if (!vimState) return;
  const lang = vimLangFor(vimState.filename);
  vimHighlightCode.innerHTML = highlightVimCode(vimTextarea.value, lang) + '\n';
}

vimTextarea.addEventListener('input', refreshVimHighlight);
vimTextarea.addEventListener('scroll', () => {
  vimHighlight.scrollTop = vimTextarea.scrollTop;
  vimHighlight.scrollLeft = vimTextarea.scrollLeft;
});

function openVimEditor(filename) {
  const content = Object.prototype.hasOwnProperty.call(vfs, filename) ? vfs[filename] : '';
  vimState = { filename, mode: 'normal', cmdBuffer: '' };
  vimTextarea.value = content;
  vimTextarea.readOnly = true;
  vimFilename.textContent = `"${filename}"${Object.prototype.hasOwnProperty.call(vfs, filename) ? '' : ' [New]'}`;
  vimMode.textContent = '-- NORMAL --';
  vimCmdline.textContent = '';
  vimStatusTop.textContent = `~/code/${filename} — vim  (i: insert, Esc: normal, :w save, :wq save & quit, :q quit)`;
  terminalWindowEl.classList.add('vim-active');
  vimEditorWrap.classList.remove('is-typing');
  refreshVimHighlight();
  // Focus and place the caret at the end synchronously — no setTimeout/RAF
  // here. Any delayed re-assertion of the caret is a race against the user's
  // own typing/navigation and is exactly what caused the caret-drift bug.
  vimTextarea.focus();
  const end = vimTextarea.value.length;
  vimTextarea.setSelectionRange(end, end);
}

function closeVimEditor() {
  terminalWindowEl.classList.remove('vim-active');
  vimState = null;
  terminalInput.focus();
}

function executeVimCommand(cmd) {
  const c = cmd.trim();
  if (c === 'w' || c === 'wq' || c === 'x') {
    vfs[vimState.filename] = vimTextarea.value;
  }
  if (c === 'w') {
    vimState.mode = 'normal';
    vimCmdline.textContent = `"${vimState.filename}" written`;
    vimFilename.textContent = `"${vimState.filename}"`;
  } else if (c === 'wq' || c === 'x') {
    const name = vimState.filename;
    closeVimEditor();
    appendLine(`"${escapeHtml(name)}" written`);
    terminalBody.scrollTop = terminalBody.scrollHeight;
  } else if (c === 'q' || c === 'q!') {
    closeVimEditor();
  } else {
    vimCmdline.textContent = `E: not an editor command: ${cmd}`;
    vimState.mode = 'normal';
  }
}

if (vimTextarea) {
  vimTextarea.addEventListener('keydown', (e) => {
    if (!vimState) return;

    if (vimState.mode === 'insert') {
      if (e.key === 'Escape') {
        e.preventDefault();
        vimState.mode = 'normal';
        vimTextarea.readOnly = true;
        vimMode.textContent = '-- NORMAL --';
        vimEditorWrap.classList.remove('is-typing');
        refreshVimHighlight();
        return;
      }
      if (e.key === 'Tab') {
        // default Tab behaviour jumps focus out of the textarea — insert
        // indentation instead, like a real editor.
        e.preventDefault();
        const start = vimTextarea.selectionStart;
        const end = vimTextarea.selectionEnd;
        const value = vimTextarea.value;
        vimTextarea.value = value.slice(0, start) + '    ' + value.slice(end);
        const pos = start + 4;
        vimTextarea.setSelectionRange(pos, pos);
        refreshVimHighlight();
      }
      return;
    }

    if (vimState.mode === 'command') {
      if (e.key === 'Enter') {
        e.preventDefault();
        executeVimCommand(vimState.cmdBuffer);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        vimState.mode = 'normal';
        vimState.cmdBuffer = '';
        vimCmdline.textContent = '';
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        vimState.cmdBuffer = vimState.cmdBuffer.slice(0, -1);
        vimCmdline.textContent = ':' + vimState.cmdBuffer;
      } else if (e.key.length === 1) {
        e.preventDefault();
        vimState.cmdBuffer += e.key;
        vimCmdline.textContent = ':' + vimState.cmdBuffer;
      }
      return;
    }

    // normal mode
    e.preventDefault();
    if (e.key === 'i') {
      // Flipping readOnly on a focused textarea can make some browsers
      // (this is the actual cause of the "types before the cursor on line 1"
      // bug — it isn't line-1-specific, it's "wherever the caret was before
      // pressing i") silently collapse the selection back to position 0.
      // Capture where the caret actually was *before* the flip, then
      // re-apply it *synchronously* right after (no setTimeout/RAF — a
      // delayed re-assertion is what races against the user's own typing).
      // Since this happens in the same tick as the flip, there's nothing to
      // race: the caret is corrected before the function returns and before
      // any keystroke can land.
      const start = vimTextarea.selectionStart;
      const end = vimTextarea.selectionEnd;
      vimState.mode = 'insert';
      vimTextarea.readOnly = false;
      vimMode.textContent = '-- INSERT --';
      vimEditorWrap.classList.add('is-typing');
      vimTextarea.focus();
      vimTextarea.setSelectionRange(start, end);
    } else if (e.key === ':') {
      vimState.mode = 'command';
      vimState.cmdBuffer = '';
      vimCmdline.textContent = ':';
    }
  });
}

function runCommand(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return;

  history.push(trimmed);
  historyIndex = history.length;

  const [cmd, ...args] = trimmed.split(/\s+/);
  const key = cmd.toLowerCase();
  const isKnown = key === 'goto' || Object.prototype.hasOwnProperty.call(commands, key);
  const echo = document.createElement('div');
  echo.className = 'terminal-line';
  echo.innerHTML = `<span class="prompt"><span class="prompt-user">dinethsilva</span><span class="prompt-user">@</span><span class="prompt-user">web</span><span class="prompt-sep">:</span><span class="prompt-dir">~</span><span class="prompt-sep">$</span></span> <span class="${isKnown ? 'echo-cmd-valid' : 'echo-cmd-invalid'}">${escapeHtml(trimmed)}</span>`;
  terminalBody.insertBefore(echo, terminalInputRow);

  if (key === 'goto') {
    const target = (args[0] || '').toLowerCase();
    const el = document.getElementById(target);
    if (el) {
      minimizeTerminal();
      setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 150);
      appendLine(`jumping to "${target}"...`);
    } else {
      appendLine(`no section named "${target}". try: about, skills, projects, experience, contact`);
    }
  } else if (commands[key]) {
    const output = commands[key](args);
    if (output) appendLine(output);
  } else {
    appendLine(`command not found: ${escapeHtml(cmd)}. Type "help" for available commands.`);
  }

  terminalBody.scrollTop = terminalBody.scrollHeight;
}

function appendLine(text) {
  const line = document.createElement('div');
  line.className = 'terminal-line';
  line.innerHTML = text;
  terminalBody.insertBefore(line, terminalInputRow);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function refreshCmdHighlight() {
  if (pyRepl) {
    terminalInput.classList.remove('cmd-invalid', 'cmd-valid');
    return;
  }
  const firstWord = terminalInput.value.trim().split(/\s+/)[0];
  const key = (firstWord || '').toLowerCase();
  const isKnown = !!key && (key === 'goto' || Object.prototype.hasOwnProperty.call(commands, key));
  terminalInput.classList.toggle('cmd-invalid', !!key && !isKnown);
  terminalInput.classList.toggle('cmd-valid', isKnown);
}

terminalInput.addEventListener('input', refreshCmdHighlight);

terminalInput.addEventListener('keydown', (e) => {
  if (pyRepl && e.ctrlKey && e.key.toLowerCase() === 'c') {
    e.preventDefault();
    abortPythonReplLine();
    terminalInput.value = '';
    return;
  }
  if (e.key === 'Enter') {
    if (pyRepl) {
      pythonReplSubmit(terminalInput.value);
    } else {
      runCommand(terminalInput.value);
    }
    terminalInput.value = '';
    refreshCmdHighlight();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (historyIndex > 0) { historyIndex--; terminalInput.value = history[historyIndex] || ''; refreshCmdHighlight(); }
  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (historyIndex < history.length - 1) { historyIndex++; terminalInput.value = history[historyIndex] || ''; }
    else { historyIndex = history.length; terminalInput.value = ''; }
    refreshCmdHighlight();
  }
});

terminalBody.addEventListener('click', () => terminalInput.focus());

/* ---------- Rotating tag sphere (hero) ---------- */
const skillCloud = document.getElementById('heroCloud');
const skillData = [
  { name: 'TypeScript' }, { name: 'React' }, { name: 'Next.js' },
  { name: 'JavaScript' }, { name: 'Java' }, { name: 'Python' },
  { name: 'Node.js' }, { name: 'Tailwind' }, { name: 'SQL' },
  { name: 'MongoDB' }, { name: 'AWS' }, { name: 'Jenkins' },
  { name: 'Argo CD' }, { name: 'Kubernetes' }, { name: 'Terraform' },
  { name: 'ServiceNow' }, { name: 'GitHub' }, { name: 'Docker' }, { name: 'Git' },
];

function initHeroSphere(container) {
  if (!container) return;

  const els = skillData.map((item) => {
    const el = document.createElement('span');
    el.className = 'cloud-tag';
    el.textContent = item.name;
    container.appendChild(el);
    return el;
  });

  const n = els.length;
  const points = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    points.push({ x: Math.cos(theta) * r, y, z: Math.sin(theta) * r });
  }

  let rotX = 0.25, rotY = 0;
  let tiltX = 0, tiltY = 0;
  let w = 0, h = 0, cx = 0, cy = 0, sphereR = 0, focal = 0;

  function measure() {
    w = container.clientWidth || 320;
    h = container.clientHeight || 320;
    cx = w / 2;
    cy = h / 2;
    sphereR = Math.min(w, h) * 0.42;
    focal = sphereR * 2.6;
  }
  measure();
  window.addEventListener('resize', measure);

  container.addEventListener('mousemove', (e) => {
    const rect = container.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width * 2 - 1;
    const ny = (e.clientY - rect.top) / rect.height * 2 - 1;
    tiltY = nx * 0.9;
    tiltX = ny * -0.6;
  });
  container.addEventListener('mouseleave', () => { tiltX = 0; tiltY = 0; });

  const autoSpin = reducedMotion ? 0 : 0.0022;

  function frame() {
    rotY += autoSpin + tiltY * 0.012;
    rotX += (tiltX - rotX) * 0.03;

    const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

    points.forEach((p, i) => {
      const x1 = p.x * cosY - p.z * sinY;
      const z1 = p.x * sinY + p.z * cosY;
      const y1 = p.y * cosX - z1 * sinX;
      const z2 = p.y * sinX + z1 * cosX;

      const scale = focal / (focal - z2 * sphereR);
      const sx = cx + x1 * sphereR * scale;
      const sy = cy + y1 * sphereR * scale;
      const depth = (z2 + 1) / 2;

      const el = els[i];
      el.style.left = sx + 'px';
      el.style.top = sy + 'px';
      el.style.fontSize = (11 + depth * 19) + 'px';
      el.style.opacity = (0.3 + depth * 0.7).toFixed(2);
      el.style.zIndex = Math.round(depth * 100);
      el.style.color = depth > 0.55 ? 'var(--accent)' : 'var(--text-soft)';
    });

    requestAnimationFrame(frame);
  }
  frame();
}

initHeroSphere(skillCloud);

/* ---------- Project card tilt ---------- */
if (fine && !reducedMotion) {
  document.querySelectorAll('.tilt-card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(600px) rotateX(${-py * 6}deg) rotateY(${px * 6}deg) translateY(-2px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(600px) rotateX(0) rotateY(0) translateY(0)';
    });
  });
}

/* ---------- Project filter ---------- */
const filterButtons = document.querySelectorAll('.filter-btn');
const projectCards = document.querySelectorAll('.project-card');

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;
    projectCards.forEach((card) => {
      const tags = card.dataset.tags.split(' ');
      card.style.display = (filter === 'all' || tags.includes(filter)) ? '' : 'none';
    });
  });
});

/* ---------- Scrollspy nav ---------- */
const navLinks = document.querySelectorAll('.nav-links a[data-nav]');
const sections = document.querySelectorAll('main section[id]');

const spyObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      navLinks.forEach((link) => link.classList.remove('active'));
      const active = document.querySelector(`.nav-links a[data-nav="${entry.target.id}"]`);
      if (active) active.classList.add('active');
    }
  });
}, { rootMargin: '-45% 0px -50% 0px' });

sections.forEach((s) => spyObserver.observe(s));

/* ---------- Back to top ---------- */
const backToTop = document.getElementById('backToTop');
window.addEventListener('scroll', () => {
  backToTop.classList.toggle('visible', window.scrollY > 500);
});
backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/* ---------- Contact form (mailto, no backend needed) ---------- */
const contactForm = document.getElementById('contactForm');
const formNote = document.getElementById('formNote');

if (contactForm) {
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('cName').value.trim();
    const email = document.getElementById('cEmail').value.trim();
    const message = document.getElementById('cMessage').value.trim();

    const subject = encodeURIComponent(`Portfolio contact from ${name}`);
    const mailBody = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
    window.location.href = `mailto:contact@dinethsilva.com?subject=${subject}&body=${mailBody}`;
    formNote.textContent = 'Opening your email app...';
  });
}

/* ---------- Copy email ---------- */
const copyEmailBtn = document.getElementById('copyEmail');
if (copyEmailBtn) {
  copyEmailBtn.addEventListener('click', () => {
    const email = 'contact@dinethsilva.com';
    navigator.clipboard.writeText(email).then(() => {
      const original = copyEmailBtn.innerHTML;
      copyEmailBtn.innerHTML = `${email} <span class="copy-hint">copied!</span>`;
      setTimeout(() => { copyEmailBtn.innerHTML = original; }, 1500);
    });
  });
}

/* ---------- Skills filter ---------- */
const skillsFilterRow = document.getElementById('skillsFilterRow');
const skillsGrid = document.getElementById('skillsGrid');
if (skillsFilterRow && skillsGrid) {
  const skillCards = Array.from(skillsGrid.querySelectorAll('.skill-category-card'));
  skillsFilterRow.addEventListener('click', (e) => {
    const btn = e.target.closest('.skills-filter-btn');
    if (!btn) return;
    skillsFilterRow.querySelectorAll('.skills-filter-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.skillFilter;
    skillCards.forEach((card) => {
      const match = filter === 'all' || card.dataset.skillCategory === filter;
      card.classList.toggle('is-hidden', !match);
    });
  });
}

const copyEmailHeroBtn = document.getElementById('copyEmailHero');
if (copyEmailHeroBtn) {
  const textEl = copyEmailHeroBtn.querySelector('.hero-email-chip-text');
  copyEmailHeroBtn.addEventListener('click', () => {
    const email = 'contact@dinethsilva.com';
    navigator.clipboard.writeText(email).then(() => {
      const original = textEl.textContent;
      textEl.innerHTML = `${email} <span class="copy-hint">copied!</span>`;
      setTimeout(() => { textEl.textContent = original; }, 1500);
    });
  });
}

/* ---------- Footer year ---------- */
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ---------- Hide the floating terminal near the footer, so it doesn't sit on top of it ---------- */
const siteFooterEl = document.getElementById('siteFooter');
if (siteFooterEl && 'IntersectionObserver' in window) {
  const footerObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      terminalModal.classList.toggle('near-footer', entry.isIntersecting);
    });
  }, { threshold: 0 });
  footerObserver.observe(siteFooterEl);
}

/* ---------- Init ---------- */
