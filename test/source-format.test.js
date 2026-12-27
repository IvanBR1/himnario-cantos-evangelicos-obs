const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { SOURCE_DIRECTORY, buildDatabase, parseSource } = require('../src/import-hymnal');

function semanticDigest(database) {
  const hymns = database.hymns.map(hymn => ({
    note: hymn.note, id: hymn.id, title: hymn.title, sourceTitle: hymn.sourceTitle, subtitle: hymn.subtitle,
    masterSectionId: hymn.masterSectionId, sectionId: hymn.sectionId,
    credits: hymn.credits.map(({ raw, ...credit }) => credit),
    parts: hymn.parts.map(({ sourceText, ...part }) => part), sequence: hymn.sequence
  })).sort((a, b) => a.id.localeCompare(b.id));
  return crypto.createHash('sha256').update(JSON.stringify(hymns)).digest('hex');
}

test('los 714 himnos conservan letras, partes, notas y créditos revisados', () => {
  assert.equal(semanticDigest(buildDatabase()), 'd07fe37ddc9dffc6365575f53fbf9638634f6f836381e4cbfb1ed02c2c9ac3bb');
});

test('solo las directivas explícitas cambian la presentación', () => {
  const source = '@formato himnario/2\n@coleccion prueba | Prueba\n@himno 1 | Prueba\n';
  const lyrics = '(Al final)\n( Coro último)\nal final de la batalla';
  const [hymn] = parseSource(source + '@estrofa\n' + lyrics + '\n@fin').hymns;
  assert.equal(hymn.parts[0].text, lyrics);
  const parts = '@estrofa\nPrimera\n@coro\nCoro\n@estrofa\nSegunda\n@coro especial\nCierre\n@fin';
  const [explicit] = parseSource(source + '@secuencia 1 2 3 4\n' + parts).hymns;
  assert.deepEqual(explicit.sequence.performance.map(item => item.partId), [1, 2, 3, 4]);
  assert.equal(explicit.parts.at(-1).type, 'chorus');
  assert.equal(explicit.parts.at(-1).label, 'Coro especial');
  const [defaultOrder] = parseSource(source + parts.replace('@coro especial\nCierre\n', '')).hymns;
  assert.deepEqual(defaultOrder.sequence.performance.map(item => item.partId), [1, 2, 3]);
});

test('las marcas de respuesta y nota conservan la letra y el renglón asociado', () => {
  const source = '@formato himnario/2\n@coleccion prueba | Prueba\n@himno 1 | Prueba\n@estrofa\n';
  const lyrics = 'Verso (normal) [[respuesta|(eco)]][[marca|*]][[nota|Aclaración]]\n[[respuesta|(otra voz)]]';
  const [hymn] = parseSource(source + lyrics + '\n@fin').hymns;
  assert.deepEqual(hymn.parts[0].lines, ['Verso (normal) (eco)*', '(otra voz)']);
  assert.deepEqual(hymn.parts[0].annotations[0], [
    { text: 'Verso (normal) ' }, { type: 'respuesta', text: '(eco)' },
    { type: 'marca', text: '*' }, { type: 'nota', text: 'Aclaración' }
  ]);
  assert.equal(hymn.parts[0].annotations[1][0].text, '(otra voz)');
  assert.throws(() => parseSource(source + 'Verso [[otra|eco]]\n@fin'), /Marca de letra inválida/);
  assert.throws(() => parseSource(source + '[[nota|Aclaración]]\n@fin'), /debe acompañar/);
});

test('el cierre se canta una vez y el coro último sustituye al habitual', () => {
  const hymns = new Map(buildDatabase().hymns.map(h => [h.id, h]));
  for (const number of [28, 70, 77, 142]) {
    const hymn = hymns.get('esforzador-' + number);
    assert.equal(hymn.parts.at(-1).type, 'instruction');
    assert.equal(hymn.parts.at(-1).label, 'Al final');
    assert.deepEqual(hymn.sequence.performance.map(item => item.partId), number === 28
      ? [1, 2, 3, 2, 4, 2, 5] : [1, 2, 3, 2, 4]);
  }
  const seventy = hymns.get('esforzador-70');
  assert.ok(seventy.parts[1].lines.includes('(si, al hogar)'));
  assert.deepEqual(seventy.parts.at(-1).lines, ['Junto al salvador, alabando con fervor,',
    '¡Oh! Sí estaremos allá. Estaremos allá.']);
  const last = hymns.get('esforzador-87');
  assert.deepEqual(last.sequence.performance.map(item => item.partId), [1, 2, 1, 3, 4]);
  assert.equal(last.parts.at(-1).label, 'Coro último');
  assert.equal(last.endsWithChorus, true);
  const canon = hymns.get('esforzador-148');
  assert.match(canon.note, /forma de canon/);
  assert.doesNotMatch(canon.bodyText, /forma de canon/);
  assert.equal(canon.parts.length, 1);
});

function temporaryDirectory(context) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'hymnal-source-test-'));
  context.after(() => {
    for (const filename of fs.readdirSync(directory)) fs.unlinkSync(path.join(directory, filename));
    fs.rmdirSync(directory);
  });
  return directory;
}

test('la importación no depende de nombres TXT ni de una lista fija de colecciones', context => {
  const directory = temporaryDirectory(context);
  fs.readdirSync(SOURCE_DIRECTORY).filter(name => name.endsWith('.txt')).reverse().forEach((name, index) => {
    fs.copyFileSync(path.join(SOURCE_DIRECTORY, name), path.join(directory, `archivo-${index}.TXT`));
  });
  assert.equal(semanticDigest(buildDatabase(directory)), semanticDigest(buildDatabase()));
  fs.writeFileSync(path.join(directory, 'cualquier-nombre.txt'), `@formato himnario/2
@coleccion nueva | Nueva colección
@himno 1 | Himno nuevo
@autor Desconocido
@estrofa
Letra de prueba.
@fin
`);
  assert.equal(buildDatabase(directory).collections.find(item => item.id === 'nueva').hymnCount, 1);
  fs.copyFileSync(path.join(directory, 'cualquier-nombre.txt'), path.join(directory, 'duplicado.txt'));
  assert.throws(() => buildDatabase(directory), /himno duplicado nueva-1/u);
});

const example = `@formato himnario/2
@coleccion prueba | Colección de prueba
@seccion I | SECCIÓN
@subseccion 1 | SUBSECCIÓN
@himno 1 | Título
@autor Anónimo
@autor Desconocido
@traductor Traductor de prueba
@secuencia 1 2 3 2

@estrofa 1
coro angelical cantó:
Juan Pérez
2
ESTRIBILLOS
última línea.

@coro
Amén.

@estrofa 2
Primera línea del segundo párrafo.
@@Una línea que comienza con arroba.
@fin
`;

test('el esquema distingue autores, estrofas, coros y líneas sin adivinar por el texto', () => {
  const hymn = parseSource(example, 'arbitrario.txt').hymns[0];
  assert.deepEqual(hymn.authors, ['Anónimo', 'Desconocido']);
  assert.deepEqual(hymn.translators, ['Traductor de prueba']);
  assert.deepEqual(hymn.parts.map(part => part.type), ['verse', 'chorus', 'verse']);
  assert.deepEqual(hymn.parts[0].lines, ['coro angelical cantó:', 'Juan Pérez', '2', 'ESTRIBILLOS', 'última línea.']);
  assert.equal(hymn.parts[2].lines[1], '@Una línea que comienza con arroba.');
  assert.ok(!hymn.bodyText.includes('Anónimo'));
  assert.ok(!hymn.bodyText.includes('Desconocido'));
  assert.deepEqual(hymn.sequence.performance.map(item => item.partId), [1, 2, 3, 2]);
});

test('el intérprete rechaza errores del formato e identifica archivo y línea', () => {
  assert.throws(() => parseSource(example.replace('@fin', ''), 'incompleto.txt'), /incompleto\.txt:\d+: Falta @fin/u);
  assert.throws(() => parseSource(example.replace('@estrofa 1', '@estrofa uno')), /Valor inválido/u);
  assert.throws(() => parseSource(example.replace('@formato himnario/2', '@formato otro/1')), /Se requiere @formato/u);
  assert.throws(() => parseSource(example.replace('@coro', '@constructor')), /Directiva desconocida/u);
  assert.throws(() => parseSource(example.replace('@coro', '@autor Otro')), /metadatos van antes/u);
  assert.throws(() => parseSource(example.replace('Amén.', '')), /Parte sin letra/u);
  assert.throws(() => parseSource(example.replace('@fin', '@himno 2 | Siguiente')), /Falta @fin/u);
  assert.throws(() => parseSource(example.replace('@secuencia 1 2 3 2', '@secuencia 1 2 4')), /parte inexistente/u);
  assert.throws(() => parseSource(example.replace('@secuencia 1 2 3 2', '@secuencia 1 2')), /incluir todas las partes/u);
  assert.throws(() => parseSource(example.replace('@secuencia 1 2 3 2', '@secuencia 0 2 3')), /números de parte positivos/u);
  assert.throws(() => parseSource(example.replace('@secuencia 1 2 3 2', '@secuencia 1 2 3\n@secuencia 1 2 3')), /una sola vez/u);
});
