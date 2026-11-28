import { describe, expect, test } from '@jest/globals';

import { ingredients } from '../../../tests/fixtures';
import reducer, { loadIngredients } from './ingredients';

describe('Редьюсер ингредиентов', () => {
  const initialState = { items: [], isLoading: false, error: null };

  test('Возвращает начальное состояние для неизвестного экшена', () => {
    expect(reducer(undefined, { type: 'UNKNOWN' })).toEqual(initialState);
  });

  test('При начале загрузки включает индикатор и очищает прошлую ошибку', () => {
    const state = { ...initialState, items: ingredients, error: 'Прошлая ошибка' };
    expect(reducer(state, loadIngredients.pending('request'))).toEqual({
      ...state,
      isLoading: true,
      error: null,
    });
  });

  test('При успешной загрузке сохраняет ингредиенты и выключает индикатор', () => {
    const state = { ...initialState, isLoading: true };
    expect(reducer(state, loadIngredients.fulfilled(ingredients, 'request'))).toEqual({
      ...initialState,
      items: ingredients,
    });
    expect(state).toEqual({ ...initialState, isLoading: true });
  });

  test('При ошибке сохраняет её текст и выключает индикатор', () => {
    const state = { ...initialState, items: ingredients, isLoading: true };
    expect(
      reducer(state, loadIngredients.rejected(new Error('Нет сети'), 'request'))
    ).toEqual({
      ...state,
      isLoading: false,
      error: 'Нет сети',
    });
  });

  test('Использует стандартный текст ошибки, если сообщение не передано', () => {
    expect(
      reducer(initialState, { type: loadIngredients.rejected.type, error: {} })
    ).toEqual({
      ...initialState,
      error: 'Ошибка загрузки',
    });
  });
});
