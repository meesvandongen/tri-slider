import { useState, type ReactNode } from 'react';
import { TriSlider, type TriValue } from 'tri-slider';

const REPO = 'https://github.com/meesvandongen/tri-slider';
const NPM = 'https://www.npmjs.com/package/tri-slider';

const PRESETS: { label: string; value: TriValue }[] = [
  { label: '50 / 30 / 20', value: [0.5, 0.3, 0.2] },
  { label: 'Even split', value: [1 / 3, 1 / 3, 1 / 3] },
  { label: 'Save it all', value: [0, 0, 1] },
  { label: 'Treat yourself', value: [0.2, 0.8, 0] },
];

const percent = (share: number) => `${Math.round(share * 100)}%`;

function Example({ title, children, code }: { title: string; children: ReactNode; code: string }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <div className="example">{children}</div>
      <pre>
        <code>{code.trim()}</code>
      </pre>
    </section>
  );
}

function Playground() {
  const [value, setValue] = useState<TriValue>([0.5, 0.3, 0.2]);
  const [isThreeWay, setIsThreeWay] = useState(true);
  const [committed, setCommitted] = useState<TriValue>(value);
  const names = ['Needs', 'Wants', 'Savings'] as const;

  return (
    <section className="card playground">
      <h2>Split your budget</h2>
      <p className="muted">
        A controlled slider: the page owns the value, so the buttons below move the knob too.
      </p>
      <div className="playground-body">
        <TriSlider
          aria-label="Budget split"
          names={names}
          value={value}
          onChange={setValue}
          onChangeEnd={setCommitted}
          isThreeWay={isThreeWay}
          formatLabel={(share, corner) => (
            <>
              <strong>{names[corner]}</strong> {percent(share)}
            </>
          )}
          size={320}
        />
        <div className="controls">
          <div className="buttons">
            {PRESETS.map((preset) => (
              <button key={preset.label} type="button" onClick={() => setValue(preset.value)}>
                {preset.label}
              </button>
            ))}
          </div>
          <label className="toggle">
            <input
              type="checkbox"
              checked={isThreeWay}
              onChange={(event) => setIsThreeWay(event.target.checked)}
            />
            Three-way (off: a line that splits needs and wants, savings stay put)
          </label>
          <dl>
            <dt>
              <code>onChange</code>
            </dt>
            <dd>
              <code>[{value.map((share) => share.toFixed(3)).join(', ')}]</code>
            </dd>
            <dt>
              <code>onChangeEnd</code>
            </dt>
            <dd>
              <code>[{committed.map((share) => share.toFixed(3)).join(', ')}]</code>
            </dd>
          </dl>
          <p className="muted small">
            Try the keyboard too: focus the slider and use the arrow keys (Shift for bigger steps)
            or Home to go back to the centre.
          </p>
        </div>
      </div>
    </section>
  );
}

export function App() {
  return (
    <main>
      <header>
        <h1>tri-slider</h1>
        <p className="tagline">
          A three-way slider for React. Balance three values that always add up to 100%.
        </p>
        <pre className="install">
          <code>npm install tri-slider</code>
        </pre>
        <nav>
          <a href={REPO}>GitHub</a>
          <a href={NPM}>npm</a>
          <a href={`${REPO}#readme`}>Documentation</a>
        </nav>
      </header>

      <Playground />

      <div className="grid">
        <Example
          title="Uncontrolled"
          code={`
<TriSlider
  aria-label="Mix"
  defaultValue={[0.6, 0.2, 0.2]}
  onChangeEnd={(value) => save(value)}
/>`}
        >
          <TriSlider aria-label="Mix" defaultValue={[0.6, 0.2, 0.2]} size={240} />
        </Example>

        <Example
          title="Your own look"
          code={`
<TriSlider
  aria-label="Rock, paper, scissors"
  names={['Rock', 'Paper', 'Scissors']}
  background="linear-gradient(#fde68a, #f472b6)"
  knob={({ dragging }) => (
    <span style={{ fontSize: dragging ? 32 : 26 }}>✊</span>
  )}
  formatLabel={(share, corner) =>
    \`\${['🪨', '📄', '✂️'][corner]} \${Math.round(share * 100)}%\`
  }
/>`}
        >
          <TriSlider
            aria-label="Rock, paper, scissors"
            names={['Rock', 'Paper', 'Scissors']}
            background="linear-gradient(#fde68a, #f472b6)"
            knob={({ dragging }) => (
              <span style={{ fontSize: dragging ? 32 : 26, lineHeight: 1 }}>✊</span>
            )}
            formatLabel={(share, corner) =>
              `${['🪨', '📄', '✂️'][corner]} ${Math.round(share * 100)}%`
            }
            size={240}
          />
        </Example>
      </div>

      <footer>
        MIT licensed · <a href={REPO}>meesvandongen/tri-slider</a> · Also see{' '}
        <a href="https://reuleaux-slider.mvd.im">reuleaux-slider</a>
      </footer>
    </main>
  );
}
