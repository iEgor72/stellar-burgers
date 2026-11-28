import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import type { TIngredient, TOrder, TUser } from '../src/utils/types';

type Har = {
  log: {
    entries: {
      request: { url: string };
      response: { content: { text: string } };
    }[];
  };
};

const har = JSON.parse(
  readFileSync(resolve('tests/hars/burger-api.har'), 'utf8')
) as Har;

const response = (path: string): string => {
  const entry = har.log.entries.find(({ request }) => request.url.endsWith(path));
  if (!entry) throw new Error(`Нет HAR-ответа для ${path}`);
  return entry.response.content.text;
};

export const { data: ingredients } = JSON.parse(response('/ingredients')) as {
  data: TIngredient[];
};
export const { order } = JSON.parse(response('/orders')) as { order: TOrder };
export const { user } = JSON.parse(response('/auth/user')) as { user: TUser };
