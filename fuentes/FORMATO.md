# Formato de las fuentes

Estos TXT son la fuente editable del himnario. El importador lee todos los
archivos `.txt` de esta carpeta; su nombre no determina la colección ni los himnos.
Se pueden renombrar o dividir en varios archivos. Cada archivo comienza así:

```text
@formato himnario/2
@coleccion extras | Extras
```

`extras` es el identificador estable de la colección y `Extras` su nombre visible.
Para continuar una colección en otro archivo, repetir esa declaración. Para
crear otra colección, declarar un identificador nuevo, sin editar el importador.

## Un himno

Ejemplo para el siguiente Extra; sustituir las líneas entre `< >` por la letra
literal antes de guardarlo en un TXT:

```text
@formato himnario/2
@coleccion extras | Extras

@himno 2 | TÍTULO DEL HIMNO
@autor Desconocido
@secuencia 1 2 3 2

@estrofa 1
<Primera línea de la primera estrofa>
<Segunda línea de la primera estrofa>

@coro
<Primera línea del coro>
<Segunda línea del coro>

@estrofa 2
<Primera línea de la segunda estrofa>
<Última línea>

@fin
```

Agregar más bloques desde `@himno` hasta `@fin` al mismo archivo o crear otro TXT
con la cabecera completa. El número debe ser único dentro de la colección;
continuar la numeración existente. Se admiten variantes como `@himno 428 a | TÍTULO`.

## Letra y partes

- `@estrofa` abre una estrofa sin número explícito; `@estrofa 1` conserva el número
  de la fuente. No añadir números si el original no los tiene.
- `@coro`, `@coro 1` o `@coro último` abre un coro. El texto opcional completa
  su etiqueta. `@repeticion` abre un bloque de repetición.
- `@indicacion Al final` abre una parte con su letra de cierre. La etiqueta
  se muestra en la referencia de la parte. Su posición se define en `@secuencia`.
- `@nota Texto` va antes de la primera parte. Se muestra en el panel y en la
  portada del visualizador, como la opción de cantar en canon.
- Los paréntesis, asteriscos y palabras como «final» dentro de la letra se
  conservan literalmente. Las marcas de formato se declaran de forma explícita.
- Una marca de parte termina la parte anterior. `@fin` termina el himno.
- Cada renglón de letra es una línea en el modo línea por línea. El modo Original
  muestra la parte completa. Se conservan palabras, puntuación y saltos internos;
  las líneas vacías entre marcas sirven para que el TXT sea legible.
- Los párrafos y coros se delimitan con marcas, nunca por mayúsculas, nombres,
  números sueltos ni por palabras como «coro» dentro de una línea cantada.
- Para escribir una línea cantada que empiece por `@`, usar `@@` al principio.
  Los comentarios `# ...` solo se admiten fuera de los himnos.
- Guardar las partes escritas en su orden original.

## Respuestas y notas dentro de la letra

Las marcas siguientes se escriben en el mismo renglón que la letra.

```text
Una frase cantada [[respuesta|(respuesta)]]
[[respuesta|(Respuesta en su propio renglón)]]
Una llamada [[marca|*]][[nota|*Nota aclaratoria]]
```

- `[[respuesta|texto]]` conserva la respuesta cantada, incluidos los
  paréntesis, y la muestra en cursiva con un tamaño ligeramente menor.
  Puede aparecer en cualquier posición del renglón. En canto antifonal
  se conserva el orden original de las intervenciones.
- `[[marca|texto]]` muestra una llamada breve en superíndice.
- `[[nota|texto]]` coloca una nota secundaria debajo del renglón al que
  acompaña. En el modo línea por línea, viaja con ese renglón.

Las etiquetas no se muestran en pantalla. Las respuestas siguen contando
como letra dentro de su estrofa o coro. Las notas no crean partes ni líneas
de avance. Los caracteres entre paréntesis sin una marca explícita conservan
el formato normal.

## Secuencia con coros

`@secuencia` se declara antes de la primera parte. Sus números identifican
los bloques de letra por su posición en el TXT, empezando en 1. Incluye
cada bloque al menos una vez y repite los números necesarios. Los números
impresos de estrofa o coro son etiquetas independientes.

Por ejemplo, un himno con dos estrofas, un coro habitual y un cierre:

```text
@himno 3 | TÍTULO
@autor Anónimo
@secuencia 1 2 3 2 4

@estrofa 1
<Primera estrofa>

@coro
<Coro habitual>

@estrofa 2
<Segunda estrofa>

@indicacion Al final
<Letra del cierre>

@fin
```

- Original y Línea por línea siguen los bloques 1, 2, 3, 4.
- Con coros y Con coros (línea por línea) siguen 1, 2, 3, 2, 4.
- Si el bloque 4 es un coro especial, escribir `@coro último` y declarar
  `@secuencia 1 2 3 4` para cantar únicamente ese coro después de la segunda
  estrofa. Toda la letra de cada bloque se escribe una vez por aparición en
  el original.
- Cuando ambos modos deben seguir el mismo recorrido, se puede omitir
  `@secuencia`. Al insertar o mover bloques, revisar sus números en la secuencia.

La versión 2 del formato incorpora el orden explícito de los coros. Los tres
TXT del repertorio se han actualizado a esta versión.

## Autores y otros créditos

Los créditos van después de `@himno` y antes de la primera parte. No son letra:

```text
@autor Anónimo
@autor Desconocido
@traductor Nombre del traductor
```

Usar únicamente los autores que correspondan al himno. «Anónimo» y «Desconocido»
son valores del campo autor, igual que un nombre propio. Si hay varios autores,
repetir `@autor`. Si la fuente no aporta un crédito, no se inventa uno.

También se admiten `@letrista`, `@compositor`, `@arreglista`, `@adaptador` y
`@referencia`. Un detalle opcional se escribe después de ` | `, por ejemplo:
`@autor Nombre | (Est. 2 y 3)`. `@subtitulo Texto` es opcional y también va antes
de la letra.

## Secciones opcionales

Se declaran fuera de los himnos y se aplican a los siguientes bloques:

```text
@seccion IV | JESUCRISTO, EL SEÑOR
@subseccion 1 | SU NACIMIENTO
```

La sección usa un código romano y la subsección un número. Una sección nueva
limpia la subsección anterior. `@subseccion -` quita la subsección;
`@seccion -` quita ambas. Al continuar en otro archivo hay que volver a declarar
la sección correspondiente; el contexto no depende del archivo anterior.

## Importar

Guardar como UTF-8 y ejecutar `npm run build`. Los errores indican archivo y línea;
las marcas desconocidas, los himnos duplicados y las partes vacías se rechazan.
No hay que actualizar catálogos, JSON ni listas de nombres de archivo.

La migración de los 714 himnos conserva las letras de todas sus partes y sus
créditos. Una prueba registra esa base de comparación; al cambiar deliberadamente
el repertorio habrá que actualizar las expectativas de las pruebas.
