<script setup lang="ts">
import { computed } from 'vue';
import FieldText from '@/components/FieldText.vue';
import ResetButton from '@/components/ResetButton.vue';
import SequenceLine from '@/components/SequenceLine.vue';
import StepCard from '@/components/StepCard.vue';
import TaskStatement from '@/components/TaskStatement.vue';
import TexMath from '@/components/TexMath.vue';
import { useQueryParam } from '@/composables/useQueryParam';
import { type Variant3Preset, VARIANTS_3 } from '@/data/work-3/variants';
import {
	type KnapsackKey,
	knapsackDecrypt,
	knapsackEncrypt,
	LETTER_BITS,
	recoverKnapsack,
	unsigned,
} from '@/lib/knapsack';

const props = defineProps<{ preset?: Variant3Preset }>();
const KEYS = [ 'b', 'n', 'c', 'text', 'cipher', 'pad', 'trim' ];

/* Во всех шести вариантах один рюкзак, его же подставляем для своих данных. */
const defaults = computed(() => (props.preset ?? VARIANTS_3[0]!).knapsack);
const weights = useQueryParam('b', () => defaults.value.b);
const n = useQueryParam('n', () => String(defaults.value.n));
const c = useQueryParam('c', () => String(defaults.value.c));
const text = useQueryParam('text', () => props.preset?.knapsack.encrypt ?? '');
const cipher = useQueryParam('cipher', () => props.preset?.knapsack.decrypt ?? '');
const pad = useQueryParam('pad', '');
const trim = useQueryParam('trim', '');

/* В шестом варианте параметры и слово занимают отдельные строки. */
const separateLines = computed(() => props.preset?.id === 6);
const key = computed(() => recoverKnapsack(weights.value, unsigned(n.value), unsigned(c.value)));
const checks = computed(() =>
{
	if (!key.value.ok) return [];

	const { a } = key.value;
	let total = 0;

	return a.slice(1).map((weight, i) =>
	{
		total += a[i]!;
		const terms = a.slice(0, i + 1).join('+');

		return i === 0
			? `${weight}>${terms}`
			: `${weight}>${terms}=${total}`;
	});
});
const encrypted = computed(() =>
{
	if (!key.value.ok || !text.value.trim()) return null;

	return knapsackEncrypt(text.value, key.value, pad.value);
});
const decrypted = computed(() =>
{
	if (!key.value.ok || !cipher.value.trim()) return null;

	const count = trim.value.trim()
		? unsigned(trim.value)
		: undefined;

	return knapsackDecrypt(cipher.value, key.value, count);
});

function bezoutTex ({ c, n, bezout: { x, y } }: KnapsackKey): string
{
	const factor = x < 0
		? `(${x})`
		: String(x);
	const sign = y < 0
		? '-'
		: '+';

	return `${c}\\cdot ${factor}${sign}${n}\\cdot ${Math.abs(y)}=1`;
}

function underline (value: number): string
{
	return `\\underline{${value}}`;
}

function encryptionSum (terms: number[], value: number): string
{
	if (!terms.length) return '\\to 0';

	const sum = terms.map(underline).join('+');

	return terms.length === 1
		? `\\to ${sum}`
		: `\\to ${sum}=${value}`;
}

/** Разложение по шагам, например 169 = 101 + 68 = 101 + 64 + 4. */
function decomposition (z: number, terms: number[]): string[]
{
	const steps: string[] = [];
	const used: string[] = [];
	let rest = z;

	for (const weight of terms)
	{
		rest -= weight;
		used.push(underline(weight));
		if (rest && used.length + 1 < terms.length) steps.push(`=${used.join('+')}+${rest}`);
	}

	if (used.length) steps.push(`=${used.join('+')}`);

	return steps;
}

function blockVector (bits: string): string
{
	const values = bits.split('').map((bit) =>
	{
		return bit === '1'
			? underline(1)
			: '0';
	});

	return `\\to (${values.join(',')})`;
}

const letterGroups = computed(() =>
{
	if (!decrypted.value?.ok) return [];

	const { bits, indices } = decrypted.value;

	return indices.map((_, i) => bits.slice(i * LETTER_BITS, (i + 1) * LETTER_BITS).split('').
		join(', '));
});
</script>

<template>
	<div class="space-y-4">
		<section class="card grid gap-3 sm:grid-cols-2">
			<FieldText
				v-model="weights"
				label="Рюкзак-ловушка B"
				placeholder="800,2000,12800,201,2,4"
				hint="Веса через запятую в порядке из условия"
				plain
			/>
			<div class="grid grid-cols-2 gap-3">
				<FieldText
					v-model="n"
					label="Модуль n"
					placeholder="19999"
					plain
				/>
				<FieldText
					v-model="c"
					label="Множитель c"
					placeholder="200"
					plain
				/>
			</div>
			<div class="space-y-3">
				<FieldText
					v-model="text"
					label="а) Зашифровать"
					placeholder="TIME"
				/>
				<FieldText
					v-model="pad"
					label="Добивка при шифровании"
					placeholder="Автоматически"
					hint="Оставьте пустым для добивки как в тетради или введите свои биты."
					plain
				/>
			</div>
			<div class="space-y-3">
				<FieldText
					v-model="cipher"
					label="б) Расшифровать"
					placeholder="13801,15604,14804,2000"
					plain
				/>
				<FieldText
					v-model="trim"
					label="Сколько бит отбросить справа"
					placeholder="Автоматически"
					hint="По умолчанию отбрасывается только неполная группа из пяти бит."
					plain
				/>
			</div>
			<div class="sm:col-span-2">
				<ResetButton :keys="KEYS" />
			</div>
		</section>

		<TaskStatement>
			Используется латинский алфавит, в котором каждая буква представлена двоичной записью её номера.
			Дан рюкзак-ловушка <span class="break-all">B = [{{ weights || '…' }}]</span>, построенный из рюкзака A
			умножением на c = {{ c || '…' }} по модулю n = {{ n || '…' }}. Восстановить исходный рюкзак.
			<span
				v-if="text.trim()"
				class="block break-all"
			>а) Зашифровать {{ text.toUpperCase() }}</span>
			<span
				v-if="cipher.trim()"
				class="block break-all"
			>б) Расшифровать {{ cipher }}</span>
		</TaskStatement>

		<p
			v-if="!key.ok"
			class="error"
		>
			{{ key.error }}
		</p>
		<template v-else>
			<StepCard title="Восстановить исходный рюкзак">
				<div
					class="seq flex flex-wrap items-start gap-x-8 gap-y-1"
					:class="{ 'flex-col': separateLines }"
				>
					<span>B = ({{ key.b.join(', ') }})</span>
					<div
						class="flex gap-x-6"
						:class="{ 'sm:flex-col': !separateLines }"
					>
						<span>n = {{ key.n }}</span>
						<span>c = {{ key.c }}</span>
					</div>
				</div>
				<p class="tex-line">
					<TexMath tex="c^{-1}\pmod{n}" />
					<TexMath :tex="`=${key.c}^{-1}\\pmod{${key.n}}=${key.inverse}`" />
				</p>
				<p class="note overflow-x-auto">
					Проверяем обратный элемент по равенству <TexMath :tex="bezoutTex(key)" />.
				</p>
				<p class="tex-line">
					<TexMath tex="A=c^{-1}\cdot B\pmod{n}" />
				</p>
				<p
					v-for="(weight, i) in key.b"
					:key="i"
					class="tex-line text-sm sm:text-base"
				>
					<TexMath :tex="`a_{${i + 1}}=${key.inverse}\\cdot ${weight}`" />
					<TexMath :tex="`\\pmod{${key.n}}=${key.a[i]}`" />
				</p>
				<p class="answer w-fit max-w-full">
					A = ({{ key.a.join(', ') }})
				</p>
				<template v-if="checks.length">
					<h4 class="step-title">
						Проверка сверхвозрастания
					</h4>
					<!-- В конспекте неравенства заполняют сначала левую колонку, затем правую. -->
					<div
						class="checks grid grid-flow-col gap-x-3 gap-y-1 sm:gap-x-8"
						:style="{ gridTemplateRows: `repeat(${Math.ceil(checks.length / 2)}, auto)` }"
					>
						<TexMath
							v-for="check in checks"
							:key="check"
							:tex="check"
							class="overflow-x-auto py-0.5 text-balance"
						/>
					</div>
				</template>
				<p class="tex-line text-sm sm:text-base">
					<TexMath :tex="key.a.length > 1 ? `S=${key.a.join('+')}=${key.sum}` : `S=${key.sum}`" />
				</p>
				<p class="tex-line gap-x-6 text-sm sm:text-base">
					<TexMath tex="n>S" />
					<TexMath :tex="`${key.n}>${key.sum}`" />
				</p>
			</StepCard>

			<template v-if="encrypted">
				<p
					v-if="!encrypted.ok"
					class="error"
				>
					{{ encrypted.error }}
				</p>
				<StepCard
					v-else
					title="а) Зашифровать"
				>
					<p
						v-if="separateLines"
						class="seq"
					>
						X = {{ encrypted.input }}
					</p>
					<SequenceLine
						:label="separateLines ? 'X' : `X = ${encrypted.input}`"
						:values="encrypted.bits.split('').map(Number)"
						:group="key.b.length"
						class="overflow-x-auto pt-1"
					/>
					<p class="note">
						A = 0, B = 1, …, Z = 25. Записываем номера ({{ encrypted.indices.join(', ') }}) по пять бит.
						Дуги показывают блоки по числу весов B. Для каждого блока складываем веса B на местах единиц.
					</p>
					<p
						v-if="encrypted.padding"
						class="note"
					>
						Дописываем справа <span class="font-mono">{{ encrypted.padding }}</span>.
						<template v-if="!pad.trim()">
							Лист не задаёт добивку.
							<template v-if="key.b.length === 6">
								Как в тетради, для остатка 00 берём 0001, остальные неполные блоки дополняем нулями.
							</template>
							<template v-else>
								Дополняем неполный блок нулями.
							</template>
						</template>
					</p>
					<p
						v-for="(block, i) in encrypted.blocks"
						:key="i"
						class="tex-line"
					>
						<span class="seq">(<template
							v-for="(bit, j) in block.bits"
							:key="j"
						>{{ j ? ', ' : '' }}<span
							:class="{ pad: i * key.b.length + j >= encrypted.bits.length, 'underline underline-offset-4': bit === '1' }"
						>{{ bit }}</span></template>)</span>
						<TexMath :tex="encryptionSum(block.terms, block.value)" />
					</p>
					<p class="answer">
						y = ({{ encrypted.output.join(', ') }})
					</p>
				</StepCard>
			</template>

			<template v-if="decrypted">
				<p
					v-if="!decrypted.ok"
					class="error"
				>
					{{ decrypted.error }}
				</p>
				<StepCard
					v-else
					title="б) Расшифровать"
				>
					<p class="seq">
						y = ({{ decrypted.input.join(', ') }})
					</p>
					<p class="tex-line">
						<TexMath tex="z=c^{-1}\cdot y\pmod{n}" />
					</p>
					<p class="note">
						Вычитаем из остатка наибольший подходящий вес A. В позициях выбранных весов ставим единицы, в остальных — нули.
					</p>
					<p
						v-for="(block, i) in decrypted.blocks"
						:key="i"
						class="tex-line text-sm sm:text-base"
					>
						<TexMath :tex="`z_{${i + 1}}=${key.inverse}\\cdot ${decrypted.input[i]}`" />
						<TexMath :tex="`\\pmod{${key.n}}=${block.z}`" />
						<TexMath
							v-for="step in decomposition(block.z, block.terms)"
							:key="step"
							:tex="step"
						/>
						<TexMath :tex="blockVector(block.bits)" />
					</p>
					<p class="seq leading-8">
						x = (<template
							v-for="(group, i) in letterGroups"
							:key="i"
						><span class="arc inline-block whitespace-nowrap">{{ group }}</span><template v-if="i + 1 < letterGroups.length">, </template></template><span
							v-if="decrypted.padding"
							class="pad inline-block"
						>, {{ decrypted.padding.split('').join(', ') }}</span>)
					</p>
					<p class="note">
						<template v-if="decrypted.padding">
							Биты за последней дугой ({{ decrypted.padding }}) — добивка.
						</template>
						Группы по пять бит дают номера букв ({{ decrypted.indices.join(', ') }}).
					</p>
					<p class="answer">
						X = {{ decrypted.output }}
					</p>
				</StepCard>
			</template>
		</template>
	</div>
</template>

<style scoped>
.checks {
	grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
	max-width: 38rem;
	font-size: clamp(0.75rem, 3.2vw, 1rem);
}
</style>
