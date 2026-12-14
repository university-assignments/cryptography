import { ALPHABETS, fromIndices, toIndices } from './alphabet';
import { modInverse, modPow } from './modmath';

const RU = ALPHABETS.ru33;

function divisor (n: number): number
{
	for (let k = 2; k * k <= n; k++)
	{
		if (n % k === 0) return k;
	}

	return n;
}

/** Учебный RSA с посимвольным кодированием А = 0, …, Я = 32. */
export function rsaKey (n: number, e: number)
{
	if (!Number.isInteger(n) || n < RU.letters.length || n > Math.floor(Math.sqrt(Number.MAX_SAFE_INTEGER)))
	{
		return { ok: false, error: 'Для русского алфавита нужен целый модуль от 33 до 94 906 265.' } as const;
	}

	const q = divisor(n);
	const p = n / q;

	if (p === 1 || p === q || divisor(p) !== p)
	{
		return { ok: false, error: 'Модуль n должен быть произведением двух разных простых чисел.' } as const;
	}

	const phi = (p - 1) * (q - 1);

	if (!Number.isInteger(e) || e <= 1 || e >= phi)
	{
		return { ok: false, error: `Выберите целое e от 2 до ${phi - 1}.` } as const;
	}

	const d = modInverse(e, phi);

	if (d === null) return { ok: false, error: `Числа e и φ(n) = ${phi} должны быть взаимно простыми.` } as const;

	return { ok: true, n, e, p, q, phi, d } as const;
}

/** При n > 33 часть остатков не имеет буквы. Сохраняем их числами без повторного приведения по модулю 33. */
export function rsaTransform (input: string, exponent: number, n: number)
{
	const value = input.trim().toUpperCase();
	const numbers = (/^\d+(?:[\s,]+\d+)*$/u).test(value);
	const indices = numbers
		? value.split(/[\s,]+/u).map(Number)
		: toIndices(value.replace(/\s/gu, ''), RU);

	if (!indices.length || indices.some((i) => i < 0 || i >= n))
	{
		return { ok: false, error: `Введите русские буквы или остатки от 0 до ${n - 1} через пробел или запятую.` } as const;
	}

	const result = indices.map((i) => modPow(i, exponent, n));
	const text = result.every((i) => i < RU.letters.length)
		? fromIndices(result, RU)
		: null;

	return { ok: true, indices, result, text } as const;
}
