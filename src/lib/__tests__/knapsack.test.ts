import { describe, expect, it } from 'vitest';
import { VARIANTS_3 } from '@/data/work-3/variants';
import {
	knapsackDecrypt,
	knapsackEncrypt,
	recoverKnapsack,
	unsigned,
} from '../knapsack';

/* Для №1 и №2 взяты пометки на полях страниц с TIME и BAUM. */
const ANSWERS: Record<number, { y: number[]; x: string; z: number[] }> = {
	1: { y: [ 1003, 804, 804, 4 ], x: 'WOLF', z: [ 169, 478, 474, 10 ] },
	2: { y: [ 2, 2, 806, 4 ], x: 'ESEL', z: [ 464, 64, 204, 14 ] },
	3: { y: [ 2203, 15604, 13604, 800 ], x: 'LIFE', z: [ 311, 4, 468, 600 ] },
	4: { y: [ 2201, 804, 13604, 800 ], x: 'LOVE', z: [ 311, 278, 468, 501 ] },
	5: { y: [ 1001, 806, 12804, 4 ], x: 'BERG', z: [ 200, 210, 464, 604 ] },
	6: { y: [ 2, 2002, 2201, 2800 ], x: 'HUND', z: [ 765, 410, 68, 414 ] },
};

function keyFor (id: number)
{
	const { b, n, c } = VARIANTS_3.find((item) => item.id === id)!.knapsack;
	const key = recoverKnapsack(b, n, c);

	if (!key.ok) throw new Error(key.error);

	return key;
}

describe.each(VARIANTS_3)('рюкзак, вариант $id', ({ id, knapsack }) =>
{
	const key = keyFor(id);
	const expected = ANSWERS[id]!;

	it('восстанавливает веса A и проверяет обратный множитель', () =>
	{
		expect(key.inverse).toBe(100);
		expect(key.c * key.bezout.x + key.n * key.bezout.y).toBe(1);
		expect(key.a).toEqual([ 4, 10, 64, 101, 200, 400 ]);
		expect(key.sum).toBe(779);
	});

	it('шифрует с добивкой из тетради, обратный ход возвращает слово', () =>
	{
		const result = knapsackEncrypt(knapsack.encrypt, key);

		if (!result.ok) throw new Error(result.error);

		expect(result.output).toEqual(expected.y);
		expect(knapsackDecrypt(result.output.join(','), key)).toMatchObject({ ok: true, output: knapsack.encrypt, padding: result.padding });
	});

	it('восстанавливает промежуточные суммы и текст с листа', () =>
	{
		const result = knapsackDecrypt(knapsack.decrypt, key);

		if (!result.ok) throw new Error(result.error);

		expect(result.blocks.map((block) => block.z)).toEqual(expected.z);
		expect(result.output).toBe(expected.x);
		const back = knapsackEncrypt(result.output, key, result.padding);

		expect(back.ok && back.output).toEqual(result.input);
	});
});

describe('рюкзак с произвольными данными', () =>
{
	const key = keyFor(1);

	it('повторяет пример с практики с шифрованием DOG и расшифрованием GHOSTS', () =>
	{
		const practice = recoverKnapsack('290,580,469,321,25,50', 617, 145);

		if (!practice.ok) throw new Error(practice.error);

		expect(practice).toMatchObject({ inverse: 200, a: [ 2, 4, 16, 32, 64, 128 ], sum: 246 });
		expect(knapsackEncrypt('DOG', practice)).toMatchObject({
			ok: true,
			padding: '000',
			blocks: [{ bits: '000110' }, { bits: '111000' }, { bits: '110000' }],
			output: [ 346, 1339, 870 ],
		});
		expect(knapsackDecrypt('790,1420,1191,809,895', practice)).toMatchObject({
			ok: true,
			blocks: [
				{ z: 48, bits: '001100' },
				{ z: 180, bits: '011101' },
				{ z: 38, bits: '110100' },
				{ z: 146, bits: '101001' },
				{ z: 70, bits: '110010' },
			],
			padding: '',
			output: 'GHOSTS',
		});
	});

	it('показывает выбранные веса в порядке вычитания и биты в исходном порядке', () =>
	{
		const result = knapsackDecrypt('13801 15604; 14804, 2000', key);

		if (!result.ok) throw new Error(result.error);

		expect(result.blocks[0]).toEqual({ z: 169, terms: [ 101, 64, 4 ], bits: '101100' });
		expect(result.blocks[1]).toEqual({ z: 478, terms: [ 400, 64, 10, 4 ], bits: '111001' });
	});

	it('принимает свои биты добивки, включая нулевой блок', () =>
	{
		expect(knapsackEncrypt('time', key, '0000')).toMatchObject({ ok: true, output: [ 1003, 804, 804, 0 ] });
		expect(knapsackEncrypt('BA UM', key, '1010')).toMatchObject({ ok: true, output: [ 2, 2, 806, 12802 ] });
		expect(knapsackEncrypt('ABCDEF', key)).toMatchObject({ ok: true, padding: '' });
	});

	it('сохраняет длину слова, когда пять бит добивки похожи на букву A', () =>
	{
		const encrypted = knapsackEncrypt('APPLE', key);

		if (!encrypted.ok) throw new Error(encrypted.error);

		const cipher = encrypted.output.join(',');

		expect(knapsackDecrypt(cipher, key, 5)).toMatchObject({ ok: true, output: 'APPLE', padding: '00000' });
		expect(knapsackDecrypt(cipher, key, 0)).toMatchObject({ ok: true, output: 'APPLEA' });
	});

	it('работает с другой длиной рюкзака и отрицательным коэффициентом Безу', () =>
	{
		const custom = recoverKnapsack('2,4,8,16,32', 33, 2);

		if (!custom.ok) throw new Error(custom.error);

		expect(custom.inverse).toBe(17);
		expect(knapsackEncrypt('AZ', custom)).toMatchObject({ ok: true, output: [ 0, 38 ] });
		expect(knapsackDecrypt('0,38', custom)).toMatchObject({ ok: true, output: 'AZ' });
		expect(knapsackDecrypt('62', custom).ok).toBe(false);
	});

	it('отвергает некорректные ключи', () =>
	{
		expect(recoverKnapsack('1,2', 10, 2).ok).toBe(false);
		expect(recoverKnapsack('1,2,3', 10, 1).ok).toBe(false);
		expect(recoverKnapsack('2,4,8', 14, 1).ok).toBe(false);
		expect(recoverKnapsack('1,,2', 5, 1).ok).toBe(false);
		expect(recoverKnapsack('1,0', 5, 1).ok).toBe(false);
		expect(recoverKnapsack('1,2', 3.5, 1).ok).toBe(false);
		expect(recoverKnapsack('1,2', 5, Number.NaN).ok).toBe(false);
		expect(unsigned('9007199254740993')).toBeNaN();
	});

	it('проверяет буквы, длину и содержимое добивки', () =>
	{
		expect(knapsackEncrypt('КИТ', key).ok).toBe(false);
		expect(knapsackEncrypt('TIME', key, '000').ok).toBe(false);
		expect(knapsackEncrypt('TIME', key, '0002').ok).toBe(false);
		expect(knapsackEncrypt('ABCDEF', key, '0').ok).toBe(false);
		expect(knapsackDecrypt('0', key, 2).ok).toBe(false);
		expect(knapsackDecrypt('0', key, 6).ok).toBe(false);
	});

	it('отвергает нечисловые и невозможные суммы, включая подмену на сравнимое число', () =>
	{
		for (const input of [ '', '1.5', '-1', '0x10', '1e2', '1', '19999' ])
		{
			expect(knapsackDecrypt(input, key).ok).toBe(false);
		}
	});
});
