---
'tri-slider': major
---

Rewrite in TypeScript, with hooks and pointer events.

- Works controlled (`value` and `onChange`) and uncontrolled (`defaultValue`), and gains `onChangeEnd`.
- Supports touch and pen input, and keeps tracking a drag outside the slider.
- Can be used with the keyboard, and is announced to screen readers as a slider with every share.
- `size` accepts any CSS length, and the slider fills its width responsively.
- `knob` can be a function of the slider state; `names`, `snapPoints`, `snapThreshold`, `step` and `disabled` are new.
- Exports its geometry helpers and TypeScript types.

Breaking changes: the package is ESM only and uses a named export (`import { TriSlider } from 'tri-slider'`); `labelA`, `labelB` and `labelC` became `formatLabel(share, corner)`; `backgroundColor` became `background`; the slider no longer adds a margin around itself; React 18 or newer is required. See the README for the full upgrade guide.
