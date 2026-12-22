import { type NiederreiterKey, readVector } from './bch';
import { type Matrix, det, matVec } from './matrix';
import { mod, modInverse } from './modmath';

/** Обе системы из тетради решаются по правилу Крамера. */
function cramer (a: Matrix, b: number[], q: number)
{
	const delta = mod(det(a), q);
	const inverse = modInverse(delta, q);

	if (inverse === null) return null;

	const columns = [ 0, 1 ].map((j) =>
	{
		const matrix = a.map((row, i) =>
		{
			const copy = [ ...row ];

			copy[j] = b[i]!;

			return copy;
		});
		const numerator = mod(det(matrix), q);

		return { matrix, numerator, value: numerator * inverse % q };
	});

	return { a, b, delta, inverse, columns };
}

export type CramerSteps = NonNullable<ReturnType<typeof cramer>>;

function quadratic (linear: number, leading: number, q: number)
{
	const discriminant = mod(linear ** 2 - 4 * leading, q);
	const sqrt = Array.from({ length: q }, (_, i) => i).find((i) => i ** 2 % q === discriminant);
	const inverse = modInverse(2 * leading, q);

	if (!sqrt || inverse === null) return null;
	const roots = [ sqrt, -sqrt ].map((root) => mod((-linear + root) * inverse, q));

	return { linear, leading, discriminant, sqrt, inverse, roots };
}

const invalid = { error: 'С этими A, σ и β введённый Y не соответствует сообщению веса до 2. Сверьте исходные данные.' };

/** Штатная расшифровка в №2 с заданными A и σ, для примитивного БЧХ-кода при d = 5. */
export function decryptBch (key: NiederreiterKey, text: string)
{
	const { q, n, inverse, order, powers } = key;

	if (key.k !== 1 || n !== q - 1) return { error: 'Для задания 2 нужен примитивный код с n = q − 1.' };
	const y = readVector(text, 4, q);

	if ('error' in y) return y;

	const product = matVec(inverse, y, q);
	const z = product.result;
	const [ s1, s2, s3, s4 ] = z as [number, number, number, number];

	const locator = cramer([[ s2, s1 ], [ s3, s2 ]], [ mod(-s3, q), mod(-s4, q) ], q);
	const e = Array<number>(n).fill(0);
	let equation = null;
	let magnitudes = null;
	let roots: number[] = [];

	if (locator)
	{
		equation = quadratic(locator.columns[0]!.value, locator.columns[1]!.value, q);
		if (!equation) return invalid;
		roots = equation.roots;
	}
	else if (z.some(Boolean))
	{
		// При одной ошибке S₂ = γS₁. Совместность всех четырёх уравнений проверяется ниже.
		if (!s1 || !s2) return invalid;
		roots = [ s1 * modInverse(s2, q)! % q ];
	}

	const locations = roots.map((root) =>
	{
		const gamma = modInverse(root, q)!;
		const m = powers.findIndex((p) => p[0] === gamma);

		return { root, gamma, m };
	});

	if (locations.length === 2)
	{
		const first = locations.map(({ gamma }) => gamma);
		const second = first.map((v) => v * v % q);

		magnitudes = cramer([ first, second ], [ s1, s2 ], q);
		if (!magnitudes) return invalid;
	}
	for (const [ i, { m, root }] of locations.entries())
	{
		e[m] = magnitudes
			? magnitudes.columns[i]!.value
			: s1 * root % q;
		if (!e[m]) return invalid;
	}

	const x = order.map((i) => e[i - 1]!);
	const check = matVec(key.publicKey.map((row) => row.map((v) => v[0] ?? 0)), x, q);

	if (check.result.some((v, i) => v !== y[i])) return invalid;

	return { y, product, z, locator, equation, locations, magnitudes, e, x, check };
}
