import { useState } from 'react';
import { describe, expect, it, vi } from 'vite-plus/test';
import { TriSlider, type TriValue } from '../src/index.ts';
import { keyDown, pointer, render } from './render.tsx';

const shares = (value: TriValue | undefined) => value?.map((share) => Number(share.toFixed(3)));

describe('TriSlider', () => {
  it('renders an accessible slider with a label per corner', () => {
    const { slider, container } = render(
      <TriSlider aria-label="Mix" defaultValue={[0.5, 0.3, 0.2]} />,
    );
    expect(slider().getAttribute('aria-label')).toBe('Mix');
    expect(slider().getAttribute('aria-valuetext')).toBe('A 50%, B 30%, C 20%');
    expect(slider().tabIndex).toBe(0);
    const labels = [...container.querySelectorAll('[data-part="label"]')].map(
      (el) => el.textContent,
    );
    expect(labels).toEqual(['20%', '50%', '30%']);
  });

  it('is uncontrolled without a value: it moves by itself and reports changes', () => {
    const onChange = vi.fn<(value: TriValue) => void>();
    const onChangeEnd = vi.fn<(value: TriValue) => void>();
    const { track, slider } = render(<TriSlider onChange={onChange} onChangeEnd={onChangeEnd} />);

    // The top corner of the triangle.
    pointer('pointerdown', track(), 0.5, 0);
    expect(shares(onChange.mock.lastCall?.[0])).toEqual([0, 0, 1]);
    // Drag to the bottom-left corner.
    pointer('pointermove', track(), 0, 1);
    expect(shares(onChange.mock.lastCall?.[0])).toEqual([1, 0, 0]);
    expect(onChangeEnd).not.toHaveBeenCalled();
    pointer('pointerup', track(), 0, 1);

    expect(shares(onChangeEnd.mock.lastCall?.[0])).toEqual([1, 0, 0]);
    expect(slider().getAttribute('aria-valuetext')).toBe('A 100%, B 0%, C 0%');
  });

  it('is controlled with a value: it shows the value and only reports changes', () => {
    const onChange = vi.fn<(value: TriValue) => void>();
    const { track, slider, rerender } = render(
      <TriSlider value={[0.2, 0.3, 0.5]} onChange={onChange} />,
    );

    pointer('pointerdown', track(), 0, 1);
    pointer('pointerup', track(), 0, 1);
    expect(shares(onChange.mock.lastCall?.[0])).toEqual([1, 0, 0]);
    // The parent did not take the change, so the slider still shows its value.
    expect(slider().getAttribute('aria-valuetext')).toBe('A 20%, B 30%, C 50%');

    rerender(<TriSlider value={[0.6, 0.2, 0.2]} onChange={onChange} />);
    expect(slider().getAttribute('aria-valuetext')).toBe('A 60%, B 20%, C 20%');
  });

  it('follows the state of a parent that owns the value', () => {
    function Parent() {
      const [value, setValue] = useState<TriValue>([0.2, 0.3, 0.5]);
      return (
        <>
          <TriSlider value={value} onChange={setValue} />
          <output>{value.map((share) => share.toFixed(2)).join(' ')}</output>
        </>
      );
    }
    const { track, container } = render(<Parent />);
    pointer('pointerdown', track(), 1, 1);
    expect(container.querySelector('output')?.textContent).toBe('0.00 1.00 0.00');
  });

  it('positions the knob from the value', () => {
    const { container } = render(<TriSlider value={[0, 0, 1]} />);
    const knob = container.querySelector<HTMLElement>('[data-part="knob"]')!;
    expect(knob.style.left).toBe('50%');
    expect(knob.style.top).toBe('0%');
  });

  it('snaps to the centre while dragging', () => {
    const onChange = vi.fn<(value: TriValue) => void>();
    const { track } = render(<TriSlider defaultValue={[1, 0, 0]} onChange={onChange} />);
    pointer('pointerdown', track(), 0.505, 2 / 3);
    expect(onChange.mock.lastCall?.[0]).toEqual([1 / 3, 1 / 3, 1 / 3]);
  });

  it('can be moved with the keyboard', () => {
    const onChange = vi.fn<(value: TriValue) => void>();
    const { slider } = render(
      <TriSlider defaultValue={[0.5, 0.5, 0]} onChange={onChange} step={0.1} />,
    );
    keyDown(slider(), 'ArrowRight');
    expect(shares(onChange.mock.lastCall?.[0])).toEqual([0.4, 0.6, 0]);
    keyDown(slider(), 'ArrowUp');
    expect(shares(onChange.mock.lastCall?.[0])).toEqual([0.35, 0.55, 0.1]);
    keyDown(slider(), 'Home');
    expect(shares(onChange.mock.lastCall?.[0])).toEqual([0.333, 0.333, 0.333]);
  });

  it('divides a and b on a line in two-way mode, keeping c', () => {
    const onChange = vi.fn<(value: TriValue) => void>();
    const { track, slider } = render(
      <TriSlider isThreeWay={false} defaultValue={[0.3, 0.3, 0.4]} onChange={onChange} />,
    );
    expect(slider().getAttribute('aria-valuetext')).toBe('A 30%, B 30%');
    pointer('pointerdown', track(), 0.25, 0.5);
    expect(shares(onChange.mock.lastCall?.[0])).toEqual([0.45, 0.15, 0.4]);
    keyDown(slider(), 'End');
    expect(shares(onChange.mock.lastCall?.[0])).toEqual([0, 0.6, 0.4]);
  });

  it('does nothing when disabled', () => {
    const onChange = vi.fn<(value: TriValue) => void>();
    const { track, slider } = render(<TriSlider disabled onChange={onChange} />);
    pointer('pointerdown', track(), 0, 1);
    keyDown(slider(), 'ArrowLeft');
    expect(onChange).not.toHaveBeenCalled();
    expect(slider().getAttribute('aria-disabled')).toBe('true');
    expect(slider().tabIndex).toBe(-1);
  });

  it('draws a custom knob from the slider state', () => {
    const { container, track } = render(
      <TriSlider
        knob={({ dragging }) => <span className="knob">{dragging ? 'drag' : 'idle'}</span>}
      />,
    );
    expect(container.querySelector('.knob')?.textContent).toBe('idle');
    pointer('pointerdown', track(), 0.5, 0.5);
    expect(container.querySelector('.knob')?.textContent).toBe('drag');
    pointer('pointerup', track(), 0.5, 0.5);
    expect(container.querySelector('.knob')?.textContent).toBe('idle');
  });

  it('uses custom labels and names', () => {
    const { container, slider } = render(
      <TriSlider
        defaultValue={[0.5, 0.25, 0.25]}
        names={['Rock', 'Paper', 'Scissors']}
        formatLabel={(share, corner) => (corner === 2 ? null : `${share}`)}
      />,
    );
    expect(slider().getAttribute('aria-valuetext')).toBe('Rock 50%, Paper 25%, Scissors 25%');
    const labels = [...container.querySelectorAll('[data-part="label"]')].map(
      (el) => el.textContent,
    );
    expect(labels).toEqual(['', '0.5', '0.25']);
  });
});
