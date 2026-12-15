const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const HEX_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

function normalizeHex(value) {
  if (typeof value !== 'string') return null;
  const match = HEX_PATTERN.exec(value.trim());
  if (!match) return null;
  let hex = match[1];
  if (hex.length === 3) {
    hex = hex.split('').map((char) => char + char).join('');
  }
  return `#${hex.toLowerCase()}`;
}

function hexToRgb(hex) {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;
  const value = parseInt(normalized.slice(1), 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255
  };
}

function rgbToHex({ r, g, b }) {
  const part = (channel) => Math.max(0, Math.min(255, Math.round(channel)))
    .toString(16)
    .padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`;
}

function rgbToHsl({ r, g, b }) {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  let hue = 0;
  let saturation = 0;

  if (max !== min) {
    const delta = max - min;
    saturation = lightness > 0.5
      ? delta / (2 - max - min)
      : delta / (max + min);
    if (max === red) {
      hue = (green - blue) / delta + (green < blue ? 6 : 0);
    } else if (max === green) {
      hue = (blue - red) / delta + 2;
    } else {
      hue = (red - green) / delta + 4;
    }
    hue *= 60;
  }

  return { hue, saturation: saturation * 100, lightness: lightness * 100 };
}

function hslToRgb(hue, saturation, lightness) {
  const h = ((hue % 360) + 360) % 360;
  const s = saturation / 100;
  const l = lightness / 100;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const x = chroma * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - chroma / 2;
  let red = 0;
  let green = 0;
  let blue = 0;

  if (h < 60) {
    red = chroma;
    green = x;
  } else if (h < 120) {
    red = x;
    green = chroma;
  } else if (h < 180) {
    green = chroma;
    blue = x;
  } else if (h < 240) {
    green = x;
    blue = chroma;
  } else if (h < 300) {
    red = x;
    blue = chroma;
  } else {
    red = chroma;
    blue = x;
  }

  return {
    r: (red + m) * 255,
    g: (green + m) * 255,
    b: (blue + m) * 255
  };
}

function hslToHex(hue, saturation, lightness) {
  return rgbToHex(hslToRgb(hue, saturation, lightness));
}

const PALETTE_VARIANTS = {
  analog: {
    hues: { 2: [0, 25], 3: [-25, 0, 25], 5: [-25, -12, 0, 12, 25] },
    levels: { 2: [0, 4], 3: [0, 2, 4], 5: [0, 1, 2, 3, 4] }
  },
  komplemen: {
    hues: { 2: [0, 180], 3: [0, 180, 0], 5: [0, 180, 0, 180, 0] },
    levels: { 2: [0, 4], 3: [0, 2, 4], 5: [0, 0, 2, 2, 4] }
  },
  triad: {
    hues: { 2: [0, 120], 3: [0, 120, 240], 5: [0, 120, 240, 120, 240] },
    levels: { 2: [0, 4], 3: [0, 2, 4], 5: [0, 1, 2, 3, 4] }
  },
  monokrom: {
    hues: { 2: [0, 0], 3: [0, 0, 0], 5: [0, 0, 0, 0, 0] },
    levels: { 2: [0, 4], 3: [0, 2, 4], 5: [0, 1, 2, 3, 4] }
  },
  split: {
    hues: { 2: [0, 150], 3: [0, 150, 210], 5: [0, 150, 210, 150, 210] },
    levels: { 2: [0, 4], 3: [0, 2, 4], 5: [0, 1, 2, 3, 4] }
  }
};

function tonalRange(lightness) {
  if (lightness < 25) return [8, Math.min(94, lightness + 45)];
  if (lightness > 75) return [Math.max(6, lightness - 45), 92];
  return [lightness - 20, lightness + 20];
}

function buildPalette(baseHex, mode, count) {
  const base = hexToRgb(baseHex);
  if (!base) return [];
  const { hue, saturation, lightness } = rgbToHsl(base);
  const variant = PALETTE_VARIANTS[mode] || PALETTE_VARIANTS.analog;
  const hues = variant.hues[count] || variant.hues[5];
  const levels = variant.levels[count] || variant.levels[5];
  const [low, high] = tonalRange(lightness);
  const span = high - low;

  return levels.map((level, index) => {
    const lightnessValue = low + (span * level) / 4;
    const saturationValue = mode === 'monokrom'
      ? Math.max(10, saturation * 0.85)
      : saturation;
    return hslToHex(hue + hues[index], saturationValue, lightnessValue).toUpperCase();
  });
}

const paletteEl = $('#palette');
const baseColor = $('#base-color');
const baseHex = $('#base-hex');
const copyAll = $('#copy-all');
const toast = $('#toast');

let currentPalette = [];

const COPY_ICON = '<svg class="copy-icon" viewBox="0 0 16 16" aria-hidden="true">'
  + '<rect x="5.5" y="5.5" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"></rect>'
  + '<path d="M10.5 5.5v-1a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h1" fill="none" stroke="currentColor" stroke-width="1.4"></path>'
  + '</svg>';

function renderPalette() {
  const checked = document.querySelector('input[name="mode"]:checked');
  const mode = checked ? checked.value : 'analog';
  const count = Number(document.querySelector('input[name="count"]:checked')?.value || 5);
  const colors = buildPalette(baseHex.value.trim(), mode, count);
  if (colors.length !== count) return;

  currentPalette = colors;
  paletteEl.style.setProperty('--palette-count', String(colors.length));
  paletteEl.replaceChildren(...colors.map((hex) => {
    const swatch = document.createElement('button');
    swatch.type = 'button';
    swatch.className = 'swatch';
    swatch.style.setProperty('--swatch', hex);
    swatch.dataset.hex = hex;
    swatch.setAttribute('aria-label', `Salin warna ${hex}`);
    swatch.innerHTML = `<span class="swatch-color"></span>`
      + `<span class="swatch-meta"><span class="swatch-hex">${hex}</span>${COPY_ICON}</span>`;
    return swatch;
  }));
}

let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function fallbackCopy(text) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch (error) {
    copied = false;
  }
  document.body.removeChild(area);
  return copied;
}

async function copyText(text, message) {
  let copied = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      copied = true;
    }
  } catch (error) {
    copied = false;
  }
  if (!copied) copied = fallbackCopy(text);
  showToast(copied ? message : 'Gagal menyalin, coba lagi');
}

baseColor.addEventListener('input', () => {
  baseHex.value = baseColor.value.toUpperCase();
  renderPalette();
});

baseHex.addEventListener('input', () => {
  const value = normalizeHex(baseHex.value);
  if (!value) return;
  baseColor.value = value;
  renderPalette();
});

$$('input[name="mode"]').forEach((radio) => {
  radio.addEventListener('change', renderPalette);
});

$$('input[name="count"]').forEach((radio) => {
  radio.addEventListener('change', renderPalette);
});

copyAll.addEventListener('click', () => {
  if (!currentPalette.length) return;
  copyText(currentPalette.join('\n'), `${currentPalette.length} warna disalin`);
});

paletteEl.addEventListener('click', (event) => {
  const swatch = event.target.closest('.swatch');
  if (!swatch) return;
  copyText(swatch.dataset.hex, `Warna ${swatch.dataset.hex} disalin`);
});

const bgColor = $('#bg-color');
const bgHex = $('#bg-hex');
const fgColor = $('#fg-color');
const fgHex = $('#fg-hex');
const contrastValue = $('#contrast-value');
const contrastSummary = $('#contrast-summary');
const statusNormal = $('#status-normal');
const statusLarge = $('#status-large');
const contrastPreview = $('#contrast-preview');

function luminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const channel = (value) => {
    const normalized = value / 255;
    return normalized <= 0.04045
      ? normalized / 12.92
      : Math.pow((normalized + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

function contrastRatio(first, second) {
  const light = Math.max(luminance(first), luminance(second));
  const dark = Math.min(luminance(first), luminance(second));
  return (light + 0.05) / (dark + 0.05);
}

function statusFor(ratio, size) {
  const aa = size === 'normal' ? 4.5 : 3;
  const aaa = size === 'normal' ? 7 : 4.5;
  if (ratio >= aaa) return 'AA & AAA';
  if (ratio >= aa) return 'AA saja';
  return 'Gagal';
}

function summaryFor(ratio) {
  if (ratio >= 7) return 'Lulus semua tingkat, termasuk AAA.';
  if (ratio >= 4.5) return 'Lulus AA untuk teks normal dan besar.';
  if (ratio >= 3) return 'Lulus AA untuk teks besar saja.';
  return 'Belum lulus AA untuk teks normal atau besar.';
}

function updateContrast() {
  const background = normalizeHex(bgHex.value) || bgColor.value;
  const foreground = normalizeHex(fgHex.value) || fgColor.value;
  const ratio = contrastRatio(background, foreground);
  contrastValue.textContent = `${ratio.toFixed(1).replace('.', ',')}:1`;
  contrastPreview.style.backgroundColor = background;
  contrastPreview.style.color = foreground;
  statusNormal.textContent = statusFor(ratio, 'normal');
  statusLarge.textContent = statusFor(ratio, 'large');
  contrastSummary.textContent = summaryFor(ratio);
}

function bindColor(colorInput, hexInput, apply) {
  colorInput.addEventListener('input', () => {
    hexInput.value = colorInput.value.toUpperCase();
    apply();
  });
  hexInput.addEventListener('input', () => {
    const value = normalizeHex(hexInput.value);
    if (!value) return;
    colorInput.value = value;
    apply();
  });
}

bindColor(bgColor, bgHex, updateContrast);
bindColor(fgColor, fgHex, updateContrast);
updateContrast();

const gradA = $('#grad-a');
const gradAHex = $('#grad-a-hex');
const gradB = $('#grad-b');
const gradBHex = $('#grad-b-hex');
const angle = $('#grad-angle');
const angleOut = $('#angle-out');
const gradientPreview = $('#gradient-preview');
const gradientCode = $('#gradient-code');
const copyCss = $('#copy-css');
const downloadPng = $('#download-png');

function gradientCSS() {
  const start = normalizeHex(gradAHex.value) || gradA.value;
  const end = normalizeHex(gradBHex.value) || gradB.value;
  return `linear-gradient(${angle.value}deg, ${start.toUpperCase()}, ${end.toUpperCase()})`;
}

function updateGradient() {
  const css = gradientCSS();
  angleOut.textContent = `${angle.value}°`;
  gradientPreview.style.background = css;
  gradientCode.textContent = css;
}

bindColor(gradA, gradAHex, updateGradient);
bindColor(gradB, gradBHex, updateGradient);
angle.addEventListener('input', updateGradient);

$$('[data-angle]').forEach((button) => {
  button.addEventListener('click', () => {
    angle.value = button.dataset.angle;
    updateGradient();
  });
});

copyCss.addEventListener('click', () => {
  copyText(gradientCSS(), 'CSS gradien disalin');
});

const RATIOS = {
  '16:9': { width: 1920, height: 1080 },
  '1:1': { width: 1080, height: 1080 },
  '9:16': { width: 1080, height: 1920 }
};
let selectedRatio = RATIOS['16:9'];

$$('[data-ratio]').forEach((button) => {
  button.addEventListener('click', () => {
    selectedRatio = RATIOS[button.dataset.ratio];
    $$('[data-ratio]').forEach((item) => {
      item.setAttribute('aria-pressed', String(item === button));
    });
  });
});

function downloadGradientPNG() {
  const start = (normalizeHex(gradAHex.value) || gradA.value).toUpperCase();
  const end = (normalizeHex(gradBHex.value) || gradB.value).toUpperCase();
  const deg = Number(angle.value);
  const canvas = document.createElement('canvas');
  canvas.width = selectedRatio.width;
  canvas.height = selectedRatio.height;
  const ctx = canvas.getContext('2d');
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const diagonal = Math.hypot(canvas.width, canvas.height);
  const radians = (deg * Math.PI) / 180;
  const dx = Math.sin(radians);
  // CSS 0deg points up; canvas y grows downward, so flip the y component.
  const dy = -Math.cos(radians);
  const gradient = ctx.createLinearGradient(
    centerX - (dx * diagonal) / 2,
    centerY - (dy * diagonal) / 2,
    centerX + (dx * diagonal) / 2,
    centerY + (dy * diagonal) / 2
  );
  gradient.addColorStop(0, start);
  gradient.addColorStop(1, end);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const link = document.createElement('a');
  link.download = `gradien-${start.replace('#', '')}-${end.replace('#', '')}-${deg}deg.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  link.remove();
}

downloadPng.addEventListener('click', downloadGradientPNG);

updateGradient();

const tabs = $$('.tooltab');
const panels = $$('.panel');
const toolNames = [
  'palette',
  'contrast',
  'gradient',
  'color-studio',
  'design-qa',
  'image-studio',
  'presentation-board',
  'reference-board',
  'social-size-guide',
  'typography-helper'
];

function ensureToolFrame(panel) {
  const host = panel.querySelector('.tool-frame');
  if (!host || host.querySelector('iframe')) return;

  const frame = document.createElement('iframe');
  frame.className = 'tool-iframe';
  frame.title = host.dataset.title || 'Tool';
  frame.addEventListener('load', () => {
    try {
      const doc = frame.contentDocument;
      if (!doc) return;
      const header = doc.querySelector('header.topbar');
      if (header) header.style.display = 'none';
      const footer = doc.querySelector('footer.site-footer');
      if (footer) footer.style.display = 'none';
      doc.documentElement.classList.add('is-embedded');
      const app = doc.querySelector('main');
      if (app) {
        app.style.height = '100%';
        doc.documentElement.style.height = '100%';
        doc.body.style.height = '100%';
      }
    } catch (error) {
      // file:// or a cross-origin frame: leave the tool page as-is.
    }
  });
  frame.src = host.dataset.src || '';
  host.appendChild(frame);
}

const isWeb = location.protocol !== 'file:';

function showTool(name, updateHash = true) {
  if (!toolNames.includes(name)) name = 'palette';

  tabs.forEach((tab) => {
    const active = tab.dataset.tool === name;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  });

  const activeTab = tabs.find((tab) => tab.dataset.tool === name);
  if (activeTab) activeTab.scrollIntoView({ block: 'nearest', inline: 'center' });

  panels.forEach((panel) => {
    panel.hidden = panel.id !== `panel-${name}`;
  });

  const activePanel = panels.find((panel) => panel.id === `panel-${name}`);
  if (activePanel) ensureToolFrame(activePanel);

  if (!updateHash) return;
  if (isWeb) history.pushState(null, '', `./${name}`);
  else history.replaceState(null, '', `#${name}`);
}

tabs.forEach((tab) => {
  tab.addEventListener('click', () => showTool(tab.dataset.tool));
});

tabs.forEach((tab) => {
  tab.addEventListener('keydown', (event) => {
    const index = tabs.indexOf(tab);
    let next = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      next = (index + 1) % tabs.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      next = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = tabs.length - 1;
    }

    if (next === null) return;
    event.preventDefault();
    tabs[next].focus();
    showTool(tabs[next].dataset.tool);
  });
});

function toolFromPathname(pathname) {
  const segments = pathname.split('/').filter(Boolean);
  const name = segments[segments.length - 1];
  return toolNames.includes(name) ? name : null;
}

function toolFromLink(href) {
  const clean = (href || '').replace(/^#/, '').replace(/^\.?\//, '').replace(/\.html$/, '');
  return toolNames.includes(clean) ? clean : 'palette';
}

if (isWeb) {
  window.addEventListener('popstate', () => {
    showTool(toolFromPathname(location.pathname) || 'palette', false);
  });
  window.addEventListener('hashchange', () => {
    const name = toolNames.includes(location.hash.slice(1)) ? location.hash.slice(1) : null;
    if (name && !toolFromPathname(location.pathname)) {
      history.replaceState(null, '', `./${name}`);
      showTool(name, false);
    }
  });
} else {
  window.addEventListener('hashchange', () => {
    const name = location.hash.slice(1);
    if (toolNames.includes(name)) showTool(name, false);
  });
}

let initialTool = 'palette';
let returnTo = null;
try {
  returnTo = sessionStorage.getItem('budes:return');
  sessionStorage.removeItem('budes:return');
} catch (error) {}

if (returnTo) {
  try {
    const url = new URL(returnTo, location.href);
    const name = toolFromPathname(url.pathname);
    if (name) {
      initialTool = name;
      history.replaceState(null, '', url.pathname + url.search);
    }
  } catch (error) {}
} else if (isWeb) {
  const pathName = toolFromPathname(location.pathname);
  const hashName = toolNames.includes(location.hash.slice(1)) ? location.hash.slice(1) : null;
  const name = pathName || hashName;
  if (name) {
    initialTool = name;
    history.replaceState(null, '', `./${name}`);
  }
} else {
  const name = location.hash.slice(1);
  initialTool = toolNames.includes(name) ? name : 'palette';
}

showTool(initialTool, false);
renderPalette();

if (isWeb) {
  const brandLink = $('.brand');
  if (brandLink) brandLink.setAttribute('href', './palette');
  $$('.footer-links a').forEach((link) => {
    link.setAttribute('href', `./${toolFromLink(link.getAttribute('href'))}`);
  });
}

document.querySelectorAll('.brand, .footer-links a').forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    showTool(toolFromLink(link.getAttribute('href')), true);
    window.scrollTo(0, 0);
  });
});
