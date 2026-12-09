import styled from "styled-components";

export const BacklogScope = styled.div`
  display: contents;

  .app-shell {
    display: grid;
    grid-template-columns: 236px minmax(0, 1fr);
    min-height: 100vh;
    background: var(--container);
  }
  @media (min-width: 761px) {
    .app-shell:has(.sidebar[data-collapsed="true"]) {
      grid-template-columns: 76px minmax(0, 1fr);
    }
    .sidebar[data-collapsed="true"] {
      padding-inline: 10px;
    }
    .sidebar[data-collapsed="true"] .brand > div,
    .sidebar[data-collapsed="true"] .nav-button > span,
    .sidebar[data-collapsed="true"] .sidebar-note,
    .sidebar[data-collapsed="true"] .sidebar-toggle-label {
      display: none;
    }
    .sidebar[data-collapsed="true"] .brand {
      justify-content: center;
      padding-inline: 0;
    }
    .sidebar[data-collapsed="true"] .nav-button {
      justify-content: center;
    }
  }
  @media (min-width: 761px) and (max-width: 1024px) {
    .app-shell {
      grid-template-columns: 76px minmax(0, 1fr);
    }
    .sidebar {
      padding-inline: 10px !important;
    }
    .sidebar .brand > div,
    .sidebar .nav-button > span,
    .sidebar .sidebar-note,
    .sidebar > button {
      display: none;
    }
    .sidebar .brand,
    .sidebar .nav-button {
      justify-content: center;
      padding-inline: 0;
    }
  }
  .quick-action-grid,
  .more-navigation {
    display: grid;
    gap: 8px;
  }
  .sidebar > button {
    margin-bottom: 12px;
  }
  .sidebar {
    position: sticky;
    top: 0;
    height: 100vh;
    padding: 22px 16px;
    border-right: 1px solid var(--border);
    background: color-mix(in srgb, var(--sidebar) 94%, transparent);
    backdrop-filter: blur(18px);
    display: flex;
    flex-direction: column;
    z-index: 10;
  }
  .mobile-navigation-root {
    display: contents;
  }
  .mobile-app-header,
  .mobile-bottom-nav {
    display: none;
  }
  .skip-link {
    position: fixed;
    top: 8px;
    left: 8px;
    z-index: 100;
    padding: 10px 14px;
    color: var(--text);
    background: var(--panel-3);
    border: 2px solid var(--cyan);
    clip-path: inset(100%);
    transform: translateY(-160%);
  }
  .skip-link:focus {
    clip-path: none;
    transform: translateY(0);
  }
  .brand {
    display: flex;
    gap: 12px;
    align-items: center;
    padding: 8px 8px 24px;
  }
  .brand-icon {
    border-radius: 12px;
    width: 42px;
    height: 42px;
    display: grid;
    place-items: center;
    background: var(--panel-3);
    border: 2px solid var(--purple);
    box-shadow: none;
    font-size: 1.35rem;
    image-rendering: pixelated;
  }
  .brand strong {
    display: block;
  }
  .brand small {
    display: block;
  }
  .brand strong {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .brand small {
    margin-top: 2px;
  }
  .nav-button {
    display: flex;
    align-items: center;
    gap: 12px;
    border: 1px solid transparent;
    background: transparent;
    padding: 11px 12px;
    border-radius: 8px;
    cursor: pointer;
    text-align: left;
    color: var(--muted);
  }
  .nav-button svg {
    flex-shrink: 0;
  }
  .bottom-icon svg {
    display: block;
  }
  .nav-button:hover {
    background: var(--panel);
    color: var(--text);
  }
  .nav-button.active {
    border-color: var(--purple-2);
    background: color-mix(in srgb, var(--purple) 15%, var(--panel));
    transition:
      background 180ms ease,
      color 180ms ease;
    color: var(--text);
    box-shadow: inset 3px 0 0 var(--purple);
  }
  .sidebar-note {
    margin-top: auto;
    display: flex;
    gap: 8px;
    align-items: center;
    color: var(--muted);
    font-size: 0.78rem;
    padding: 12px 8px;
  }
  .online-dot {
    width: 8px;
    height: 8px;
    background: var(--green);
    box-shadow: 0 0 12px var(--green);
  }
  .global-search {
    margin-bottom: 16px;
  }
  .global-search label {
    display: grid;
    gap: 6px;
    color: var(--muted);
  }
  .global-search article {
    display: grid;
    gap: 6px;
    margin-top: 6px;
  }
  .main-content {
    min-width: 0;
    padding: 0 28px 56px;
  }
  .topbar {
    min-height: 82px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    border-bottom: 1px solid var(--border);
    margin-bottom: 20px;
  }
  .topbar-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    align-items: center;
  }
  .topbar-actions button {
    font-size: 0.86rem;
  }
  .topbar[data-view="queue"] .topbar-actions button:nth-child(2) {
    flex: 0 1 auto;
  }
  .topbar[data-view="dashboard"],
  .topbar[data-view="queue"] {
    gap: 8px;
    margin-bottom: 12px;
  }
  .toast {
    position: fixed;
    right: 18px;
    bottom: 18px;
    z-index: 70;
    max-width: min(420px, calc(100vw - 36px));
    background: var(--panel-2);
    border: 1px solid var(--cyan);
    box-shadow: var(--shadow);
    border-radius: var(--radius-card);
    padding: 13px 16px;
  }
  .storage-alert {
    padding: 14px;
    border: 1px solid var(--red);
    border-radius: 12px;
    background: var(--panel);
  }
  @media (max-width: 760px) {
    .mobile-bottom-nav {
      position: fixed;
      inset: auto 0 0;
      z-index: 31;
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 2px;
      padding: 6px max(4px, env(safe-area-inset-right)) calc(6px + env(safe-area-inset-bottom))
        max(4px, env(safe-area-inset-left));
      background: var(--sidebar);
      border-top: 1px solid var(--border);
    }
    .mobile-bottom-nav button {
      display: grid;
      justify-items: center;
      align-content: start;
      gap: 3px;
      min-height: 52px;
      min-width: 0;
      border: 0;
      background: transparent;
      font-size: 0.7rem;
      color: var(--muted);
      overflow-wrap: normal;
      word-break: normal;
      cursor: pointer;
    }
    .bottom-icon {
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 1rem;
      transition:
        background var(--duration-fast) ease,
        transform var(--duration-fast) ease;
    }
    .mobile-bottom-nav button {
      transition: color var(--duration-fast) ease;
    }
    .mobile-bottom-nav button:active .bottom-icon {
      transform: scale(0.92);
    }
    .mobile-bottom-nav button[aria-current="page"] {
      color: var(--text);
      font-weight: 700;
    }
    .mobile-bottom-nav button[aria-current="page"] .bottom-icon {
      background: color-mix(in srgb, var(--purple) 25%, var(--panel));
    }
    .topbar-actions {
      gap: 6px;
    }
    .topbar-actions button {
      min-width: 44px;
    }
    .topbar {
      flex-wrap: wrap;
      gap: 8px;
      padding-block: 10px;
    }
    .app-shell {
      display: block;
    }
    .sidebar {
      display: none;
    }
    .mobile-app-header {
      display: block;
      position: sticky;
      top: 0;
      width: 100%;
      z-index: 30;
      background: color-mix(in srgb, var(--sidebar) 97%, transparent);
      border-bottom: 1px solid var(--border);
      backdrop-filter: blur(18px);
    }
    .mobile-header-bar {
      min-height: 64px;
      padding: calc(8px + env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) 8px
        max(12px, env(safe-area-inset-left));
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .mobile-brand {
      min-width: 0;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .mobile-brand .brand-icon {
      width: 42px;
      height: 42px;
      flex: 0 0 auto;
    }
    .mobile-brand strong {
      display: block;
    }
    .mobile-brand small {
      display: block;
    }
    .mobile-brand strong {
      overflow: hidden;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .mobile-brand small {
      margin-top: 2px;
    }
    .mobile-menu-button {
      width: 44px;
      height: 44px;
      flex: 0 0 auto;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--panel-2);
      color: var(--text);
      cursor: pointer;
      font-size: 1.55rem;
      line-height: 1;
    }
    .mobile-menu-button[aria-expanded="true"] {
      border-color: var(--cyan);
    }
    .mobile-navigation {
      position: fixed;
      top: 64px;
      right: 0;
      left: 0;
      z-index: 2;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 7px;
      max-height: calc(100dvh - 64px);
      padding: 10px 12px 12px;
      overflow-y: auto;
      border-top: 1px solid var(--border);
      border-bottom: 1px solid var(--border);
      background: color-mix(in srgb, var(--sidebar) 98%, transparent);
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.42);
    }
    .mobile-navigation-overlay {
      position: fixed;
      inset: 64px 0 0;
      z-index: 1;
      width: 100%;
      height: auto;
      padding: 0;
      border: 0;
      background: rgba(4, 2, 8, 0.68);
    }
    .mobile-navigation .nav-button {
      min-width: 0;
      width: 100%;
      padding: 10px;
    }
    .main-content {
      padding: 0 max(14px, env(safe-area-inset-right)) calc(92px + env(safe-area-inset-bottom))
        max(14px, env(safe-area-inset-left));
    }
    .toast {
      bottom: calc(84px + env(safe-area-inset-bottom));
    }
    .topbar {
      min-height: 0;
      margin-bottom: 12px;
    }
    .topbar h1 {
      font-size: 1.35rem;
    }
    .topbar > div:first-child p {
      margin-bottom: 3px;
    }
  }
  @media (max-width: 430px) {
    .topbar-actions {
      width: 100%;
    }
    .topbar-actions button {
      padding-inline: 8px;
      min-width: 44px;
    }
    .topbar-actions button:nth-child(2) {
      flex: 1;
    }
  }

  @media (max-width: 760px) {
    .topbar[data-view="dashboard"] .topbar-actions {
      display: grid;
      width: 100%;
      grid-template-columns: 44px minmax(0, 0.85fr) minmax(0, 0.8fr) minmax(0, 1.35fr);
      align-items: stretch;
      gap: 6px;
    }
    .topbar[data-view="dashboard"] .topbar-actions > button {
      min-width: 0;
      min-height: 44px;
      padding-inline: 5px;
      gap: 4px;
      font-size: 0.8rem;
      line-height: 1.2;
    }
    .topbar[data-view="dashboard"] .topbar-actions > button svg {
      flex-shrink: 0;
    }
    .topbar[data-view="dashboard"] .topbar-actions > button:nth-child(2) svg {
      display: none;
    }
  }
  @media (max-width: 383px) {
    .topbar[data-view="dashboard"] .topbar-actions {
      grid-template-columns: 44px minmax(0, 1fr) minmax(0, 1fr);
    }
    .topbar[data-view="dashboard"] .home-customize {
      grid-column: 1 / -1;
    }
  }

  .toast {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    touch-action: pan-y;
    transition:
      transform 160ms ease,
      opacity 160ms ease;
  }
  .toast > span:first-child {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .toast-actions {
    flex-shrink: 0;
    white-space: nowrap;
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .toast button {
    white-space: nowrap;
    overflow-wrap: normal;
    word-break: normal;
    border: 0;
    background: transparent;
    color: var(--cyan);
    font-weight: 800;
    cursor: pointer;
  }
`;
