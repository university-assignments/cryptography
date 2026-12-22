import { describe, expect, it } from 'vitest';
import {
	bchCode, columnOrder, encryptBch, niederreiterKey,
} from '../bch';

describe('Перестановка', () =>
{
	it('отклоняет номера столбцов вне матрицы', () =>
	{
		expect(columnOrder('(1,3,13)', 12)).toHaveProperty('error');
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
		for (const beta of [ 6, 2 ]) expect(bchCode(7, beta)).toHaveProperty('error');
	});

	it('воспроизводит открытый ключ и шифртекст из конспекта', () =>
	{
		const code = bchCode(7, 3);

		if ('error' in code) throw new Error(code.error);
		const key = niederreiterKey(code, '1 2 0 0;0 3 1 0;0 0 4 2;0 0 0 5', '(1,6,4,3)(2,5)');

		if ('error' in key) throw new Error(key.error);
		expect(key.order).toEqual([ 6, 5, 1, 3, 2, 4 ]);
		expect(key.publicKey).toEqual([
			[ 6, 1, 3, 3, 0, 1 ],
			[ 4, 0, 4, 6, 5, 2 ],
			[ 0, 5, 6, 1, 4, 5 ],
			[ 3, 6, 5, 3, 6, 5 ],
		]);
		expect(encryptBch(key, '(0,4,0,3,0,0)')).toMatchObject({ y: [ 6, 4, 2, 5 ] });
		expect(encryptBch(key, '0,4,0,3,0,1')).toHaveProperty('error');
	});
});
