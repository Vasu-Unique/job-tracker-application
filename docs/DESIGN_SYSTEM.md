# Trackly design system

All values are tokens in `src/index.css`. Screens use the token names (`bg-surface`, `text-ink-muted`, `rounded-card`), never raw colours. Change a token and every screen follows.

## Taken from the references

| Reference | What Trackly uses |
| --- | --- |
| Calendar and event dialog | Lavender header with fine lines, quiet labels over roomy fields with icons, task groups with counts, orange for today |
| Published dashboard dialog | Indigo primary action, framed overlay edge, small neutral badges, hairline table rows |
| Customer drawer | Side drawer for a record, tinted header with label and value pairs, grey table header band, status pills |
| Join dialog | Soft overlay ring, blurred backdrop, paired footer buttons |

## Colour

| Role | Tokens | Use |
| --- | --- | --- |
| Surfaces | `canvas`, `surface`, `subtle`, `hover` | App background, cards, table header, hover |
| Ink | `ink`, `ink-soft`, `ink-muted` | Titles, body, labels and hints |
| Lines | `line`, `line-strong` | Cards and dividers, field borders |
| Primary | `primary`, `primary-hover`, `primary-soft`, `primary-wash` | One main action per area, selection, charts |
| Now | `now`, `now-soft` | Today, due and overdue only |
| Status | `blue`, `amber`, `teal`, `green`, `red`, each with `-soft` | Status pills, always with a text label |

Text and fill pairs meet a 4.5:1 contrast ratio.

## Type

Figtree throughout. Weights: 400 body, 500 values, 600 titles and buttons, 700 logo and dates.

| Token | Size | Use |
| --- | --- | --- |
| `text-figure` | 32 | Dashboard numbers |
| `text-page` | 26 | Page title, one per screen |
| `text-section` | 17 | Card and dialog titles |
| `text-sm` | 14 | Body. Fields use 16 on phones so iOS does not zoom |
| `text-label` | 13 | Labels, hints, metadata |
| `text-xs` | 12 | Badges and counts |

## Space, shape and depth

- 4px base. Card padding 20, page gutter 16 on phones and 32 above, gaps 16 between cards.
- Content is at most 1240px wide. Forms and feeds are narrower.
- Radius: `chip` 6, `control` 10, `card` 16, `overlay` 24.
- Controls are 40px high, form fields 44px, compact buttons 32px.
- Cards use a border and no shadow. Shadows mean something floats: `lift`, `menu`, `overlay`.

## Components

| Need | Use |
| --- | --- |
| Action | `ui/Button`: primary, secondary, soft, ghost, link, danger |
| Field | `forms/fields`: `TextField`, `TextareaField`, `SelectField` |
| Create or edit dialog | `forms/FormModal`: validation, footer and unsaved-change guard included |
| Look at a record | `ui/Overlay` `Drawer` with `OverlayHeader` |
| Yes or no | `openOverlay('confirm', …)` |
| Tabs, view switch | `ui/Tabs`: `TabList`, `Segmented` |
| Records | `tables/DataTable`: becomes cards below 1024px |
| Status | `StatusBadge`, `StatusMenu`, `StageTrack` |
| Dates | `DueDate`, `DateTile`, `MonthCalendar` |
| Nothing to show | `common/EmptyState` |

## Rules

1. One primary button per area.
2. Colour never carries meaning alone. Add a label.
3. Orange is for time. It is never a button or a chart colour.
4. Deleting can be undone from the message that follows.
5. Below 1024px the sidebar becomes a menu and tables become cards. Dialogs become bottom sheets below 640px.
