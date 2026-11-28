import { expect, test } from '@playwright/test';

import { ingredients, order, user } from './fixtures';

test.describe('Конструктор бургера', () => {
  const [bun, , main, sauce] = ingredients;

  test.beforeEach(async ({ page }) => {
    await page.routeFromHAR('tests/hars/burger-api.har', {
      url: '**/api/**',
      notFound: 'abort',
      update: false,
    });
  });

  test('Добавляет булку и начинки из каталога в конструктор', async ({ page }) => {
    await page.goto('/');
    const constructor = page.getByTestId('burger-constructor');
    await expect(constructor.getByText('Выберите булки', { exact: true })).toHaveCount(
      2
    );
    await expect(
      constructor.getByText('Выберите начинку', { exact: true })
    ).toBeVisible();

    for (const ingredient of [bun, main, sauce]) {
      const card = page.locator('li').filter({
        has: page.getByRole('link', { name: ingredient.name, exact: false }),
      });
      await card.getByRole('button', { name: 'Добавить', exact: true }).click();
    }

    await expect(
      constructor.getByText(`${bun.name} (верх)`, { exact: true })
    ).toBeVisible();
    await expect(
      constructor.getByText(`${bun.name} (низ)`, { exact: true })
    ).toBeVisible();
    await expect(constructor.getByText(main.name, { exact: true })).toBeVisible();
    await expect(constructor.getByText(sauce.name, { exact: true })).toBeVisible();
    await expect(constructor.getByText('Выберите начинку', { exact: true })).toHaveCount(
      0
    );
  });

  test.describe('Модальное окно ингредиента', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/');
      await page.getByRole('link').filter({ hasText: main.name }).click();
    });

    test('Показывает данные выбранного ингредиента и закрывается крестиком', async ({
      page,
    }) => {
      const modal = page.locator('#modals');
      await expect(
        modal.getByRole('heading', { name: main.name, exact: true })
      ).toBeVisible();
      await expect(
        modal.getByRole('img', { name: 'изображение ингредиента.' })
      ).toHaveAttribute('src', main.image_large);
      for (const [label, value] of [
        ['Калории, ккал', main.calories],
        ['Белки, г', main.proteins],
        ['Жиры, г', main.fat],
        ['Углеводы, г', main.carbohydrates],
      ] as const) {
        await expect(modal.locator('li').filter({ hasText: label })).toHaveText(
          `${label}${value}`
        );
      }
      await expect(page).toHaveURL(`/ingredients/${main._id}`);
      await modal.getByRole('button', { name: 'Закрыть', exact: true }).click();
      await expect(
        modal.getByRole('heading', { name: main.name, exact: true })
      ).toHaveCount(0);
      await expect(page).toHaveURL('/');
    });

    test('Закрывается по клику на оверлей', async ({ page }) => {
      const modal = page.locator('#modals');
      await expect(
        modal.getByRole('heading', { name: main.name, exact: true })
      ).toBeVisible();
      await page.getByTestId('modal-overlay').click({ position: { x: 5, y: 5 } });
      await expect(
        modal.getByRole('heading', { name: main.name, exact: true })
      ).toHaveCount(0);
      await expect(page).toHaveURL('/');
    });
  });

  test('Создаёт заказ, показывает его номер и очищает конструктор', async ({
    context,
    page,
  }) => {
    await context.addCookies([
      {
        name: 'accessToken',
        value: 'Bearer test-access-token',
        domain: 'localhost',
        path: '/',
      },
    ]);
    await page.addInitScript(() =>
      localStorage.setItem('refreshToken', 'test-refresh-token')
    );
    await page.goto('/');
    await expect(page.getByRole('link', { name: user.name, exact: true })).toBeVisible();

    for (const ingredient of [bun, main, sauce]) {
      await page
        .locator('li')
        .filter({
          has: page.getByRole('link').filter({ hasText: ingredient.name }),
        })
        .getByRole('button', { name: 'Добавить', exact: true })
        .click();
    }

    const constructor = page.getByTestId('burger-constructor');
    await expect(constructor.getByText(main.name, { exact: true })).toBeVisible();
    const requestPromise = page.waitForRequest(
      (request) => request.url().endsWith('/api/orders') && request.method() === 'POST'
    );
    await constructor
      .getByRole('button', { name: 'Оформить заказ', exact: true })
      .click();
    const request = await requestPromise;
    expect(request.postDataJSON()).toEqual({ ingredients: order.ingredients });
    expect(request.headers().authorization).toBe('Bearer test-access-token');

    const modal = page.locator('#modals');
    await expect(
      modal.getByRole('heading', { name: String(order.number), exact: true })
    ).toBeVisible();
    await expect(
      modal.getByText('Ваш заказ начали готовить', { exact: true })
    ).toBeVisible();
    await expect(constructor.getByText('Выберите булки', { exact: true })).toHaveCount(
      2
    );
    await expect(
      constructor.getByText('Выберите начинку', { exact: true })
    ).toBeVisible();
    await expect(constructor.getByText(main.name, { exact: true })).toHaveCount(0);
    await expect(constructor.getByText(sauce.name, { exact: true })).toHaveCount(0);
    await modal.getByRole('button', { name: 'Закрыть', exact: true }).click();
    await expect(
      modal.getByRole('heading', { name: String(order.number), exact: true })
    ).toHaveCount(0);
  });
});
