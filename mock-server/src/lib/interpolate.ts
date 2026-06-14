import { faker } from '@faker-js/faker';

const TOKENS: Record<string, () => unknown> = {
  current_date: () => new Date().toISOString().split('T')[0],
  current_timestamp: () => new Date().toISOString(),
  uuid: () => crypto.randomUUID(),

  'faker.person.fullName': () => faker.person.fullName(),
  'faker.person.firstName': () => faker.person.firstName(),
  'faker.person.lastName': () => faker.person.lastName(),
  'faker.internet.email': () => faker.internet.email(),
  'faker.internet.url': () => faker.internet.url(),
  'faker.internet.ip': () => faker.internet.ip(),
  'faker.number.int': () => faker.number.int(),
  'faker.number.float': () => faker.number.float(),
  'faker.lorem.word': () => faker.lorem.word(),
  'faker.lorem.sentence': () => faker.lorem.sentence(),
  'faker.lorem.paragraph': () => faker.lorem.paragraph(),
  'faker.location.city': () => faker.location.city(),
  'faker.location.country': () => faker.location.country(),
  'faker.location.streetAddress': () => faker.location.streetAddress(),
  'faker.phone.number': () => faker.phone.number(),
  'faker.date.recent': () => faker.date.recent().toISOString(),
  'faker.date.past': () => faker.date.past().toISOString(),
  'faker.date.future': () => faker.date.future().toISOString(),
  'faker.company.name': () => faker.company.name(),
  'faker.finance.amount': () => faker.finance.amount(),
  'faker.finance.currencyCode': () => faker.finance.currencyCode(),
  'faker.color.human': () => faker.color.human(),
};

function resolveToken(token: string): unknown {
  const fn = TOKENS[token.trim()];
  return fn ? fn() : `{{${token}}}`;
}

export function interpolate(value: unknown): unknown {
  if (typeof value === 'string') {
    const sole = value.match(/^\{\{([^}]+)\}\}$/);
    if (sole) return resolveToken(sole[1]);
    return value.replace(/\{\{([^}]+)\}\}/g, (_, t) => String(resolveToken(t)));
  }
  if (Array.isArray(value)) return value.map(interpolate);
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, interpolate(v)])
    );
  }
  return value;
}
