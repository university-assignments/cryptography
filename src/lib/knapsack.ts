import { ALPHABETS, fromIndices, toIndices } from './alphabet';
import { egcd } from './modmath';

export const LETTER_BITS = 5;

interface Failure
{
	ok: false;
	error: string;
}

export interface KnapsackKey
{
	ok: true;
	b: number[];
	n: number;
	c: number;
	bezout: { x: number; y: number };
	inverse: number;
	a: number[];
	sum: number;
}

/** Целые числа в десятичной записи, без округления дробных и слишком больших значений. */
export function unsigned (text: string): number
{
	const value = Number(text);

	return (/^\d+$/u).test(text.trim()) && Number.isSafeInteger(value)
		? value
		: Number.NaN;
}

function numbers (text: string): number[]
{
	return text.trim().split(/\s*[,;]\s*|\s+/u).
		map(unsigned);
}

function sum (values: number[]): number
{
	return values.reduce((total, value) => total + value, 0);
}

/** Только промежуточное произведение может выйти за диапазон точных целых Number. */
function productMod (x: number, y: number, n: number): number
{
	return Number(BigInt(x) * BigInt(y) % BigInt(n));
}

/** Восстановление сверхвозрастающего рюкзака A из открытого B. */
export function recoverKnapsack (weights: string, n: number, c: number): KnapsackKey | Failure
{
	if (!Number.isSafeInteger(n) || n < 2) return { ok: false, error: 'Модуль n должен быть целым числом больше 1.' };
	if (!Number.isSafeInteger(c) || c < 1) return { ok: false, error: 'Множитель c должен быть целым положительным числом.' };

	const b = numbers(weights);

	if (b.some((item) => !(item > 0 && item < n))) return { ok: false, error: 'Введите веса B через запятую. Каждый вес должен быть целым числом от 1 до n − 1.' };
	if (!Number.isSafeInteger(sum(b))) return { ok: false, error: 'Сумма весов B слишком велика для точного расчёта.' };

	const { g, x, y } = egcd(c, n);

	if (g !== 1) return { ok: false, error: `НОД(${c}, ${n}) = ${g}. Обратного к c по модулю n нет.` };

	const inverse = x < 0
		? x + n
		: x;
	const a = b.map((item) => productMod(inverse, item, n));
	let total = 0;

	for (const [ i, value ] of a.entries())
	{
		if (value <= total) return { ok: false, error: `Рюкзак A не сверхвозрастающий. Вес №${i + 1} равен ${value} и должен превышать сумму предыдущих весов ${total}.` };

		total += value;
		if (total >= n) return { ok: false, error: 'Модуль n должен быть больше суммы всех весов A.' };
	}

	return { ok: true, b, n, c, bezout: { x, y }, inverse, a, sum: total };
}

interface Encryption
{
	ok: true;
	input: string;
	indices: number[];
	bits: string;
	padding: string;
	blocks: { bits: string; terms: number[]; value: number }[];
	output: number[];
}

/** Сначала записываем номера букв по пять бит, затем делим всю строку по длине B. */
export function knapsackEncrypt (text: string, key: KnapsackKey, pad = ''): Encryption | Failure
{
	const word = text.replace(/\s/gu, '');

	if (!(/^[a-zA-Z]+$/u).test(word)) return { ok: false, error: 'Введите слово латинскими буквами A–Z.' };

	const input = word.toUpperCase();
	const indices = toIndices(input, ALPHABETS.lat);
	const bits = indices.map((value) => value.toString(2).padStart(LETTER_BITS, '0')).join('');
	const width = key.b.length;
	const count = (width - bits.length % width) % width;

	/* В тетради для TIME, BAUM и SIZE последний блок 000001. Условие добивку не задаёт. */
	const auto = width === 6 && count === 4 && bits.endsWith('00')
		? '0001'
		: '0'.repeat(count);
	const padding = pad.trim() || auto;

	if (padding && !count) return { ok: false, error: 'Все блоки полны. Очистите поле добивки.' };
	if (padding.length !== count || (/[^01]/u).test(padding)) return { ok: false, error: `В добивке нужны только 0 и 1. Требуемая длина в битах — ${count}.` };

	const padded = bits + padding;
	const blocks: Encryption['blocks'] = [];

	for (let i = 0; i < padded.length; i += width)
	{
		const block = padded.slice(i, i + width);
		const terms = key.b.filter((_, j) => block[j] === '1');

		blocks.push({ bits: block, terms, value: sum(terms) });
	}

	return { ok: true, input, indices, bits, padding, blocks, output: blocks.map((block) => block.value) };
}

interface Decryption
{
	ok: true;
	input: number[];
	blocks: { z: number; terms: number[]; bits: string }[];
	bits: string;
	padding: string;
	indices: number[];
	output: string;
}

/** Каждый остаток раскладываем жадно по A, записывая биты в исходном порядке весов. */
export function knapsackDecrypt (cipher: string, key: KnapsackKey, trim?: number): Decryption | Failure
{
	const input = numbers(cipher);

	if (input.some(Number.isNaN)) return { ok: false, error: 'Шифртекст состоит из целых неотрицательных чисел через запятую.' };

	const blocks: Decryption['blocks'] = [];
	const width = key.a.length;

	for (const [ i, value ] of input.entries())
	{
		const z = productMod(key.inverse, value, key.n);
		let rest = z;
		const terms: number[] = [];
		const bits = Array<number>(width).fill(0);

		for (let j = width - 1; j >= 0; j--)
		{
			const weight = key.a[j]!;

			if (weight > rest) continue;

			terms.push(weight);
			bits[j] = 1;
			rest -= weight;
		}

		if (rest !== 0) return { ok: false, error: `Блок №${i + 1}. Число ${z} не представляется суммой весов A. Остаток равен ${rest}.` };
		if (sum(key.b.filter((_, j) => bits[j])) !== value) return { ok: false, error: `Блок №${i + 1}. Сумма выбранных весов B не совпадает с числом ${value}.` };

		blocks.push({ z, terms, bits: bits.join('') });
	}

	const padded = blocks.map((block) => block.bits).join('');
	const count = trim ?? padded.length % LETTER_BITS;
	const length = padded.length - count;

	if (!Number.isInteger(count) || count < 0 || count >= width || length <= 0 || length % LETTER_BITS !== 0)
	{
		return { ok: false, error: `Отбросьте от 0 до ${width - 1} бит так, чтобы из ${padded.length} бит получились полные группы по пять.` };
	}

	const bits = padded.slice(0, length);
	const indices: number[] = [];

	for (let i = 0; i < length; i += LETTER_BITS)
	{
		const group = bits.slice(i, i + LETTER_BITS);
		const value = Number.parseInt(group, 2);

		if (value >= ALPHABETS.lat.letters.length) return { ok: false, error: `Группа №${indices.length + 1} (${group}) даёт номер ${value} вне алфавита A–Z. Проверьте шифртекст и длину добивки.` };

		indices.push(value);
	}

	return { ok: true, input, blocks, bits, padding: padded.slice(length), indices, output: fromIndices(indices, ALPHABETS.lat) };
}
