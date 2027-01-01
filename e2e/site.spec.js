const { expect, test } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

test('shows every project and the ones on GitHub', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Vinicius Lemos', level: 1 })).toBeVisible();
  await expect(page.locator('#project-grid .card')).toHaveCount(10);
  await expect(page.locator('#more-list li')).toHaveCount(8);
});

test('a card opens the details of the project, and Esc closes them', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'trail' }).click();

  const dialog = page.getByRole('dialog', { name: 'trail' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('What was interesting')).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Open it live' })).toHaveAttribute('href', 'https://trail-sfqz.onrender.com');
  await expect(dialog.getByRole('link', { name: 'Code on GitHub' })).toHaveAttribute('href', /github\.com\/ViniciuscLemos\/url-shortener/);
  await expect(page).toHaveURL(/#trail$/);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page).not.toHaveURL(/#trail$/);
  // the focus goes back to the card that opened it
  await expect(page.getByRole('button', { name: 'trail' })).toBeFocused();
});

test('a project can be shared by its link', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/?lang=pt#trail');
  const dialog = page.getByRole('dialog', { name: 'trail' });
  await dialog.getByRole('button', { name: 'Copiar o link' }).click();
  await expect(dialog.getByRole('button', { name: 'Link copiado' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/\?lang=pt#trail$/);
});

test('the email can be copied, for computers with no mail app', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  const contact = page.locator('#contact');
  await contact.getByRole('button', { name: 'Copy the email' }).click();
  await expect(contact.getByRole('button', { name: 'Email copied' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await contact.locator('#email').innerText());
  // the words come back, in the language of the page
  await page.getByRole('button', { name: 'Ler em português' }).click();
  await expect(contact.getByRole('button', { name: 'Copiar o email' })).toBeVisible();
});

test('the details walk to the next project, by button or arrow key, inside the filter', async ({ page }) => {
  await page.goto('/#trail');
  await expect(page.getByRole('dialog', { name: 'trail' })).toBeVisible();
  const next = page.getByRole('navigation', { name: 'Other projects' }).getByRole('button', { name: /^Next: / });
  const name = (await next.innerText()).replace('Next: ', '');
  await next.click();
  await expect(page.getByRole('dialog', { name })).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('dialog', { name: 'trail' })).toBeVisible();
  await expect(page).toHaveURL(/#trail$/);
});

test('the details say when the code last changed, from GitHub', async ({ page }) => {
  const twoDaysAgo = new Date(Date.now() - 2 * 86_400_000 - 3_600_000).toISOString();
  await page.route('https://api.github.com/repos/**', (route) =>
    route.fulfill({ json: { pushed_at: twoDaysAgo } }));
  await page.goto('/#trail');
  await expect(page.locator('dialog .updated')).toHaveText('Last change to the code: 2 days ago');
  await page.goto('/?lang=pt#trail');
  await expect(page.locator('dialog .updated')).toHaveText('Última mudança no código: anteontem');
});

test('the details split the code by language, from GitHub', async ({ page }) => {
  await page.route('https://api.github.com/repos/**/languages', (route) =>
    route.fulfill({ json: { TypeScript: 81_000, CSS: 11_600, HTML: 7_000, Shell: 400, Dockerfile: 100 } }));
  await page.goto('/#trail');
  await expect(page.locator('dialog .languages')).toHaveText('The code by language: TypeScript 81% · CSS 12% · HTML 7%');
  await page.goto('/?lang=pt#trail');
  await expect(page.locator('dialog .languages')).toHaveText('O código por linguagem: TypeScript 81% · CSS 12% · HTML 7%');
});

test('without an answer from GitHub the lines just stay out', async ({ page }) => {
  await page.route('https://api.github.com/repos/**', (route) => route.fulfill({ status: 403, json: {} }));
  await page.goto('/#trail');
  await expect(page.locator('dialog h2')).toContainText('trail');
  await expect(page.locator('dialog .updated')).toBeHidden();
  await expect(page.locator('dialog .languages')).toBeHidden();
});

test('a project without a live site only links to the code', async ({ page }) => {
  await page.goto('/#recon');
  const dialog = page.getByRole('dialog', { name: /recon/ });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('paused')).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Open it live' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
});

test('filters the projects by what they are made with', async ({ page }) => {
  await page.goto('/');
  const cards = page.locator('#project-grid .card:visible');
  await page.getByRole('button', { name: 'Java', exact: true }).click();
  await expect(cards).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'booking-system' })).toBeVisible();
  await expect(page.locator('#filter-count')).toHaveText('1 of 10');

  await page.getByRole('button', { name: 'Python' }).click();
  await expect(page.getByRole('button', { name: 'Python' })).toHaveAttribute('aria-pressed', 'true');
  await expect(cards).toHaveCount(3);

  await page.getByRole('button', { name: 'All' }).click();
  await expect(cards).toHaveCount(10);
  await expect(page.locator('#filter-count')).toHaveText('');
});

test('the filter goes in the address, so it can be sent as a link', async ({ page }) => {
  await page.goto('/?tag=java');
  await expect(page.locator('#project-grid .card:visible')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Java', exact: true })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Python' }).click();
  await expect(page).toHaveURL(/\?tag=python$/);
  await page.getByRole('button', { name: 'All' }).click();
  await expect(page).toHaveURL(/\/$/);
  // a tag that doesn't exist just shows everything
  await page.goto('/?tag=cobol');
  await expect(page.locator('#project-grid .card:visible')).toHaveCount(10);
});

test('searches the projects by any word written about them', async ({ page }) => {
  await page.goto('/');
  const cards = page.locator('#project-grid .card:visible');
  const search = page.getByRole('searchbox', { name: 'Search the projects' });
  await search.fill('double booking');
  await expect(cards).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'booking-system' })).toBeVisible();
  await expect(page.locator('#filter-count')).toHaveText('1 of 10');
  await expect(page).toHaveURL(/\?q=double\+booking$/);

  // the Portuguese text counts too, with or without accents
  await search.fill('agendamento');
  await expect(cards).toHaveCount(1);
  await search.fill('nothing like this anywhere');
  await expect(cards).toHaveCount(0);
  await expect(page.locator('#filter-count')).toHaveText('No project has that. Try another word or All.');

  // together with the tag, and from a link
  await page.goto('/?tag=java&q=postgres');
  await expect(search).toHaveValue('postgres');
  await expect(cards).toHaveCount(1);
  await page.getByRole('button', { name: 'All' }).click();
  await expect(page).toHaveURL(/\?q=postgres$/);
  await search.fill('');
  await expect(cards).toHaveCount(10);
  await expect(page.locator('#filter-count')).toHaveText('');
  await expect(page).toHaveURL(/\/$/);
});

test('switches to Portuguese and remembers it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ler em português' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.getByRole('link', { name: 'Ver os projetos' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Automação' })).toBeVisible();
  await expect(page).toHaveTitle(/Desenvolvedor full-stack/);

  await page.reload();
  await expect(page.locator('h2').first()).toHaveText('Projetos');
  await page.getByRole('button', { name: 'Read in English' }).click();
  await expect(page.locator('h2').first()).toHaveText('Projects');
});

test('a link with ?lang=pt opens in Portuguese, project included', async ({ page }) => {
  await page.goto('/?lang=pt#overlog');
  const dialog = page.getByRole('dialog', { name: /overlog/ });
  await expect(dialog.getByText('O app de treino que eu mesmo uso')).toBeVisible();
  await expect(dialog.getByText('em andamento')).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Abrir no ar' })).toBeVisible();

  // the filter speaks Portuguese too
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Python' }).click();
  await expect(page.locator('#filter-count')).toHaveText('3 de 10');
});

test('has a preview card for when the link is shared', async ({ page, request }) => {
  await page.goto('/');
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(image).toBe('https://viniciusclemos.github.io/og.png');
  // the file the tag points to is really there
  const res = await request.get('/og.png');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('image/png');
});

test('things appear as they scroll into view', async ({ page }) => {
  await page.goto('/');
  const last = page.locator('#contact h2');
  // below the fold it waits hidden...
  await expect(last).not.toHaveClass(/\bin\b/);
  await last.scrollIntoViewIfNeeded();
  // ...and animates in once it's on screen
  await expect(last).toHaveClass(/\bin\b/);
  await expect(last).toHaveCSS('opacity', '1');
});

test('the menu link of the section on screen is marked', async ({ page }) => {
  await page.goto('/');
  await page.locator('#about').scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 200);
  await expect(page.locator('nav a[href="#about"]')).toHaveClass(/active/);
});

test('with reduced motion everything is simply there', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#contact h2')).toHaveCSS('opacity', '1');
});

test('an address that names a project goes to it, and any other gets a page of its own', async ({ page }) => {
  await page.route('https://github.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'the code' }));

  // waitForURL also waits for the page to finish loading, so the next address doesn't cut it short
  await page.goto('/trail');
  await page.waitForURL(/\/#trail$/);
  await expect(page.getByRole('dialog', { name: 'trail' })).toBeVisible();
  // by the name of the repo too, keeping the language that was in the link
  await page.goto('/url-shortener/?lang=pt');
  await page.waitForURL(/\/\?lang=pt#trail$/);
  // one that isn't on a card goes straight to its code
  await page.goto('/todo-list');
  await page.waitForURL('https://github.com/ViniciuscLemos/todo-list');

  for (const scheme of ['dark', 'light']) {
    // loaded again in each theme: switching with the page open catches the colors halfway
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto('/a/b/nothing');
    await expect(page.getByRole('heading', { name: 'Nothing here' })).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations.map((v) => `${scheme}: ${v.id}`)).toEqual([]);
  }
  await page.goto('/a/b/nothing?lang=pt');
  await expect(page.getByRole('heading', { name: 'Não tem nada aqui' })).toBeVisible();
  await page.getByRole('link', { name: 'Ver os projetos' }).click();
  await expect(page).toHaveURL(/\/#projects$/);
});

test('printed, every project is there with its address, in black on white', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/?tag=java');
  const cards = page.locator('#project-grid > li:visible');
  const java = await cards.count();
  expect(java).toBeLessThan(10);
  await expect(page.locator('.printed').first()).toBeHidden();

  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
  await expect(page.locator('.top')).toBeHidden();
  await expect(page.locator('#filters')).toBeHidden();
  await expect(page.locator('.hero').getByText('@gmail.com')).toBeVisible();
  // the filter still counts
  await expect(cards).toHaveCount(java);
  await expect(page.getByText('github.com/ViniciuscLemos/booking-system', { exact: true })).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  // nobody scrolled down to these, so on screen they'd still be see-through
  for (const part of ['#more-list li', '.about .reveal']) await expect(page.locator(part).last()).toHaveCSS('opacity', '1');

  // with a project open, only that one
  await page.goto('/#trail');
  await expect(page.locator('#project-grid')).toBeHidden();
  await expect(page.locator('.dialog-text h2')).toBeVisible();
  await expect(page.locator('.neighbours')).toBeHidden();
});

test('no accessibility problems and nothing wider than the screen', async ({ page }) => {
  for (const scheme of ['dark', 'light']) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    // the page, and the page with a project open
    for (const path of ['/', '/#expense-tracker', '/?lang=pt#booking-system']) {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(results.violations.map((v) => `${scheme} ${path}: ${v.id}`)).toEqual([]);
    }
  }
  await page.goto('/');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
