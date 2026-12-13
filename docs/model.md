# Model & Algorithm Specification

This document specifies the mathematical model and dynamic-programming algorithms underlying **Honest Password Entropy**, independent of UI layout or implementation details.

## 1. Problem Formulation: Minimum Description Length (MDL)

Given a candidate password string $S \in \Sigma^n$ of length $n$ and a library of probabilistic adversary generators $\mathcal{M}$, we define the **Honest Entropy** $H^*(S)$ as the shortest two-part code length (in bits) required to specify a derivation $\pi = \big((m_1, s_1), \dots, (m_k, s_k)\big)$ whose concatenation emits $S = s_1 s_2 \cdots s_k$:

$$H^*(S) = \min_{\pi \in \Pi(S)} \Big( L(\pi) + L(S \mid \pi) \Big)$$

where:

- **Model Cost $L(\pi)$** is the sum of Markov state-transition code lengths:
  $$L(\pi) = \sum_{i=1}^{k} -\log_2 P(m_i \mid m_{i-1}), \quad m_0 = \text{START}$$
- **Data Cost $L(S \mid \pi)$** is the sum of parameter/emission code lengths for each segment $s_i$ under generator $m_i$ (including any stacked mutation transducers):
  $$L(S \mid \pi) = \sum_{i=1}^{k} L(s_i \mid m_i)$$

For comparison, the **Naive Pool Entropy** is $H_{\text{naive}}(S) = n \cdot \log_2 |\Sigma_{\text{active}}(S)|$, and the **Human Predictability Tax** is $\Delta_{\text{tax}}(S) = \max\big(0, H_{\text{naive}}(S) - H^*(S)\big)$.

## 2. Universal Coding Primitives

- **Shannon Information Cost:** $I(p) = -\log_2(\operatorname{clamp}(p, \varepsilon, 1))$ with $\varepsilon = 10^{-12}$.
- **Elias Gamma Code (positive integers $n \ge 1$):** $L_\gamma(n) = 2\lfloor \log_2 n \rfloor + 1$.
- **Elias Delta Code:** $L_\delta(n) = \lfloor \log_2 n \rfloor + 2\lfloor \log_2(\lfloor \log_2 n \rfloor + 1) \rfloor + 1$.
- **Binomial Subset Cost:** $\log_2 \binom{n}{k}$ for encoding which $k$ positions in a length-$n$ token are mutated.

## 3. Generator Library $\mathcal{M}$

| Category                   | Module ID(s)                          | Domain & Bit-Cost Formula                                                                                                                                                                                          |
| :------------------------- | :------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dictionary**             | `m_dict-f`, `m_dict+T`, `m_dict+edit` | Zipf-ranked lexicon ($N = 32{,}768$, $\alpha = 0.92$, $r_0 = 3$): $L(r) = -\log_2 \frac{(r + r_0)^{-\alpha}}{H_N}$ plus optional transducer layers.                                                                |
| **Personal Context (PII)** | `m_pii`, `m_pii+T`, `m_pii+edit`      | User-supplied metadata (previous password, name, username, birthdate, pet) priced at low priors ($2.0\text{–}3.4$ bits) plus optional case/l33t/edit transducers.                                                  |
| **Keyboard Walk**          | `m_walk`                              | Contiguous 2D walks and adjacent-column sweeps on QWERTY ($V=47$), Dvorak ($V=47$), and Numpad ($V=15$): $\log_2 V + (1 + 0.85 \cdot \text{turns}) \log_2 8 + L_\gamma(\ell - 2) + 1.5 \cdot \text{shiftToggles}$. |
| **Sequences & Years**      | `m_seq`                               | Calendar years (1950–2035, $4.8\text{–}6.4$ bits) and arithmetic runs ($\Delta \in \{-2, -1, 1, 2\}$): $L_{\text{start}} + L_{\text{step}} + L_\gamma(\ell - 2) + L_{\text{case}}$.                                |
| **Repetitions**            | `m_rep`                               | Single-character (`aaaa`) or multi-character block (`121212`) repeats: $L_{\text{unit}} + L_\gamma(\text{count})$.                                                                                                 |
| **Charset Fallbacks**      | `m_unif`, `m_freq`                    | Uniform span pool ($\ell \log_2 N_{\text{span}}$) and corpus unigram/bigram frequency pricing (including trailing `!` / `@` priors).                                                                               |

### Mutation Transducers

- **Case (`T_case`):** All-lowercase ($0$b), Title Case ($1.5$b), ALL CAPS ($1.8$b), End-Cap ($2.5$b), or general mixed-case mask ($\log_2 \binom{n}{k} + L_\gamma(k)$).
- **L33tspeak (`T_sub`):** Base invocation ($1.2$b) plus $\sum_j -\log_2 P(s'_j \mid s_j)$ over inverse-substitution expansions (bounded branching).
- **Edit Distance (`T_edit`):** Damerau-Levenshtein distance $d \in \{1, 2\}$ with cost $L_\gamma(d) + d \cdot (\log_2 |s| + L_{\text{char}})$, where $L_{\text{char}} = 1.5$b for incremental single-digit bumps (e.g., `2024` → `2025`) and $4.7$b otherwise.

## 4. $K$-Best Lattice Solver & Data Flow

```mermaid
flowchart LR
  S["Candidate String S (capped at 128 chars)"] --> L["Span Lattice Builder O(n^2)"]
  L --> G["Active Generators (PII, Dict, Walk, Seq/Rep, Charset)"]
  G --> D["Deduplicate Best Edge per (Category, Module)"]
  D --> V["Beam Viterbi DP (W = 14) + Markov Transitions"]
  V --> K["Top-K Distinct Structural Hypotheses + Naive Reference"]
  K --> C["Counterfactual Perturbation Gradient Engine"]
```

- **Time Complexity:** Span lattice construction is $O(n^2 \cdot C_{\text{gen}})$; beam Viterbi DP is $O(n^2 \cdot W \cdot \log W)$ with beam width $W = 14$.
- **DoS Bound:** Inputs longer than $n_{\max} = 128$ characters are truncated to the first 128 characters before lattice construction, ensuring sub-second interactive evaluation.
- **Determinism:** Evaluation is strictly pure and deterministic for any fixed $(S, \text{attackerConfig}, \text{piiContext})$.

## 5. Counterfactual Gradient Engine

Given the optimal derivation $\pi^_$, the advisor inspects each compressible segment (`walk`, `seq`, `rep`, `pii`, `dict`, trailing `!`/`@`) and evaluates targeted single-edit perturbations $S \to S'$. Only candidates with strictly positive gain $\Delta H^_ = H^_(S') - H^_(S) > 1.5$ bits are returned, ranked descending by $\Delta H^*$ (top 3).

## 6. Trade-Offs & Non-Goals

- **Approximate $K$-Best Beam:** Pruning to $W = 14$ states per index trades theoretical worst-case exactness on pathological strings for guaranteed interactive latency.
- **Closed Static Lexicon:** The bundled 3,500-word Zipf list is normalized against an effective vocabulary of $32{,}768$ words; it does not query remote breach databases (e.g., HIBP) in order to preserve 100% offline privacy.
