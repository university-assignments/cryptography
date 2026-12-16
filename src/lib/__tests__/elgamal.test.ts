import { describe, expect, it } from 'vitest';
import { findVariant3, VARIANTS_3 } from '@/data/work-3/variants';
import { elGamalDecrypt, elGamalEncrypt, solveElGamalKey } from '../elgamal';

const ANSWERS: Record<number, { a: number; encrypt: string; decrypt: string }> = {
	1: { a: 10, encrypt: 'NUUHTU**', decrypt: 'SEED' },
	2: { a: 5, encrypt: 'ERQKMHGQ', decrypt: 'ROUT' },
	3: { a: 6, encrypt: 'JSHCMP*U', decrypt: 'LEER' },
	4: { a: 7, encrypt: 'NHHOGPRQ', decrypt: 'WEIN' },
	5: { a: 10, encrypt: 'DIQLIBGF', decrypt: 'HEBE' },
	6: { a: 5, encrypt: 'MMHG*HJB', decrypt: 'HEXE' },
};

describe.each(VARIANTS_3)('Эль-Гамаль, вариант $id', ({ id, elgamal }) =>
{
	const key = solveElGamalKey(elgamal);
	const expected = ANSWERS[id]!;

	if (!key.ok) throw new Error(key.error);

	it('шифрует по условию и восстанавливает исходный текст', () =>
	{
		const encrypted = elGamalEncrypt(key, elgamal.encrypt, elgamal.randomizers);

		if (!encrypted.ok) throw new Error(encrypted.error);
		expect(encrypted.output).toBe(expected.encrypt);

		const back = elGamalDecrypt(key, encrypted.output);

		expect(back.ok && back.output).toBe(elgamal.encrypt);
	});

	it('находит показатель и раскрывает вычисления для каждой пары с листа', () =>
	{
		expect(key.a).toBe(expected.a);
		expect(key.powers).toHaveLength(key.a + 1);
		expect(key.powers.at(-1)).toBe(key.beta);

		const decrypted = elGamalDecrypt(key, elgamal.decrypt);

		if (!decrypted.ok) throw new Error(decrypted.error);
		expect(decrypted.output).toBe(expected.decrypt);
		expect(decrypted.steps).toHaveLength(elgamal.decrypt.length / 2);
		for (const step of decrypted.steps)
		{
			expect(step.power).toBe(Number(BigInt(step.b) ** BigInt(key.a) % BigInt(key.p)));
			expect(step.power * step.inverse % key.p).toBe(1);
			expect(step.product).toBe(step.c * step.inverse);
			expect(step.x).toBe(step.product % key.p);
		}
	});
});

describe('Эль-Гамаль, подробные вычисления и свои данные', () =>
{
	const key = solveElGamalKey({ p: 29, alpha: 2, beta: 3 });

	if (!key.ok) throw new Error(key.error);

	it('пример с практики (9, 27) даёт 27 · 6 = 162 ≡ 17', () =>
	{
		const result = elGamalDecrypt(key, 'J*');

		expect(result.ok && result.steps).toEqual([{ b: 9, c: 27, power: 5, inverse: 6, product: 162, x: 17, letter: 'R' }]);
	});

	it('в варианте 2 шифртекст с выданного листа начинается с J* и даёт ROUT', () =>
	{
		const { elgamal } = findVariant3(2)!;

		expect(elgamal).toMatchObject({ p: 29, alpha: 2, beta: 3, encrypt: 'SIDE', decrypt: 'J*G*DRHO' });
		const result = elGamalDecrypt(key, elgamal.decrypt);

		if (!result.ok) throw new Error(result.error);

		expect(result.numbers).toEqual([ 9, 27, 6, 27, 3, 17, 7, 14 ]);
		expect(result.steps.map((step) => step.x)).toEqual([ 17, 14, 20, 19 ]);
		expect(result.output).toBe('ROUT');
	});

	it('в варианте 4 для L умножает 17⁷ mod 29 на номер буквы', () =>
	{
		const fourth = solveElGamalKey({ p: 29, alpha: 8, beta: 17 });

		if (!fourth.ok) throw new Error(fourth.error);

		const result = elGamalEncrypt(fourth, 'L', '7');

		expect(result.ok && result.steps).toEqual([{ x: 11, r: 7, b: 17, betaPower: 12, c: 16, pair: 'RQ' }]);
	});

	it('сохраняет нуль во второй позиции и все дополнительные символы', () =>
	{
		const result = elGamalEncrypt(key, 'a +*!', '1, 2, 3, 4');

		if (!result.ok) throw new Error(result.error);

		const decrypted = elGamalDecrypt(key, result.output);

		expect(decrypted.ok && decrypted.output).toBe('A+*!');
	});

	it('отклоняет неподходящий ключ, неверные рандомизаторы и некорректные пары', () =>
	{
		expect(solveElGamalKey({ p: 29, alpha: 28, beta: 3 }).ok).toBe(false);
		expect(solveElGamalKey({ p: 31, alpha: 2, beta: 3 }).ok).toBe(false);
		expect(elGamalEncrypt(key, 'AB', '4').ok).toBe(false);
		expect(elGamalEncrypt(key, 'AB', '1,0').ok).toBe(false);
		expect(elGamalDecrypt(key, 'AA').ok).toBe(false);
		expect(elGamalDecrypt(key, 'B+Q').ok).toBe(false);
		expect(elGamalDecrypt(key, 'X?').ok).toBe(false);
	});
});
