<script setup lang="ts">
import { computed } from 'vue';
import FieldText from '@/components/FieldText.vue';
import ResetButton from '@/components/ResetButton.vue';
import StepCard from '@/components/StepCard.vue';
import TaskStatement from '@/components/TaskStatement.vue';
import TexMath from '@/components/TexMath.vue';
import { useQueryParam } from '@/composables/useQueryParam';
import type { Variant3Preset } from '@/data/work-3/variants';
import { rsaKey, rsaTransform } from '@/lib/rsa';

const props = defineProps<{ preset?: Variant3Preset }>();

const n = useQueryParam('n', () => String(props.preset?.rsa.n ?? ''));
const e = useQueryParam('e', () => String(props.preset?.rsa.e ?? ''));
const text = useQueryParam('text', () => props.preset?.rsa.encrypt ?? '');
const cipher = useQueryParam('cipher', () => props.preset?.rsa.decrypt ?? '');

/** Степень сохраняется и при копировании строки решения как обычного текста. */
function superscript (exponent: number): string
{
	return Array.from(String(exponent), (digit) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(digit)]).join('');
}

const key = computed(() =>
{
	if (!n.value.trim() || !e.value.trim()) return null;

	return rsaKey(Number(n.value), Number(e.value));
});

const solutions = computed(() =>
{
	const k = key.value;

	if (!k?.ok) return [];

	return [
		{ title: 'а) Зашифровать', from: 'X', to: 'Y', input: text.value, exponent: k.e },
		{ title: 'б) Расшифровать', from: 'Y', to: 'X', input: cipher.value, exponent: k.d },
	].filter((item) => item.input.trim()).
		map((item) => ({ ...item, answer: rsaTransform(item.input, item.exponent, k.n) }));
});
</script>

<template>
	<div class="space-y-4">
		<section class="card grid gap-3 sm:grid-cols-2">
			<FieldText
				v-model="n"
				label="Модуль n"
				placeholder="33"
			/>
			<FieldText
				v-model="e"
				label="Открытая экспонента e"
				placeholder="7"
			/>
			<FieldText
				v-model="text"
				label="а) Зашифровать X"
				placeholder="АЛЬБУМИН"
			/>
			<FieldText
				v-model="cipher"
				label="б) Расшифровать Y"
				placeholder="ЁНХЖНМ"
			/>
			<div class="sm:col-span-2">
				<p class="hint">
					Русский алфавит с Ё, А = 0, Я = 32. Можно ввести числа через запятую.
				</p>
				<ResetButton :keys="['n', 'e', 'text', 'cipher']" />
			</div>
		</section>
		<TaskStatement>
			Дана криптосистема RSA для русского алфавита с n = {{ n || '…' }} и открытым ключом e = {{ e || '…' }}.
			<span
				v-if="text.trim()"
				class="block break-all"
			>а) Зашифровать {{ text.toUpperCase() }}</span>
			<span
				v-if="cipher.trim()"
				class="block break-all"
			>б) Расшифровать {{ cipher.toUpperCase() }}</span>
		</TaskStatement>
		<p
			v-if="key && !key.ok"
			class="error"
		>
			{{ key.error }}
		</p>
		<template v-if="key?.ok">
			<StepCard>
				<div class="flex items-start gap-8">
					<span>RSA</span>
					<div class="grid font-mono">
						<span>n = {{ key.n }}</span>
						<span>e = {{ key.e }}</span>
					</div>
				</div>
			</StepCard>
			<StepCard
				v-for="item in solutions"
				:key="item.from"
				:title="item.title"
			>
				<p
					v-if="!item.answer.ok"
					class="error"
				>
					{{ item.answer.error }}
				</p>
				<template v-else>
					<p class="seq flex flex-wrap gap-x-2">
						<span>{{ item.from }}<template v-if="!/[0-9]/.test(item.input)"> = {{ item.input.toUpperCase() }}</template></span>
						<span>= ({{ item.answer.indices.join(', ') }})</span>
					</p>
					<template v-if="item.from === 'Y'">
						<p class="tex-line">
							<TexMath :tex="`n = p \\cdot q = ${key.p} \\cdot ${key.q}`" />
							<TexMath :tex="`\\quad p = ${key.p},\\quad q = ${key.q}`" />
						</p>
						<p class="tex-line">
							<TexMath tex="\varphi(n) = (p-1)(q-1)" />
							<TexMath :tex="`= ${key.p - 1} \\cdot ${key.q - 1} = ${key.phi}`" />
						</p>
						<p class="tex-line">
							<TexMath tex="c = e^{-1} \pmod{\varphi(n)}" />
							<TexMath :tex="`= ${key.e}^{-1} \\pmod{${key.phi}} = ${key.d}`" />
						</p>
						<p class="note overflow-x-auto">
							Проверка
							<TexMath :tex="`${key.e} \\cdot ${key.d} = ${key.e * key.d} \\equiv 1 \\pmod{${key.phi}}`" />
						</p>
					</template>
					<div class="overflow-x-auto">
						<table class="font-mono text-sm whitespace-nowrap">
							<tbody>
								<tr
									v-for="(value, i) in item.answer.indices"
									:key="i"
								>
									<td class="text-right">{{ value }}</td>
									<td class="px-2 py-0.5">→</td>
									<td class="text-right">{{ value }}{{ superscript(item.exponent) }}</td>
									<td class="pl-2">(mod {{ key.n }}) = {{ item.answer.result[i] }}</td>
								</tr>
							</tbody>
						</table>
					</div>
					<p class="answer flex flex-wrap gap-x-2">
						<span>{{ item.to }} = ({{ item.answer.result.join(', ') }})</span>
						<span v-if="item.answer.text">= {{ item.answer.text }}</span>
					</p>
					<p
						v-if="!item.answer.text"
						class="note"
					>
						В результате есть числа больше 32. Сохраните весь ответ числами.
					</p>
				</template>
			</StepCard>
		</template>
	</div>
</template>
