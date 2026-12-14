<script setup lang="ts">
import { computed } from 'vue';
import FieldSelect from '@/components/FieldSelect.vue';
import FieldText from '@/components/FieldText.vue';
import ResetButton from '@/components/ResetButton.vue';
import StepCard from '@/components/StepCard.vue';
import TaskStatement from '@/components/TaskStatement.vue';
import TexMath from '@/components/TexMath.vue';
import { useQueryParam } from '@/composables/useQueryParam';
import type { Variant3Preset } from '@/data/work-3/variants';
import {
	FEISTEL_FUNCTIONS,
	type FeistelRound,
	feistelError,
	solveFeistel,
} from '@/lib/feistel';

const props = defineProps<{ preset?: Variant3Preset }>();
const KEYS = [ 'formula', 'k1', 'k2', 'text', 'cipher' ];
const formula = useQueryParam('formula', () => String(props.preset?.feistel.formula ?? 1));
const k1 = useQueryParam('k1', () => String(props.preset?.feistel.k1 ?? ''));
const k2 = useQueryParam('k2', () => String(props.preset?.feistel.k2 ?? ''));
const text = useQueryParam('text', () => props.preset?.feistel.encrypt ?? '');
const cipher = useQueryParam('cipher', () => props.preset?.feistel.decrypt ?? '');

const options = FEISTEL_FUNCTIONS.map(({ expr }, index) => ({
	value: String(index + 1),
	label: `${index + 1}. ${expr.replace(/·/gu, '').replace(/k/gu, 'kᵢ')}`,
}));

function keyNumber (value: string): number
{
	return (/^\d+$/u).test(value.trim())
		? Number(value)
		: NaN;
}

const config = computed(() => ({
	formula: (/^[1-6]$/u).test(formula.value)
		? Number(formula.value)
		: NaN,
	k1: keyNumber(k1.value),
	k2: keyNumber(k2.value),
}));
const error = computed(() => feistelError(config.value));
const parts = computed(() =>
{
	if (error.value) return [];

	const tasks = [
		{ title: 'а) Зашифровать', direction: 'encrypt', source: 'X', target: 'Y', word: text.value },
		{ title: 'б) Расшифровать', direction: 'decrypt', source: 'Y', target: 'X', word: cipher.value },
	] as const;

	return tasks.filter((task) => task.word.trim()).map((task) => ({
		...task,
		result: solveFeistel(task.word, config.value, task.direction),
	}));
});

/** В условии используем буквенную запись, а в раунде подставляем ключ и все три координаты. */
function functionTex (round?: FeistelRound): string
{
	const { expr } = FEISTEL_FUNCTIONS[config.value.formula - 1]!;
	const tex = expr.replace(/(max|min)\(([^)]+)\)|,/gu, (match, op, args) =>
	{
		if (match === ',') return ',\\allowbreak ';

		return round
			? `\\${op}(${args})`
			: `\\${op}\\{${args}\\}`;
	});

	if (!round) return tex.replace(/·/gu, '').replace(/\bk/gu, 'k_i');

	const [ x, y, z ] = round.argument;
	const values: Record<string, number | undefined> = { k: round.key, x, y, z };

	return tex.replace(/\b[kxyz]\b/gu, (v) => String(values[v])).replace(/·/gu, '\\cdot ');
}

function vector (digits: number[]): string
{
	return '(' + digits.join(',') + ')';
}

/** В обеих частях L слева, R справа. В обратном ходе вычисляем левую половину. */
function roundCells (step: FeistelRound, decrypt: boolean): string[][]
{
	const { i, argument, base, value, result } = step;
	const from = decrypt
		? i
		: i - 1;
	const to = decrypt
		? i - 1
		: i;
	const side = decrypt
		? 'L'
		: 'R';
	const other = decrypt
		? 'R'
		: 'L';
	const sign = decrypt
		? '-'
		: '+';
	const copy = [ `${other}_${to}=${side}_${from}=${vector(argument)}` ];
	const calculation = [
		`${side}_${to}=${other}_${from}${sign}F_${i}(${side}_${from})=${vector(base)}${sign}`,
		`${functionTex(step)}=${vector(base)}${sign}`,
		`${vector(value)}=${vector(result)}`,
	];

	return decrypt
		? [ calculation, copy ]
		: [ copy, calculation ];
}
</script>

<template>
	<div class="space-y-4">
		<section class="card grid gap-3 sm:grid-cols-2">
			<FieldSelect
				v-model="formula"
				class="min-w-0 sm:col-span-2"
				label="Раундовая функция Fᵢ(x, y, z)"
				:options="options"
			/>
			<FieldText
				v-model="k1"
				label="Ключ k₁"
				placeholder="17"
				plain
			/>
			<FieldText
				v-model="k2"
				label="Ключ k₂"
				placeholder="22"
				plain
			/>
			<FieldText
				v-model="text"
				label="а) Зашифровать X"
				placeholder="КОРОВА"
			/>
			<FieldText
				v-model="cipher"
				label="б) Расшифровать Y"
				placeholder="ЙУЫХЖС"
			/>
			<div class="sm:col-span-2">
				<ResetButton :keys="KEYS" />
			</div>
		</section>

		<p
			v-if="error"
			:class="!k1.trim() && !k2.trim() && !text && !cipher ? 'hint' : 'error'"
		>
			{{ error }}
		</p>
		<template v-else>
			<TaskStatement>
				Рассматривается сеть Фейстеля с двумя раундами и длиной блока 6.
				Буквы русского алфавита представлены своими индексами в кольце <TexMath tex="Z_{33}" />.
				Преобразование правого блока задаётся формулой
				<span class="tex-line">
					<TexMath tex="F_i(x,y,z)=" />
					<TexMath :tex="functionTex()" />
				</span>
				Значения ключей <TexMath :tex="`k_1=${config.k1},\\ k_2=${config.k2}`" />.
				<span
					v-for="part in parts"
					:key="part.direction"
					class="block break-all"
				>{{ part.title }} {{ part.source }} = {{ part.word.toUpperCase() }}</span>
			</TaskStatement>
			<StepCard>
				<p class="space-y-1 text-sm sm:text-base">
					<TexMath class="block" tex="Z_{33}" />
					<TexMath class="block" :tex="`F_i(x,y,z)=${functionTex()}`" />
					<TexMath class="block" :tex="`k_1=${config.k1}\\qquad k_2=${config.k2}`" />
				</p>
				<p class="note">
					А = 0, Е = 5, Ё = 6, …, Я = 32. Делим блок на две тройки и считаем каждую координату по модулю 33.
				</p>
			</StepCard>
			<template
				v-for="{ title, direction, source, target, result } in parts"
				:key="direction"
			>
				<p
					v-if="!result.ok"
					class="error"
				>
					{{ title }}. {{ result.error }}
				</p>
				<StepCard v-else>
					<p class="seq">
						{{ direction === 'encrypt' ? 'а)' : 'б)' }} {{ source }} = {{ result.input }} = ({{ result.inDigits.join(', ') }})
					</p>
					<table
						class="rounds w-full table-fixed"
						:aria-label="title"
					>
						<colgroup>
							<col :class="direction === 'encrypt' ? 'w-1/3' : 'w-2/3'">
							<col>
						</colgroup>
						<tbody>
							<tr>
								<td>
									<TexMath :tex="`L_${direction === 'encrypt' ? 0 : 2}=${vector(result.inDigits.slice(0, 3))}`" />
								</td>
								<td>
									<TexMath :tex="`R_${direction === 'encrypt' ? 0 : 2}=${vector(result.inDigits.slice(3))}`" />
								</td>
							</tr>
							<tr
								v-for="step in result.rounds"
								:key="step.i"
							>
								<td
									v-for="(lines, col) in roundCells(step, direction === 'decrypt')"
									:key="col"
								>
									<TexMath
										v-for="(line, j) in lines"
										:key="j"
										class="block"
										:tex="line"
									/>
								</td>
							</tr>
						</tbody>
					</table>
					<p class="answer">
						{{ target }} = ({{ result.outDigits.join(', ') }}) = {{ result.output }}
					</p>
				</StepCard>
			</template>
		</template>
	</div>
</template>

<style scoped>
.rounds {
	font-size: clamp(0.75rem, 3.2vw, 1rem);
	line-height: 1.8;
}

.rounds td {
	vertical-align: top;
	padding-block: 0.35em;
}

.rounds td:first-child {
	padding-right: clamp(4px, 1.5vw, 20px);
}

.rounds td + td {
	padding-left: clamp(4px, 1.5vw, 20px);
	border-left: 1px solid currentColor;
}
</style>
