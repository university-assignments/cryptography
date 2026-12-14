import { ALPHABETS, fromIndices, toIndices } from './alphabet';
import { mod } from './modmath';

const ALPHABET = ALPHABETS.ru33;
const MODULUS = ALPHABET.letters.length;

/** Функции Fᵢ в порядке вариантов на листе. В expr разделены все множители для подстановки чисел. */
export const FEISTEL_FUNCTIONS: {
	expr: string;
	apply: (k: number, x: number, y: number, z: number) => number[];
}[] = [
	{ expr: '(max(k,x),x·y·z,k)', apply: (k, x, y, z) => [ Math.max(k, x), x * y * z, k ] },
	{ expr: '(max(k,x),x·y,min(k,z))', apply: (k, x, y, z) => [ Math.max(k, x), x * y, Math.min(k, z) ] },
	{ expr: '(min(k,x),x·y·z,max(k,z))', apply: (k, x, y, z) => [ Math.min(k, x), x * y * z, Math.max(k, z) ] },
	{ expr: '(x·y,x+z,k·y)', apply: (k, x, y, z) => [ x * y, x + z, k * y ] },
	{ expr: '(k·x·y·z,x·y,k)', apply: (k, x, y, z) => [ k * x * y * z, x * y, k ] },
	{ expr: '(k·x·z,k·y,y·z)', apply: (k, x, y, z) => [ k * x * z, k * y, y * z ] },
];

interface FeistelConfig
{
	formula: number;
	k1: number;
	k2: number;
}

export interface FeistelRound
{
	i: number;
	key: number;
	argument: number[];
	base: number[];
	raw: number[];
	value: number[];
	combined: number[];
	result: number[];
}

interface FeistelResult
{
	ok: true;
	input: string;
	inDigits: number[];
	rounds: FeistelRound[];
	outDigits: number[];
	output: string;
}

export function feistelError ({ formula, k1, k2 }: FeistelConfig): string | null
{
	if (!FEISTEL_FUNCTIONS[formula - 1]) return 'Выберите одну из шести раундовых функций.';
	if ([ k1, k2 ].some((k) => !Number.isInteger(k) || k < 0 || k >= MODULUS)) return 'Ключи k₁ и k₂ должны быть целыми числами от 0 до 32.';

	return null;
}

/** Шифрование даёт (L₂, R₂) без дополнительной перестановки половин. */
export function solveFeistel (text: string, config: FeistelConfig, direction: 'encrypt' | 'decrypt'): FeistelResult | { ok: false; error: string }
{
	const error = feistelError(config);

	if (error) return { ok: false, error };

	const input = text.normalize().toUpperCase().
		replace(/\s/gu, '');
	const inDigits = toIndices(input, ALPHABET);

	if (inDigits.length !== 6 || inDigits.includes(-1)) return { ok: false, error: 'Введите ровно шесть русских букв. Пробелы между буквами можно опустить.' };

	const f = FEISTEL_FUNCTIONS[config.formula - 1]!;
	const decrypt = direction === 'decrypt';
	const sign = decrypt
		? -1
		: 1;
	const rounds: FeistelRound[] = [];
	let left = inDigits.slice(0, 3);
	let right = inDigits.slice(3);

	for (const i of decrypt
		? [ 2, 1 ]
		: [ 1, 2 ])
	{
		const key = i === 1
			? config.k1
			: config.k2;
		const [ argument, base ] = decrypt
			? [ left, right ]
			: [ right, left ];
		const raw = f.apply(key, argument[0]!, argument[1]!, argument[2]!);
		const value = raw.map((v) => mod(v, MODULUS));
		const combined = base.map((v, j) => v + sign * value[j]!);
		const result = combined.map((v) => mod(v, MODULUS));

		rounds.push({ i, key, argument, base, raw, value, combined, result });
		[ left, right ] = decrypt
			? [ result, argument ]
			: [ argument, result ];
	}

	const outDigits = [ ...left, ...right ];

	return { ok: true, input, inDigits, rounds, outDigits, output: fromIndices(outDigits, ALPHABET) };
}
