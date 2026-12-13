import { beforeEach, describe, expect, it } from 'vitest';
import {
  defineHonestPasswordInput,
  HonestPasswordInput,
  mount,
  type EntropyChangeDetail,
} from '../src/embed/index.ts';

describe('<honest-password-input> Web Component & mount() API', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    defineHonestPasswordInput();
  });

  it('is idempotent when calling defineHonestPasswordInput repeatedly', () => {
    expect(() => {
      defineHonestPasswordInput();
      defineHonestPasswordInput();
    }).not.toThrow();
  });

  it('renders Shadow DOM, evaluates passwords, and dispatches entropy-change', () => {
    const el = new HonestPasswordInput();
    const events: EntropyChangeDetail[] = [];
    el.addEventListener('entropy-change', (e) => {
      events.push((e as CustomEvent<EntropyChangeDetail>).detail);
    });

    el.setAttribute('label', 'Account Password');
    el.setAttribute('value', 'P@ssw0rd123!');
    el.setAttribute('min-bits', '50');
    document.body.appendChild(el);

    expect(el.shadowRoot?.querySelector('#pwdInput')).not.toBeNull();
    expect(events.length).toBeGreaterThanOrEqual(1);
    const last = events[events.length - 1]!;
    expect(last.honestBits).toBeLessThan(30);
    expect(last.isStrong).toBe(false);

    el.value = 'xK9#mP2$vLq7!zR4';
    const updated = el.getState();
    expect(updated).not.toBeNull();
    expect(updated!.honestBits).toBeGreaterThan(50);
    expect(updated!.isStrong).toBe(true);
  });

  it('supports isolated multi-instance imperative mount() and clean destroy()', () => {
    const c1 = document.createElement('div');
    const c2 = document.createElement('div');
    document.body.append(c1, c2);

    const events1: number[] = [];
    const events2: number[] = [];

    const m1 = mount(c1, {
      value: 'Summer2025!',
      context: { previousPassword: 'Summer2024!' },
      theme: 'light',
      onChange: (d) => events1.push(d.honestBits),
    });

    const m2 = mount(c2, {
      value: 'Summer2025!',
      context: {},
      theme: 'dark',
      onChange: (d) => events2.push(d.honestBits),
    });

    expect(m1.getState()!.honestBits).toBeLessThan(m2.getState()!.honestBits);
    expect(m1.evaluate('qwertyuiop').honestBits).toBeLessThan(25);

    m1.update({ theme: 'dark', minBits: 64 });
    expect(m1.element.getAttribute('theme')).toBe('dark');

    m1.destroy();
    m2.destroy();
    expect(c1.children.length).toBe(0);
    expect(c2.children.length).toBe(0);
  });
});
