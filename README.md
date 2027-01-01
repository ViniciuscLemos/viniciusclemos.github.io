# viniciusclemos.github.io

![tests and deploy](https://github.com/ViniciuscLemos/viniciusclemos.github.io/actions/workflows/pages.yml/badge.svg)

My portfolio: the projects I'm proud of, a bit about me and how to reach me.

**Live:** [viniciusclemos.github.io](https://viniciusclemos.github.io/)

![The top of the page: name, one line about what I build and the links](docs/hero.png)

## How it's made

Plain HTML, CSS and JavaScript, no framework and no build step. The page is small and static, so a framework would mostly add weight. GitHub Pages serves the `site/` folder as it is.

The look is meant to be read more than looked at: cream paper, a serif for the titles, a monospace for the small print and one rust color. The cards are numbered and the stack is written out like a note (`Java 21 / Spring Boot 4 / PostgreSQL`), no badges or gradients.

The projects come from one list in [`site/projects.js`](site/projects.js), so adding one is a new entry there and nothing else.

![The project cards, each with a screenshot, a line about it and its stack](docs/projects.png)

### Projects you can click

Each card opens the project in a `<dialog>`: a bigger screenshot, what was interesting to build, the stack, and links to the live site and the code. The browser's dialog already closes on Esc, keeps the keyboard inside and gives the focus back to the card. The address changes to `#trail`, `#recon`..., so a link to one project opens it directly, and the back button closes it. "Copy the link" puts that address on the clipboard, with `?lang=pt` when the page is in Portuguese. At the bottom, previous and next (or the arrow keys) walk through the projects without closing it, inside the filter that is on. Under the stack it says when the code last changed (*"Last change to the code: 2 days ago"*), asked to GitHub's public API when the dialog opens. Next to it goes how the code splits by language (*"TypeScript 81% · CSS 12% · HTML 7%"*), the three biggest from the same API, so the stack on the card can be checked against the real thing. If GitHub doesn't answer, those lines just aren't there.

![The details of trail: screenshot, description and what was interesting](docs/details.png)

Above the cards, buttons filter them by what they're made with (Java, Python, TypeScript, AI...). The filter goes in the address too, so `?tag=java` is a link that opens with only the Java projects, to send to someone hiring for Java. Next to the buttons there's a search box: it looks in everything written about each project, in English and Portuguese, accents or not, so "postgres", "QR code" or "agendamento" leave only the projects that have it, and it goes in the address as `?q=`. The cards that stay slide into their new places instead of jumping: each one is measured before and after the change and animated from where it was (the FLIP technique).

### On paper

Some applications only take a PDF. Printing the page (or saving it as one) gives a short portfolio instead of a broken screenshot of a website: black on white even in dark mode, no menu or pictures, two columns of projects with the addresses written out, since paper can't be clicked. The filter that is on counts, so `?tag=java` prints only the Java ones, and with a project open only that project goes to the printer.

### A wrong address

Shortlist and Overlog live at `/shortlist` and `/overlog`, so it's natural to try `/trail` too, which has no page there. [`site/404.html`](site/404.html) looks at the address first: if it names a project, by its name or its repo's, it opens that project here (or the code, for the ones without a card). Anything else gets a short page with the way back, in the visitor's language.

### Getting in touch

The contact section has the email as a link and, next to it, a button that copies it. A `mailto:` link needs a mail app set up, and on a lot of work computers there isn't one, so clicking it does nothing; copying works anywhere. The button says "Email copied" for two seconds, and a hidden status line says it to screen readers too.

### English and Portuguese

The button next to the menu switches the whole page, projects included, between English and Portuguese. A link with `?lang=pt` opens it in Portuguese (handy for sharing with Brazilian recruiters), and without it the page follows what the visitor picked before or the browser's language. The fixed text is marked with `data-i18n` and comes from [`site/i18n.js`](site/i18n.js); each project carries its Portuguese text next to the English one.

### The preview card

When the link is shared on LinkedIn or WhatsApp, the card shows [`site/og.png`](site/og.png), a picture of the top of the page. Those apps don't run JavaScript, so the `og:` tags are fixed in the HTML, in Portuguese, since that's where the link gets shared the most.

### The scroll effects

- Sections and cards slide up as they come into view. An `IntersectionObserver` adds a class the first time each one shows up, and cards in the same row come in one after the other.
- A thin line on top shows how far down the page you are, and the menu underlines the section on screen.
- A rule under the header shows up once the page leaves the top.

All of it reads the scroll in one listener, once per animation frame. With "reduce motion" turned on in the system, nothing moves and everything is simply there.

## Tests

```bash
npm install
npx playwright install chromium
npm run e2e
```

Playwright opens the page on a desktop and a phone screen: the filter shows the right projects, the switch to Portuguese works and is remembered, every project opens with its links (and closes with Esc or the back button), things appear as they scroll in, the menu follows the section, reduced motion shows everything, nothing is wider than the screen, and axe finds no accessibility problems in the dark or the light theme, in either language. The deploy only happens after these pass.

MIT license.
