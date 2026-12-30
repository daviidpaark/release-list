// @ts-check
// NAME: Release List
// AUTHOR: daviidpaark
// DESCRIPTION: Power-user Spotify release tracker inspired by jakubito/spotify-release-list. Day-by-day feed, multi-type toggles, persistent IndexedDB caching, and optimized lazy pagination.

const { React } = Spicetify;
const { useState, useEffect, useCallback, useMemo, useRef } = React;

// ---------------------------------------------------------------------------
// Shared design: identical in Random Library and Release List. Both apps can be loaded at once and use the same class
// names, so a change to anything in this section goes into both files.
// ---------------------------------------------------------------------------
const h = React.createElement;

const SHARED_STYLE = `
  @keyframes rl-spin { to { transform: rotate(360deg); } }
  @keyframes rl-pulse { 50% { opacity: 0.5; } }

  .rl-page, .rl-window-backdrop, .rl-menu {
    --rl-text: var(--spice-text, #ffffff);
    --rl-sub: var(--spice-subtext, #b3b3b3);
    --rl-accent: var(--spice-button, #1ed760);
    --rl-on-accent: var(--spice-main, #121212);
    --rl-tint: rgba(var(--spice-rgb-text, 255, 255, 255), 0.08);
    --rl-tint-strong: rgba(var(--spice-rgb-text, 255, 255, 255), 0.16);
    --rl-line: rgba(var(--spice-rgb-text, 255, 255, 255), 0.14);
    color: var(--rl-text);
    font-family: var(--encore-body-font-stack, sans-serif);
  }
  .rl-page { padding: 32px 32px 64px; box-sizing: border-box; min-height: 100vh; font-size: 13px; }
  .rl-page *, .rl-window-backdrop *, .rl-menu * { box-sizing: border-box; }
  .rl-page button, .rl-window button, .rl-menu button { font-family: inherit; }
  .rl-page :focus-visible, .rl-window :focus-visible, .rl-menu :focus-visible { outline: 2px solid var(--rl-text); outline-offset: 2px; }

  .rl-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; min-width: 0; }
  .rl-row.between { justify-content: space-between; }
  .rl-header { margin-bottom: 16px; gap: 16px; }
  .rl-filters { margin-bottom: 24px; }
  .rl-title { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px; color: var(--rl-text); }
  .rl-sub { color: var(--rl-sub); font-size: 13px; }

  .rl-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 16px; border-radius: 500px; border: 1px solid var(--rl-line); background: var(--rl-tint);
    color: var(--rl-text); font-size: 13px; font-weight: 700; white-space: nowrap; cursor: pointer; }
  .rl-btn:hover:not(:disabled) { background: var(--rl-tint-strong); }
  .rl-btn.primary { background: var(--rl-accent); border-color: transparent; color: var(--rl-on-accent); }
  .rl-btn.primary:hover:not(:disabled) { background: var(--rl-accent); filter: brightness(1.1); }
  .rl-btn.danger { border-color: rgba(239, 68, 68, 0.5); color: #f87171; }
  .rl-btn.small { min-height: 30px; padding: 0 12px; font-size: 12px; }
  .rl-btn:disabled { opacity: 0.5; cursor: default; }
  .rl-icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; padding: 0; border: none; border-radius: 50%; background: transparent; color: var(--rl-sub); cursor: pointer; }
  .rl-icon-btn:hover:not(:disabled) { background: var(--rl-tint); color: var(--rl-text); }
  .rl-icon-btn:disabled { opacity: 0.4; cursor: default; }
  .rl-icon-btn.busy { opacity: 1; color: var(--rl-accent); }
  .rl-icon-btn.busy svg { animation: rl-spin 0.8s linear infinite; }

  .rl-seg { display: inline-flex; align-items: center; padding: 3px; gap: 2px; border-radius: 500px; background: var(--rl-tint); border: 1px solid var(--rl-line); }
  .rl-seg button { min-height: 28px; padding: 0 13px; border: none; border-radius: 500px; background: transparent; color: var(--rl-sub); font-size: 13px; font-weight: 700; white-space: nowrap; cursor: pointer; }
  .rl-seg button:hover:not(:disabled) { color: var(--rl-text); }
  .rl-seg button[aria-pressed="true"] { background: var(--rl-text); color: var(--spice-main, #121212); }
  .rl-seg button:disabled { opacity: 0.35; cursor: default; }
  .rl-seg .label { padding: 0 2px; color: var(--rl-sub); font-size: 12px; font-weight: 600; white-space: nowrap; }
  .rl-seg .icon { display: inline-flex; align-items: center; padding: 0 6px; }
  .rl-count { margin-left: 5px; font-size: 11px; opacity: 0.65; }
  .rl-chip { display: inline-flex; align-items: center; gap: 6px; min-height: 34px; padding: 0 14px; border-radius: 500px; border: 1px solid var(--rl-line); background: transparent;
    color: var(--rl-text); font-size: 12px; font-weight: 700; white-space: nowrap; cursor: pointer; }
  .rl-chip:hover { background: var(--rl-tint); }
  .rl-chip[aria-pressed="true"] { background: var(--rl-text); border-color: transparent; color: var(--spice-main, #121212); }

  .rl-search { position: relative; display: flex; align-items: center; flex: 1 1 220px; min-width: 160px; max-width: 420px; color: var(--rl-sub); }
  .rl-search svg { position: absolute; left: 12px; pointer-events: none; }
  .rl-search input { width: 100%; height: 36px; padding: 0 34px; border-radius: 500px; border: 1px solid var(--rl-line); background: var(--rl-tint); color: var(--rl-text); font: inherit; font-size: 13px; text-overflow: ellipsis; }
  .rl-search input::placeholder { color: var(--rl-sub); }
  .rl-search button { position: absolute; right: 4px; width: 28px; height: 28px; padding: 0; border: none; border-radius: 50%; background: transparent; color: var(--rl-sub); font-size: 13px; cursor: pointer; }
  .rl-search button:hover { color: var(--rl-text); }
  .rl-select, .rl-input { height: 36px; border: 1px solid var(--rl-line); background: var(--spice-card, #282828); color: var(--rl-text); font: inherit; font-size: 13px; color-scheme: dark; }
  .rl-select { padding: 0 10px; border-radius: 500px; cursor: pointer; }
  .rl-input { width: 100%; padding: 0 12px; border-radius: 6px; }
  .rl-select.wide { width: 100%; border-radius: 6px; }
  .rl-hidden-list { display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 0; list-style: none; }
  .rl-hidden-list li { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 6px 0; border-bottom: 1px solid var(--rl-line); }
  .rl-hidden-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
  .rl-hidden-name small { color: var(--rl-sub); font-weight: 400; }
  .rl-hidden-list .rl-btn { min-height: 28px; padding: 0 12px; font-size: 12px; flex: none; }
  .rl-input.date { width: auto; border-radius: 500px; }
  .rl-range { position: relative; }
  .rl-range-button span { font-size: 11px; opacity: 0.7; }
  .rl-range-panel { position: absolute; top: calc(100% + 6px); left: 0; z-index: 50; width: 380px; max-width: calc(100vw - 32px); border-radius: 10px; overflow: hidden;
    background: var(--spice-card, #282828); border: 1px solid var(--rl-line); box-shadow: 0 16px 40px rgba(0, 0, 0, 0.7); }
  .rl-range-modes button { display: flex; align-items: center; gap: 14px; width: 100%; padding: 10px 16px; border: none; border-bottom: 1px solid var(--rl-line); background: transparent;
    color: var(--rl-text); text-align: left; cursor: pointer; }
  .rl-range-modes button:hover { background: var(--rl-tint); }
  .rl-range-modes strong { display: block; font-size: 14px; font-weight: 600; }
  .rl-range-modes small { display: block; margin-top: 2px; color: var(--rl-sub); font-size: 11px; }
  .rl-range-dot { flex: none; width: 16px; height: 16px; border-radius: 50%; border: 2px solid var(--rl-sub); }
  .rl-range-modes [aria-checked="true"] .rl-range-dot { border: 5px solid var(--rl-text); }
  .rl-range-presets, .rl-range-dates { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 14px 16px; }
  .rl-range-hint { margin: 0; padding: 12px 16px 8px; color: var(--rl-sub); font-size: 12px; }
  .rl-range-grid { max-height: 232px; margin: 0 8px; overflow-y: auto; border: 1px solid var(--rl-line); border-radius: 6px; }
  .rl-range-row { display: grid; grid-template-columns: 52px repeat(10, 1fr); }
  .rl-range-row + .rl-range-row { border-top: 1px solid var(--rl-line); }
  .rl-range-row > * { min-height: 28px; padding: 0; border: none; border-left: 1px solid var(--rl-line); background: transparent; color: var(--rl-text); font-size: 12px; }
  .rl-range-row > :first-child { border-left: none; }
  .rl-range-row button { cursor: pointer; }
  .rl-range-row button:hover:not(:disabled) { background: var(--rl-tint-strong); }
  .rl-range-row button.none { color: var(--rl-sub); opacity: 0.45; }
  .rl-range-row button.on, .rl-range-row button.on:hover { background: var(--rl-text); color: var(--spice-main, #121212); opacity: 1; }
  .rl-range-decade:not(.on) { color: var(--rl-sub) !important; font-weight: 700; }
  .rl-range-foot { display: flex; justify-content: center; padding: 12px; }

  .rl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 20px; }
  @media (min-width: 2200px) { .rl-grid { grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 28px; } }
  @media (min-width: 1700px) and (max-width: 2199px) { .rl-grid { grid-template-columns: repeat(auto-fill, minmax(195px, 1fr)); gap: 24px; } }
  @media (min-width: 800px) and (max-width: 1199px) { .rl-grid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 16px; } }
  @media (max-width: 799px) {
    .rl-grid { grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 12px; }
    .rl-page { padding: 16px 16px 48px; }
  }

  .rl-card { position: relative; display: flex; flex-direction: column; min-width: 0; padding: 0 0 8px; border-radius: 8px; cursor: pointer; user-select: none; transition: transform 0.18s ease; }
  .rl-card:not(.rl-single):hover { transform: translateY(-3px); }
  .rl-card-artwork-wrapper, .rl-card-avatar-wrapper { position: relative; width: 100%; padding-bottom: 100%; margin-bottom: 12px; border-radius: 6px; overflow: hidden;
    background: var(--spice-card, #181818); box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3); }
  .rl-card-avatar-wrapper { border-radius: 50%; }
  .rl-card-artwork { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform 0.25s ease; }
  .rl-card:not(.rl-single):hover .rl-card-artwork { transform: scale(1.03); }
  .rl-card-text { position: relative; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .rl-card-byline { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; }
  .rl-card-title, .rl-card-artist { max-width: 100%; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
  .rl-card-title { width: fit-content; font-size: 14px; font-weight: 700; color: var(--rl-text); }
  .rl-card-artist { display: inline-block; width: fit-content; font-size: 13px; color: var(--rl-sub); }
  .rl-card-title:hover, .rl-card-artist:hover { text-decoration: underline; }
  .rl-card-artist:hover { color: var(--rl-text); }
  .rl-card-meta { display: flex; align-items: center; gap: 6px; min-width: 0; font-size: 12px; color: var(--rl-sub); white-space: nowrap; }
  .rl-card-meta > span:last-child { overflow: hidden; text-overflow: ellipsis; }
  .rl-dot { width: 8px; height: 8px; flex: none; border-radius: 50%; }

  .rl-play-btn { position: absolute; right: 10px; bottom: 10px; z-index: 5; display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; padding: 0; border: none; border-radius: 50%;
    background: var(--rl-accent); color: var(--rl-on-accent); box-shadow: 0 8px 18px rgba(0, 0, 0, 0.5); opacity: 0; transform: translateY(8px); transition: opacity 0.2s, transform 0.2s; cursor: pointer; }
  .rl-card:hover .rl-play-btn, .rl-card:focus-within .rl-play-btn { opacity: 1; transform: none; }
  .rl-play-btn:hover { filter: brightness(1.1); }
  .rl-in-library-badge { position: absolute; top: 8px; right: 8px; z-index: 4; display: flex; align-items: center; justify-content: center; min-width: 28px; height: 28px; padding: 0; border: none; border-radius: 500px;
    background: var(--rl-accent); color: var(--rl-on-accent); box-shadow: 0 2px 8px rgba(0, 0, 0, 0.6); font-size: 12px; font-weight: 700; }
  button.rl-in-library-badge { cursor: pointer; }
  button.rl-in-library-badge:hover { filter: brightness(1.1); }
  .rl-in-library-badge.add { background: rgba(0, 0, 0, 0.7); color: #ffffff; border: 1px solid rgba(255, 255, 255, 0.6); font-size: 18px; line-height: 1; opacity: 0; transition: opacity 0.15s; }
  .rl-card:hover .rl-in-library-badge.add, .rl-card:focus-within .rl-in-library-badge.add { opacity: 1; }
  .rl-in-library-badge.confirm { padding: 0 10px; background: #f87171; color: #121212; }

  .rl-singles { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 8px; }
  .rl-grid + .rl-singles { margin-top: 12px; }
  .rl-single { flex-direction: row; align-items: center; gap: 10px; padding: 6px 8px 6px 6px; border-radius: 6px; background: rgba(var(--spice-rgb-text, 255, 255, 255), 0.04); }
  .rl-single:hover { background: var(--rl-tint); }
  .rl-single .rl-card-artwork-wrapper { width: 48px; height: 48px; flex: none; padding: 0; margin: 0; border-radius: 4px; box-shadow: none; }
  .rl-single .rl-card-text { flex: 1; gap: 2px; }
  .rl-single .rl-play-btn { position: static; flex: none; width: 32px; height: 32px; box-shadow: none; transform: none; }
  .rl-single .rl-in-library-badge { position: static; flex: none; box-shadow: none; }
  .rl-single:not(:hover):not(:focus-within) :is(.rl-play-btn, .rl-in-library-badge.add) { display: none; }

  .rl-edition-badge { flex: none; padding: 2px 8px; border: none; border-radius: 500px; background: var(--rl-tint-strong); color: var(--rl-text); font-size: 11px; font-weight: 600; white-space: nowrap; cursor: pointer; }
  .rl-menu { position: fixed; z-index: 9999; width: 300px; max-width: calc(100vw - 16px); max-height: min(360px, calc(100vh - 16px)); overflow-y: auto; padding: 6px; border-radius: 8px; background: var(--spice-card, #282828);
    border: 1px solid var(--rl-line); box-shadow: 0 12px 32px rgba(0, 0, 0, 0.7); }
  .rl-menu-item { display: flex; align-items: center; gap: 8px; border-radius: 6px; }
  .rl-menu-item:hover, .rl-menu-item.current { background: var(--rl-tint); }
  .rl-menu-item > button:first-child { flex: 1; min-width: 0; padding: 7px 10px; border: none; background: transparent; color: var(--rl-text); text-align: left; font-size: 13px; font-weight: 600; cursor: pointer; }
  .rl-menu-item .rl-sub { display: block; margin-top: 2px; font-size: 12px; font-weight: 400; }
  .rl-menu-item > svg { flex: none; color: var(--rl-accent); }
  .rl-menu .rl-icon-btn { flex: none; width: 32px; height: 32px; margin-right: 4px; }

  .rl-progress { height: 3px; margin: -6px 0 16px; border-radius: 2px; background: var(--rl-tint); overflow: hidden; }
  .rl-progress > div { height: 100%; border-radius: 2px; background: var(--rl-accent); transition: width 0.2s; }
  .rl-skeleton > div:not(:first-child) { height: 12px; border-radius: 4px; background: var(--rl-tint); margin-top: 10px; }
  .rl-skeleton > div:last-child { width: 60%; }
  .rl-skeleton .rl-card-artwork-wrapper { margin: 0; background: var(--rl-tint); box-shadow: none; }
  .rl-skeleton { animation: rl-pulse 1.6s ease-in-out infinite; }
  .rl-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; min-height: 40vh; text-align: center; color: var(--rl-sub); font-size: 15px; }
  .rl-end { padding: 28px 0 0; text-align: center; color: var(--rl-sub); }

  .rl-window-backdrop { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; background: rgba(0, 0, 0, 0.7); font-size: 13px; }
  .rl-window { display: flex; flex-direction: column; width: min(720px, calc(100vw - 32px)); height: min(560px, calc(100vh - 32px)); border-radius: 12px; overflow: hidden; background: var(--spice-main, #181818); border: 1px solid var(--rl-line); box-shadow: 0 24px 56px rgba(0, 0, 0, 0.8); }
  .rl-window-head { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px 10px 20px; border-bottom: 1px solid var(--rl-line); }
  .rl-window-head h2 { margin: 0; font-size: 17px; font-weight: 700; }
  .rl-window-main { flex: 1; min-height: 0; display: grid; grid-template-columns: 160px minmax(0, 1fr); }
  .rl-window-nav { display: flex; flex-direction: column; gap: 2px; padding: 8px; border-right: 1px solid var(--rl-line); overflow: auto; }
  .rl-window-nav button { min-height: 34px; padding: 0 12px; border: none; border-radius: 6px; background: transparent; color: var(--rl-sub); font-size: 13px; font-weight: 600; text-align: left; white-space: nowrap; cursor: pointer; }
  .rl-window-nav button:hover { color: var(--rl-text); }
  .rl-window-nav button[aria-current="true"] { background: var(--rl-tint); color: var(--rl-text); }
  .rl-window-body { display: flex; flex-direction: column; gap: 16px; padding: 18px 22px; overflow-y: auto; user-select: text; }
  .rl-window-body > * { flex: none; }
  .rl-field { display: flex; flex-direction: column; gap: 6px; font-weight: 600; }
  .rl-hint { margin: 0; color: var(--rl-sub); font-size: 12px; font-weight: 400; line-height: 1.45; }
  .rl-color-picker { appearance: none; -webkit-appearance: none; width: 36px; height: 32px; flex: none; padding: 0; border: 1px solid var(--rl-line); border-radius: 6px; background: transparent; cursor: pointer; }
  .rl-color-picker::-webkit-color-swatch-wrapper { padding: 2px; }
  .rl-color-picker::-webkit-color-swatch { border: none; border-radius: 4px; }
  .rl-color-picker:disabled, .rl-input:disabled { opacity: 0.5; cursor: default; }
  .rl-input.hex { width: 92px; height: 32px; font-family: monospace; }
  .rl-input.hex[aria-invalid="true"] { border-color: #f87171; }
  .rl-window details summary { cursor: pointer; font-weight: 600; }
  .rl-window details > div { margin-top: 8px; line-height: 1.6; }
  @media (max-width: 640px) {
    .rl-window-main { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
    .rl-window-nav { flex-direction: row; border-right: none; border-bottom: 1px solid var(--rl-line); }
  }
  @media (prefers-reduced-motion: reduce) { .rl-skeleton, .rl-card, .rl-card-artwork { animation: none; transition: none; } }
`;

if (typeof document !== "undefined") {
  const styleEl = document.getElementById("rl-shared-styles") || document.createElement("style");
  styleEl.id = "rl-shared-styles";
  styleEl.textContent = SHARED_STYLE;
  document.head.appendChild(styleEl);
}

// Material Icons (Apache 2.0) and Spotify's own check and shuffle glyphs
const ICONS = {
  back: "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z",
  check: "M15.53 2.47a.75.75 0 0 1 0 1.06L4.907 14.153.47 9.716a.75.75 0 0 1 1.06-1.06l3.377 3.376L14.47 2.47a.75.75 0 0 1 1.06 0z",
  disc: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14.5c-2.49 0-4.5-2.01-4.5-4.5S9.51 7.5 12 7.5s4.5 2.01 4.5 4.5-2.01 4.5-4.5 4.5zm0-5.5c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1z",
  external: "M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z",
  next: "M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z",
  person: "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z",
  previous: "M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z",
  refresh: "M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z",
  search: "M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z",
  settings: "M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z",
  shuffle: "M4.5 6.8l.7-.8C4.1 4.7 2.5 4 .9 4v1c1.3 0 2.6.6 3.5 1.6l.1.2zm7.5 4.7c-1.2 0-2.3-.5-3.2-1.3l-.6.8c1 1 2.4 1.5 3.8 1.5V14l3.5-2-3.5-2v1.5zm0-6V7l3.5-2L12 3v1.5c-1.6 0-3.2.7-4.2 2l-3.4 3.9c-.9 1-2.2 1.6-3.5 1.6v1c1.6 0 3.2-.7 4.2-2l3.4-3.9c.9-1 2.2-1.6 3.5-1.6z",
};

function Icon({ name, size = 16 }) {
  const small = name === "check" || name === "shuffle";
  return h(
    "svg",
    { width: size, height: size, viewBox: small ? "0 0 16 16" : "0 0 24 24", fill: "currentColor", "aria-hidden": true },
    name === "play" ? h("polygon", { points: "5,3 19,12 5,21" }) : h("path", { d: ICONS[name] })
  );
}

function IconButton({ icon, label, busy = false, size = 18, ...props }) {
  return h("button", { type: "button", className: `rl-icon-btn${busy ? " busy" : ""}`, title: label, "aria-label": label, ...props }, h(Icon, { name: icon, size }));
}

function SearchBox({ value, onChange, placeholder }) {
  const inputRef = useRef(null);
  return h(
    "div",
    { className: "rl-search" },
    h(Icon, { name: "search", size: 14 }),
    h("input", { ref: inputRef, type: "text", value, placeholder, "aria-label": placeholder, onChange: (e) => onChange(e.target.value) }),
    value &&
      h(
        "button",
        {
          type: "button",
          title: "Clear search",
          "aria-label": "Clear search",
          onClick: () => {
            onChange("");
            inputRef.current?.focus();
          },
        },
        "✕"
      )
  );
}

// options: [value, text] pairs
function Select({ value, onChange, options, label, wide = false }) {
  return h(
    "select",
    { className: `rl-select${wide ? " wide" : ""}`, value, "aria-label": label, title: label, onChange: (e) => onChange(e.target.value) },
    options.map(([key, text]) => h("option", { key, value: key }, text))
  );
}

// options: [key, text, count] entries; several can be on
function Segments({ options, isOn, onToggle }) {
  return h(
    "div",
    { className: "rl-seg" },
    options.map(([key, text, count]) =>
      h(
        "button",
        { key, type: "button", "aria-pressed": isOn(key), onClick: () => onToggle(key) },
        text,
        count !== undefined && h("span", { className: "rl-count" }, count)
      )
    )
  );
}

function Chip({ on, onClick, title, children }) {
  return h("button", { type: "button", className: "rl-chip", "aria-pressed": on, onClick, title }, children);
}

// Opens on click and on Enter, for cards and names that can't be buttons because they hold buttons
function linkProps(open) {
  return {
    role: "link",
    tabIndex: 0,
    onClick: (e) => {
      e.stopPropagation();
      open();
    },
    onKeyDown: (e) => {
      if (e.key !== "Enter" || e.target !== e.currentTarget) return;
      e.stopPropagation();
      open();
    },
  };
}

// Saves an unsaved album; a saved one asks for a second click before it's removed. Without onToggle it only shows.
function SaveBadge({ saved, name, onToggle }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), 3000);
    return () => clearTimeout(timer);
  }, [confirming]);

  if (!onToggle) return saved ? h("div", { className: "rl-in-library-badge", title: "In Your Library" }, h(Icon, { name: "check", size: 13 })) : null;
  const label = !saved ? `Save ${name} to Your Library` : confirming ? `Remove ${name} from Your Library` : `${name} is in Your Library. Click to remove it.`;
  return h(
    "button",
    {
      type: "button",
      className: `rl-in-library-badge${saved ? (confirming ? " confirm" : "") : " add"}`,
      title: label,
      "aria-label": label,
      disabled: busy,
      onClick: async (e) => {
        e.stopPropagation();
        if (saved && !confirming) return setConfirming(true);
        setConfirming(false);
        setBusy(true);
        try {
          await onToggle(saved);
        } finally {
          setBusy(false);
        }
      },
    },
    !saved ? "+" : confirming ? "Remove?" : h(Icon, { name: "check", size: 13 })
  );
}

async function toggleSaveAlbum(uri, currentlySaved) {
  try {
    const { LibraryAPI } = Spicetify.Platform;
    if (currentlySaved) await LibraryAPI.remove({ uris: [uri] });
    else await LibraryAPI.add({ uris: [uri] });
    Spicetify.showNotification?.(currentlySaved ? "Removed from Your Library" : "Saved to Your Library");
    return true;
  } catch (err) {
    console.warn("[Random Library / Release List] Changing the library failed:", err);
    Spicetify.showNotification?.("Couldn't change Your Library.", true);
    return false;
  }
}

const TYPE_NAMES = { album: "Album", ep: "EP", single: "Single" };
const CARD_DAY_FORMAT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const CARD_DATE_FORMAT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const CARD_MONTH_FORMAT = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

// "2026-11-28" reads "Nov 28" this year and "Nov 28, 2025" otherwise; a year or month alone stays one
function formatCardDate(date) {
  const [, year, month, day] = String(date || "").match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?/) || [];
  if (!month) return year || "";
  const time = Date.UTC(Number(year), Number(month) - 1, Number(day || 1));
  const format = !day ? CARD_MONTH_FORMAT : Number(year) === new Date().getFullYear() ? CARD_DAY_FORMAT : CARD_DATE_FORMAT;
  return format.format(time);
}

function CardMeta({ type, color, parts }) {
  const text = [TYPE_NAMES[type] || TYPE_NAMES.album, ...parts].filter(Boolean).join(" · ");
  return h("div", { className: "rl-card-meta", title: text }, h("span", { className: "rl-dot", style: { background: color } }), h("span", null, text));
}

function PlayButton({ uri, name }) {
  return h(
    "button",
    {
      type: "button",
      className: "rl-play-btn",
      title: `Play ${name}`,
      "aria-label": `Play ${name}`,
      onClick: (e) => {
        e.stopPropagation();
        Spicetify.Player.playUri(uri);
      },
    },
    h(Icon, { name: "play", size: 18 })
  );
}

function Artwork({ src, alt }) {
  return src ? h("img", { className: "rl-card-artwork", src, alt, loading: "lazy", decoding: "async" }) : null;
}

function SkeletonGrid({ count = 18 }) {
  return h(
    "div",
    { className: "rl-grid", "aria-label": "Loading", role: "status" },
    Array.from({ length: count }, (_, i) => h("div", { key: i, className: "rl-skeleton" }, h("div", { className: "rl-card-artwork-wrapper" }), h("div"), h("div")))
  );
}

function EmptyState({ text, action, onAction }) {
  return h("div", { className: "rl-empty" }, h("div", null, text), action && h("button", { type: "button", className: "rl-btn", onClick: onAction }, action));
}

function ConfirmButton({ label, confirmLabel, onConfirm }) {
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), 4000);
    return () => clearTimeout(timer);
  }, [confirming]);
  return h(
    "button",
    {
      type: "button",
      className: "rl-btn danger",
      onClick: () => {
        setConfirming(!confirming);
        if (confirming) onConfirm();
      },
    },
    confirming ? confirmLabel : label
  );
}

// A color is only applied once the whole hex code is there
function ColorRow({ label, color, defaultColor, disabled = false, onChange }) {
  const [text, setText] = useState(color);
  useEffect(() => setText(color), [color]);
  const valid = /^#[0-9a-f]{6}$/i.test(text);
  return h(
    "div",
    { className: "rl-row", style: { flexWrap: "nowrap" } },
    h("input", { type: "color", className: "rl-color-picker", value: valid ? text : color, disabled, "aria-label": `${label} color`, onChange: (e) => onChange(e.target.value) }),
    h("input", {
      type: "text",
      className: "rl-input hex",
      value: text,
      disabled,
      maxLength: 7,
      spellCheck: false,
      "aria-label": `${label} color code`,
      "aria-invalid": !valid,
      onChange: (e) => {
        const value = e.target.value.trim();
        setText(value);
        if (/^#[0-9a-f]{6}$/i.test(value)) onChange(value.toLowerCase());
      },
      onBlur: () => setText(color),
    }),
    h("span", { className: "rl-row", style: { gap: 6, flex: 1 } }, h("span", { className: "rl-dot", style: { background: color } }), label),
    h("button", { type: "button", className: "rl-btn small", disabled: disabled || color === defaultColor, onClick: () => onChange(defaultColor) }, "Reset")
  );
}

function renderInBody(node) {
  const reactDOM = Spicetify.ReactDOM || (typeof ReactDOM !== "undefined" ? ReactDOM : null);
  return typeof reactDOM?.createPortal === "function" && document.body ? reactDOM.createPortal(node, document.body) : node;
}

// sections: { id, name, content } entries, shown one at a time
function SettingsWindow({ title, sections, onClose }) {
  const [current, setCurrent] = useState(sections[0].id);
  const windowRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement;
    windowRef.current?.querySelector(".rl-window-nav button")?.focus();
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== "Tab" || !windowRef.current) return;
      // Tab stays inside the window
      const stops = [...windowRef.current.querySelectorAll("button, input, select, summary")].filter((el) => !el.disabled && el.offsetParent);
      const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
      if (document.activeElement !== edge && windowRef.current.contains(document.activeElement)) return;
      e.preventDefault();
      (e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
    };
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      opener?.focus?.();
    };
  }, []);

  return renderInBody(
    h(
      "div",
      {
        className: "rl-window-backdrop",
        onMouseDown: (e) => {
          if (e.target === e.currentTarget) onClose();
        },
      },
      h(
        "div",
        { className: "rl-window", ref: windowRef, role: "dialog", "aria-modal": true, "aria-label": `${title} settings` },
        h("div", { className: "rl-window-head" }, h("h2", null, title), h("button", { type: "button", className: "rl-icon-btn", onClick: onClose, title: "Close", "aria-label": "Close" }, "✕")),
        h(
          "div",
          { className: "rl-window-main" },
          h(
            "nav",
            { className: "rl-window-nav", "aria-label": "Sections" },
            sections.map(({ id, name }) => h("button", { key: id, type: "button", "aria-current": id === current, onClick: () => setCurrent(id) }, name))
          ),
          h("div", { className: "rl-window-body", key: current }, sections.find(({ id }) => id === current)?.content)
        )
      )
    )
  );
}

// The nearest scrolling ancestor, so the next batch loads ahead of it
function scrollParent(el) {
  for (let parent = el?.parentElement; parent; parent = parent.parentElement) {
    if (parent.scrollHeight > parent.clientHeight && /auto|scroll|overlay/.test(getComputedStyle(parent).overflowY)) return parent;
  }
  return null;
}

// Grows the rendered part of a list as its end comes near. Watching starts over after each batch, because a batch too
// short to push the end away would otherwise never trigger the next one.
function useLoadMore(visibleCount, total, loadMore) {
  const sentinelRef = useRef(null);
  const rootRef = useRef(null);
  const observerRef = useRef(null);
  const loadMoreRef = useRef(loadMore);
  loadMoreRef.current = loadMore;
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    if (!rootRef.current?.isConnected) rootRef.current = scrollParent(el);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMoreRef.current();
      },
      { root: rootRef.current, rootMargin: "2000px" }
    );
    observerRef.current = observer;
    return () => {
      observer.disconnect();
      observerRef.current = null;
    };
  }, [total === 0]);
  useEffect(() => {
    const el = sentinelRef.current;
    const observer = observerRef.current;
    if (!el || !observer || visibleCount >= total) return;
    observer.unobserve(el);
    observer.observe(el);
    return () => observer.unobserve(el);
  }, [visibleCount, total]);
  return sentinelRef;
}
// Release date ranges: a number is the last N days (0 is all time, -1 is custom dates), a name is a calendar period,
// and "y:2019", "y:2010s" or "y:1984-2016" is a year, a decade or a span of years
const DATE_RANGES = [
  [0, "All time"],
  [7, "Last 7 days"],
  [14, "Last 14 days"],
  [30, "Last 30 days"],
  [60, "Last 60 days"],
  [90, "Last 90 days"],
  ["this-month", "This month"],
  ["last-month", "Last month"],
  ["this-year", "This year"],
  ["last-year", "Last year"],
  [-1, "Custom dates"],
];
const YEAR_RANGE = /^y:(\d{4})(?:(s)|-(\d{4}))?$/;

// Start and end year of a "y:" range and whether it is a year, a decade or a span; null otherwise
function yearSpan(range) {
  const match = typeof range === "string" ? YEAR_RANGE.exec(range) : null;
  if (!match) return null;
  const start = Number(match[1]);
  if (start <= 0) return null;
  if (match[2]) return start % 10 === 0 ? { start, end: start + 9, kind: "decade" } : null;
  if (match[3]) return Number(match[3]) > start ? { start, end: Number(match[3]), kind: "span" } : null;
  return { start, end: start, kind: "year" };
}

// The range for two clicked years, in either order
const yearsRange = (a, b) => (a === b ? `y:${a}` : `y:${Math.min(a, b)}-${Math.max(a, b)}`);

// A clicked year or decade on the picker grid, both clicked blocks and everything between, and its name ("1984", "1980s")
const yearBlock = (year) => ({ start: year, end: year });
const decadeBlock = (decade) => ({ start: decade, end: decade + 9 });
const joinBlocks = (a, b) => ({ start: Math.min(a.start, b.start), end: Math.max(a.end, b.end) });
const blockName = ({ start, end }) => (start === end ? String(start) : `${start}s`);

// Select values and stored values arrive as text; anything unknown is null
function parseDateRange(value) {
  const number = typeof value === "number" ? value : value === "" || value == null ? NaN : Number(value);
  const range = isNaN(number) ? value : number;
  if (yearSpan(range)) return range;
  return DATE_RANGES.some(([key]) => key === range) ? range : null;
}

const localDay = (date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");

// First and last day, both included; "" leaves that end open
function dateRangeBounds(range, custom = {}, now = new Date()) {
  const year = now.getFullYear();
  const month = now.getMonth();
  const span = (start, end) => ({ from: localDay(start), to: localDay(end) });
  const years = yearSpan(range);
  if (years) return { from: `${String(years.start).padStart(4, "0")}-01-01`, to: `${String(years.end).padStart(4, "0")}-12-31` };
  if (range === "this-month") return span(new Date(year, month, 1), new Date(year, month + 1, 0));
  if (range === "last-month") return span(new Date(year, month - 1, 1), new Date(year, month, 0));
  if (range === "this-year") return span(new Date(year, 0, 1), new Date(year, 11, 31));
  if (range === "last-year") return span(new Date(year - 1, 0, 1), new Date(year - 1, 11, 31));
  if (range === -1) return { from: custom.from || "", to: custom.to || "" };
  if (typeof range === "number" && range > 0) return { from: localDay(new Date(year, month, now.getDate() - range)), to: "" };
  return { from: "", to: "" };
}

// Year- and month-only release dates count from their first day
function releaseDay(date) {
  const day = String(date || "").split("T")[0];
  if (/^\d{4}$/.test(day)) return `${day}-01-01`;
  if (/^\d{4}-\d{2}$/.test(day)) return `${day}-01`;
  return day;
}

function inDateRange(date, { from, to }) {
  if (!from && !to) return true;
  const day = releaseDay(date);
  return day !== "" && (!from || day >= from) && (!to || day <= to);
}

// Years that have releases, newest first
function releaseYears(dates) {
  const years = new Set();
  for (const date of dates) {
    const year = Number(String(date || "").slice(0, 4));
    if (year > 0) years.add(year);
  }
  return [...years].sort((a, b) => b - a);
}

// "in the last 30 days", "this month", "in the 2010s", "from 1984 to 2016", "between those dates"
function dateRangePhrase(range) {
  const years = yearSpan(range);
  if (years) return years.kind === "decade" ? `in the ${years.start}s` : years.kind === "span" ? `from ${years.start} to ${years.end}` : `in ${years.start}`;
  if (range === -1) return "between those dates";
  if (range === 0) return "in all";
  if (typeof range === "number") return `in the last ${range} days`;
  return (DATE_RANGES.find(([key]) => key === range)?.[1] || "").toLowerCase();
}

// What the picker button says: "All time", "Last 30 days", "2010s", "1984–2016", "2024-03-01 – now"
function dateRangeTitle(range, custom = {}) {
  const years = yearSpan(range);
  if (years) return years.kind === "decade" ? `${years.start}s` : years.kind === "span" ? `${years.start}–${years.end}` : String(years.start);
  if (range === -1) return custom.from || custom.to ? `${custom.from || "start"} – ${custom.to || "now"}` : "Custom dates";
  return DATE_RANGES.find(([key]) => key === range)?.[1] || "All time";
}

const DATE_MODES = [
  ["all", "All time", "Every release"],
  ["recent", "Recent", "Last 30 days, this month, last year…"],
  ["year", "Year or decade", "Ex. \u201c1984\u201d, \u201c2010s\u201d"],
  ["span", "Year range", "Ex. \u201c1984\u20132016\u201d"],
  ["dates", "Dates", "Ex. 2024-03-01 to 2024-05-31"],
];

function dateRangeMode(range) {
  if (range === 0) return "all";
  if (range === -1) return "dates";
  const years = yearSpan(range);
  if (years) return years.kind === "span" ? "span" : "year";
  return "recent";
}

// Decades from this one back to the oldest with releases (at least the 1950s), each with its ten years
function decadeRows(years, now = new Date()) {
  const newest = now.getFullYear();
  const oldest = Math.min(1950, ...years.map((year) => year - (year % 10)));
  const rows = [];
  for (let decade = newest - (newest % 10); decade >= oldest; decade -= 10) rows.push({ decade, years: Array.from({ length: 10 }, (_, i) => decade + i) });
  return rows;
}

// A button showing the range that opens a panel, which stays open until closed: pick a mode, then a preset, a year or decade, two years, or two dates
function DateRangePicker({ range, custom, years = [], onRange, onCustom }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(() => dateRangeMode(range));
  const [spanStart, setSpanStart] = useState(null);
  const [hovered, setHovered] = useState(null);
  const boxRef = useRef(null);
  const has = useMemo(() => new Set(years), [years]);
  const rows = useMemo(() => decadeRows(years), [years]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = () => {
    setMode(dateRangeMode(range));
    setSpanStart(null);
    setOpen((prev) => !prev);
  };
  const pickMode = (next) => {
    setMode(next);
    setSpanStart(null);
    if (next === "all") onRange(0);
    if (next === "dates") onRange(-1);
  };
  const pick = (block, single) => {
    if (mode === "year") return onRange(single);
    if (spanStart === null) return setSpanStart(block);
    setSpanStart(null);
    const { start, end } = joinBlocks(spanStart, block);
    onRange(yearsRange(start, end));
  };

  const picked = yearSpan(range);
  const shown = mode === "span" && spanStart !== null ? joinBlocks(spanStart, hovered ?? spanStart) : picked && dateRangeMode(range) === mode ? picked : null;
  const thisYear = new Date().getFullYear();
  const lit = (year) => Boolean(shown) && year >= shown.start && year <= shown.end;
  const decadeLit = (decade) => Boolean(shown) && decade >= shown.start && Math.min(decade + 9, thisYear) <= shown.end;
  const hint =
    mode === "year"
      ? "Click a year, or a decade on the left."
      : spanStart === null
      ? "Click the first year or decade, then the last."
      : `From ${blockName(spanStart)}: click the last year or decade.`;

  return h(
    "div",
    { className: "rl-range", ref: boxRef },
    h("button", { type: "button", className: "rl-btn rl-range-button", "aria-haspopup": "dialog", "aria-expanded": open, title: "Release date", onClick: toggle }, dateRangeTitle(range, custom), h("span", { "aria-hidden": true }, "\u25BE")),
    open &&
      h(
        "div",
        { className: "rl-range-panel", role: "dialog", "aria-label": "Release date" },
        h(
          "div",
          { className: "rl-range-modes", role: "radiogroup" },
          DATE_MODES.map(([key, name, example]) =>
            h(
              "button",
              { key, type: "button", role: "radio", "aria-checked": mode === key, onClick: () => pickMode(key) },
              h("span", { className: "rl-range-dot" }),
              h("span", null, h("strong", null, name), h("small", null, example))
            )
          )
        ),
        mode === "recent" &&
          h(
            "div",
            { className: "rl-range-presets" },
            DATE_RANGES.filter(([key]) => key !== 0 && key !== -1).map(([key, name]) =>
              h(Chip, { key, on: range === key, onClick: () => onRange(key) }, name)
            )
          ),
        (mode === "year" || mode === "span") && h("p", { className: "rl-range-hint" }, hint),
        (mode === "year" || mode === "span") &&
          h(
            "div",
            { className: "rl-range-grid", onMouseLeave: () => setHovered(null) },
            rows.map(({ decade, years: row }) =>
              h(
                "div",
                { key: decade, className: "rl-range-row" },
                h(
                  "button",
                  {
                    type: "button",
                    className: `rl-range-decade${decadeLit(decade) ? " on" : ""}`,
                    onMouseEnter: () => setHovered(decadeBlock(decade)),
                    onClick: () => pick(decadeBlock(decade), `y:${decade}s`),
                  },
                  `${decade}s`
                ),
                row.map((year) =>
                  year > thisYear
                    ? h("span", { key: year })
                    : h(
                        "button",
                        {
                          key: year,
                          type: "button",
                          title: has.has(year) ? String(year) : `${year}: no releases`,
                          className: `${has.has(year) ? "" : "none"}${lit(year) ? " on" : ""}`,
                          onMouseEnter: () => setHovered(yearBlock(year)),
                          onClick: () => pick(yearBlock(year), `y:${year}`),
                        },
                        String(year).slice(-2)
                      )
                )
              )
            )
          ),
        mode === "dates" &&
          h(
            "div",
            { className: "rl-range-dates" },
            h("input", { type: "date", className: "rl-input date", "aria-label": "From", value: custom.from || "", max: custom.to || undefined, onChange: (e) => onCustom({ ...custom, from: e.target.value }) }),
            "to",
            h("input", { type: "date", className: "rl-input date", "aria-label": "To", value: custom.to || "", min: custom.from || undefined, onChange: (e) => onCustom({ ...custom, to: e.target.value }) })
          ),
        h("div", { className: "rl-range-foot" }, h("button", { type: "button", className: "rl-btn small", onClick: () => setOpen(false) }, "Close"))
      )
  );
}
// Artists hidden from Discover and Release List, shared through Streaming Library with the TIDAL app and other
// computers. Changes made while it can't be reached, or on its read-only address, wait here and go out with the next sync.
const STORAGE_HIDDEN_ARTISTS = "random-library:hidden-artists";
const STORAGE_HIDDEN_PENDING = "random-library:hidden-pending";
const MAX_HIDDEN_RELEASES = 200;

// Material Icons (Apache 2.0)
ICONS.hide =
  "M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z";

// Normalized album title for fuzzy deduplication & cross-edition saved matching
function normalizeAlbumTitle(title) {
  if (!title) return "";
  return String(title)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents (e.g. é -> e)
    .toLowerCase()
    .replace(/['"’“”`]/g, "") // remove smart quotes & apostrophes
    // Strip parenthetical/bracketed edition variations (including years/numbers before edition keywords)
    .replace(/\s*[\(\[\{][^\)\]\}]*(deluxe|expanded|anniversary|remaster|special|bonus|clean|explicit|edition|re-?issue|reissue|mono|stereo|version|cut|box set|collector|live)[^\)\]\}]*[\)\]\}]/gi, "")
    // Strip trailing dashes with edition descriptions e.g. " - 2017 Remaster", " - Deluxe Edition"
    .replace(/\s*-\s*.*(deluxe|expanded|anniversary|remaster|special|bonus|clean|explicit|edition|re-?issue|reissue|mono|stereo|version|cut|box set|collector).*/gi, "")
    // Strip standalone year tag at end like (2017) or [2021]
    .replace(/\s*[\(\[\{]\d{4}[\)\]\}]/g, "")
    // Preserve Unicode letters and numbers across languages (e.g. Chinese/Japanese "猫猫", Cyrillic, etc.)
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

// A release as the hidden list records it, the same on every service: title without edition words and track count
const hiddenReleaseKey = (name, trackCount) => `${normalizeAlbumTitle(name) || String(name || "").toLowerCase().trim()}|${Number(trackCount) || 0}`;
// An artist's key in the hidden list: its URI, or its name when the catalog has none
const hiddenArtistKey = (uri, name) => uri || "name:" + normalizeAlbumTitle(name);

function readStoredJson(key, fallback) {
  try {
    return JSON.parse(Spicetify.LocalStorage.get(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}

const loadHiddenArtists = () => {
  const list = readStoredJson(STORAGE_HIDDEN_ARTISTS, []);
  return Array.isArray(list) ? list.filter((a) => a && typeof a.uri === "string") : [];
};
const loadHiddenPending = () => {
  const pending = readStoredJson(STORAGE_HIDDEN_PENDING, {});
  return { add: Array.isArray(pending.add) ? pending.add : [], remove: Array.isArray(pending.remove) ? pending.remove : [] };
};

function applyHiddenChanges(list, { add, remove }) {
  const drop = new Set([...remove, ...add.map((a) => a.uri)]);
  return [...list.filter((a) => !drop.has(a.uri)), ...add];
}

function changeHiddenArtists(change) {
  const pending = loadHiddenPending();
  const touched = new Set([...change.add.map((a) => a.uri), ...change.remove]);
  const next = {
    add: [...pending.add.filter((a) => !touched.has(a.uri)), ...change.add],
    remove: [...pending.remove.filter((uri) => !touched.has(uri)), ...change.remove],
  };
  Spicetify.LocalStorage.set(STORAGE_HIDDEN_PENDING, JSON.stringify(next));
  const list = applyHiddenChanges(loadHiddenArtists(), change);
  Spicetify.LocalStorage.set(STORAGE_HIDDEN_ARTISTS, JSON.stringify(list));
  return list;
}

// Sends waiting changes, then takes the combined list from Streaming Library; resolves to the list to apply
async function syncHiddenArtists() {
  const base = getWebSyncUrl();
  const pending = loadHiddenPending();
  if (!base) return loadHiddenArtists();
  try {
    let artists = null;
    if (pending.add.length || pending.remove.length) {
      const res = await fetch(`${base}/api/hidden`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pending) }).catch(() => null);
      if (res?.ok) {
        artists = (await res.json()).artists;
        // Keep anything changed while the request was out
        const now = loadHiddenPending();
        Spicetify.LocalStorage.set(STORAGE_HIDDEN_PENDING, JSON.stringify(JSON.stringify(now) === JSON.stringify(pending) ? { add: [], remove: [] } : now));
      }
    }
    if (!artists) {
      const res = await fetch(`${base}/api/sync/hidden`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      artists = (await res.json()).artists;
    }
    if (Array.isArray(artists)) Spicetify.LocalStorage.set(STORAGE_HIDDEN_ARTISTS, JSON.stringify(applyHiddenChanges(artists, loadHiddenPending())));
  } catch (e) {
    console.warn("[Spicetify Library] hidden artists sync failed:", e);
  }
  return loadHiddenArtists();
}

// Keys of the hidden artists among `releases` ({ key, artist, titles: [[name, trackCount]] }): Spotify artists by URI,
// another service's by the same name and at least one shared release
function hiddenArtistKeys(hidden, releases) {
  const keys = new Set();
  const foreign = new Map();
  for (const artist of hidden) {
    if (artist.uri.startsWith("spotify:artist:")) keys.add(artist.uri);
    else if (Array.isArray(artist.releases) && artist.releases.length) {
      const name = normalizeAlbumTitle(artist.name);
      if (!name) continue;
      if (!foreign.has(name)) foreign.set(name, []);
      foreign.get(name).push(new Set(artist.releases));
    }
  }
  if (foreign.size === 0) return keys;
  for (const release of releases) {
    if (keys.has(release.key)) continue;
    const candidates = foreign.get(normalizeAlbumTitle(release.artist));
    if (!candidates) continue;
    const titles = release.titles.map(([name, trackCount]) => hiddenReleaseKey(name, trackCount));
    if (candidates.some((set) => titles.some((title) => set.has(title)))) keys.add(release.key);
  }
  return keys;
}

// The hidden list, pulled from Streaming Library whenever `active` turns on
function useHiddenArtists(active) {
  const [hiddenArtists, setHiddenArtists] = useState(loadHiddenArtists);
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    syncHiddenArtists().then((list) => !cancelled && setHiddenArtists(list));
    return () => {
      cancelled = true;
    };
  }, [active]);
  const changeHidden = useCallback((change) => {
    setHiddenArtists(changeHiddenArtists(change));
    syncHiddenArtists().then(setHiddenArtists);
  }, []);
  return { hiddenArtists, changeHidden };
}

// Toggles showing hidden artists' releases; the count is how many are left out
function HiddenChip({ on, count, onToggle }) {
  return h(
    Chip,
    { on, onClick: onToggle, title: on ? "Leave out hidden artists" : "Show releases by hidden artists" },
    h(Icon, { name: "hide", size: 12 }),
    "Hidden",
    h("span", { className: "rl-count" }, count)
  );
}
// The Hidden section of both apps' Settings: every hidden artist, with a button to show them again
function hiddenSettingsSection(hiddenArtists, onRestore) {
  return {
    id: "hidden",
    name: `Hidden (${hiddenArtists.length})`,
    content: [
      h(
        "p",
        { key: "hint", className: "rl-hint" },
        "Artists left out of Discover and Release List; the Hidden button on either shows them for a while. Random Library and Release List share this list, and Streaming Library shares it with TIDAL."
      ),
      hiddenArtists.length === 0
        ? h("p", { key: "none", className: "rl-hint" }, "No hidden artists. Hide one with the eye button on a cover in Random Library's Discover.")
        : h(
            "ul",
            { key: "list", className: "rl-hidden-list" },
            [...hiddenArtists]
              .sort((a, b) => (a.name || "").localeCompare(b.name || "", undefined, { sensitivity: "base" }))
              .map((artist) =>
                h(
                  "li",
                  { key: artist.uri },
                  h("span", { className: "rl-hidden-name" }, artist.name || artist.uri, !artist.uri.startsWith("spotify:artist:") && h("small", null, " · TIDAL")),
                  h("button", { type: "button", className: "rl-btn", onClick: () => onRestore(artist.uri) }, "+ Restore")
                )
              )
          ),
    ],
  };
}
// ---------------------------------------------------------------------------
// End of the shared design
// ---------------------------------------------------------------------------

if (typeof document !== "undefined" && !document.getElementById("release-list-styles")) {
  const styleEl = document.createElement("style");
  styleEl.id = "release-list-styles";
  styleEl.textContent = `
    .rl-day { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 0; margin-bottom: 16px; border-bottom: 1px solid var(--rl-line); }
    .rl-day.sticky { position: sticky; top: 0; z-index: 10; background: var(--spice-main, #121212); }
    .rl-day h2, .rl-day-toggle { margin: 0; font-size: 18px; font-weight: 800; letter-spacing: -0.2px; color: var(--rl-text); }
    .rl-day > span { flex: none; font-size: 12px; font-weight: 600; color: var(--rl-sub); }
    .rl-day-toggle { display: flex; align-items: center; gap: 8px; padding: 0; border: none; background: none; cursor: pointer; }
  `;
  document.head.appendChild(styleEl);
}

// ---------------------------------------------------------------------------
// 1. Persistent Storage Layer (IndexedDB + In-Memory Cache)
// ---------------------------------------------------------------------------
const DB_NAME = "ReleaseListDB";
const DB_VERSION = 1;
const STORE_NAME = "cache";
const CACHE_KEY = "releases_catalog";
const SAVED_ALBUMS_KEY = "saved_album_uris";

let inMemoryCatalog = null;
let inMemorySavedUris = null;
let dbInstance = null;
let dbPromise = null;

// Purge obsolete multi-megabyte localStorage cache entry to prevent QuotaExceededError
try {
  if (typeof localStorage !== "undefined" && localStorage.getItem("release-list:cache:v1")) {
    localStorage.removeItem("release-list:cache:v1");
  }
} catch (e) {}

function deleteDB() {
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch (e) {}
    dbInstance = null;
  }
  dbPromise = null;
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") return resolve(false);
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => {
      console.log("[ReleaseList] Successfully deleted IndexedDB database from disk.");
      resolve(true);
    };
    req.onerror = () => resolve(false);
    req.onblocked = () => resolve(false);
  });
}

function openDBConnection() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbInstance = null;
        dbPromise = null;
      };
      db.onclose = () => {
        dbInstance = null;
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      reject(request.error || new Error("Failed to open IndexedDB"));
    };

    request.onblocked = () => {
      console.warn("[ReleaseList] IndexedDB open blocked by another connection");
      reject(new Error("IndexedDB blocked"));
    };
  });
}

async function getDB() {
  if (dbInstance) {
    return Promise.resolve(dbInstance);
  }
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = (async () => {
    try {
      dbInstance = await openDBConnection();
      return dbInstance;
    } catch (err) {
      // If an existing database has an older/mismatched version, purge it and recreate fresh at Version 1
      if (err && (err.name === "VersionError" || String(err).includes("VersionError"))) {
        console.warn("[ReleaseList] Detected old database version. Overwriting and resetting to Version 1...");
        await deleteDB();
        dbInstance = await openDBConnection();
        return dbInstance;
      }
      dbPromise = null;
      throw err;
    }
  })();

  return dbPromise;
}

async function getCachedCatalog() {
  // 1. In-memory fast cache (0ms instant)
  if (inMemoryCatalog && Array.isArray(inMemoryCatalog.items) && inMemoryCatalog.items.length > 0) {
    return inMemoryCatalog;
  }

  // 2. Persistent IndexedDB
  try {
    const db = await getDB();
    const data = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(CACHE_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error("Failed to read IndexedDB cache"));
    });

    if (data && Array.isArray(data.items) && data.items.length > 0) {
      inMemoryCatalog = data;
      console.log(`[ReleaseList] Loaded ${data.items.length} releases from persistent IndexedDB.`);
      return data;
    }
  } catch (err) {
    console.warn("[ReleaseList] IndexedDB getCachedCatalog error:", err);
  }

  return null;
}

async function saveCachedCatalog(catalogObj) {
  if (!catalogObj || !Array.isArray(catalogObj.items)) return;
  inMemoryCatalog = catalogObj;

  // Save to IndexedDB with durable oncomplete
  try {
    const db = await getDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(catalogObj, CACHE_KEY);
      tx.oncomplete = () => {
        console.log(`[ReleaseList] Persisted ${catalogObj.items.length} releases to IndexedDB.`);
        resolve(true);
      };
      tx.onerror = () => reject(tx.error || new Error("IndexedDB write tx error"));
      tx.onabort = () => reject(tx.error || new Error("IndexedDB write tx abort"));
    });
  } catch (err) {
    console.warn("[ReleaseList] IndexedDB write error:", err);
  }
}

async function clearCachedCatalog() {
  inMemoryCatalog = null;
  inMemorySavedUris = null;
  cachedSearchQuery = null;
  cachedOnlySaved = null;
  cachedActiveTypes = null;
  cachedDateRange = null;
  cachedCustomStartDate = null;
  cachedCustomEndDate = null;
  cachedSortOrder = null;
  cachedVisibleCount = INITIAL_BATCH_SIZE;
  cachedScrollTop = 0;
  if (typeof STORAGE_KEYS !== "undefined") {
    [
      STORAGE_KEYS.SEARCH_QUERY,
      STORAGE_KEYS.ONLY_SAVED,
      STORAGE_KEYS.ACTIVE_TYPES,
      STORAGE_KEYS.DATE_RANGE,
      STORAGE_KEYS.CUSTOM_START_DATE,
      STORAGE_KEYS.CUSTOM_END_DATE,
      STORAGE_KEYS.SORT_ORDER,
    ].forEach((k) => {
      if (k) removeSessionItem(k);
    });
  }
  // Completely delete the physical database from disk on cache clear
  await deleteDB();
  try {
    localStorage.removeItem("release-list:cache:v1");
  } catch (err) {}
}

async function getCachedSavedAlbumUris() {
  if (inMemorySavedUris && inMemorySavedUris instanceof Set && inMemorySavedUris.size > 0) {
    return inMemorySavedUris;
  }
  try {
    const db = await getDB();
    const data = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SAVED_ALBUMS_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error("Failed to read saved album cache"));
    });
    if (data && Array.isArray(data)) {
      inMemorySavedUris = new Set(data);
      return inMemorySavedUris;
    }
  } catch (err) {
    console.warn("[ReleaseList] getCachedSavedAlbumUris error:", err);
  }
  return inMemorySavedUris || new Set();
}

async function saveCachedSavedAlbumUris(urisSet) {
  if (!urisSet) return;
  inMemorySavedUris = urisSet instanceof Set ? urisSet : new Set(urisSet);
  try {
    const db = await getDB();
    const arr = Array.from(urisSet);
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(arr, SAVED_ALBUMS_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn("[ReleaseList] saveCachedSavedAlbumUris error:", err);
  }
}

async function fetchSavedAlbumUris() {
  const uris = new Set();
  try {
    if (Spicetify.Platform?.LibraryAPI?.getContents) {
      let offset = 0;
      let total = Infinity;
      const limit = 50000;
      while (offset < total) {
        const res = await Spicetify.Platform.LibraryAPI.getContents({
          filters: ["0"], // Saved albums in library
          sortOrder: "1",
          limit,
          offset,
        });
        if (!res || !res.items || res.items.length === 0) break;
        for (const item of res.items) {
          if (item.uri && item.uri.startsWith("spotify:album:")) {
            uris.add(item.uri);
          }
        }
        total = res.totalLength ?? res.total ?? uris.size;
        offset += limit;
      }
    }
  } catch (err) {
    console.warn("[ReleaseList] fetchSavedAlbumUris error:", err);
  }
  return uris;
}

function onLibraryAlbumsChanged(callback) {
  const events = Spicetify.Platform?.LibraryAPI?.getEvents?.();
  if (typeof events?.addListener !== "function") return () => {};
  let timer = null;
  const handler = (event) => {
    if (event?.data?.list && event.data.list !== "albums") return;
    clearTimeout(timer);
    timer = setTimeout(callback, 500);
  };
  events.addListener("update", handler);
  return () => {
    clearTimeout(timer);
    events.removeListener("update", handler);
  };
}

// ---------------------------------------------------------------------------
// 2. Constants & Settings Helpers
// ---------------------------------------------------------------------------
const STORAGE_KEYS = {
  SETTINGS: "release-list:settings",
  SEARCH_QUERY: "release-list:search-query",
  ONLY_SAVED: "release-list:only-saved",
  ACTIVE_TYPES: "release-list:active-types",
  DATE_RANGE: "release-list:date-range",
  CUSTOM_START_DATE: "release-list:custom-start-date",
  CUSTOM_END_DATE: "release-list:custom-end-date",
  SORT_ORDER: "release-list:sort-order",
  UPCOMING_COLLAPSED: "release-list:upcoming-collapsed",
  SHOW_HIDDEN: "release-list:show-hidden",
};

// Releases list one artist, so the hidden list matches them by that artist and the release itself
const releaseArtistKey = (r) => hiddenArtistKey(r.artist?.uri, r.artist?.name);
const describeRelease = (r) => ({ key: releaseArtistKey(r), artist: r.artist?.name || "", titles: [[r.title, r.trackCount]] });

const DAY_MS = 86400000;
const INITIAL_BATCH_SIZE = 40;
const LOAD_MORE_STEP = 40;

const RELEASE_TYPES = ["album", "ep", "single"];
const isReleaseType = (t) => RELEASE_TYPES.includes(t);

// Spotify files EPs under singles; a "single" with this many tracks is treated as an EP
const EP_MIN_TRACKS = 4;

const TYPE_PLURALS = { album: "Albums", ep: "EPs", single: "Singles" };

const TYPE_ORDER_INDEX = {
  album: 0,
  ep: 1,
  single: 2,
};

const DEFAULT_SETTINGS = {
  defaultRange: 30, // days (0 = All Time)
  sortOrder: "newest", // 'newest' | 'oldest'
  groupBy: "date", // 'date' | 'date_type' | 'type'
  releasesOrder: "artist", // 'artist' | 'album-group' | 'time'
  groupColors: {
    album: "#e0b766",
    ep: "#6ec6d8",
    single: "#bc8edd",
  },
  syncWindowDays: 180, // Track up to 6 months of releases (0 = All Time)
  allowedTypes: RELEASE_TYPES, // release types enabled
};

// Optional push of the synced catalog to a Spicetify Library container.
// The URL is shared with Random Library, which pushes the saved albums.
const STORAGE_WEB_SYNC_URL = "spicetify-library:url";

function getWebSyncUrl() {
  try {
    return (localStorage.getItem(STORAGE_WEB_SYNC_URL) || "").trim().replace(/\/+$/, "");
  } catch (e) {
    return "";
  }
}

// "push" for the sync port, "read-only" for the public site, "unreachable" otherwise.
// The public site refuses the CORS preflight a PUT needs but still serves reads.
let webSyncModeCache = { url: "", mode: null };
async function getWebSyncMode(baseUrl = getWebSyncUrl()) {
  if (!baseUrl) return null;
  if (webSyncModeCache.url === baseUrl && webSyncModeCache.mode) return webSyncModeCache.mode;
  let mode = "unreachable";
  try {
    await fetch(`${baseUrl}/api/releases`, { method: "OPTIONS" });
    mode = "push";
  } catch {
    try {
      if ((await fetch(`${baseUrl}/api/sync/releases`)).ok) mode = "read-only";
    } catch {}
  }
  if (mode !== "unreachable") webSyncModeCache = { url: baseUrl, mode };
  return mode;
}

// notify: report the outcome even on success (manual sync)
async function pushReleasesToWeb(releases, settings, notify = false) {
  const baseUrl = getWebSyncUrl();
  if (!baseUrl || !releases?.length) {
    if (notify) Spicetify.showNotification?.(baseUrl ? "No releases to sync yet." : "Set a Web Sync address first.", true);
    return;
  }
  if ((await getWebSyncMode(baseUrl)) === "read-only") {
    if (notify) Spicetify.showNotification?.("This address is read-only. Pushes need the sync port address.", true);
    return;
  }

  const toWeb = (r) => ({
    uri: r.uri,
    name: r.title,
    artist: r.artist?.name || "",
    artistUri: r.artist?.uri || "",
    imageUrl: r.imageURL || "",
    type: r.type,
    releaseDate: r.dateStr || "",
    trackCount: r.trackCount || 0,
  });
  const items = releases.map(toWeb);
  const catalog = inMemoryCatalog;

  try {
    const res = await fetch(`${baseUrl}/api/releases`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: "spotify",
        items,
        settings: {
          groupColors: settings?.groupColors,
          groupBy: settings?.groupBy,
          releasesOrder: settings?.releasesOrder,
          defaultRange: settings?.defaultRange,
          sortOrder: settings?.sortOrder,
          allowedTypes: settings?.allowedTypes,
        },
        sync: {
          artistTotals: catalog?.artistTotals || {},
          preReleases: (catalog?.preReleases || []).map(toWeb),
          preReleaseCheckedAt: catalog?.preReleaseCheckedAt || 0,
        },
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    // Remember the server's copy is this device's own, so it is not loaded back
    const { syncedAt } = await res.json().catch(() => ({}));
    // A sync may have replaced the catalog during the push, so mark the current one
    const current = inMemoryCatalog;
    if (current && Date.parse(syncedAt) > 0) {
      current.serverSyncedAt = Math.max(current.serverSyncedAt || 0, Date.parse(syncedAt));
      saveCachedCatalog(current).catch(() => {});
    }
    if (notify) Spicetify.showNotification?.(`Synced ${items.length} releases to the web.`);
  } catch (err) {
    console.warn("[ReleaseList] Web sync failed:", err);
    if (notify) Spicetify.showNotification?.(`Web sync failed: ${err.message || err}`, true);
  }
}

// Loads the catalog another device pushed when it is newer than this device's.
// Returns the new catalog, or null when there is nothing newer.
// canApply is checked before the catalog is replaced, so a sync that started meanwhile wins.
async function pullCatalogFromWeb(canApply = () => true) {
  const baseUrl = getWebSyncUrl();
  if (!baseUrl) return null;
  try {
    const local = inMemoryCatalog;
    const localTime = Math.max(local?.serverSyncedAt || 0, local?.timestamp || 0);
    if (localTime > 0) {
      const metaRes = await fetch(`${baseUrl}/api/meta`);
      if (metaRes.ok) {
        const meta = await metaRes.json();
        const remoteAt = Date.parse(meta?.releases?.syncedAt) || 0;
        if (remoteAt <= localTime) return null;
      }
    }
    const res = await fetch(`${baseUrl}/api/sync/releases`);
    if (!res.ok) return null;
    const snapshot = await res.json();
    const syncedAt = Date.parse(snapshot?.syncedAt) || 0;
    if (!Array.isArray(snapshot.items) || !snapshot.items.length || syncedAt <= localTime) return null;

    const fromWeb = (r, extra = {}) => {
      const { time, dateStr } = parseReleaseDate(r.releaseDate);
      return {
        uri: r.uri,
        id: r.uri.split(":").pop(),
        title: r.name,
        artist: { name: r.artist, uri: r.artistUri },
        imageURL: r.imageUrl,
        dateStr,
        time,
        type: r.type,
        trackCount: r.trackCount || 0,
        ...extra,
      };
    };
    const sync = snapshot.sync || {};
    const artistTotals = sync.artistTotals || {};
    const catalog = {
      timestamp: syncedAt,
      serverSyncedAt: syncedAt,
      artistCount: Object.keys(artistTotals).length || local?.artistCount || 0,
      artistTotals,
      lastSync: local?.lastSync,
      loadedFromWeb: true,
      items: snapshot.items.map((r) => fromWeb(r)).sort((a, b) => b.time - a.time),
      preReleases: (sync.preReleases || []).map((r) => fromWeb(r, { preRelease: true })),
      preReleaseCheckedAt: sync.preReleaseCheckedAt || 0,
      preReleaseChecks: local?.preReleaseChecks,
    };
    if (!canApply()) return null;
    await saveCachedCatalog(catalog);
    return catalog;
  } catch (err) {
    console.warn("[ReleaseList] Could not load releases from the web:", err);
    return null;
  }
}

function getStoredJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function setStoredJSON(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.error("[ReleaseList] Storage error:", e);
  }
}

// Formatters are expensive to construct, so build them once
const FULL_DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
});
const WEEKDAY_FORMAT = new Intl.DateTimeFormat("en-US", { weekday: "long" });
const SHORT_DAY_FORMAT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const COLLATOR = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });

function formatDate(dateObj) {
  return FULL_DATE_FORMAT.format(dateObj);
}

function parseReleaseDate(dateStr) {
  if (!dateStr || typeof dateStr !== "string") return { time: 0, dateStr: "" };
  const clean = dateStr.split("T")[0].trim();
  const parts = clean.split("-").map(Number);
  const year = parts[0];
  const month = parts[1] != null && !isNaN(parts[1]) ? parts[1] - 1 : 0;
  const day = parts[2] != null && !isNaN(parts[2]) ? parts[2] : 1;

  if (isNaN(year) || year <= 0) return { time: 0, dateStr: clean };

  // Midday local time (12:00:00) avoids UTC midnight timezone regressions and DST boundary shifts
  const localDate = new Date(year, month, day, 12, 0, 0);
  return {
    time: localDate.getTime(),
    dateStr: clean,
  };
}

function getDayHeader(timeMs, now = Date.now(), dateStr = "") {
  let target;
  if (dateStr) {
    const parsed = parseReleaseDate(dateStr);
    target = new Date(parsed.time || timeMs);
  } else {
    target = new Date(timeMs);
  }
  const nowDate = new Date(now);

  const targetDayStart = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  const nowDayStart = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()).getTime();

  const diffDays = Math.round((nowDayStart - targetDayStart) / DAY_MS);

  if (diffDays === 0) return `Today, ${SHORT_DAY_FORMAT.format(target)}`;
  if (diffDays === 1) return `Yesterday, ${SHORT_DAY_FORMAT.format(target)}`;
  if (diffDays > 1 && diffDays <= 6) {
    return `${WEEKDAY_FORMAT.format(target)}, ${SHORT_DAY_FORMAT.format(target)}`;
  }
  return formatDate(target);
}

function formatAgo(time) {
  const minutes = Math.max(0, Math.round((Date.now() - time) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 48 * 60) return `${Math.round(minutes / 60)} h ago`;
  return `${Math.round(minutes / 1440)} days ago`;
}

function normalizeType(rawType, trackCount = 0) {
  const t = String(rawType || "").toUpperCase();
  if (t.includes("COMPILATION") || t.includes("APPEARS_ON")) return null;
  if (t === "EP") return "ep";
  if (t.includes("SINGLE") || t.includes("EP")) return trackCount >= EP_MIN_TRACKS ? "ep" : "single";
  return "album";
}

function getTypeColor(type, groupColors) {
  return groupColors?.[type] || DEFAULT_SETTINGS.groupColors[type] || DEFAULT_SETTINGS.groupColors.album;
}

// ---------------------------------------------------------------------------
// 3. Data Fetching Layer (Polite Rate-Limited Concurrency)
// ---------------------------------------------------------------------------
async function fetchFollowedArtists() {
  try {
    const config = {
      filters: ["1"], // 1 = Artists
      sortOrder: ["0"],
      textFilter: "",
      offset: 0,
      limit: 50000,
    };
    const artists = await Spicetify.Platform.LibraryAPI.getContents(config);
    return artists?.items || [];
  } catch (err) {
    console.error("[ReleaseList] Failed to fetch followed artists:", err);
    return [];
  }
}

const DISCOGRAPHY_PAGE_SIZE = 100;

// Spotify rate limits arrive in bursts, so one 429 pauses every worker instead of only the request that hit it.
// Each further 429 on the same request waits longer before that request gives up.
const RATE_LIMIT_BACKOFF_MS = [5000, 15000, 30000];
let rateLimitedUntil = 0;
let rateLimitPauses = 0;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function isRateLimitText(text) {
  const t = String(text || "").toLowerCase();
  return t.includes("429") || t.includes("rate limit") || t.includes("too many requests");
}

// GraphQL request that shares the rate-limit pause across workers.
// pick(data) returns the result, or undefined when the response holds nothing usable.
// Returns { value }, or { error } with a short reason when the request fails after retries.
async function requestWithBackoff(definition, variables, pick, retries = 2) {
  let attempt = 0;
  let rateLimitHits = 0;

  while (true) {
    const wait = rateLimitedUntil - Date.now();
    if (wait > 0) await sleep(wait);

    let reason;
    try {
      const { data, errors } = await Spicetify.GraphQL.Request(definition, variables);
      const rateLimited = (errors || []).some((e) => isRateLimitText(e?.message) || isRateLimitText(e?.extensions?.code));
      // Spotify can report errors for one field and still return the rest; use it when present
      const value = rateLimited ? undefined : pick(data);
      if (value !== undefined) return { value };
      const first = errors?.[0] || {};
      reason = rateLimited ? "429" : String(first.message || first.extensions?.code || "empty response");
    } catch (e) {
      // Spotify's HttpResponseError stringifies to its name only; the status lives on the object
      const status = e?.status ?? e?.code ?? e?.response?.status ?? "";
      reason = [e?.name, status, e?.message].filter(Boolean).join(" ") || String(e || "request failed");
    }

    if (isRateLimitText(reason)) {
      if (rateLimitHits >= RATE_LIMIT_BACKOFF_MS.length) return { error: "rate limited (429)" };
      const until = Date.now() + RATE_LIMIT_BACKOFF_MS[rateLimitHits++];
      if (until > rateLimitedUntil) {
        // Count a pause once, not once per worker caught in the same burst
        if (rateLimitedUntil <= Date.now()) rateLimitPauses++;
        rateLimitedUntil = until;
      }
      continue;
    }

    if (attempt >= retries) {
      console.warn("[ReleaseList] Request failed:", definition.name, variables?.uri, reason);
      return { error: reason.slice(0, 100) };
    }
    attempt++;
    await sleep(attempt * 600);
  }
}

// One page of an artist's discography; { error } with a short reason when the request fails after retries
async function fetchDiscographyPage(artistUri, offset) {
  const result = await requestWithBackoff(
    {
      name: "queryArtistDiscographyAll",
      operation: "query",
      sha256Hash: "9380995a9d4663cbcb5113fef3c6aabf70ae6d407ba61793fd01e2a1dd6929b0",
      value: null,
    },
    { uri: artistUri, offset, limit: DISCOGRAPHY_PAGE_SIZE },
    (data) => data?.artistUnion?.discography?.all || undefined
  );
  if (result.error) return result;
  const all = result.value;
  const groups = all.items || [];
  return {
    releases: groups.flatMap((group) => group.releases?.items || []),
    groupCount: groups.length,
    total: typeof all.totalCount === "number" ? all.totalCount : null,
  };
}

// Upcoming (pre-save) releases are only on the artist overview, at most one per artist
const PRE_RELEASE_CHECK_DAYS = 1;
// The check takes one slow request per artist, so each day covers a seventh of them
const PRE_RELEASE_SPREAD_DAYS = 7;

// When each artist was last checked; a catalog saved without these times had everyone checked at once
function preReleaseCheckTimes(artists, catalog) {
  const saved = catalog?.preReleaseChecks;
  const fallback = catalog?.preReleaseCheckedAt || 0;
  return Object.fromEntries(artists.map((a) => [a.uri, saved ? saved[a.uri] || 0 : fallback]));
}

// Artists to check now: the longest unchecked seventh, plus those with a known upcoming release,
// whose date can change. Everyone on a full sync or when no check has run yet.
function preReleaseCheckBatch(artists, catalog, full) {
  if (full || !catalog?.preReleaseCheckedAt) return artists;
  const times = preReleaseCheckTimes(artists, catalog);
  const upcoming = new Set((catalog.preReleases || []).map((r) => r.artist?.uri));
  const known = artists.filter((a) => upcoming.has(a.uri));
  const oldest = artists.filter((a) => !upcoming.has(a.uri)).sort((a, b) => times[a.uri] - times[b.uri]);
  return [...known, ...oldest.slice(0, Math.ceil(artists.length / PRE_RELEASE_SPREAD_DAYS))];
}

function largestCover(coverArt) {
  return coverArt?.sources?.reduce((max, src) => (src.width > max.width ? src : max), { width: 0, url: "" })?.url || "";
}

// Returns { fieldSeen, raw, release } or { error }; release is null when the artist has nothing upcoming
async function fetchArtistPreRelease(artist) {
  const definition = Spicetify.GraphQL.Definitions?.queryArtistOverview || {
    name: "queryArtistOverview",
    operation: "query",
    sha256Hash: "ae0e2958a4ab645b35ca19ac04d0495ae12d9c5d7b7286217674801a9aab281a",
    value: null,
  };
  const result = await requestWithBackoff(
    definition,
    { uri: artist.uri, locale: "", includePrerelease: true },
    (data) => data?.artistUnion || undefined
  );
  if (result.error) return result;

  const union = result.value;
  const key = Object.keys(union).find((k) => /^prerelease/i.test(k));
  const pre = key ? union[key] : null;
  if (!pre) return { fieldSeen: Boolean(key), raw: null, release: null };

  const content = pre.preReleaseContent || pre.content || pre;
  const uri = pre.uri || content.uri || "";
  const rawDate = pre.releaseDate?.isoString || content.releaseDate?.isoString || content.date?.isoString || "";
  const { time, dateStr } = parseReleaseDate(rawDate);
  const release = uri
    ? {
        uri,
        id: uri.split(":").pop(),
        title: content.name || "Upcoming release",
        artist: { name: artist.name, uri: artist.uri },
        imageURL: largestCover(content.coverArt),
        dateStr,
        time,
        type: normalizeType(content.type, content.tracks?.totalCount || 0) || "album",
        trackCount: content.tracks?.totalCount || 0,
        preRelease: true,
      }
    : null;
  return { fieldSeen: true, raw: JSON.stringify(pre).slice(0, 400), release };
}

// Paged discography; most artists fit in one request.
// knownTotal is the release count from the last complete sync: when it still matches, nothing
// was added or removed, so only the first page is fetched.
// Returns { releases, total, complete, requests }, or { error } when the first page fails.
async function fetchArtistReleasesGraphQL(artistUri, knownTotal = null, pacingDelayMs = 80) {
  const releases = [];
  let offset = 0;
  let total = null;
  let requests = 0;

  while (true) {
    const page = await fetchDiscographyPage(artistUri, offset);
    // A failed later page keeps what was fetched, marked incomplete so the next sync retries
    if (page.error) return offset === 0 ? { error: page.error } : { releases, total, complete: false, requests };

    requests++;
    releases.push(...page.releases);
    total = page.total;
    offset += page.groupCount;

    const unchanged = total !== null && total === knownTotal;
    const lastPage = page.groupCount < DISCOGRAPHY_PAGE_SIZE || (total !== null && offset >= total);
    if (unchanged || lastPage) return { releases, total, complete: true, requests };

    await new Promise((r) => setTimeout(r, pacingDelayMs));
  }
}

// Controlled concurrency pool (3 workers, 80ms delay) with abort capability
async function runConcurrentPool(items, concurrencyLimit, fn, onProgress, pacingDelayMs = 80, shouldAbort = () => false) {
  const results = [];
  let index = 0;
  let finished = 0;

  const workers = new Array(concurrencyLimit).fill(0).map(async () => {
    while (index < items.length) {
      if (shouldAbort()) break;
      const curIndex = index++;
      try {
        const res = await fn(items[curIndex], curIndex);
        results[curIndex] = res;
      } catch (err) {
        results[curIndex] = null;
      } finally {
        finished++;
        if (onProgress && !shouldAbort()) onProgress(finished, items.length);
        if (pacingDelayMs > 0 && !shouldAbort()) {
          await new Promise((r) => setTimeout(r, pacingDelayMs));
        }
      }
    }
  });

  await Promise.all(workers);
  return results;
}

// ---------------------------------------------------------------------------
// 4. React Components
// ---------------------------------------------------------------------------

const ReleaseCard = React.memo(function ReleaseCard({ release, groupColors, isSaved = false, onToggleSave = null, compact = false }) {
  const openRelease = () => {
    const [, kind, id] = release.uri.split(":");
    Spicetify.Platform.History.push({ pathname: `/${release.preRelease ? kind : "album"}/${id}` });
  };
  const openArtist = () => Spicetify.Platform.History.push({ pathname: `/artist/${release.artist.uri.split(":").pop()}` });

  const play = !release.preRelease && h(PlayButton, { uri: release.uri, name: release.title });
  const save = onToggleSave && h(SaveBadge, { saved: isSaved, name: release.title, onToggle: (saved) => onToggleSave(release.uri, saved) });
  const artwork = h(Artwork, { src: release.imageURL, alt: release.title });
  const text = h(
    "div",
    { className: "rl-card-text" },
    h("div", { className: "rl-card-title", title: release.title }, release.title),
    h("div", { className: "rl-card-byline" }, h("div", { className: "rl-card-artist", title: release.artist.name, ...linkProps(openArtist) }, release.artist.name)),
    !compact &&
      h(CardMeta, {
        type: release.type,
        color: getTypeColor(release.type, groupColors),
        parts: [
          release.preRelease ? `Out ${formatCardDate(release.dateStr) || "soon"}` : formatCardDate(release.dateStr),
          release.trackCount > 1 && `${release.trackCount} tracks`,
        ],
      })
  );
  const props = { "data-uri": release.uri, ...linkProps(openRelease) };

  // lbm-small-cover keeps Library Badges' icons small enough for this cover
  if (compact) return h("div", { className: "rl-card rl-single", ...props }, h("div", { className: "rl-card-artwork-wrapper lbm-small-cover" }, artwork), text, save, play);
  return h("div", { className: "rl-card", ...props }, h("div", { className: "rl-card-artwork-wrapper" }, artwork, save, play), text);
});

// Normalize text for resilient search matching (strips accents & diacritics, lowercases)
function normalizeSearchString(str) {
  if (!str) return "";
  return String(str)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\$/g, "s")
    .trim();
}

// Fast search matcher that compiles query once for high-performance batch filtering
function createSearchMatcher(rawQuery) {
  if (!rawQuery || !rawQuery.trim()) return () => true;
  const q = rawQuery.trim();
  const normQuery = normalizeSearchString(q);
  if (!normQuery) return () => true;

  const strippedQuery = normQuery.replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  const compactQuery = normQuery.replace(/[^\p{L}\p{N}]/gu, "");

  return function matches(text) {
    if (!text) return false;
    const normText = normalizeSearchString(text);
    if (normText.includes(normQuery)) return true;

    if (strippedQuery) {
      const strippedText = normText.replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
      if (strippedText.includes(strippedQuery)) return true;
    }

    if (compactQuery) {
      const compactText = normText.replace(/[^\p{L}\p{N}]/gu, "");
      if (compactText.includes(compactQuery)) return true;
    }

    return false;
  };
}

// ---------------------------------------------------------------------------
// Module-level caches for search, filters, pagination, and scroll persistence across navigation
// ---------------------------------------------------------------------------
let cachedSearchQuery = null;
let cachedOnlySaved = null;
let cachedActiveTypes = null;
let cachedDateRange = null;
let cachedCustomStartDate = null;
let cachedCustomEndDate = null;
let cachedSortOrder = null;
let cachedVisibleCount = INITIAL_BATCH_SIZE;
let cachedScrollTop = 0;

function getSessionItem(key, fallback = "") {
  try {
    if (typeof Spicetify !== "undefined" && Spicetify.LocalStorage?.get) {
      const val = Spicetify.LocalStorage.get(key);
      return val !== null && val !== undefined ? val : fallback;
    }
    if (typeof localStorage !== "undefined") {
      const val = localStorage.getItem(key);
      return val !== null && val !== undefined ? val : fallback;
    }
  } catch {}
  return fallback;
}

function setSessionItem(key, val) {
  try {
    if (val === null || val === undefined) {
      removeSessionItem(key);
      return;
    }
    if (typeof Spicetify !== "undefined" && Spicetify.LocalStorage?.set) {
      Spicetify.LocalStorage.set(key, String(val));
      return;
    }
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, String(val));
    }
  } catch {}
}

function removeSessionItem(key) {
  try {
    if (typeof Spicetify !== "undefined" && Spicetify.LocalStorage?.remove) {
      Spicetify.LocalStorage.remove(key);
      return;
    }
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(key);
    }
  } catch {}
}

function getSpotifyScrollContainer() {
  if (typeof document === "undefined") return null;
  const selectors = [
    ".main-view-container__scroll-node [data-overlayscrollbars-viewport]",
    ".main-view-container__scroll-node .os-viewport",
    "[data-overlayscrollbars-viewport]",
    ".os-viewport",
    ".main-view-container__scroll-node",
    ".main-view-container",
    "main",
  ];
  for (const s of selectors) {
    const el = document.querySelector(s);
    if (el && (el.scrollHeight > el.clientHeight || el.scrollTop > 0)) {
      return el;
    }
  }
  for (const s of selectors) {
    const el = document.querySelector(s);
    if (el) return el;
  }
  return document.scrollingElement || document.documentElement || window;
}

// ---------------------------------------------------------------------------
// 5. Main Application Component
// ---------------------------------------------------------------------------
function ReleaseListApp() {
  // Settings State
  const [settings, setSettings] = useState(() => {
    const saved = getStoredJSON(STORAGE_KEYS.SETTINGS, {});
    let allowed = Array.isArray(saved.allowedTypes)
      ? saved.allowedTypes.filter(isReleaseType)
      : DEFAULT_SETTINGS.allowedTypes;
    if (allowed.length === 0) allowed = DEFAULT_SETTINGS.allowedTypes;

    // One-time: EPs used to be part of "single", so keep them visible wherever singles were
    if (!saved.epSplit) {
      if (allowed.includes("single") && !allowed.includes("ep")) allowed = [...allowed, "ep"];
      cachedActiveTypes = null;
      removeSessionItem(STORAGE_KEYS.ACTIVE_TYPES);
      setStoredJSON(STORAGE_KEYS.SETTINGS, {
        ...saved,
        allowedTypes: allowed,
        epSplit: true,
        // Random Library reads these colors, so a customized set needs the EP entry too
        ...(saved.groupColors ? { groupColors: { ...DEFAULT_SETTINGS.groupColors, ...saved.groupColors } } : {}),
      });
    }

    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      epSplit: true,
      // Older versions saved a custom range as the default, which the range can't start from
      defaultRange: saved.defaultRange >= 0 ? saved.defaultRange : DEFAULT_SETTINGS.defaultRange,
      allowedTypes: allowed,
      groupColors: {
        ...DEFAULT_SETTINGS.groupColors,
        ...(saved.groupColors || {}),
      },
    };
  });

  // State (Instantly uses in-memory cache if available, preventing blank flash)
  const [loading, setLoading] = useState(() => !inMemoryCatalog?.items?.length);
  const [syncProgress, setSyncProgress] = useState({ current: 0, total: 0 });
  const [releases, setReleases] = useState(() => inMemoryCatalog?.items || []);
  const [preReleases, setPreReleases] = useState(() => inMemoryCatalog?.preReleases || []);
  const [cacheMeta, setCacheMeta] = useState(() => ({
    timestamp: inMemoryCatalog?.timestamp || 0,
    artistCount: inMemoryCatalog?.artistCount || 0,
    lastSync: inMemoryCatalog?.lastSync,
    loadedFromWeb: Boolean(inMemoryCatalog?.loadedFromWeb),
  }));
  const [upcomingCollapsed, setUpcomingCollapsed] = useState(() => getStoredJSON(STORAGE_KEYS.UPCOMING_COLLAPSED, false));
  const toggleUpcoming = () =>
    setUpcomingCollapsed((prev) => {
      setStoredJSON(STORAGE_KEYS.UPCOMING_COLLAPSED, !prev);
      return !prev;
    });
  const [isCached, setIsCached] = useState(() => Boolean(inMemoryCatalog?.items?.length));

  // Active Filters State (Persisted across navigation and app restarts)
  const [searchQuery, setSearchQuery] = useState(() => {
    if (cachedSearchQuery !== null) return cachedSearchQuery;
    return getSessionItem(STORAGE_KEYS.SEARCH_QUERY, "");
  });
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(searchQuery);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearchQuery(searchQuery), 150);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const [onlySaved, setOnlySaved] = useState(() => {
    if (cachedOnlySaved !== null) return cachedOnlySaved;
    return getSessionItem(STORAGE_KEYS.ONLY_SAVED, "false") === "true";
  });

  const [savedAlbumUris, setSavedAlbumUris] = useState(() => inMemorySavedUris || new Set());

  // Artists hidden in Random Library, left out unless the Hidden button is on
  const { hiddenArtists, changeHidden } = useHiddenArtists(true);
  const restoreArtist = useCallback((uri) => changeHidden({ add: [], remove: [uri] }), [changeHidden]);
  const [showHidden, setShowHidden] = useState(() => Spicetify.LocalStorage.get(STORAGE_KEYS.SHOW_HIDDEN) === "true");
  const toggleShowHidden = useCallback(
    () =>
      setShowHidden((prev) => {
        Spicetify.LocalStorage.set(STORAGE_KEYS.SHOW_HIDDEN, String(!prev));
        return !prev;
      }),
    []
  );

  const [activeTypes, setActiveTypes] = useState(() => {
    if (cachedActiveTypes !== null && Array.isArray(cachedActiveTypes) && cachedActiveTypes.length > 0) {
      return cachedActiveTypes;
    }
    const stored = getSessionItem(STORAGE_KEYS.ACTIVE_TYPES, "");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const valid = parsed.filter(isReleaseType);
          if (valid.length > 0) {
            cachedActiveTypes = valid;
            return valid;
          }
        }
      } catch {}
    }
    const saved = settings.allowedTypes;
    const valid = Array.isArray(saved) ? saved.filter(isReleaseType) : [];
    const fallback = valid.length > 0 ? valid : RELEASE_TYPES;
    cachedActiveTypes = fallback;
    return fallback;
  });

  const [dateRange, setDateRange] = useState(() => {
    if (cachedDateRange !== null) return cachedDateRange;
    const stored = getSessionItem(STORAGE_KEYS.DATE_RANGE, "");
    const parsed = parseDateRange(stored);
    if (parsed !== null) {
      cachedDateRange = parsed;
      return parsed;
    }
    const fallback = parseDateRange(settings.defaultRange) ?? 30;
    cachedDateRange = fallback;
    return fallback;
  });

  const [customStartDate, setCustomStartDate] = useState(() => {
    if (cachedCustomStartDate !== null) return cachedCustomStartDate;
    return getSessionItem(STORAGE_KEYS.CUSTOM_START_DATE, "");
  });

  const [customEndDate, setCustomEndDate] = useState(() => {
    if (cachedCustomEndDate !== null) return cachedCustomEndDate;
    return getSessionItem(STORAGE_KEYS.CUSTOM_END_DATE, "");
  });

  const [sortOrder, setSortOrder] = useState(() => {
    if (cachedSortOrder !== null) return cachedSortOrder;
    const stored = getSessionItem(STORAGE_KEYS.SORT_ORDER, "");
    if (stored === "newest" || stored === "oldest") {
      cachedSortOrder = stored;
      return stored;
    }
    const fallback = settings.sortOrder || "newest";
    cachedSortOrder = fallback;
    return fallback;
  });

  // Pagination / Lazy Rendering State (Restores previous count across navigation)
  const [visibleCount, setVisibleCount] = useState(() => cachedVisibleCount || INITIAL_BATCH_SIZE);

  // Synchronize state with module-level caches and persistent storage
  useEffect(() => {
    cachedSearchQuery = searchQuery;
    if (searchQuery) setSessionItem(STORAGE_KEYS.SEARCH_QUERY, searchQuery);
    else removeSessionItem(STORAGE_KEYS.SEARCH_QUERY);
  }, [searchQuery]);

  useEffect(() => {
    cachedOnlySaved = onlySaved;
    setSessionItem(STORAGE_KEYS.ONLY_SAVED, String(onlySaved));
  }, [onlySaved]);

  useEffect(() => {
    cachedActiveTypes = activeTypes;
    setSessionItem(STORAGE_KEYS.ACTIVE_TYPES, JSON.stringify(activeTypes));
  }, [activeTypes]);

  useEffect(() => {
    cachedDateRange = dateRange;
    setSessionItem(STORAGE_KEYS.DATE_RANGE, String(dateRange));
  }, [dateRange]);

  useEffect(() => {
    cachedCustomStartDate = customStartDate;
    if (customStartDate) setSessionItem(STORAGE_KEYS.CUSTOM_START_DATE, customStartDate);
    else removeSessionItem(STORAGE_KEYS.CUSTOM_START_DATE);
  }, [customStartDate]);

  useEffect(() => {
    cachedCustomEndDate = customEndDate;
    if (customEndDate) setSessionItem(STORAGE_KEYS.CUSTOM_END_DATE, customEndDate);
    else removeSessionItem(STORAGE_KEYS.CUSTOM_END_DATE);
  }, [customEndDate]);

  useEffect(() => {
    cachedSortOrder = sortOrder;
    setSessionItem(STORAGE_KEYS.SORT_ORDER, sortOrder);
  }, [sortOrder]);

  useEffect(() => {
    cachedVisibleCount = visibleCount;
  }, [visibleCount]);

  // Scroll Position Tracking and Restoration across navigation
  const hasRestoredScroll = useRef(false);
  useEffect(() => {
    let scrollEl = null;
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          if (scrollEl) {
            cachedScrollTop = scrollEl.scrollTop;
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    const timer = setTimeout(() => {
      scrollEl = getSpotifyScrollContainer();
      if (scrollEl && typeof scrollEl.addEventListener === "function") {
        scrollEl.addEventListener("scroll", handleScroll, { passive: true });
        if (cachedScrollTop > 0 && !hasRestoredScroll.current) {
          scrollEl.scrollTop = cachedScrollTop;
          hasRestoredScroll.current = true;
        }
      }
    }, 40);

    return () => {
      clearTimeout(timer);
      if (scrollEl && typeof scrollEl.removeEventListener === "function") {
        if (scrollEl.scrollTop > 0) {
          cachedScrollTop = scrollEl.scrollTop;
        }
        scrollEl.removeEventListener("scroll", handleScroll);
      }
    };
  }, []);

  // Settings Modal State
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [webSyncUrl, setWebSyncUrl] = useState(getWebSyncUrl);
  const [webSyncMode, setWebSyncMode] = useState(null);

  useEffect(() => {
    if (!showSettingsModal) return;
    let cancelled = false;
    setWebSyncMode(null);
    const timer = setTimeout(async () => {
      const mode = await getWebSyncMode(webSyncUrl);
      if (!cancelled) setWebSyncMode(mode);
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [webSyncUrl, showSettingsModal]);

  const isSyncingRef = useRef(false);
  const abortSyncRef = useRef(false);

  // Clean up running sync on unmount to prevent worker leaks
  useEffect(() => {
    return () => {
      abortSyncRef.current = true;
      isSyncingRef.current = false;
    };
  }, []);

  // Save Settings helper
  const updateSettings = (newPartial) => {
    setSettings((prev) => {
      const updated = {
        ...prev,
        ...newPartial,
        groupColors: {
          ...(prev.groupColors || DEFAULT_SETTINGS.groupColors),
          ...(newPartial.groupColors || {}),
        },
      };
      setStoredJSON(STORAGE_KEYS.SETTINGS, updated);
      return updated;
    });
  };

  const applyCatalog = (catalog) => {
    setReleases((prev) => (prev === catalog.items ? prev : catalog.items));
    setPreReleases((prev) => (prev === (catalog.preReleases || []) ? prev : catalog.preReleases || []));
    setCacheMeta({
      timestamp: catalog.timestamp,
      artistCount: catalog.artistCount || 0,
      lastSync: catalog.lastSync,
      loadedFromWeb: Boolean(catalog.loadedFromWeb),
    });
    setIsCached(true);
  };

  // Sync / Load Releases (Checks In-Memory & IndexedDB FIRST)
  const loadReleases = useCallback(async (forceRefresh = false) => {
    // 1. Check Persistent Cache if not forcing manual refresh
    if (!forceRefresh) {
      const cached = await getCachedCatalog();
      if (cached && Array.isArray(cached.items) && cached.items.length > 0) {
        if (!cached._healed) {
          // Heal cached items: old UTC midnight timestamps, and EPs cached as singles
          let wasHealed = false;
          const healedItems = cached.items.map((item) => {
            let healed = item;
            if (item?.dateStr) {
              const { time } = parseReleaseDate(item.dateStr);
              if (time > 0 && time !== item.time) healed = { ...healed, time };
            }
            if (item?.type === "single" && item.trackCount >= EP_MIN_TRACKS) healed = { ...healed, type: "ep" };
            if (healed !== item) wasHealed = true;
            return healed;
          });

          if (wasHealed) {
            healedItems.sort((a, b) => b.time - a.time);
            cached.items = healedItems;
            saveCachedCatalog(cached).catch(() => {});
          }
          cached._healed = true;
        }

        applyCatalog(cached);
        setLoading(false);
        // Another device may have synced since; its catalog replaces this one when newer
        pullCatalogFromWeb(() => !isSyncingRef.current).then((pulled) => pulled && applyCatalog(pulled));
        return;
      }

      // 2. No local catalog yet: load the one another device pushed
      const pulled = await pullCatalogFromWeb(() => !isSyncingRef.current);
      if (pulled) {
        applyCatalog(pulled);
        setLoading(false);
        return;
      }
    }

    // 3. Otherwise run sync
    await refreshCatalog();
  }, [settings.syncWindowDays]);

  // A read-only Web Sync address means another device keeps the catalog current, so load its copy
  const handleRefresh = async () => {
    if ((await getWebSyncMode()) !== "read-only") return refreshCatalog();
    if (isSyncingRef.current) return;
    setLoading(true);
    try {
      const pulled = await pullCatalogFromWeb(() => !isSyncingRef.current);
      if (pulled) {
        applyCatalog(pulled);
        Spicetify.showNotification?.(`Loaded ${pulled.items.length} releases from the web.`);
      } else {
        Spicetify.showNotification?.("No newer releases on the web.");
      }
    } finally {
      setLoading(false);
    }
  };

  // full: page every discography again instead of only the artists whose release count changed
  const refreshCatalog = async ({ windowDays: overrideSyncWindow = null, full = false } = {}) => {
    if (isSyncingRef.current) {
      Spicetify.showNotification?.("Release sync is already in progress...");
      return;
    }
    isSyncingRef.current = true;
    abortSyncRef.current = false;
    try {
      setLoading(true);
      const artists = await fetchFollowedArtists();
      if (!artists || artists.length === 0) {
        console.warn("[ReleaseList] Followed artists returned empty. Keeping existing cached releases.");
        if (inMemoryCatalog?.items?.length) {
          setReleases(inMemoryCatalog.items);
        }
        Spicetify.showNotification?.("Could not load followed artists. Check connection.", true);
        setLoading(false);
        return;
      }

      let lastProgressAt = 0;
      const reportProgress = (next) => {
        const now = Date.now();
        if (next.current === 0 || next.current >= next.total || now - lastProgressAt >= 150) {
          lastProgressAt = now;
          setSyncProgress(next);
        }
      };
      reportProgress({ current: 0, total: artists.length });

      // Window cutoff (default 180 days / 6 months; 0 = All Time complete discographies)
      const windowDays = overrideSyncWindow !== null ? overrideSyncWindow : (settings.syncWindowDays ?? 180);
      const cutoffTime = windowDays > 0 ? Date.now() - windowDays * DAY_MS : 0;

      const previousTotals = inMemoryCatalog?.artistTotals || {};
      const previousUris = new Set((inMemoryCatalog?.items || []).map((r) => r.uri));
      const artistTotals = {};
      const startedAt = Date.now();
      const stats = { requests: 0, changed: 0, failed: 0 };
      rateLimitPauses = 0;
      const failures = new Map(); // reason -> { count, sample artists }

      // Controlled concurrency (3 workers, 80ms pacing delay) with abort capability
      const discographyArrays = await runConcurrentPool(
        artists,
        3,
        async (artist) => {
          const knownTotal = full ? null : previousTotals[artist.uri] ?? null;
          const result = await fetchArtistReleasesGraphQL(artist.uri, knownTotal);
          if (result.error) {
            stats.failed++;
            const failure = failures.get(result.error) || { reason: result.error, count: 0, sample: "" };
            failure.count++;
            if (failure.count <= 6) failure.sample += (failure.sample ? ", " : "") + artist.name;
            failures.set(result.error, failure);
            // Keep the old count so a failed request does not force a full fetch next time
            if (previousTotals[artist.uri] != null) artistTotals[artist.uri] = previousTotals[artist.uri];
            return null;
          }
          stats.requests += result.requests;
          if (knownTotal !== null && result.total !== knownTotal) stats.changed++;
          if (result.complete && result.total !== null) artistTotals[artist.uri] = result.total;
          const mapped = [];

          for (const item of result.releases) {
            const rawDate = item.date?.isoString || item.date?.year || "";
            const { time: timeMs, dateStr: cleanDateStr } = parseReleaseDate(rawDate);

            // Discard releases older than the sync window
            if (cutoffTime > 0 && timeMs > 0 && timeMs < cutoffTime) {
              continue;
            }

            const trackCount = item.tracks?.totalCount || 1;
            const releaseType = normalizeType(item.type, trackCount);
            if (!releaseType) {
              continue; // Exclude compilation, appears_on, and unrecognized types
            }

            const coverUrl =
              item.coverArt?.sources?.reduce((max, src) => (src.width > max.width ? src : max), { width: 0, url: "" })?.url ||
              "";

            mapped.push({
              uri: item.uri,
              id: item.uri.split(":").pop(),
              title: item.name,
              artist: {
                name: artist.name,
                uri: artist.uri,
              },
              imageURL: coverUrl,
              dateStr: cleanDateStr,
              time: timeMs,
              type: releaseType,
              trackCount,
            });
          }
          return mapped;
        },
        (done, total) => {
          reportProgress({ current: done, total });
        },
        80,
        () => abortSyncRef.current
      );

      if (abortSyncRef.current) {
        console.log("[ReleaseList] Sync was cancelled or unmounted.");
        return;
      }

      const followedUris = new Set(artists.map((a) => a.uri));
      const preReleases = (inMemoryCatalog?.preReleases || []).filter((r) => followedUris.has(r.artist?.uri));

      const flattened = discographyArrays.filter(Boolean).flat();

      // Deduplicate releases by URI, seeding with existing releases so partial syncs never drop catalog data.
      // Releases from artists that are no longer followed are dropped.
      const uniqueMap = new Map();
      if (Array.isArray(inMemoryCatalog?.items)) {
        inMemoryCatalog.items.forEach((r) => {
          if (r?.uri && followedUris.has(r.artist?.uri)) uniqueMap.set(r.uri, r);
        });
      }
      flattened.forEach((r) => {
        if (r?.uri) {
          uniqueMap.set(r.uri, r);
        }
      });
      const allUnique = Array.from(uniqueMap.values()).sort((a, b) => b.time - a.time);

      // Save to persistent IndexedDB & memory cache
      const now = Date.now();
      const catalogObj = {
        timestamp: now,
        artistCount: artists.length,
        artistTotals,
        lastSync: {
          ...stats,
          rateLimitPauses,
          preRelease: inMemoryCatalog?.lastSync?.preRelease || null,
          seconds: Math.round((now - startedAt) / 1000),
          full: full || Object.keys(previousTotals).length === 0,
          failReasons: [...failures.values()].sort((a, b) => b.count - a.count).slice(0, 3),
        },
        items: allUnique,
        preReleases,
        preReleaseCheckedAt: inMemoryCatalog?.preReleaseCheckedAt || 0,
        preReleaseChecks: inMemoryCatalog?.preReleaseChecks,
      };

      await saveCachedCatalog(catalogObj);
      pushReleasesToWeb(allUnique, settings);

      setCacheMeta({ timestamp: now, artistCount: artists.length, lastSync: catalogObj.lastSync });
      setIsCached(true);
      setReleases(allUnique);
      setPreReleases(preReleases);

      const added = allUnique.filter((r) => !previousUris.has(r.uri));
      const addedArtists = new Set(added.map((r) => r.artist?.uri)).size;
      // A first sync or a changed catalog depth brings in old releases too, so it reports the total
      const summary =
        previousUris.size === 0 || overrideSyncWindow !== null
          ? `${allUnique.length} releases from ${artists.length} artists.`
          : added.length
          ? `${added.length} new ${added.length === 1 ? "release" : "releases"} from ${addedArtists} ${addedArtists === 1 ? "artist" : "artists"}.`
          : "No new releases.";
      Spicetify.showNotification(summary + (stats.failed ? ` ${stats.failed} ${stats.failed === 1 ? "artist" : "artists"} couldn't be checked.` : ""));

      // The new releases are already saved and shown, so leaving the page now only skips this check
      if (full || now - catalogObj.preReleaseCheckedAt >= PRE_RELEASE_CHECK_DAYS * DAY_MS - 2 * 3600000) {
        await checkPreReleases(artists, full, reportProgress);
      }
    } catch (err) {
      console.error("[ReleaseList] Catalog refresh error:", err);
      Spicetify.showNotification("Error syncing releases. Check console.", true);
    } finally {
      isSyncingRef.current = false;
      setLoading(false);
    }
  };

  const checkPreReleases = async (artists, full, reportProgress) => {
    const batch = preReleaseCheckBatch(artists, inMemoryCatalog, full);
    const checkTimes = preReleaseCheckTimes(artists, inMemoryCatalog);
    const startedAt = Date.now();
    const stats = { requests: 0, found: 0, fieldSeen: 0, failed: 0, failReasons: [], sample: "" };
    const failures = new Map();
    const checked = new Map(); // artist URI -> upcoming release or null
    rateLimitPauses = 0;
    const phase = "Checking upcoming releases";
    reportProgress({ current: 0, total: batch.length, phase });
    await runConcurrentPool(
      batch,
      3,
      async (artist) => {
        const result = await fetchArtistPreRelease(artist);
        if (result.error) {
          stats.failed++;
          const failure = failures.get(result.error) || { reason: result.error, count: 0, sample: "" };
          failure.count++;
          if (failure.count <= 6) failure.sample += (failure.sample ? ", " : "") + artist.name;
          failures.set(result.error, failure);
          return;
        }
        stats.requests++;
        if (result.fieldSeen) stats.fieldSeen++;
        if (result.raw && !stats.sample) stats.sample = result.raw;
        if (result.release) stats.found++;
        checked.set(artist.uri, result.release);
        checkTimes[artist.uri] = Date.now();
      },
      (done, total) => reportProgress({ current: done, total, phase }),
      80,
      () => abortSyncRef.current
    );
    if (abortSyncRef.current || !inMemoryCatalog) return;

    stats.rateLimitPauses = rateLimitPauses;
    stats.seconds = Math.round((Date.now() - startedAt) / 1000);
    stats.failReasons = [...failures.values()].sort((a, b) => b.count - a.count).slice(0, 3);

    // Artists that weren't checked, or failed, keep the upcoming release already known
    const previous = inMemoryCatalog.preReleases || [];
    const byUri = new Map(previous.filter((r) => !checked.has(r.artist?.uri)).map((r) => [r.uri, r]));
    checked.forEach((r) => r && byUri.set(r.uri, r));
    const preReleases = [...byUri.values()];
    const signature = (list) => list.map((r) => [r.uri, r.title, r.dateStr, r.imageURL].join("|")).sort().join("\n");
    const changed = signature(preReleases) !== signature(previous);

    const catalog = {
      ...inMemoryCatalog,
      lastSync: { ...inMemoryCatalog.lastSync, preRelease: stats },
      preReleases,
      preReleaseChecks: checkTimes,
      // A run cut short by rate limits tries again on the next sync
      preReleaseCheckedAt: stats.failed < batch.length / 2 ? Date.now() : inMemoryCatalog.preReleaseCheckedAt,
    };
    await saveCachedCatalog(catalog);
    setCacheMeta((prev) => ({ ...prev, lastSync: catalog.lastSync }));
    if (changed) {
      setPreReleases(preReleases);
      pushReleasesToWeb(catalog.items, settings);
    }
  };

  useEffect(() => {
    loadReleases(false);
  }, [loadReleases]);

  // Toggle Release Type Filter
  const toggleTypeFilter = (typeKey) => {
    setActiveTypes((prev) => {
      let next;
      if (prev.includes(typeKey)) {
        if (prev.length === 1) return prev;
        next = prev.filter((t) => t !== typeKey);
      } else {
        next = [...prev, typeKey];
      }
      updateSettings({ allowedTypes: next });
      return next;
    });
  };

  // Reset visibleCount ONLY when user explicitly changes filters while on page (avoids resetting on remount)
  const isFilterMount = useRef(true);
  useEffect(() => {
    if (isFilterMount.current) {
      isFilterMount.current = false;
      return;
    }
    setVisibleCount(INITIAL_BATCH_SIZE);
    cachedVisibleCount = INITIAL_BATCH_SIZE;
    cachedScrollTop = 0;
  }, [debouncedSearchQuery, activeTypes, onlySaved, dateRange, customStartDate, customEndDate, sortOrder]);

  // Load saved album URIs on startup (cached first, then sync from LibraryAPI)
  useEffect(() => {
    let isMounted = true;
    (async () => {
      const cachedUris = await getCachedSavedAlbumUris();
      if (isMounted && cachedUris && cachedUris.size > 0) {
        setSavedAlbumUris(cachedUris);
      }
      try {
        const freshUris = await fetchSavedAlbumUris();
        if (isMounted && freshUris && freshUris.size > 0) {
          setSavedAlbumUris((prev) => {
            if (prev.size === freshUris.size && [...freshUris].every((uri) => prev.has(uri))) return prev;
            saveCachedSavedAlbumUris(freshUris);
            return freshUris;
          });
        }
      } catch (err) {
        console.warn("[ReleaseList] Background library fetch error:", err);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  // Follow saves and removals made anywhere in Spotify
  useEffect(() => {
    let active = true;
    let running = false;
    let rerun = false;
    const sync = async () => {
      if (running) {
        rerun = true;
        return;
      }
      running = true;
      try {
        do {
          rerun = false;
          const fresh = await fetchSavedAlbumUris();
          if (!active || !fresh.size) return;
          setSavedAlbumUris((prev) => {
            if (prev.size === fresh.size && [...fresh].every((uri) => prev.has(uri))) return prev;
            saveCachedSavedAlbumUris(fresh);
            return fresh;
          });
        } while (rerun && active);
      } finally {
        running = false;
      }
    };
    const unsubscribe = onLibraryAlbumsChanged(sync);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const handleToggleSave = useCallback(async (uri, currentlySaved) => {
    const success = await toggleSaveAlbum(uri, currentlySaved);
    if (success) {
      setSavedAlbumUris((prev) => {
        const next = new Set(prev);
        if (currentlySaved) {
          next.delete(uri);
        } else {
          next.add(uri);
        }
        saveCachedSavedAlbumUris(next);
        return next;
      });
    }
  }, []);

  // Release times are local midday, so each bound takes in its whole day
  const rangeMatcher = useCallback(
    (range, now = new Date()) => {
      const { from, to } = dateRangeBounds(range, { from: customStartDate, to: customEndDate }, now);
      const start = from ? new Date(`${from}T00:00:00`).getTime() : -Infinity;
      const end = to ? new Date(`${to}T23:59:59.999`).getTime() : Infinity;
      return (release) => release.time >= start && release.time <= end;
    },
    [customStartDate, customEndDate]
  );

  // Releases that match the search and library filters, in any range and of any type
  const activeSavedUris = onlySaved ? savedAlbumUris : null;
  const hiddenKeys = useMemo(
    () => (hiddenArtists.length ? hiddenArtistKeys(hiddenArtists, [...releases, ...preReleases].map(describeRelease)) : new Set()),
    [hiddenArtists, releases, preReleases]
  );
  const isHidden = useCallback((r) => hiddenKeys.has(releaseArtistKey(r)), [hiddenKeys]);
  const searchedAll = useMemo(() => {
    const matches = createSearchMatcher(debouncedSearchQuery);
    const searching = debouncedSearchQuery.trim() !== "";
    return releases.filter(
      (r) => isReleaseType(r.type) && (!activeSavedUris || activeSavedUris.has(r.uri)) && (!searching || matches(r.title) || matches(r.artist?.name))
    );
  }, [releases, activeSavedUris, debouncedSearchQuery]);
  const searchedReleases = useMemo(() => (showHidden ? searchedAll : searchedAll.filter((r) => !isHidden(r))), [searchedAll, showHidden, isHidden]);
  const hiddenCount = useMemo(() => {
    if (hiddenKeys.size === 0) return 0;
    const inRange = rangeMatcher(dateRange);
    return searchedAll.filter((r) => isHidden(r) && activeTypes.includes(r.type) && inRange(r)).length;
  }, [searchedAll, hiddenKeys, isHidden, rangeMatcher, dateRange, activeTypes]);

  const releaseYearList = useMemo(() => releaseYears(releases.map((r) => (r.time ? new Date(r.time).getFullYear() : ""))), [releases]);
  const rangedReleases = useMemo(() => searchedReleases.filter(rangeMatcher(dateRange)), [searchedReleases, rangeMatcher, dateRange]);

  const typeCounts = useMemo(() => {
    const counts = { album: 0, ep: 0, single: 0 };
    for (const r of rangedReleases) counts[r.type]++;
    return counts;
  }, [rangedReleases]);

  const filteredReleases = useMemo(() => {
    const direction = sortOrder === "oldest" ? 1 : -1;
    return rangedReleases.filter((r) => activeTypes.includes(r.type)).sort((a, b) => direction * (a.time - b.time));
  }, [rangedReleases, activeTypes, sortOrder]);

  const releasedUris = useMemo(() => new Set(releases.map((r) => r.uri)), [releases]);

  // Upcoming releases, soonest first; the in-library filter hides them since they cannot be saved yet
  const upcomingReleases = useMemo(() => {
    if (onlySaved) return [];
    const tomorrowStart = new Date().setHours(24, 0, 0, 0);
    const searchMatcher = createSearchMatcher(debouncedSearchQuery);
    return preReleases
      .filter((r) => (!r.time || r.time >= tomorrowStart) && !releasedUris.has(r.uri) && (showHidden || !isHidden(r)))
      .filter((r) => !debouncedSearchQuery.trim() || searchMatcher(r.title) || searchMatcher(r.artist?.name))
      .sort((a, b) => (a.time || Infinity) - (b.time || Infinity));
  }, [preReleases, releasedUris, onlySaved, debouncedSearchQuery, showHidden, isHidden]);

  const visibleItemCount = Math.min(visibleCount, filteredReleases.length);

  const sentinelRef = useLoadMore(visibleCount, filteredReleases.length, () =>
    setVisibleCount((prev) => Math.min(prev + LOAD_MORE_STEP, filteredReleases.length))
  );

  // Ensure scroll position is restored when items are rendered
  useEffect(() => {
    if (cachedScrollTop > 0 && visibleItemCount > 0 && !hasRestoredScroll.current) {
      const scrollEl = getSpotifyScrollContainer();
      if (scrollEl) {
        scrollEl.scrollTop = cachedScrollTop;
        hasRestoredScroll.current = true;
      }
    }
  }, [visibleItemCount]);

  // Group all filtered items by Feed Mode (Date, Date + Type, or Type) & Order.
  // Grouping happens before pagination so loading more only appends to the end of the layout.
  const allFeedSections = useMemo(() => {
    const now = Date.now();
    const headerCache = new Map();
    const dayHeaderFor = (r) => {
      const key = r.dateStr || r.time;
      let header = headerCache.get(key);
      if (header === undefined) {
        header = getDayHeader(r.time, now, r.dateStr);
        headerCache.set(key, header);
      }
      return header;
    };
    const mode = settings.groupBy || "date";
    const order = settings.releasesOrder || "artist";

    const byArtist = (a, b) => COLLATOR.compare(a.artist?.name || "", b.artist?.name || "");
    const byType = (a, b) => (TYPE_ORDER_INDEX[a.type] ?? 99) - (TYPE_ORDER_INDEX[b.type] ?? 99);
    const countTypes = (items) =>
      RELEASE_TYPES.map((type) => [items.filter((r) => r.type === type).length, type])
        .filter(([count]) => count > 0)
        .map(([count, type]) => `${count} ${type === "ep" ? "EP" : type}${count === 1 ? "" : "s"}`)
        .join(" · ");
    const sectionOf = (id, title, items, summary) => {
      // Albums come first, then EPs; singles follow as compact rows
      const sorted = mode === "type" ? items : [...items].sort((a, b) => byType(a, b) || (mode !== "date" || order === "time" ? 0 : byArtist(a, b)));
      const subgroups =
        mode === "date_type"
          ? RELEASE_TYPES.map((type) => ({ type, items: sorted.filter((r) => r.type === type) }))
              .filter((sub) => sub.items.length > 0)
              .map((sub) => ({ ...sub, count: sub.items.length }))
          : null;
      return { id, title, summary, items: sorted, subgroups };
    };

    if (mode === "type") {
      return RELEASE_TYPES.map((type) => [type, filteredReleases.filter((r) => r.type === type)])
        .filter(([, items]) => items.length > 0)
        .map(([type, items]) => sectionOf(`type-${type}`, TYPE_PLURALS[type], items, String(items.length)));
    }

    const days = new Map();
    for (const r of filteredReleases) {
      const header = dayHeaderFor(r);
      if (!days.has(header)) days.set(header, []);
      days.get(header).push(r);
    }
    return [...days].map(([header, items]) => sectionOf(`date-${header}`, header, items, countTypes(items)));
  }, [filteredReleases, settings.groupBy, settings.releasesOrder]);

  // Take the first visibleCount items in rendered order, keeping full group counts in headers
  const feedSections = useMemo(() => {
    let remaining = visibleItemCount;
    const result = [];
    for (const section of allFeedSections) {
      if (remaining <= 0) break;
      if (section.subgroups) {
        const subgroups = [];
        for (const sub of section.subgroups) {
          if (remaining <= 0) break;
          const items = sub.items.slice(0, remaining);
          remaining -= items.length;
          subgroups.push({ ...sub, items });
        }
        result.push({ ...section, subgroups });
      } else {
        const items = section.items.slice(0, remaining);
        remaining -= items.length;
        result.push({ ...section, items });
      }
    }
    return result;
  }, [allFeedSections, visibleItemCount]);

  const setRange = (range) => {
    setDateRange(range);
    // Only day counts are a starting point for next time and for the web app; calendar periods and custom dates last the session
    if (typeof range === "number" && range >= 0) updateSettings({ defaultRange: range });
  };
  const setSort = (order) => {
    setSortOrder(order);
    updateSettings({ sortOrder: order });
  };
  const clearFilters = () => {
    setSearchQuery("");
    setOnlySaved(false);
    setActiveTypes(RELEASE_TYPES);
    updateSettings({ allowedTypes: RELEASE_TYPES });
  };

  const renderItems = (items) => {
    const cards = items.filter((r) => r.type !== "single");
    const singles = items.filter((r) => r.type === "single");
    const card = (release) =>
      h(ReleaseCard, {
        key: release.uri,
        release,
        groupColors: settings.groupColors,
        isSaved: savedAlbumUris.has(release.uri),
        onToggleSave: handleToggleSave,
        compact: release.type === "single",
      });
    return [
      cards.length > 0 && h("div", { key: "cards", className: "rl-grid" }, cards.map(card)),
      singles.length > 0 && h("div", { key: "singles", className: "rl-singles" }, singles.map(card)),
    ];
  };

  // What's left when the filters hide everything: a wider range that has releases, or clearing the filters
  const renderEmpty = () => {
    if (releases.length === 0) return h(EmptyState, { text: "No releases yet.", action: "Refresh", onAction: handleRefresh });
    const typed = searchedReleases.filter((r) => activeTypes.includes(r.type));
    if (typed.length === 0) return h(EmptyState, { text: "No releases match your filters.", action: "Clear filters", onAction: clearFilters });
    const now = new Date();
    const current = dateRangeBounds(dateRange, { from: customStartDate, to: customEndDate }, now);
    // Day counts that reach further back than the current range, smallest first, then all time
    const wider = DATE_RANGES.map(([range]) => range)
      .filter((range) => typeof range === "number" && range > 0)
      .find((range) => {
        const { from } = dateRangeBounds(range, {}, now);
        return current.from !== "" && from < current.from && typed.some(rangeMatcher(range, now));
      });
    const next = wider ?? 0;
    const count = typed.filter(rangeMatcher(next, now)).length;
    return h(EmptyState, {
      text: `No releases ${dateRangePhrase(dateRange)}. ${count} ${dateRangePhrase(next)}.`,
      action: `Show ${DATE_RANGES.find(([range]) => range === next)[1].toLowerCase()}`,
      onAction: () => setRange(next),
    });
  };

  const firstLoad = loading && releases.length === 0;
  const syncText = loading && syncProgress.total > 0 ? `${syncProgress.phase || "Checking artists"} (${syncProgress.current} of ${syncProgress.total})` : "";
  const subtitle = [
    `${filteredReleases.length} ${filteredReleases.length === 1 ? "release" : "releases"}`,
    syncText || (cacheMeta.timestamp ? `synced ${formatAgo(cacheMeta.timestamp)}` : ""),
  ].filter(Boolean).join(" · ");

  return h(
    "div",
    { className: "rl-page" },
    h(
      "div",
      { className: "rl-row between rl-header" },
      h("div", { className: "rl-row", style: { gap: 16 } }, h("h1", { className: "rl-title" }, "Release List"), h("span", { className: "rl-sub", role: "status" }, subtitle)),
      h(
        "div",
        { className: "rl-row", style: { gap: 4 } },
        h(IconButton, { icon: "refresh", label: loading ? "Syncing" : "Refresh: check for new releases", busy: loading, disabled: loading, onClick: handleRefresh }),
        h(IconButton, { icon: "settings", label: "Settings", onClick: () => setShowSettingsModal(true) })
      )
    ),
    syncText && h("div", { className: "rl-progress" }, h("div", { style: { width: `${(100 * syncProgress.current) / syncProgress.total}%` } })),

    h(
      "div",
      { className: "rl-row rl-filters" },
      h(SearchBox, { value: searchQuery, onChange: setSearchQuery, placeholder: "Search releases or artists…" }),
      h(DateRangePicker, {
        range: dateRange,
        custom: { from: customStartDate, to: customEndDate },
        years: releaseYearList,
        onRange: setRange,
        onCustom: ({ from, to }) => {
          setCustomStartDate(from);
          setCustomEndDate(to);
        },
      }),
      h(Select, { value: sortOrder, label: "Sort", onChange: setSort, options: [["newest", "Newest first"], ["oldest", "Oldest first"]] }),
      h(Segments, { options: RELEASE_TYPES.map((type) => [type, TYPE_PLURALS[type], typeCounts[type]]), isOn: (type) => activeTypes.includes(type), onToggle: toggleTypeFilter }),
      h(Chip, { on: onlySaved, onClick: () => setOnlySaved((prev) => !prev), title: "Show only releases in Your Library" }, h(Icon, { name: "check", size: 12 }), "In Library"),
      hiddenArtists.length > 0 && h(HiddenChip, { on: showHidden, count: hiddenCount, onToggle: toggleShowHidden })
    ),

    firstLoad && h(SkeletonGrid),
    !loading && filteredReleases.length === 0 && renderEmpty(),

    upcomingReleases.length > 0 &&
      h(
        "section",
        { style: { marginBottom: 36 } },
        h(
          "div",
          { className: "rl-day" },
          h(
            "button",
            { type: "button", className: "rl-day-toggle", "aria-expanded": !upcomingCollapsed, onClick: toggleUpcoming },
            "Coming Soon",
            h("svg", {
              width: 14,
              height: 14,
              viewBox: "0 0 16 16",
              fill: "currentColor",
              "aria-hidden": true,
              style: { transform: upcomingCollapsed ? "none" : "rotate(90deg)", transition: "transform 0.15s" },
              dangerouslySetInnerHTML: { __html: Spicetify.SVGIcons?.["chevron-right"] || "" },
            })
          ),
          h("span", null, `${upcomingReleases.length} ${upcomingReleases.length === 1 ? "release" : "releases"}`)
        ),
        !upcomingCollapsed &&
          h("div", { className: "rl-grid" }, upcomingReleases.map((release) => h(ReleaseCard, { key: release.uri, release, groupColors: settings.groupColors })))
      ),

    feedSections.map((section) =>
      h(
        "section",
        { key: section.id, style: { marginBottom: 36 } },
        h("div", { className: "rl-day sticky" }, h("h2", null, section.title), h("span", null, section.summary)),
        section.subgroups
          ? section.subgroups.map((sub) =>
              h(
                "div",
                { key: sub.type, style: { marginBottom: 20 } },
                h(
                  "div",
                  { className: "rl-row rl-sub", style: { gap: 6, marginBottom: 10, fontWeight: 600 } },
                  h("span", { className: "rl-dot", style: { background: getTypeColor(sub.type, settings.groupColors) } }),
                  `${TYPE_PLURALS[sub.type]} (${sub.count})`
                ),
                renderItems(sub.items)
              )
            )
          : renderItems(section.items)
      )
    ),

    filteredReleases.length > 0 &&
      h(
        "div",
        { ref: sentinelRef, className: "rl-end" },
        visibleItemCount < filteredReleases.length ? `Showing ${visibleItemCount} of ${filteredReleases.length}` : ""
      ),

    showSettingsModal &&
      h(SettingsWindow, {
        title: "Release List",
        onClose: () => setShowSettingsModal(false),
        sections: [
          { id: "feed", name: "Feed", content: renderFeedSettings() },
          { id: "colors", name: "Colors", content: renderColorSettings() },
          hiddenSettingsSection(hiddenArtists, restoreArtist),
          { id: "web", name: "Web Sync", content: renderWebSettings() },
          { id: "sync", name: "Sync", content: renderSyncSettings() },
          { id: "storage", name: "Storage", content: renderStorageSettings() },
        ],
      })
  );

  function renderFeedSettings() {
    return [
      h(
        "label",
        { key: "group", className: "rl-field" },
        "Group by",
        h(Select, {
          wide: true,
          value: settings.groupBy || "date",
          label: "Group by",
          onChange: (groupBy) => updateSettings({ groupBy }),
          options: [["date", "Day"], ["date_type", "Day, split by type"], ["type", "Type (albums, EPs, singles)"]],
        })
      ),
      h(
        "label",
        { key: "order", className: "rl-field" },
        "Order within a day",
        h(Select, {
          wide: true,
          value: settings.releasesOrder || "artist",
          label: "Order within a day",
          onChange: (releasesOrder) => updateSettings({ releasesOrder }),
          options: [["artist", "Artist A–Z"], ["album-group", "Type, then artist A–Z"], ["time", "Release date"]],
        }),
        h("p", { className: "rl-hint" }, "Albums always come before EPs, and singles last. Grouping by type keeps each type in date order.")
      ),
      h("p", { key: "hint", className: "rl-hint" }, "The range, sort and types on the filter bar are remembered."),
    ];
  }

  function renderColorSettings() {
    return [
      h("p", { key: "hint", className: "rl-hint" }, "The dots on cards. Random Library uses these too, unless it has its own."),
      ...RELEASE_TYPES.map((type) =>
        h(ColorRow, {
          key: type,
          label: TYPE_PLURALS[type],
          color: getTypeColor(type, settings.groupColors),
          defaultColor: DEFAULT_SETTINGS.groupColors[type],
          onChange: (color) => updateSettings({ groupColors: { ...(settings.groupColors || {}), [type]: color } }),
        })
      ),
    ];
  }

  function renderWebSettings() {
    return [
      h(
        "label",
        { key: "url", className: "rl-field" },
        "Spicetify Library address (optional)",
        h("input", {
          type: "url",
          className: "rl-input",
          placeholder: "http://192.168.1.100:8081",
          autoCapitalize: "off",
          autoCorrect: "off",
          spellCheck: false,
          defaultValue: getWebSyncUrl(),
          onChange: (e) => {
            try {
              localStorage.setItem(STORAGE_WEB_SYNC_URL, e.target.value.trim());
            } catch (err) {}
            setWebSyncUrl(getWebSyncUrl());
          },
        }),
        h(
          "p",
          { className: "rl-hint" },
          webSyncMode === "read-only"
            ? "Read-only address: this device loads the release catalog from it, including on Refresh, and never pushes. Use the sync port address to push from here. Shared with Random Library."
            : webSyncMode === "unreachable"
            ? "Can't reach this address. Check that Spicetify Library is running. Shared with Random Library."
            : "Address of a Spicetify Library sync endpoint; Refresh and Sync now push the release catalog to it. Shared with Random Library."
        )
      ),
      webSyncMode !== "read-only" &&
        h(
          "div",
          { key: "push" },
          h("button", { type: "button", className: "rl-btn", title: "Push the cached catalog to the web without syncing from Spotify", onClick: () => pushReleasesToWeb(releases, settings, true) }, "Sync now")
        ),
    ];
  }

  function renderSyncSettings() {
    const last = cacheMeta.lastSync;
    const upcoming = last?.preRelease;
    const failures = (list) => (list || []).map((f) => h("div", { key: f.reason, style: { color: "#f87171" } }, `${f.count} failed: ${f.reason} (e.g. ${f.sample})`));
    return [
      h(
        "label",
        { key: "depth", className: "rl-field" },
        "Catalog depth",
        h(Select, {
          wide: true,
          value: settings.syncWindowDays ?? 180,
          label: "Catalog depth",
          onChange: (value) => {
            const days = Number(value);
            updateSettings({ syncWindowDays: days });
            refreshCatalog({ windowDays: days, full: true });
          },
          options: [[90, "90 days (fastest sync)"], [180, "180 days (recommended)"], [365, "1 year"], [0, "All time (complete discographies)"]],
        }),
        h("p", { className: "rl-hint" }, "How far back releases are kept. Changing it starts a full sync.")
      ),
      h(
        "div",
        { key: "full" },
        h(
          "button",
          {
            type: "button",
            className: "rl-btn",
            disabled: loading,
            onClick: () => {
              refreshCatalog({ full: true });
              setShowSettingsModal(false);
            },
          },
          "Full resync"
        ),
        h("p", { className: "rl-hint", style: { marginTop: 8 } }, "Reads every artist's discography again instead of only those that changed.")
      ),
      h(
        "details",
        { key: "details" },
        h("summary", null, "Last sync details"),
        h(
          "div",
          null,
          h("div", null, cacheMeta.timestamp ? new Date(cacheMeta.timestamp).toLocaleString() + (cacheMeta.loadedFromWeb ? " (loaded from the web server)" : "") : "Never synced"),
          last &&
            h(
              "div",
              null,
              `${last.full ? "Full" : "Incremental"}, ${last.seconds}s, ${last.requests} requests, ${last.changed} artists changed, ${last.failed} failed` +
                (last.rateLimitPauses ? `, ${last.rateLimitPauses} rate-limit pauses` : "")
            ),
          failures(last?.failReasons),
          upcoming &&
            h(
              "div",
              null,
              `Upcoming check (a seventh of artists a day): ${upcoming.seconds}s, ${upcoming.requests} requests, ${upcoming.found} upcoming, ${upcoming.failed} failed, ` +
                `${upcoming.rateLimitPauses} rate-limit pauses, field present on ${upcoming.fieldSeen} artists`
            ),
          failures(upcoming?.failReasons),
          upcoming?.sample && h("div", { style: { fontFamily: "monospace", fontSize: 11, wordBreak: "break-all", opacity: 0.7 } }, upcoming.sample)
        )
      ),
    ];
  }

  function renderStorageSettings() {
    return [
      h("div", { key: "counts" }, `${releases.length} releases from ${cacheMeta.artistCount} artists are stored on this device.`),
      h(
        "div",
        { key: "clear" },
        h(ConfirmButton, {
          label: "Clear catalog",
          confirmLabel: "Click again to delete the catalog",
          onConfirm: async () => {
            await clearCachedCatalog();
            setReleases([]);
            setPreReleases([]);
            setSavedAlbumUris(new Set());
            setCacheMeta({ timestamp: 0, artistCount: 0 });
            setIsCached(false);
            Spicetify.showNotification("Catalog cleared.");
          },
        }),
        h("p", { className: "rl-hint", style: { marginTop: 8 } }, "Deletes every stored release. Getting them back takes a full sync of every artist you follow.")
      ),
    ];
  }
}

// ---------------------------------------------------------------------------
// 6. Entry Point Registration
// ---------------------------------------------------------------------------
function render() {
  return React.createElement(ReleaseListApp);
}
