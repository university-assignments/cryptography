<script setup lang="ts">
import { computed } from 'vue';
import StepCard from '@/components/StepCard.vue';
import TexMath from '@/components/TexMath.vue';
import type { NiederreiterKey } from '@/lib/bch';
import {
	column, cramerLines, diagonalLocatorLines, equalMagnitudeLines, matrixTex, numberedVector, system,
} from '@/lib/bch-format';
import { decryptBch } from '@/lib/niederreiter';
import { polyTex } from '@/lib/poly';

const props = defineProps<{ keys: NiederreiterKey; cipher: string }>();

const answer = computed(() => decryptBch(props.keys, props.cipher));

const lines = computed(() =>
{
	const result = answer.value;

	if ('error' in result) return [];

	const { inverse, powers, order, q } = props.keys;
	const { z, y, product, locator, equation, locations, magnitudes, e, x, check } = result;
	const diagonal = z[0] === 0 && z[2] === 0;
	const sums = product.rows.map((row) => row.terms.map(([ a, b ]) => a * b % q).join('+'));
	const totals = product.rows.map((row) => row.terms.reduce((total, [ a, b ]) => total + a * b % q, 0));
	const steps: string[][] = [
		[ `Y= (${y.join(',')})` ],
		[ `A^{-1}=${matrixTex(inverse)}` ],
		[
			'Z=A^{-1}Y^t',
			`=${matrixTex(inverse)}${column(y)}`,
			`=${column(sums)}`,
			`=${column(totals)}`,
			`\\equiv ${column(z)}\\pmod{${q}}`,
		],
		[ `(S_1,S_2,S_3,S_4)=(${z.join(',')}),`, `r=${locations.length}\\le t=2` ],
	];

	if (locator && equation && magnitudes)
	{
		const { linear, leading, discriminant, sqrt, roots } = equation;

		steps.push(
			[ system([ 'S_3+S_2\\tau_1+S_1\\tau_2=0', 'S_4+S_3\\tau_1+S_2\\tau_2=0' ]) ],
			[ system([ `${z[2]}+${z[1]}\\tau_1+${z[0]}\\tau_2=0`, `${z[3]}+${z[2]}\\tau_1+${z[1]}\\tau_2=0` ]) ],
		);
		if (diagonal)
		{
			steps.push(...diagonalLocatorLines(z[1]!, z[3]!, leading, roots, q));
		}
		else
		{
			const polynomial = polyTex([ 1, linear, leading ]);
			const qmod = `\\pmod{${q}}`;

			steps.push(
				...cramerLines(locator, '\\tau', q),
				[ 'f(x)=\\tau_2 x^2+\\tau_1 x+1', `=${polynomial}` ],
				[ `${polynomial}=0` ],
				[
					'D=b^2-4ac',
					`=${linear}^2-4\\cdot ${leading}\\cdot 1`,
					`=${linear ** 2 - 4 * leading}\\equiv ${discriminant}\\equiv ${sqrt}^2${qmod}`,
				],
				[
					'x_{1,2}=\\frac{-b\\pm\\sqrt D}{2a}',
					`=\\frac{${-linear}\\pm ${sqrt}}{2\\cdot ${leading}}`,
					`\\equiv(${-linear}\\pm ${sqrt})\\cdot ${equation.inverse}${qmod}`,
				],
				[ `x_1=${roots[0]},\\quad x_2=${roots[1]}` ],
			);
		}
	}
	else if (locations.length === 1)
	{
		steps.push(
			[ `\\Delta=${z[1]}^2-${z[0]}\\cdot ${z[2]}\\equiv0\\pmod{${q}}` ],
			[ `x_1=S_1 S_2^{-1}=${z[0]}\\cdot ${z[1]}^{-1}\\equiv ${locations[0]!.root}\\pmod{${q}}` ],
		);
	}

	for (const [ i, { root, gamma, m }] of locations.entries())
	{
		steps.push(
			[ `\\gamma_{${i + 1}}=x_{${i + 1}}^{-1}=${root}^{-1}\\equiv ${gamma}\\pmod{${q}}` ],
			[
				`\\beta^{m_{${i + 1}}}=\\gamma_{${i + 1}}`,
				`\\Rightarrow ${powers[1]}^{m_{${i + 1}}}\\equiv ${gamma}\\pmod{${q}}`,
				`\\Rightarrow m_{${i + 1}}=${m}`,
			],
		);
	}
	if (magnitudes)
	{
		const magnitudeLines = diagonal
			? equalMagnitudeLines(magnitudes, q)
			: cramerLines(magnitudes, 'C', q);

		steps.push(
			[ system([ '\\gamma_1 C_1+\\gamma_2 C_2=S_1', '\\gamma_1^2 C_1+\\gamma_2^2 C_2=S_2' ]) ],
			...magnitudeLines,
		);
	}
	else if (locations.length)
	{
		const { m, root } = locations[0]!;

		steps.push([ `C_1=S_1\\gamma_1^{-1}=${z[0]}\\cdot ${root}\\equiv ${e[m]}\\pmod{${q}}` ]);
	}

	const terms = x.flatMap((v, j) =>
	{
		if (!v) return [];

		return [ `${v}\\cdot ${column(check.rows.map((row) => row.terms[j]![0]))}` ];
	});

	steps.push(
		[ `e=${numberedVector(e, e.map((_, i) => i))}` ],
		[ `X=\\sigma(e)=${numberedVector(x, order)}` ],
		[
			'H\'X^t', ...terms.map((term, i) => (i
				? '+'
				: '=') + term), `=${column(check.result)}=Y^t\\pmod{${q}}`,
		],
	);

	return steps;
});
</script>

<template>
	<StepCard id="decrypt" title="Расшифровка">
		<p v-if="'error' in answer" class="error">
			{{ answer.error }}
		</p>
		<template v-else>
			<p class="note">
				Берём Y из условия. У вектора e номера степеней начинаются с 0, у столбцов в перестановке σ номера начинаются с 1.
			</p>
			<template v-for="(line, i) in lines" :key="i">
				<h4 v-if="i === lines.length - 1" class="step-title">
					Проверка
				</h4>
				<div class="tex-line text-sm sm:text-base">
					<TexMath v-for="(part, j) in line" :key="j" :tex="part" />
				</div>
			</template>
			<p class="answer">X = ({{ answer.x.join(',') }})</p>
		</template>
	</StepCard>
</template>

<style scoped>
.tex-line {
	align-items: center;
}

.answer {
	word-break: normal;
	overflow-wrap: anywhere;
	letter-spacing: normal;
}

@media (max-width: 40rem) {
	.tex-line :deep(.arraycolsep) {
		width: 0.25em !important;
	}

	.answer {
		font-size: 0.875rem;
	}
}
</style>
