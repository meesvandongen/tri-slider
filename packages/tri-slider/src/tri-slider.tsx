import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import {
  CENTER,
  DEFAULT_SNAP_POINTS,
  TRIANGLE_HEIGHT,
  isSameValue,
  linePositionFromValue,
  normalize,
  pointFromValue,
  snap,
  valueFromLinePosition,
  valueFromPoint,
  type Point,
  type TriValue,
} from './geometry.ts';
import { useControllableValue } from './use-controllable-value.ts';

/** What a custom knob may want to know to draw itself. */
export interface TriSliderKnobState {
  /** The current value. */
  value: TriValue;
  /** Whether the knob is being dragged. */
  dragging: boolean;
  /** Whether the slider has keyboard focus (`:focus-visible`), so the knob can show a focus ring. */
  focusVisible: boolean;
  /** Whether the slider is disabled. */
  disabled: boolean;
}

export interface TriSliderProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'children' | 'defaultValue' | 'onChange'
> {
  /** The value, for a controlled slider: three shares that add up to 1. Other numbers are normalized. */
  value?: TriValue;
  /** The starting value of an uncontrolled slider. Defaults to one third each. */
  defaultValue?: TriValue;
  /** Called with the new value on every change: while dragging, and on each key press. */
  onChange?: (value: TriValue) => void;
  /** Called with the final value when the user lets go of the knob, and after each key press. */
  onChangeEnd?: (value: TriValue) => void;
  /**
   * `true` (default): a triangle that sets all three shares.
   * `false`: a line that divides the share of `a` and `b` between them, while `c` keeps its share.
   */
  isThreeWay?: boolean;
  /** The width of the slider: a number of pixels or any CSS length. Defaults to 300. */
  size?: number | string;
  /** The CSS `background` of the triangle or line. */
  background?: string;
  /** The knob: an element, or a function that draws it from the slider's state. */
  knob?: ReactNode | ((state: TriSliderKnobState) => ReactNode);
  /**
   * The label at each corner, given its share. Defaults to a percentage.
   * Return `null` to leave a corner without a label.
   */
  formatLabel?: (share: number, corner: 0 | 1 | 2) => ReactNode;
  /** The name of each corner, which screen readers announce. Defaults to `['A', 'B', 'C']`. */
  names?: readonly [string, string, string];
  /** Values the knob snaps to while dragging. Defaults to the centre and the middle of each side. */
  snapPoints?: readonly TriValue[];
  /** How close (per share) the knob must get to a snap point to snap to it. Defaults to 0.02. */
  snapThreshold?: number;
  /** How far one arrow key press moves the knob, as a fraction of the slider's width. Shift moves 10 times as far. Defaults to 0.01. */
  step?: number;
  /** Disables the slider. */
  disabled?: boolean;
}

// Layout effects do not run on the server, and React 18 warns about them there.
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const percent = (share: number): string => `${Math.round(share * 100)}%`;

const defaultFormatLabel = (share: number): ReactNode => percent(share);

/** The height of the area that responds to the pointer in two-way mode, in pixels. */
const LINE_HIT_AREA = 24;
const LINE_THICKNESS = 6;

/** The default background: a colour glowing from each corner. */
export const DEFAULT_BACKGROUND: string = [
  'radial-gradient(circle at 50% 0%, #ff5f6d, transparent 80%)',
  'radial-gradient(circle at 0% 100%, #22c1c3, transparent 80%)',
  'radial-gradient(circle at 100% 100%, #7f5af0, transparent 80%)',
  '#1f2937',
].join(', ');

function DefaultKnob({ focusVisible, dragging }: TriSliderKnobState): ReactNode {
  return (
    <div
      style={{
        width: 22,
        height: 22,
        borderRadius: '50%',
        boxSizing: 'border-box',
        background: '#fff',
        border: '2px solid #111827',
        boxShadow: focusVisible
          ? '0 0 0 3px #fff, 0 0 0 6px #2563eb'
          : '0 1px 4px rgb(0 0 0 / 0.4)',
        transform: dragging ? 'scale(1.15)' : undefined,
        transition: 'transform 120ms ease, box-shadow 120ms ease',
      }}
    />
  );
}

/**
 * A slider that balances three shares that always add up to 100%. The closer
 * the knob is to a corner of the triangle, the larger that corner's share.
 */
export function TriSlider(props: TriSliderProps): ReactNode {
  const {
    value: valueProp,
    defaultValue = CENTER,
    onChange,
    onChangeEnd,
    isThreeWay = true,
    size = 300,
    background = DEFAULT_BACKGROUND,
    knob,
    formatLabel = defaultFormatLabel,
    names = ['A', 'B', 'C'],
    snapPoints = DEFAULT_SNAP_POINTS,
    snapThreshold = 0.02,
    step = 0.01,
    disabled = false,
    style,
    onKeyDown,
    onFocus,
    onBlur,
    ...rest
  } = props;
  const [rawValue, setValue] = useControllableValue(valueProp, defaultValue, onChange);
  const value = normalize(rawValue);
  const rootRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [focusVisible, setFocusVisible] = useState(false);

  // The value the next pointer or key event builds on. It runs ahead of
  // `value` while a drag outpaces React's renders.
  const latest = useRef(value);
  useIsomorphicLayoutEffect(() => {
    latest.current = value;
  });

  const update = (next: TriValue) => {
    if (isSameValue(latest.current, next)) return;
    latest.current = next;
    setValue(next);
  };

  const pointerValue = (event: PointerEvent<HTMLDivElement>): TriValue => {
    const rect = event.currentTarget.getBoundingClientRect();
    const point: Point = {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    };
    return isThreeWay
      ? snap(valueFromPoint(point), snapPoints, snapThreshold)
      : valueFromLinePosition(point.x, latest.current[2]);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    rootRef.current?.focus({ preventScroll: true });
    setFocusVisible(false);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic pointers (as in tests) cannot be captured; the drag still works.
    }
    setDragging(true);
    update(pointerValue(event));
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging) update(pointerValue(event));
  };

  const handlePointerEnd = () => {
    if (!dragging) return;
    setDragging(false);
    onChangeEnd?.(latest.current);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (disabled || event.defaultPrevented) return;
    const distance = event.shiftKey ? step * 10 : step;
    const current = latest.current;
    let next: TriValue | undefined;

    if (isThreeWay) {
      // Left and right trade `a` for `b`; up and down trade `c` for the other two.
      const { x, y } = pointFromValue(current);
      const targets: Partial<Record<string, Point>> = {
        ArrowLeft: { x: x - distance, y },
        ArrowRight: { x: x + distance, y },
        ArrowUp: { x, y: y - distance },
        ArrowDown: { x, y: y + distance },
      };
      const target = targets[event.key];
      if (target) next = valueFromPoint(target);
      else if (event.key === 'Home') next = CENTER;
    } else {
      const position = linePositionFromValue(current);
      const targets: Partial<Record<string, number>> = {
        ArrowLeft: position - distance,
        ArrowDown: position - distance,
        ArrowRight: position + distance,
        ArrowUp: position + distance,
        Home: 0,
        End: 1,
      };
      const target = targets[event.key];
      if (target !== undefined) next = valueFromLinePosition(target, current[2]);
    }

    if (!next) return;
    event.preventDefault();
    // Key presses do not snap: small steps near a snap point would never get away from it.
    update(next);
    onChangeEnd?.(next);
  };

  const point = isThreeWay ? pointFromValue(value) : { x: linePositionFromValue(value), y: 0.5 };
  const knobState: TriSliderKnobState = { value, dragging, focusVisible, disabled };
  const shownCorners = isThreeWay ? [0, 1, 2] : [0, 1];
  const valueText = shownCorners.map((i) => `${names[i]} ${percent(value[i] ?? 0)}`).join(', ');

  const rootStyle: CSSProperties = {
    width: size,
    maxWidth: '100%',
    userSelect: 'none',
    WebkitUserSelect: 'none',
    fontVariantNumeric: 'tabular-nums',
    outline: 'none',
    opacity: disabled ? 0.6 : undefined,
    ...style,
  };

  return (
    <div
      aria-roledescription={isThreeWay ? 'triangle slider' : undefined}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round((isThreeWay ? value[0] : point.x) * 100)}
      aria-valuetext={valueText}
      aria-orientation={isThreeWay ? undefined : 'horizontal'}
      aria-disabled={disabled || undefined}
      {...rest}
      ref={rootRef}
      // A slider in two dimensions, which `<input type="range">` cannot be.
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="slider"
      tabIndex={disabled ? -1 : 0}
      data-dragging={dragging || undefined}
      data-disabled={disabled || undefined}
      data-mode={isThreeWay ? 'three-way' : 'two-way'}
      style={rootStyle}
      onKeyDown={handleKeyDown}
      onFocus={(event) => {
        onFocus?.(event);
        if (event.target === event.currentTarget) {
          setFocusVisible(event.currentTarget.matches(':focus-visible'));
        }
      }}
      onBlur={(event) => {
        onBlur?.(event);
        setFocusVisible(false);
      }}
    >
      {isThreeWay && (
        <div data-part="label" data-corner="c" style={{ textAlign: 'center', marginBottom: 8 }}>
          {formatLabel(value[2], 2)}
        </div>
      )}
      <div
        data-part="track"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        style={{
          position: 'relative',
          ...(isThreeWay ? { aspectRatio: `1 / ${TRIANGLE_HEIGHT}` } : { height: LINE_HIT_AREA }),
          touchAction: 'none',
          cursor: disabled ? 'not-allowed' : dragging ? 'grabbing' : 'pointer',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        <div
          data-part="background"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: isThreeWay ? 0 : (LINE_HIT_AREA - LINE_THICKNESS) / 2,
            height: isThreeWay ? '100%' : LINE_THICKNESS,
            background,
            clipPath: isThreeWay
              ? 'polygon(50% 0%, 50% 0%, 100% 100%, 0% 100%)'
              : 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
            borderRadius: isThreeWay ? undefined : LINE_THICKNESS / 2,
            transition: 'clip-path 200ms ease, height 200ms ease, top 200ms ease',
          }}
        />
        <div
          data-part="knob"
          style={{
            position: 'absolute',
            left: `${point.x * 100}%`,
            top: `${point.y * 100}%`,
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
            transition: dragging ? undefined : 'left 150ms ease, top 150ms ease',
          }}
        >
          {typeof knob === 'function' ? knob(knobState) : (knob ?? <DefaultKnob {...knobState} />)}
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 8 }}>
        <span data-part="label" data-corner="a">
          {formatLabel(value[0], 0)}
        </span>
        <span data-part="label" data-corner="b">
          {formatLabel(value[1], 1)}
        </span>
      </div>
    </div>
  );
}
