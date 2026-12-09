import { createGlobalStyle } from "styled-components";

/**
 * Único estilo global permitido: tokens, reset y comportamiento base de elementos HTML.
 * Los componentes y las features son responsables de su presentación mediante styled-components.
 */
export const GlobalStyles = createGlobalStyle`
  :root {
    color-scheme: dark;
    font-family:
      Inter,
      ui-sans-serif,
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      sans-serif;
    background: #0d0a17;
    color: #f4f0ff;
    --bg: #0d0a17;
    --panel: #171126;
    --panel-2: #211a35;
    --panel-3: #2a2042;
    --border: #443762;
    --muted: #aaa0bd;
    --text: #f4f0ff;
    --input: #0e0a18;
    --input-text: #f4f0ff;
    --purple: #a673ff;
    --purple-2: #6c3fd6;
    --pink: #ff72c6;
    --cyan: #61e7ff;
    --green: #7effa2;
    --yellow: #ffd56a;
    --orange: #ffa45e;
    --red: #ff6f7d;
    --shadow: 0 16px 44px rgba(0, 0, 0, 0.28);
    --radius-card: 16px;
    --radius-control: 12px;
    --duration-fast: 160ms;
    --duration-normal: 220ms;
  }

  * {
    box-sizing: border-box;
  }

  html {
    background: var(--bg);
  }

  body {
    min-width: min(320px, 100%);
    min-height: 100vh;
    margin: 0;
    background:
      radial-gradient(circle at 15% 0%, rgba(166, 115, 255, 0.12), transparent 28rem),
      radial-gradient(circle at 90% 8%, rgba(97, 231, 255, 0.08), transparent 24rem),
      var(--bg);
  }

  button,
  input,
  select,
  textarea {
    font: inherit;
  }

  button {
    color: inherit;
  }

  button:focus-visible,
  summary:focus-visible,
  input:focus-visible,
  select:focus-visible,
  textarea:focus-visible {
    outline: 2px solid var(--cyan);
    outline-offset: 2px;
  }

  h1,
  h2,
  h3,
  p {
    margin-top: 0;
  }

  h1 {
    margin-bottom: 0;
    font-size: clamp(1.55rem, 4vw, 2.35rem);
  }

  h2 {
    margin-bottom: 0;
    font-size: 1.28rem;
  }

  h3 {
    margin-bottom: 0.55rem;
  }

  small {
    color: var(--muted);
  }

  nav {
    display: grid;
    gap: 6px;
  }

  input,
  select,
  textarea {
    width: 100%;
    padding: 10px 11px;
    border: 1px solid var(--border);
    border-radius: var(--radius-control);
    min-height: 44px;
    transition: border-color var(--duration-fast) ease, background var(--duration-fast) ease;
    &:hover:not(:disabled) { border-color: var(--cyan); }
    background: var(--input);
    color: var(--input-text);
  }

  input[type="checkbox"], input[type="radio"] { min-height: auto; accent-color: var(--purple); }
  .reduce-motion, .reduce-motion *, .reduce-motion *::before, .reduce-motion *::after {animation-duration:0.01ms !important;transition-duration:0.01ms !important;scroll-behavior:auto !important;}
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
  }

  input::placeholder,
  textarea::placeholder {
    color: var(--muted);
    opacity: 1;
  }

  textarea {
    resize: vertical;
  }
  input:not([type="checkbox"]):not([type="radio"]), select, textarea { min-width: 0; }
  @media (pointer:coarse) { input:not([type="checkbox"]):not([type="radio"]),select,textarea { font-size:16px; } }
  svg[aria-hidden="true"] { flex-shrink:0; vertical-align:middle; }
`;
