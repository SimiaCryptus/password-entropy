# Honest Password Entropy

> **Launch the App:** [pw.cognotik.com](https://pw.cognotik.com/) · **Demos:** [Narrated Walkthroughs](https://tools.cognotik.com/tools/password-entropy/demo/series/) · **Source:** [GitHub](https://github.com/Simiacryptus/password-entropy)

## The Flaw in Traditional Password Meters

For decades, users have been told to build passwords using arbitrary complexity checklists: _at least eight characters, one uppercase letter, one number, and one symbol_. Traditional strength meters evaluate those passwords in one of two flawed ways:

1. **Naive Shannon Math:** Multiplying length by $\log_2(|\text{Pool}|)$ assumes every character was drawn uniformly at random. Under that formula, `P@ssw0rd123!` looks like 78 bits of pure randomness—virtually uncrackable.
2. **Ad-Hoc Penalties:** Heuristic meters subtract arbitrary point deductions for dictionary words or symbols without a unified mathematical basis.

Real attackers do not guess characters uniformly at random. They use models of human language, keyboard geometry, calendar years, and leaked personal information.

## Password Strength as Minimum Description Length

**Honest Password Entropy** frames password strength using **Minimum Description Length (MDL)** and **Kerckhoffs's Principle** (assume the adversary knows the structure of human habits):

> **"What is the shortest recipe (in bits) required to describe this password to a smart attacker?"**

If a password can be compressed into a short recipe—a dictionary word plus Title Case, two L33tspeak swaps, a digit sequence, and a trailing `!`—it has **low honest entropy**. If the shortest description is spelling it out character by character, it has **high honest entropy**.

### The Attacker's Toolkit

- **Dictionaries & Word Frequencies:** Common English words and leaked password roots priced by Zipf rank.
- **Keyboard Geometry:** Straight walks and column sweeps like `qwerty` or `1qaz2wsx3edc` on QWERTY, Dvorak, and Numpad grids.
- **Sequences & Repetitions:** Ascending/descending runs (`1234`, `abcd`), repeated characters (`aaaa`), and calendar years (`2024`).
- **Personal Context:** Names, usernames, birthdates, and minor edits from a leaked previous password (`Summer2024!` → `Summer2025!`).
- **Mutation Transducers:** Capitalization rules and L33tspeak substitutions (`a → @`, `o → 0`, `e → 3`) modeled as low-cost layers rather than random characters.

## Inside the Adversarial Lab

- **Entropy Ledger & Human Predictability Tax:** Compares Naive Pool Entropy (ghost bar) against Honest MDL Entropy (solid bar split into Model Cost $L(\pi)$ and Data Cost $L(S \mid \pi)$), showing exactly how many bits were lost to predictability.
- **Multi-Layer Segmentation Ribbon:** Slices your password into color-coded blocks showing stacked base generators, mutation transducers, and Markov transition arrows.
- **Attacker Knowledge Sandbox:** Enter mock personal metadata or toggle individual attacker capabilities on and off to see how many bits each model saves the adversary.
- **Competing Hypotheses Explorer:** Hover or pin runner-up interpretations to compare alternative parse trees directly on the ribbon.
- **Counterfactual Advisor:** Computes targeted single-edit changes that break the weakest segment in your parse tree for the largest jump in honest entropy.
- **Embeddable `<honest-password-input>` Component:** Try the live Shadow DOM component and inspect its real-time `entropy-change` event payload.

## Privacy & Offline Use

Honest Password Entropy runs **100% locally in your browser** as an installable Progressive Web App (PWA). Passwords and personal context never leave your device, no network requests are made during evaluation, and sensitive values are strictly redacted from logs and diagnostics.

## Who Will Find This Useful?

- **Everyday Users:** Build intuition for why a 4-word passphrase or password manager beats `P@ssw0rd123!`.
- **Educators & Students:** Demonstrate Shannon entropy, MDL compression, and Kerckhoffs's Principle visually.
- **Security Trainers:** Illustrate why incremental password rotations (`Summer2024!` → `Summer2025!`) collapse security.
- **Web Developers & Designers:** Embed `<honest-password-input>` in signup forms to give users honest, actionable feedback.
