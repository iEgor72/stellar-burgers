import { describe, expect, test } from '@jest/globals';

import { ingredients, order } from '../../../tests/fixtures';
import reducer, {
  addIngredient,
  moveIngredient,
  removeIngredient,
} from './burger-constructor';
import { createOrder } from './order';

import type { TConstructorState } from '@utils-types';

describe('Редьюсер конструктора бургера', () => {
  const [bun, anotherBun, main, sauce] = ingredients;
  const initialState: TConstructorState = { bun: null, ingredients: [] };
  const filledState: TConstructorState = {
    bun: { ...bun, id: 'bun' },
    ingredients: [
      { ...main, id: 'main-1' },
      { ...sauce, id: 'sauce-1' },
      { ...main, id: 'main-2' },
    ],
  };

  test('Возвращает начальное состояние для неизвестного экшена', () => {
    expect(reducer(undefined, { type: 'UNKNOWN' })).toEqual(initialState);
  });

  test('Добавляет булку отдельно от начинок', () => {
    const action = addIngredient(bun);
    expect(action.payload.id).toEqual(expect.any(String));
    expect(reducer(initialState, action)).toEqual({
      bun: action.payload,
      ingredients: [],
    });
  });

  test('Заменяет выбранную булку другой', () => {
    const action = addIngredient(anotherBun);
    expect(reducer(filledState, action)).toEqual({
      ...filledState,
      bun: action.payload,
    });
  });

  test('Добавляет начинку, сохраняя булку и прежние ингредиенты', () => {
    const action = addIngredient(sauce);
    expect(reducer(filledState, action)).toEqual({
      ...filledState,
      ingredients: [...filledState.ingredients, action.payload],
    });
  });

  test('Различает два экземпляра одинакового ингредиента по уникальному id', () => {
    const first = addIngredient(main);
    const second = addIngredient(main);
    expect(first.payload.id).not.toBe(second.payload.id);
    const state = reducer(reducer(initialState, first), second);
    expect(state.ingredients).toEqual([first.payload, second.payload]);
  });

  test('Удаляет только выбранный экземпляр начинки', () => {
    expect(reducer(filledState, removeIngredient('main-1'))).toEqual({
      ...filledState,
      ingredients: [filledState.ingredients[1], filledState.ingredients[2]],
    });
    expect(filledState.ingredients).toHaveLength(3);
  });

  test('Не удаляет ингредиенты при неизвестном id', () => {
    expect(reducer(filledState, removeIngredient('missing'))).toEqual(filledState);
  });

  test.each([
    { from: 0, to: 2, expected: [1, 2, 0] },
    { from: 2, to: 0, expected: [2, 0, 1] },
  ])('Перемещает начинку с $from на $to', ({ from, to, expected }) => {
    expect(reducer(filledState, moveIngredient({ from, to }))).toEqual({
      ...filledState,
      ingredients: expected.map((index) => filledState.ingredients[index]),
    });
    expect(filledState.ingredients.map(({ id }) => id)).toEqual([
      'main-1',
      'sauce-1',
      'main-2',
    ]);
  });

  test.each([
    { from: -1, to: 0 },
    { from: 0, to: -1 },
    { from: 3, to: 0 },
    { from: 0, to: 3 },
  ])('Игнорирует перемещение за пределы массива: $from → $to', (position) => {
    expect(reducer(filledState, moveIngredient(position))).toEqual(filledState);
  });

  test('Оставляет ингредиент на месте при одинаковых индексах', () => {
    expect(reducer(filledState, moveIngredient({ from: 1, to: 1 }))).toEqual(
      filledState
    );
  });

  test('Очищает булку и начинки после успешного создания заказа', () => {
    expect(
      reducer(filledState, createOrder.fulfilled(order, 'request', order.ingredients))
    ).toEqual(initialState);
  });

  test('Сохраняет бургер во время отправки заказа и при ошибке', () => {
    expect(
      reducer(filledState, createOrder.pending('request', order.ingredients))
    ).toEqual(filledState);
    expect(
      reducer(
        filledState,
        createOrder.rejected(new Error('Нет сети'), 'request', order.ingredients)
      )
    ).toEqual(filledState);
  });
});
