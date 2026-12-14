import { describe, expect, it } from 'vitest';
import { VARIANTS_3 } from '@/data/work-3/variants';
import { solveFeistel } from '../feistel';

const ANSWERS: Record<number, [string, string]> = {
	1: [ 'ЫОБЙЩХ', 'ЩУКАРЬ' ],
	2: [ 'ЪССГНМ', 'ЛОБЗИК' ],
	3: [ 'ЬРВАКЕ', 'ЧЕРДАК' ],
	4: [ 'ЙЙЮМРЦ', 'СОБОЛЬ' ],
	// Вторая координата в тетради равна 12, это Л в алфавите с Ё.
	5: [ 'БЛВШЙП', 'КОНЬЯК' ],
	6: [ 'УКАБУН', 'ЛАДОНЬ' ],
};

describe.each(VARIANTS_3)('сеть Фейстеля, вариант $id', ({ id, feistel }) =>
{
	const [ encrypted, decrypted ] = ANSWERS[id]!;

	it('шифрует X и расшифровывает Y с листа', () =>
	{
		expect(solveFeistel(feistel.encrypt, feistel, 'encrypt')).toMatchObject({ ok: true, output: encrypted });
		expect(solveFeistel(feistel.decrypt, feistel, 'decrypt')).toMatchObject({ ok: true, output: decrypted });
	});

	it('обращает оба раунда без перестановки в конце', () =>
	{
		expect(solveFeistel(encrypted, feistel, 'decrypt')).toMatchObject({ ok: true, output: feistel.encrypt });
		expect(solveFeistel(decrypted, feistel, 'encrypt')).toMatchObject({ ok: true, output: feistel.decrypt });
	});

	it('сохраняет Ё и обращается с крайними значениями ключей', () =>
	{
		const config = { formula: feistel.formula, k1: 0, k2: 32 };
		const result = solveFeistel('яёа аёя', config, 'encrypt');

		if (!result.ok) throw new Error(result.error);
		expect(result.inDigits).toEqual([ 32, 6, 0, 0, 6, 32 ]);
		expect(solveFeistel(result.output, config, 'decrypt')).toMatchObject({ ok: true, output: 'ЯЁААЁЯ' });
	});
});

describe('сеть Фейстеля, ход решения и проверка входных данных', () =>
{
	const config = { formula: 1, k1: 17, k2: 22 };

	it('записывает ключи в обратном порядке, произведение и разность до и после приведения', () =>
	{
		const result = solveFeistel('ЙУЫХЖС', config, 'decrypt');

		if (!result.ok) throw new Error(result.error);
		expect(result.rounds.map((step) => step.key)).toEqual([ 22, 17 ]);
		expect(result.rounds[0]).toEqual({
			i: 2,
			key: 22,
			argument: [ 10, 20, 28 ],
			base: [ 22, 7, 18 ],
			raw: [ 22, 5600, 22 ],
			value: [ 22, 23, 22 ],
			combined: [ 0, -16, -4 ],
			result: [ 0, 17, 29 ],
		});
	});

	it.each([ '', 'АБВ', 'АБВГДЕЁ', 'АБВГДA', 'АБВГДЕ!' ])('отклоняет неверный блок «%s»', (word) =>
	{
		expect(solveFeistel(word, config, 'decrypt').ok).toBe(false);
	});

	it.each([{ formula: 0 }, { formula: 7 }, { k1: NaN }, { k1: 1.5 }, { k1: -1 }, { k2: 33 }])('отклоняет неверные параметры %o', (overrides) =>
	{
		expect(solveFeistel('КОРОВА', { ...config, ...overrides }, 'encrypt').ok).toBe(false);
	});
});
