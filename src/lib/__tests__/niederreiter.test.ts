import { describe, expect, it } from 'vitest';
import { VARIANTS_4 } from '@/data/work-4/variants';
import { bchCode, encryptBch, niederreiterKey } from '../bch';
import { decryptBch } from '../niederreiter';

const answers = [
	{ y: [ 11, 5, 7, 7 ], z: [ 11, 7, 5, 2 ], x: '2,0,0,0,0,0,0,3,0,0,0,0' },
	{ y: [ 5, 12, 7, 3 ], z: [ 10, 8, 1, 2 ], x: '0,1,0,0,0,0,0,0,0,0,0,2' },
	{ y: [ 3, 2, 7, 11 ], z: [ 9, 6, 3, 5 ], x: '0,0,0,0,2,0,0,0,0,0,0,1' },
	{ y: [ 1, 11, 9, 1 ], z: [ 0, 7, 0, 5 ], x: '0,0,0,0,1,0,0,0,0,0,1,0' },
	{ y: [ 2, 2, 10, 2 ], z: [ 6, 1, 4, 11 ], x: '0,0,0,0,0,0,0,1,0,0,2,0' },
	{ y: [ 1, 8, 7, 4 ], z: [ 12, 5, 9, 3 ], x: '0,0,0,0,0,0,0,4,12,0,0,0' },
];

function makeKey (q: number, beta: number, matrix: string, sigma: string)
{
	const code = bchCode(q, q - 1, beta);

	if ('error' in code) throw new Error(code.error);
	const key = niederreiterKey(code, matrix, sigma);

	if ('error' in key) throw new Error(key.error);

	return key;
}

describe.each(VARIANTS_4)('КР4, задание 2, вариант $id', ({ id, primitive }) =>
{
	const { q, beta, matrix, sigma, encrypt, decrypt } = primitive;
	const key = makeKey(q, beta, matrix, sigma);
	const expected = answers[id - 1]!;

	it('шифрует X с листа', () =>
	{
		const result = encryptBch(key, encrypt);

		if ('error' in result) throw new Error(result.error);
		expect(result.y.map((v) => v[0] ?? 0)).toEqual(expected.y);
	});

	it('отдельно расшифровывает Y с листа и проверяет H′Xᵀ', () =>
	{
		const result = decryptBch(key, decrypt);

		if ('error' in result) throw new Error(result.error);
		expect(result.z).toEqual(expected.z);
		expect(result.x.join(',')).toBe(expected.x);
		expect(result.check.result.join(',')).toBe(decrypt);
	});
});

describe('Пример с практики', () =>
{
	const key = makeKey(7, 3, '1 2 0 0;0 3 1 0;0 0 4 2;0 0 0 5', '(1,6,4,3)(2,5)');

	it('совпадают промежуточные результаты и порядок координат', () =>
	{
		expect(decryptBch(key, '6,4,2,5')).toMatchObject({
			z: [ 1, 6, 0, 1 ],
			equation: { linear: 1, leading: 1, discriminant: 4, roots: [ 4, 2 ] },
			locations: [{ gamma: 2, m: 2 }, { gamma: 4, m: 4 }],
			e: [ 0, 0, 3, 0, 4, 0 ],
			x: [ 0, 4, 0, 3, 0, 0 ],
		});
	});

	it('при весе 0 или 1 не делит на нулевой определитель', () =>
	{
		for (const x of [ '0,0,0,0,0,0', '0,0,4,0,0,0' ])
		{
			const result = encryptBch(key, x);

			if ('error' in result) throw new Error(result.error);
			expect(decryptBch(key, result.y.map((v) => v[0] ?? 0).join(','))).toMatchObject({ x: x.split(',').map(Number) });
		}
		expect(decryptBch(key, '1,0,0,0')).toHaveProperty('error');
		expect(decryptBch(key, '0,0,0')).toHaveProperty('error');
	});
});
