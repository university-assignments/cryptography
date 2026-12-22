import { describe, expect, it } from 'vitest';
import { VARIANTS_4 } from '@/data/work-4/variants';
import {
	bchCode, columnOrder, encryptBch, niederreiterKey,
} from '../bch';
import { polyAdd, polyEval, polyScale } from '../poly';

describe('КР4, задание 1', () =>
{
	it.each(VARIANTS_4)('вариант $id выбирает расширение поля и β точного порядка n', ({ id, bch }) =>
	{
		const { q, n } = bch;
		const code = bchCode(q, n);

		if ('error' in code) throw new Error(code.error);
		expect(code.k).toBe(id === 5
			? 3
			: 2);
		expect(code.modulus).toHaveLength(code.k + 1);
		// Для многочленов степени 2 и 3 достаточно проверить отсутствие корней в Fq.
		for (let a = 0; a < q; a++) expect(polyEval(code.modulus, a, q)).not.toBe(0);
		expect(code.powers.slice(1, n)).not.toContainEqual([ 1 ]);
		expect(code.powers[n]).toEqual([ 1 ]);
		expect(code.h[0]).toEqual(code.powers.slice(0, n));
	});

	it.each([ 1, 3 ])('вариант %i сохраняет позицию 13 с листка и объясняет ошибку при n = 12', (id) =>
	{
		const { q, n, matrix, sigma } = VARIANTS_4[id - 1]!.bch;
		const code = bchCode(q, n);

		if ('error' in code) throw new Error(code.error);
		expect(niederreiterKey(code, matrix, sigma)).toMatchObject({ error: expect.stringMatching(/13.*12/u) });
	});

	// Номера столбцов AH для ненулевых координат X при композиции циклов справа налево.
	it.each([
		{ id: 2, first: 8, second: 3, a: 6, b: 5 },
		{ id: 4, first: 5, second: 8, a: 3, b: 6 },
		{ id: 5, first: 1, second: 11, a: 2, b: 1 },
		{ id: 6, first: 1, second: 4, a: 4, b: 3 },
	])('вариант $id шифрует по двум нужным столбцам AH', ({ id, first, second, a, b }) =>
	{
		const { q, n, matrix, sigma, encrypt } = VARIANTS_4[id - 1]!.bch;
		const code = bchCode(q, n);

		if ('error' in code) throw new Error(code.error);
		const key = niederreiterKey(code, matrix, sigma);

		if ('error' in key) throw new Error(key.error);
		const result = encryptBch(key, encrypt);

		if ('error' in result) throw new Error(result.error);
		expect(result.columns.map(({ j }) => key.order[j])).toEqual([ first, second ]);
		expect(result.y).toEqual(key.ah.map((row) => polyAdd(
			polyScale(row[first - 1]!, a, q),
			polyScale(row[second - 1]!, b, q),
			q,
		)));
	});

	it('разрешает пересечение циклов, но отвергает повтор в одном цикле', () =>
	{
		expect(columnOrder('(1,2)(2,3)', 4)).toEqual([ 2, 3, 1, 4 ]);
		expect(columnOrder('(1,2,1)', 4)).toHaveProperty('error');
	});
});

describe('КР4, пример с практики над F₇', () =>
{
	it('отвергает β порядка меньше шести', () =>
	{
		for (const beta of [ 6, 2 ]) expect(bchCode(7, 6, beta)).toHaveProperty('error');
	});

	it('воспроизводит открытый ключ и шифртекст из конспекта', () =>
	{
		const code = bchCode(7, 6, 3);

		if ('error' in code) throw new Error(code.error);
		const key = niederreiterKey(code, '1 2 0 0;0 3 1 0;0 0 4 2;0 0 0 5', '(1,6,4,3)(2,5)');

		if ('error' in key) throw new Error(key.error);
		expect(key.order).toEqual([ 6, 5, 1, 3, 2, 4 ]);
		expect(key.publicKey.map((row) => row.map((value) => value[0] ?? 0))).toEqual([
			[ 6, 1, 3, 3, 0, 1 ],
			[ 4, 0, 4, 6, 5, 2 ],
			[ 0, 5, 6, 1, 4, 5 ],
			[ 3, 6, 5, 3, 6, 5 ],
		]);
		expect(encryptBch(key, '(0,4,0,3,0,0)')).toMatchObject({ y: [[ 6 ], [ 4 ], [ 2 ], [ 5 ]] });
		expect(encryptBch(key, '0,4,0,3,0,1')).toHaveProperty('error');
	});
});
