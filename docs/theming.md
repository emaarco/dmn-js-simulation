# Theming

The add-on takes its colours, radii and font from the dmn-js it runs in: unset, every `--dmn-sim-*` variable falls back to the bpmn-io tokens dmn-js ships (`--bio-surface`, `--bio-text`, `--bio-primary`, …), and the text inherits the host's font. A host that switches `--bio-*` for dark mode gets a readable simulation without overrides.

## Set a look of your own

Set any `--dmn-sim-*` variable, on `:root` or on a container:

```css
:root {
  --dmn-sim-accent: #0a7d4f;
  --dmn-sim-font: 'Inter', sans-serif;
}
```

The variables: `--dmn-sim-font`, `--dmn-sim-font-mono`, `--dmn-sim-inline-font-size`, `--dmn-sim-surface`, `--dmn-sim-ink`, `--dmn-sim-muted`, `--dmn-sim-line`, `--dmn-sim-disabled-ink`, `--dmn-sim-output-bg`, `--dmn-sim-panel-bg`, `--dmn-sim-accent`, `--dmn-sim-accent-ink`, `--dmn-sim-accent-soft`, `--dmn-sim-on-accent`, `--dmn-sim-success(-soft)`, `--dmn-sim-warning(-soft)`, `--dmn-sim-danger(-soft)`, `--dmn-sim-match-bg`, `--dmn-sim-match-accent`, `--dmn-sim-candidate-bg`, `--dmn-sim-fired`, `--dmn-sim-space-1…3`, `--dmn-sim-radius-sm|md|lg|pill`, `--dmn-sim-shadow-1…3`, `--dmn-sim-motion-fast` and `--dmn-sim-ease`.

## A compact row

Every size in the inline row (`layout: 'inline'`, see [Host integration](host-integration.md#options)) follows `--dmn-sim-inline-font-size` (default `13px`; `1em` follows your container's font size), so a compact host scales it with that and the spacing and radius variables. A row inside a 22px island, as on a slide, and one inside a 32px island, as in an editor:

```css
.tile-row {
  height: 22px;
  --dmn-sim-inline-font-size: 9px;
  --dmn-sim-space-2: 4px;
  --dmn-sim-space-3: 7px;
  --dmn-sim-radius-md: 4px;
}

.workspace-row {
  height: 32px;
  --dmn-sim-inline-font-size: 12.5px;
  --dmn-sim-space-2: 6px;
  --dmn-sim-space-3: 12px;
  --dmn-sim-radius-md: 6px;
}
```

Below the default size the inputs and buttons get smaller than the 24px minimum target size; leave room around them.
