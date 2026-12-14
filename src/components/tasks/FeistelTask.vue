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
	label: `${index + 1}. ${expr.replaceAll('·', '').replaceAll('k', 'kᵢ')}`,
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
	const tex = expr.replace(/max|min/gu, '\\$&');

	if (!round) return tex.replaceAll('k', 'k_i').replaceAll('·', '');

	const [ x, y, z ] = round.argument;
	const values: Record<string, number | undefined> = { k: round.key, x, y, z };

	return tex.replace(/\b[kxyz]\b/gu, (v) => String(values[v])).replaceAll('·', '\\cdot ');
}

function vector (digits: number[]): string
{
	return '(' + digits.join(',') + ')';
}

function reduction (digits: number[], reduced: number[]): string
{
	if (digits.every((v, j) => v === reduced[j])) return '';

	return '\\equiv ' + vector(reduced) + '\\pmod{33}';
}

function roundLines (step: FeistelRound, decrypt: boolean): string[][]
{
	const { i, argument, base, raw, value, combined, result } = step;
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
	const call = `F_${i}(${side}_${from})`;

	return [
		[ `${other}_${to}=${side}_${from}=${vector(argument)}`, `\\qquad k_${i}=${step.key}` ],
		[ call + '=', functionTex(step), '=' + vector(raw), reduction(raw, value) ],
		[
			`${side}_${to}=${other}_${from}${sign}${call}`,
			`=${vector(base)}${sign}${vector(value)}`,
			'=' + vector(combined),
			reduction(combined, result),
		],
	];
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
				<p class="tex-line">
					<TexMath tex="Z_{33},\quad F_i(x,y,z)=" />
					<TexMath :tex="functionTex()" />
					<TexMath :tex="`\\qquad k_1=${config.k1},\\ k_2=${config.k2}`" />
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
				<StepCard
					v-else
					:title="title"
				>
					<p class="seq">
						{{ source }} = {{ result.input }} = ({{ result.inDigits.join(', ') }})
					</p>
					<p
						v-if="direction === 'encrypt'"
						class="tex-line"
					>
						<TexMath tex="L_i=R_{i-1}," />
						<TexMath tex="R_i=L_{i-1}+F_i(R_{i-1})" />
					</p>
					<p
						v-else
						class="tex-line"
					>
						<TexMath tex="R_{i-1}=L_i," />
						<TexMath tex="L_{i-1}=R_i-F_i(L_i)" />
					</p>
					<p class="tex-line">
						<TexMath :tex="`L_${direction === 'encrypt' ? 0 : 2}=${vector(result.inDigits.slice(0, 3))}`" />
						<TexMath :tex="`\\qquad R_${direction === 'encrypt' ? 0 : 2}=${vector(result.inDigits.slice(3))}`" />
					</p>
					<div
						v-for="step in result.rounds"
						:key="step.i"
						class="space-y-1 border-t border-stone-200 pt-3 dark:border-stone-800"
					>
						<p
							v-for="(line, index) in roundLines(step, direction === 'decrypt')"
							:key="index"
							class="tex-line"
						>
							<TexMath
								v-for="(term, j) in line.filter(Boolean)"
								:key="j"
								:tex="term"
							/>
						</p>
					</div>
					<p class="answer">
						{{ target }} = ({{ result.outDigits.join(', ') }}) = {{ result.output }}
					</p>
				</StepCard>
			</template>
		</template>
	</div>
</template>
