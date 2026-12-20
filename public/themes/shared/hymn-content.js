// Common presentation for the panel and OBS, using only text nodes and known classes.
window.HymnContent = {
  render(container, { text = '', titleCard, lines, annotations } = {}) {
    container.textContent = '';
    const append = (parent, tag, className, value) => {
      const element = document.createElement(tag);
      element.className = className;
      element.textContent = value;
      parent.appendChild(element);
      return element;
    };
    if (titleCard) {
      for (const key of ['title', 'author', 'section', 'note']) {
        if (titleCard[key]) append(container, 'div', `hymn-cover-${key}`, titleCard[key]);
      }
      return;
    }
    if (!annotations) {
      container.textContent = text;
      return;
    }
    for (const [index, line] of lines.entries()) {
      if (index) container.appendChild(document.createTextNode('\n'));
      const segments = annotations[index];
      if (!segments) {
        container.appendChild(document.createTextNode(line));
        continue;
      }
      const notes = [];
      for (const segment of segments) {
        if (segment.type === 'nota') notes.push(segment.text);
        else if (segment.type === 'respuesta') append(container, 'span', 'hymn-response', segment.text);
        else if (segment.type === 'marca') append(container, 'sup', 'hymn-mark', segment.text);
        else container.appendChild(document.createTextNode(segment.text));
      }
      for (const note of notes) {
        container.appendChild(document.createTextNode('\n'));
        append(container, 'span', 'hymn-note', note);
      }
    }
  }
};
