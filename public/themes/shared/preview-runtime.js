(function () {
  const root = document.documentElement;
  const body = document.body;
  const params = new URLSearchParams(window.location.search);
  const preferredTheme = params.get('theme');
  let selectedThemeId = preferredTheme || localStorage.getItem('hymnalSelectedTheme') || 'classic';
  let activeSettings = {};
  let verseContainer;
  let verseText;
  let verseReference;
  let fitFrame;
  let activeContent = {};
  const scene = document.getElementById('scene-background');
  const sceneImage = document.getElementById('scene-image');
  let imageKey;
  let imageUrl;

  async function applyScene() {
    const safe = window.BibleThemeUtilities;
    const type = activeSettings.backgroundType;
    scene.dataset.type = type;
    const fit = activeSettings.backgroundFit;
    sceneImage.style.objectFit = fit === 'stretch' ? 'fill' : fit === 'contain' ? 'contain' : 'cover';
    sceneImage.style.objectPosition = fit === 'cover' ? activeSettings.backgroundPosition : 'center';
    scene.classList.toggle('animate-background', Boolean(activeSettings.imageAnimation));
    const colorOpacity = safe.clamp(activeSettings.colorOpacity, 0, 100, 88) / 100;
    scene.style.setProperty('--scene-color', safe.hexToRgba(activeSettings.backgroundColor, colorOpacity));
    scene.style.setProperty('--scene-opacity', safe.clamp(activeSettings.imageOpacity, 0, 100, 100) / 100);
    scene.style.setProperty('--scene-brightness', 1 - safe.clamp(activeSettings.backgroundShade, 0, 100, 0) / 100);
    const key = type === 'image' ? activeSettings.imageKey : '';
    if (key === imageKey) return;
    imageKey = key;
    sceneImage.removeAttribute('src');
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = null;
    if (!key) return;
    try {
      const file = await window.HymnBackground(null, key);
      if (key === imageKey && file) {
        imageUrl = URL.createObjectURL(file);
        sceneImage.src = imageUrl;
      }
    } catch (error) {
      console.error('No se pudo cargar el fondo.', error);
    }
  }

  function renderContent(content) {
    activeContent = content;
    verseContainer.classList.toggle('title-card', Boolean(content.titleCard));
    window.HymnContent.render(verseText, content);
  }

  const getTheme = () => window.BibleThemeRegistry.get(selectedThemeId) || window.BibleThemeRegistry.get('classic');
  const getDefaults = () => ({ ...window.BibleThemeDefaults, ...getTheme().defaults });

  function setEffect(effect) {
    const effects = {
      none: ['none', 'none'],
      shadow: ['0 4px 18px rgba(0,0,0,.82)', 'none'],
      outline: ['-1px -1px 0 rgba(0,0,0,.8),1px -1px 0 rgba(0,0,0,.8),-1px 1px 0 rgba(0,0,0,.8),1px 1px 0 rgba(0,0,0,.8),0 4px 14px rgba(0,0,0,.7)', 'none'],
      contrast: ['0 3px 12px rgba(0,0,0,.95)', 'contrast(1.18)']
    };
    const current = effects[effect] || effects.shadow;
    root.style.setProperty('--verse-text-shadow', current[0]);
    root.style.setProperty('--verse-filter', current[1]);
  }

  function setAnchoring(horizontal, vertical) {
    const horizontalPositions = {
      left: ['24px', 'auto', '0%'],
      center: ['50%', 'auto', '-50%'],
      right: ['auto', '24px', '0%']
    };
    const verticalPositions = {
      top: ['24px', 'auto', '0%'],
      center: ['50%', 'auto', '-50%'],
      bottom: ['auto', '24px', '0%']
    };
    const [left, right, translateX] = horizontalPositions[horizontal] || horizontalPositions.center;
    const [top, bottom, translateY] = verticalPositions[vertical] || verticalPositions.center;
    root.style.setProperty('--verse-left', left);
    root.style.setProperty('--verse-right', right);
    root.style.setProperty('--verse-top', top);
    root.style.setProperty('--verse-bottom', bottom);
    root.style.setProperty('--verse-translate-x', translateX);
    root.style.setProperty('--verse-translate-y', translateY);
    body.dataset.horizontalAlign = horizontalPositions[horizontal] ? horizontal : 'center';
    body.dataset.verticalAlign = verticalPositions[vertical] ? vertical : 'center';
  }

  function contentFits() {
    if (!verseContainer) return true;
    const bounds = verseContainer.getBoundingClientRect();
    const margin = 23;
    return verseContainer.scrollHeight <= verseContainer.clientHeight + 1
      && verseContainer.scrollWidth <= verseContainer.clientWidth + 1
      && verseText.scrollWidth <= verseText.clientWidth + 1
      && bounds.top >= margin
      && bounds.left >= margin
      && bounds.bottom <= window.innerHeight - margin
      && bounds.right <= window.innerWidth - margin;
  }

  function fitTextToContainer() {
    if (!verseContainer || !verseText || !verseText.textContent.trim()) return;
    const safe = window.BibleThemeUtilities;
    const requestedSize = safe.clamp(activeSettings.fontSize, 8, 96, 52);
    const maximumSize = activeSettings.autoFit === false ? requestedSize : 96;
    const minimumSize = activeSettings.autoFit === false ? 8 : 1;

    root.style.setProperty('--verse-font-size', `${maximumSize}px`);
    if (contentFits()) return;

    let low = minimumSize;
    let high = maximumSize;
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const candidate = (low + high) / 2;
      root.style.setProperty('--verse-font-size', `${candidate}px`);
      if (contentFits()) low = candidate;
      else high = candidate;
    }
    root.style.setProperty('--verse-font-size', `${Math.max(minimumSize, low - 0.5).toFixed(1)}px`);
  }

  function scheduleFit() {
    cancelAnimationFrame(fitFrame);
    fitFrame = requestAnimationFrame(() => {
      fitFrame = requestAnimationFrame(fitTextToContainer);
    });
  }

  function applySettings(settings) {
    activeSettings = { ...getDefaults(), ...activeSettings, ...(settings || {}) };
    body.dataset.autoFit = String(activeSettings.autoFit !== false);
    const safe = window.BibleThemeUtilities;
    setAnchoring(activeSettings.horizontalAlign, activeSettings.verticalAlign);
    root.style.setProperty('--verse-font-family', activeSettings.fontFamily);
    root.style.setProperty('--verse-font-size', `${safe.clamp(activeSettings.fontSize, 18, 96, 52)}px`);
    root.style.setProperty('--verse-reference-size', `${safe.clamp(activeSettings.referenceSize, 14, 64, 32)}px`);
    const themeColors = getDefaults();
    root.style.setProperty('--verse-text-color', themeColors.textColor);
    root.style.setProperty('--verse-container-bg', safe.hexToRgba(themeColors.backgroundColor, themeColors.backgroundOpacity / 100));
    root.style.setProperty('--verse-text-align', activeSettings.textAlign);
    root.style.setProperty('--verse-line-height', safe.clamp(activeSettings.lineHeight, .8, 2.5, 1.2));
    root.style.setProperty('--verse-padding', `${safe.clamp(activeSettings.padding, 0, 120, 32)}px`);
    root.style.setProperty('--verse-max-width', `${safe.clamp(activeSettings.maxWidth, 320, 1800, 1120)}px`);
    applyScene();
    setEffect(activeSettings.textEffect);
    scheduleFit();
  }

  function renderTheme(themeId) {
    if (!window.BibleThemeRegistry.has(themeId)) return;
    const oldReference = verseReference ? verseReference.textContent : '';
    const wasVisible = verseContainer && verseContainer.classList.contains('visible');
    selectedThemeId = themeId;
    const theme = getTheme();
    body.dataset.theme = theme.id;
    document.getElementById('theme-root').innerHTML = theme.render();
    verseContainer = document.getElementById('verse-container');
    verseText = document.getElementById('verse-text');
    verseReference = document.getElementById('verse-reference');
    renderContent(activeContent);
    verseReference.textContent = oldReference;
    applySettings(activeSettings);
    if (wasVisible) showVerse();
    scheduleFit();
  }

  function showVerse() {
    verseContainer.classList.add('visible');
    body.classList.add('has-verse');
    scheduleFit();
  }
  function hideVerse() {
    verseContainer.classList.remove('visible');
    body.classList.remove('has-verse');
  }
  function processCommand(command) {
    if (!command) return;
    if (command.themeId && command.themeId !== selectedThemeId) renderTheme(command.themeId);
    if (command.settings) applySettings(command.settings);
    if (command.action === 'load') {
      renderContent({
        text: command.content || '', titleCard: command.titleCard,
        lines: command.lines, annotations: command.annotations
      });
      verseReference.textContent = command.titleCard ? '' : (command.reference || '');
      if (command.show !== false) showVerse();
      scheduleFit();
    }
    if (command.action === 'show') showVerse();
    if (command.action === 'hide') hideVerse();
  }
  function receiveCommand() {
    const raw = localStorage.getItem('hymnalDisplayCommand');
    if (!raw) return;
    try { processCommand(JSON.parse(raw)); } catch (error) { console.error('Comando de himnario inválido:', error); }
  }

  function receiveBackground() {
    const raw = localStorage.getItem('hymnalBackgroundSettings');
    if (!raw) return;
    Object.assign(activeSettings, JSON.parse(raw));
    applyScene();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const savedTheme = JSON.parse(localStorage.getItem('hymnalThemeSettings') || '{}');
    if (!preferredTheme && savedTheme.themeId && window.BibleThemeRegistry.has(savedTheme.themeId)) selectedThemeId = savedTheme.themeId;
    renderTheme(selectedThemeId);
    applySettings(savedTheme.settings || {});
    hideVerse();
    window.addEventListener('storage', event => {
      if (event.key === 'hymnalDisplayCommand') receiveCommand();
      if (event.key === 'hymnalBackgroundSettings') receiveBackground();
    });
    window.addEventListener('resize', scheduleFit);
    if (document.fonts?.ready) document.fonts.ready.then(scheduleFit);
    receiveCommand();
    receiveBackground();
  });
}());
