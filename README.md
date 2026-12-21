# Savely: track expenses, manage your budget and save

Savely is a personal finance web app made for the course **Programming in the World Wide Web**.
It uses **HTML, CSS, JavaScript and React**. There is no back end: every user account and all data are stored in the browser with the Web Storage API.

**Live site:** <https://savely-three.vercel.app/>  
**Repository:** <https://github.com/gjergjquni/Savely>

---

## Authors

| Name | GitHub |
|---|---|
| Gjergj Çuni | [@gjergjquni](https://github.com/gjergjquni) |
| Jeta Krasniqi | [@Jeta-Krasniqi](https://github.com/Jeta-Krasniqi) |
| Ledion Rrahimi | [@ledionrrahimi22](https://github.com/ledionrrahimi22) |

Course: **Programming in the World Wide Web**. Project name: **Savely** (expense, budget and savings tracker).

## Who did what

| Member | Main work |
|---|---|
| **Gjergj Çuni** | Project idea and design; HTML pages (home, login, register, dashboard, budgets, reports, settings); CSS (variables, dark mode, layout, responsive phone layout); JavaScript data layer (`store.js`, `auth.js`, `validation.js`, `charts.js`, `currency.js`); the English / Albanian language switch; deployment on Vercel |
| **Ledion Rrahimi** | Vite set-up (`package.json`, `vite.config.js`, multi-page build); moving the fonts and icons to `public/`; the React structure in `src/` and the React **Transactions** and **Goals** pages with their components |
| **Jeta Krasniqi** | Transactions page layout: filter labels and dates that stay fully visible on every screen size; testing the pages |

The full history of who changed what is in the [commit list](https://github.com/gjergjquni/Savely/commits/main).

## Sources

- R. Connolly and R. Hoar, *Fundamentals of Web Development* (chapters 1–11), the course book. The section "Where each chapter of the book is used" below maps every chapter to the code.
- [MDN Web Docs](https://developer.mozilla.org/) for HTML elements, CSS properties and browser APIs (Web Storage, Web Crypto, MutationObserver, Intl).
- [React documentation](https://react.dev/) and [Vite documentation](https://vite.dev/).
- [Frankfurter API](https://frankfurter.dev/) for the European Central Bank exchange rates used by the currency converter.
- [Inter / Inter Tight](https://rsms.me/inter/) fonts (SIL Open Font License), stored in `public/assets/fonts/`.
- The QR code on the home page was generated with the [`qrcode`](https://www.npmjs.com/package/qrcode) npm package.
- All other code, icons, illustrations and demo data were written for this project.

## Use of AI

We used an AI assistant (**Claude**, by Anthropic) as a helper while building the project: to suggest code, find bugs, write CSS for the phone layout, prepare the Albanian translations and draft parts of this README.
Every suggestion was read, tested in the browser and changed where needed by the team. We can explain each part of the code; the decisions about features, design and structure were ours.

---

## How to run it

Install Node.js, then run these commands from the project folder:

```bash
npm install
npm run dev
```

Open the URL printed by Vite (normally <http://localhost:5173/>). On Windows PowerShell systems that block `npm.ps1`, use `npm.cmd install` and `npm.cmd run dev` instead.

To make the production site, run `npm run build`. Vite writes all nine HTML pages and their assets to `dist/`. Use `npm run preview` to inspect that build locally.

**Demo account:** on the login page press **Explore the demo account**. It creates a user with six months of sample data. You can also log in with `demo@savely.app` / `demo1234` once it exists.

After dependencies are installed, the app works offline except for live exchange rates; without them the converter uses approximate rates. Fonts and icons are stored in `public/assets/`.

The Goals and Transactions pages use the `src/` React structure. Vite transforms their JSX during development and bundles it for production. No separate JSX build command is needed.

---

## Features

| Page | What it does |
|---|---|
| **Home** (`index.html`) | Landing page with a product preview, features with **search and filter**, a QR code to open the site on a phone, a savings calculator with a growth chart, questions and answers (`<details>`), and a footer |
| **Register / Log in** | Several users, each with their own data. Passwords are hashed (SHA-256 + salt). Includes a password strength meter, "keep me logged in", show/hide password and a demo account |
| **Dashboard** | Total balance, this month's income, spending and savings rate, a 6-month balance chart, income vs spending bars, spending by category, budgets, goals, recent transactions, a smart insight and a live **currency converter** |
| **Transactions** (React) | Add, edit and delete income and expenses. Search, filter (type, category, payment method, dates), sort by column, paginate, select several rows and delete them, undo, monthly recurring transactions, tags, and **CSV import/export** |
| **Budgets** | A monthly limit per category with progress bars, a daily allowance, an end-of-month forecast, budgets suggested from your average spending, and a **50/30/20 planner** |
| **Goals** (React) | Savings goals with a target and date, progress rings, how much to save each month, add or withdraw money (optionally recorded as a transaction), filters, sorting and a small celebration when a goal is reached |
| **Reports** | Period totals, income vs spending, a category donut chart, a daily spending heat-map calendar, biggest expenses, a monthly summary table and print styles |
| **Settings** | Profile with photo upload, currency, starting balance, savings target, light/dark/system theme, custom categories with colours, change password, backup/restore (JSON), sample data, and account deletion |

Other details: an **English / Albanian (EN | SQ) language switch** on every page, a keyboard shortcut (**N** = new transaction), toasts with **Undo**, accessible dialogs, a responsive layout (sidebar becomes a menu on phones, tables become cards), dark mode, and sync between browser tabs.

---

## Where each chapter of the book is used

### Chapters 1–2: The web, HTTP, servers
- Vite serves the app over HTTP during development because ES modules must be served over HTTP.
- `js/currency.js` makes real **HTTP GET** requests to an external API and checks `response.ok` / status codes.
- URLs with query strings: `login.html?next=budgets.html`, and transaction filters are saved in the URL (`transactions.html?category=dining`).

### Chapter 3: HTML
- Semantic HTML5 structure: `header`, `nav`, `main`, `section`, `aside`, `footer`, `figure`, `figcaption`, `address`, `time`, `dl/dt/dd`, `details/summary`, `kbd`, `output`.
- Headings in order, a skip link, `lang`, `meta viewport`, `meta description`, favicon, and an SVG icon sprite (`assets/img/icons.svg`) used with `<use>`.

### Chapter 4: CSS basics
- **CSS variables** (custom properties) for every colour, so the dark theme only changes the variables (`css/base.css`).
- Selectors: class, id, attribute (`[aria-current='page']`, `input[type='range']`), pseudo-classes (`:hover`, `:focus-visible`, `:checked`, `:nth-child`, `:not`, `:has`, `:empty`), pseudo-elements (`::before`, `::after`, `::placeholder`, `::backdrop`), and combinators (`+`, `>`, descendant).
- The cascade and specificity, the box model (`box-sizing`, padding, borders, margins), text styling and web fonts with `@font-face`.

### Chapter 5: Tables and forms
- Tables with `caption`, `thead`, `tbody`, `tfoot`, `th scope`, sortable headers and `aria-sort` (Transactions, Reports, Settings).
- Every form control: `text`, `email`, `password`, `number`, `date`, `month`, `search`, `range`, `color`, `file`, `checkbox`, `radio`, `select` with `optgroup`, `datalist`, `fieldset/legend`, `label`, `output`, `meter`.
- Validation: HTML attributes (`required`, `min`, `maxlength`), plus JavaScript validation with error messages linked through `aria-describedby` and `aria-invalid`.

### Chapter 6: Images, colour, media
- SVG for the logo, icons, illustrations and all charts. Uploaded profile photos are resized on a `<canvas>` and saved as JPEG data URLs.
- A colour palette checked for contrast; category colours are chosen to be easy to tell apart.

### Chapter 7: Layout
- **CSS Grid**: the app shell, dashboard, budget cards, calendar, settings.
- **Flexbox**: toolbars, headers, buttons, lists.
- **Responsive design** with media queries at 1180px, 960px, 720px and 600px. On phones the sidebar slides in as a menu and tables become stacked cards.
- **Effects**: transitions, transforms, keyframe animations (bars grow, dialogs fade in, confetti), gradients, shadows and `backdrop-filter`. Animations turn off with `prefers-reduced-motion`.
- **Print stylesheet** (`@media print`) for Reports.

### Chapter 8: JavaScript basics
- `const`/`let`, data types, template literals, conditionals, loops (`for`, `for…of`, `while`), arrays, objects, destructuring, spread, arrow functions, default parameters, callbacks and **closures** (`debounce`, cached number formatters, `seededRandom`).

### Chapter 9: DOM, events, forms, regular expressions
- DOM selection and changes (`querySelector`, `textContent`, `innerHTML` with escaping, `classList`, `dataset`, `createElement`).
- Events: `click`, `input`, `change`, `submit`, `keydown`, `pointerenter/leave/move`, and `dblclick`. The React Transactions page uses component event handlers.
- Forms in JavaScript: `form.elements`, `FormData`, `e.submitter`, `setCustomValidity`.
- **Regular expressions** (`js/validation.js`): name, email, amount, password, colour, plus CSV parsing and date checks. The home page feature search builds a case-insensitive `RegExp` for each word (with special characters escaped), and `public/i18n.js` uses regular expressions to translate sentences that contain numbers.

### Chapter 10: Advanced JavaScript
- Array functions: `map`, `filter`, `reduce`, `sort`, `find`, `some`, `flatMap`, `at`.
- **Classes**: `DataStore extends EventTarget` with private fields (`#data`) and `CustomEvent`; `AuthError extends Error`.
- **ES modules** with `import`/`export` across the page scripts and React components.
- **Async code**: Promises, `async/await`, `try/catch/finally`, `AbortController` timeouts, and wrapping `FileReader` in a Promise.
- **Browser APIs**: `localStorage`/`sessionStorage`, Web Crypto (`crypto.subtle.digest`), `FileReader`, `Blob` + `URL.createObjectURL` (downloads), `ResizeObserver`, `IntersectionObserver`, `history.replaceState`, `URLSearchParams`, `Intl.NumberFormat` and the `storage` event.
- **External API**: Frankfurter exchange rates (European Central Bank), cached for 12 hours, with an offline fallback.

### Chapter 11: React
- `goals.html` and `transactions.html` are entry pages; their visible content is rendered by **React** from `src/features/goals/` and `src/features/transactions/`.
- `src/components/` contains the shared React shell, sidebar, transaction dialog, toasts and confirmations. `src/app.jsx` and `src/main.jsx` provide a common entry point.
- **Props** (`GoalCard`, `ProgressRing`, `Summary`), **state** (`useState`), **lifecycle** (`useEffect` subscribes to the data store and cleans up), `useMemo`, `useRef`, controlled form inputs, lifting state up, lists with `key`, and conditional rendering.
- React 18 and ReactDOM are installed through npm. Vite compiles the JSX files and bundles the shared JavaScript modules for the production site.

---

## Project structure

```
savely/
├── index.html            Home page
├── login.html            Log in
├── register.html         Create account
├── dashboard.html        Overview
├── transactions.html     All transactions (React)
├── budgets.html          Monthly budgets
├── goals.html            Savings goals (React)
├── reports.html          Reports
├── settings.html         Settings
├── css/
│   ├── base.css          Fonts, variables, reset, buttons, forms, dialogs
│   ├── app.css           App layout and components, responsive, print
│   ├── auth.css          Login and register pages
│   └── landing.css       Home page
├── js/
│   ├── utils.js          Formatting, dates, helpers
│   ├── storage.js        localStorage wrapper
│   ├── validation.js     Regular expressions and form validation
│   ├── auth.js           Users, password hashing, sessions
│   ├── store.js          DataStore class: transactions, budgets, goals, statistics
│   ├── seed.js           Demo data generator
│   ├── charts.js         SVG charts (area, bars, donut, calendar)
│   ├── currency.js       Exchange-rate API
│   ├── ui.js             Shared shell: sidebar, theme, dialogs, toasts
│   └── pages/            Scripts for the non-React pages
├── src/                 React source
│   ├── components/      Shared UI components
│   ├── config/          App and page configuration
│   ├── constants/       Goal constants
│   ├── features/        Goals and Transactions components
│   ├── hooks/           React data-store hook
│   ├── lib/             Goal calculations and CSV helpers
│   ├── lotties/         Reserved for animations
│   ├── providers/       React app context
│   ├── routes/          Page component selection
│   ├── stores/          DataStore entry
│   ├── styles/          Reserved for React-only CSS
│   ├── app.jsx          Page rendering
│   └── main.jsx         React entry point
├── public/
│   ├── i18n.js          English / Albanian translation (MutationObserver)
│   └── assets/          Fonts, logo and icon sprite
├── package.json          Dependencies and npm scripts
└── vite.config.js        Multi-page Vite build
```

## Notes and limits
- Because this is a front-end-only project, accounts exist only in the browser where they were created. A real product would keep users and passwords on a server.
- Vite transforms JSX in development and writes the production build to `dist/`.
