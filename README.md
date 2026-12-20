<div align="center">

# tri-slider

**A three-way slider for React: balance three values that always add up to 100%.**

[![npm](https://img.shields.io/npm/v/tri-slider?color=cb3837&logo=npm)](https://www.npmjs.com/package/tri-slider)
[![CI](https://github.com/meesvandongen/tri-slider/actions/workflows/ci.yml/badge.svg)](https://github.com/meesvandongen/tri-slider/actions/workflows/ci.yml)
[![bundle size](https://img.shields.io/bundlejs/size/tri-slider)](https://bundlejs.com/?q=tri-slider)
[![types](https://img.shields.io/npm/types/tri-slider)](https://github.com/meesvandongen/tri-slider/blob/main/packages/tri-slider/src/tri-slider.tsx)
[![license](https://img.shields.io/npm/l/tri-slider)](https://github.com/meesvandongen/tri-slider/blob/main/LICENSE)

**[▶ Try the demo](https://tri-slider.mvd.im)**

</div>

---

Sometimes three things share one whole: a budget split into needs, wants and savings, a day split into
work, play and sleep, or a blend of three ingredients. Three separate sliders make that awkward, because
moving one means fixing the other two by hand. **tri-slider** turns the split into one knob in a
triangle: the closer the knob is to a corner, the larger that corner's share. The shares always add up
to 100%.

```tsx
import { useState } from 'react';
import { TriSlider, type TriValue } from 'tri-slider';

function Budget() {
  const [value, setValue] = useState<TriValue>([0.5, 0.3, 0.2]);
  return (
    <TriSlider
      aria-label="Budget"
      names={['Needs', 'Wants', 'Savings']}
      value={value}
      onChange={setValue}
    />
  );
}
```

## Features

- 🎯 **Controlled or uncontrolled**: pass `value` and `onChange`, or just a `defaultValue`.
- 🖱️ **Mouse, touch and pen**: built on pointer events, and the drag keeps going outside the triangle.
- ⌨️ **Keyboard**: arrow keys move the knob, <kbd>Shift</kbd> moves it further, <kbd>Home</kbd> centres it.
- ♿ **Accessible**: a focusable `role="slider"` that announces every share, such as "Needs 50%, Wants 30%, Savings 20%".
- 🧲 **Snapping**: the knob snaps to the centre and the middle of each side (configurable).
- ↔️ **Two-way mode**: turn the triangle into a line that splits two shares while the third stays put.
- 🎨 **Yours to style**: any CSS background, your own knob, your own labels, `data-*` attributes for state.
- 📦 **Small**: about 4 kB gzipped, no dependencies, ESM with TypeScript types, works with React 18 and 19.

## Install

```sh
npm install tri-slider
# or
pnpm add tri-slider
```

## Usage

### The value

A value is three shares, `[a, b, c]`, that are each between 0 and 1 and add up to 1:

```
        c
       ╱ ╲
      ╱   ╲
     ╱  •  ╲      [1/3, 1/3, 1/3] is the centre,
    ╱       ╲     [1, 0, 0] is corner a, [0, 0.5, 0.5] the middle of the right side.
   a ─────── b
```

If you pass numbers that do not add up to 1, such as `[1, 1, 2]`, the slider scales them for you
(`[0.25, 0.25, 0.5]`). The slider always reports values that add up to 1.

### Uncontrolled

Let the slider keep its own value, and read it when it changes:

```tsx
<TriSlider aria-label="Mix" defaultValue={[0.6, 0.2, 0.2]} onChangeEnd={(value) => save(value)} />
```

### Controlled

Keep the value in your own state. The slider then shows whatever you pass, so you can also change it
from elsewhere: a reset button, a preset or a value loaded from a server.

```tsx
const [value, setValue] = useState<TriValue>([1 / 3, 1 / 3, 1 / 3]);

<TriSlider aria-label="Mix" value={value} onChange={setValue} />
<button onClick={() => setValue([1, 0, 0])}>All A</button>
```

`onChange` fires on every move, while dragging and on each key press. `onChangeEnd` fires once when
the user lets go of the knob (and after each key press), which suits saving or fetching.

### Two-way mode

With `isThreeWay={false}` the triangle becomes a line between corners `a` and `b`. The line divides
whatever `a` and `b` have between them; `c` keeps its share. With `c` at 0 it is an ordinary
percentage slider between two values.

```tsx
<TriSlider isThreeWay={false} value={value} onChange={setValue} />
```

### Labels and names

Each corner has a label that shows its share, as a percentage by default. `formatLabel` changes it,
and `names` sets what screen readers announce:

```tsx
<TriSlider
  aria-label="Day"
  names={['Work', 'Play', 'Sleep']}
  formatLabel={(share, corner) => `${['💼', '🎮', '😴'][corner]} ${(share * 24).toFixed(1)} h`}
/>
```

Return `null` from `formatLabel` to leave a corner without a label.

### Styling

- `size` sets the width, as pixels or any CSS length (`'100%'`, `'20rem'`). The height follows.
- `background` takes any CSS background for the triangle: colours, gradients, images.
- `knob` takes an element, or a function that receives `{ value, dragging, focusVisible, disabled }`
  so that it can show a focus ring or grow while dragging.
- `className` and `style` go on the root element, which also carries `data-dragging`,
  `data-disabled` and `data-mode="three-way" | "two-way"`. The parts inside have `data-part`
  (`track`, `background`, `knob`, `label`) and labels have `data-corner` (`a`, `b`, `c`).

```tsx
<TriSlider
  background="conic-gradient(from 180deg at 50% 66%, gold, tomato, orchid, gold)"
  knob={({ dragging, focusVisible }) => (
    <div className={clsx('knob', dragging && 'knob--dragging', focusVisible && 'knob--focus')} />
  )}
/>
```

## API

### `<TriSlider>`

| Prop            | Type                                                  | Default                       | Description                                                                                         |
| --------------- | ----------------------------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------- |
| `value`         | `[number, number, number]`                            |                               | The value of a controlled slider.                                                                   |
| `defaultValue`  | `[number, number, number]`                            | `[1/3, 1/3, 1/3]`             | The starting value of an uncontrolled slider.                                                       |
| `onChange`      | `(value) => void`                                     |                               | Called on every change.                                                                             |
| `onChangeEnd`   | `(value) => void`                                     |                               | Called when a drag ends, and after each key press.                                                  |
| `isThreeWay`    | `boolean`                                             | `true`                        | `false` turns the triangle into a line that splits `a` and `b`, keeping `c`.                        |
| `size`          | `number \| string`                                    | `300`                         | The width, in pixels or as a CSS length.                                                            |
| `background`    | `string`                                              | three coloured glows          | The CSS background of the triangle or line.                                                         |
| `knob`          | `ReactNode \| (state) => ReactNode`                   | a white circle                | The knob.                                                                                           |
| `formatLabel`   | `(share, corner: 0 \| 1 \| 2) => ReactNode`           | a percentage                  | The label at each corner. Return `null` for none.                                                   |
| `names`         | `[string, string, string]`                            | `['A', 'B', 'C']`             | The corner names that screen readers announce.                                                      |
| `snapPoints`    | `[number, number, number][]`                          | the centre and side midpoints | Values the knob snaps to while dragging. Pass `[]` to turn snapping off.                            |
| `snapThreshold` | `number`                                              | `0.02`                        | How close, per share, the knob must get to a snap point.                                            |
| `step`          | `number`                                              | `0.01`                        | How far an arrow key moves the knob, as a fraction of the width. <kbd>Shift</kbd> moves 10×.        |
| `disabled`      | `boolean`                                             | `false`                       | Disables the slider.                                                                                |

Any other prop, such as `aria-label`, `id`, `className` or `style`, goes on the root element, which
is the element with `role="slider"`.

### Keyboard

| Key                                            | Three-way                                  | Two-way             |
| ---------------------------------------------- | ------------------------------------------ | ------------------- |
| <kbd>←</kbd> <kbd>→</kbd>                      | Trade share between `a` and `b`            | Move along the line |
| <kbd>↑</kbd> <kbd>↓</kbd>                      | Trade share between `c` and the other two  | Move along the line |
| <kbd>Shift</kbd> + arrow                       | Move 10 times as far                       | Same                |
| <kbd>Home</kbd>                                | Back to the centre                         | All `a`             |
| <kbd>End</kbd>                                 |                                            | All `b`             |

### Helpers

The package also exports the geometry it uses, for when you draw something of your own around the
slider:

- `normalize(numbers)`: makes any three numbers a valid value.
- `pointFromValue(value)` and `valueFromPoint(point)`: convert between a value and a point in the
  triangle's box, where `x` and `y` both run from 0 to 1.
- `CENTER`, `DEFAULT_SNAP_POINTS` and `DEFAULT_BACKGROUND`.
- The types `TriValue`, `TriSliderProps`, `TriSliderKnobState` and `Point`.

## Upgrading from 1.x

Version 2 is a rewrite in TypeScript with hooks and pointer events. Most props kept their names:

- Import the named export: `import { TriSlider } from 'tri-slider'`. There is no default export
  anymore, and the package is ESM only.
- `onChange` is optional now. Pass `defaultValue` instead of nothing for a starting value.
- `labelA`, `labelB` and `labelC` became one `formatLabel(share, corner)`. Labels show a percentage
  by default rather than the raw number.
- `backgroundColor` is now `background`.
- `size` is the full width (it can be any CSS length), and the slider no longer adds a 10px margin
  around itself.
- In two-way mode, the knob now moves linearly along the line, and the labels show the actual shares
  of `a` and `b`.
- React 18 or newer is required.

## Development

This is a pnpm workspace that uses [Vite+](https://viteplus.dev) (`vp`):

| Path                                         | What                                                     |
| -------------------------------------------- | -------------------------------------------------------- |
| [`packages/tri-slider`](packages/tri-slider) | The library, published to npm as `tri-slider`.           |
| [`apps/demo`](apps/demo)                     | The demo site, deployed to Cloudflare Workers.           |

```sh
pnpm install
pnpm dev     # the demo, with the library's source, at http://localhost:5173
pnpm ready   # format, lint and type check, test, build: what CI runs
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for more.

## License

[MIT](LICENSE) © Mees van Dongen
