import {
	type Matrix, inverseMod, parseMatrix, parseVector,
} from './matrix';
import { modPow } from './modmath';

export interface BchCode
{
	q: number;
	n: number;
	powers: number[];
	h: Matrix;
}

export interface NiederreiterKey extends BchCode
{
	a: Matrix;
	inverse: Matrix;
	ah: Matrix;
	order: number[];
	publicKey: Matrix;
}

interface Failure { error: string }

/** Примитивный БЧХ-код в узком смысле, c = 1 и d = 5. */
export function bchCode (q: number, beta: number): BchCode | Failure
{
	if (![ 7, 11, 13, 17 ].includes(q)) return { error: 'Для q укажите простое число от 7 до 17.' };
	if (!Number.isInteger(beta) || beta < 1 || beta >= q) return { error: 'Элемент β должен быть целым числом от 1 до q − 1.' };

	const n = q - 1;
	const powers = Array.from({ length: q }, (_, j) => modPow(beta, j, q));
	const order = powers.indexOf(1, 1);

	if (order !== n) return { error: `Порядок β равен ${order}. Нужен элемент порядка ${n}.` };

	const h = [ 1, 2, 3, 4 ].map((i) => Array.from({ length: n }, (_, j) => powers[i * j % n]!));

	return { q, n, powers, h };
}

/** В j-й столбец H′ берём столбец σ(j) из AH. Циклы действуют справа налево. */
export function columnOrder (sigma: string, n: number): number[] | Failure
{
	const order = Array.from({ length: n }, (_, j) => j + 1);
	const cycles = sigma.match(/\([^()]*\)/gu);

	if (!cycles || cycles.join('') !== sigma.replace(/\)\s+\(/gu, ')(').trim())
	{
		return { error: 'Запишите перестановку циклами, например (1,2,3)(4,5). Для тождественной перестановки введите ().' };
	}

	for (const cycle of cycles.reverse())
	{
		const body = cycle.slice(1, -1).trim();

		if (!body && cycles.length === 1) continue;
		if (!(/^\d+(?:(?:\s*,\s*|\s+)\d+)*$/u).test(body)) return { error: 'В циклах нужны номера столбцов через запятую или пробел.' };

		const positions = body.split(/[\s,]+/u).map(Number);
		const outside = positions.find((i) => i < 1 || i > n);

		if (outside !== undefined) return { error: `В σ указана позиция ${outside}. При n = ${n} столбцы пронумерованы от 1 до ${n}. Уточните перестановку для вычисления H′ и шифртекста.` };
		if (new Set(positions).size !== positions.length) return { error: 'Внутри одного цикла номера не должны повторяться.' };

		for (const [ j, value ] of order.entries())
		{
			const index = positions.indexOf(value);

			if (index !== -1) order[j] = positions[(index + 1) % positions.length]!;
		}
	}

	return order;
}

export function niederreiterKey (code: BchCode, matrix: string, sigma: string): NiederreiterKey | Failure
{
	const { q, n, h } = code;
	const a = parseMatrix(matrix);

	if (!a || a.length !== 4 || a.some((row) => row.length !== 4 || row.some((v) => v < 0 || v >= q)))
	{
		return { error: `Для A нужны 4 строки по 4 числа от 0 до ${q - 1}.` };
	}
	const inverse = inverseMod(a, q);

	if ('error' in inverse) return inverse;
	const order = columnOrder(sigma, n);

	if ('error' in order) return order;

	const ah = a.map((row) => h[0]!.map((_, j) => row.reduce((sum, coef, i) => sum + coef * h[i]![j]!, 0) % q));
	const publicKey = ah.map((row) => order.map((i) => row[i - 1]!));

	return { ...code, a, inverse: inverse.inverse, ah, order, publicKey };
}

export function readVector (text: string, size: number, q: number): number[] | Failure
{
	const vector = parseVector(text.trim().replace(/^\((.*)\)$/su, '$1'));

	if (!vector || vector.length !== size || vector.some((v) => v < 0 || v >= q))
	{
		return { error: `Введите вектор длины ${size}. Допустимы числа от 0 до ${q - 1}.` };
	}

	return vector;
}

export function encryptBch (key: NiederreiterKey, text: string)
{
	const { q, n, publicKey } = key;
	const x = readVector(text, n, q);

	if ('error' in x) return x;
	const columns = x.flatMap((coef, j) =>
	{
		if (!coef) return [];
		const column = publicKey.map((row) => row[j]!);
		const product = column.map((v) => v * coef % q);

		return [{ coef, j, column, product }];
	});

	if (columns.length > 2) return { error: 'При d = 5 вес X не должен превышать 2. Оставьте не более двух ненулевых координат.' };

	const y = publicKey.map((_, i) => columns.reduce((sum, { product }) => sum + product[i]!, 0) % q);

	return { x, columns, y };
}
