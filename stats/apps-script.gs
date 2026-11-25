/**
 * Приём статистики с сайта в Google Таблицу.
 *
 * @OnlyCurrentDoc
 *
 * В «Группе» у каждого человека свой основной ID. В «Алиасах ID» столбцы B:C
 * связывают каждый дополнительный ID с основным. Журналы хранят исходные ID
 * в скрытых столбцах и рассчитывают видимые ID и имена по справочникам.
 *
 * Таблица → Расширения → Apps Script → сохранить этот файл → выполнить setup.
 * Веб-приложение: запуск от своего имени, доступ — все. URL …/exec указан в
 * src/config.ts (STATS_URL). Для обновления сохранить новую версию существующего
 * развёртывания, чтобы сохранить URL.
 */

const GROUP = 'Группа';
const ALIASES = 'Алиасы ID';
const SUMMARY = 'Сводка';

const SHEETS = {
	id: {
		name: 'ID',
		header: [ 'Время', 'Браузер', 'Имя', 'Старый ID', 'ФИО старого ID', 'Новый ID', 'ФИО нового ID' ],
		idColumns: [ 3, 5 ],
		rawHeaders: [ 'Старый ID из события', 'Новый ID из события' ],
	},
	name: {
		name: 'Имена',
		header: [ 'Время', 'Браузер', 'ID', 'ФИО по ID', 'Старое имя', 'Новое имя' ],
		idColumns: [ 2 ],
		rawHeaders: [ 'ID из события' ],
	},
	view: {
		name: 'Варианты',
		header: [ 'Время', 'Браузер', 'ID', 'ФИО по ID', 'Работа', 'Вариант', 'Задание', 'Секунд' ],
		idColumns: [ 2 ],
		rawHeaders: [ 'ID из события' ],
	},
};

function setup()
{
	const book = SpreadsheetApp.getActiveSpreadsheet();
	const separator = formulaSeparator(book);
	const lock = LockService.getScriptLock();
	lock.waitLock(30000);
	try
	{
		if (!book.getSheetByName(GROUP))
		{
			book.insertSheet(GROUP).appendRow([ 'Имя', 'Основной ID' ]);
		}
		if (!book.getSheetByName(ALIASES))
		{
			const aliases = book.insertSheet(ALIASES);
			aliases.appendRow([ 'Имя', 'Основной ID', 'Дополнительный ID' ]);
			aliases.setFrozenRows(1);
			aliases.getRange('A2').setFormula(localFormula(
				`=MAP(B2:B, LAMBDA(primary, IF(primary="", "", XLOOKUP(primary, '${GROUP}'!B$2:B, '${GROUP}'!A$2:A, ""))))`,
				separator,
			));
		}
		Object.values(SHEETS).forEach((spec) => migrateLog(book, spec, separator));
		setupSummary(book, separator);
		SpreadsheetApp.flush();
	}
	finally
	{
		lock.releaseLock();
	}
}

function setupSummary(book, separator)
{
	const summary = book.getSheetByName(SUMMARY) || book.insertSheet(SUMMARY);
	// Таблица может содержать расширенную сводку, связанную с листом «Браузеры».
	if (summary.getRange('C1').getValue() === 'Основной ID' && summary.getRange('A3').getFormula()) return;
	const variants = [ 'Вариант 1', 'Вариант 2', 'Вариант 3', 'Вариант 4', 'Вариант 5', 'Вариант 6', 'Custom' ];
	if (summary.getRange('A1').getValue() !== 'Работа')
	{
		summary.getRange('A1').clearContent();
		summary.getRange('A1:P2').setValues([
			[ 'Работа', 'Участник', ...variants.flatMap((label) => [ label, '' ]) ],
			[ '', '', ...variants.flatMap(() => [ 'Открытий', 'Время' ]) ],
		]).setFontWeight('bold').setHorizontalAlignment('center').setBackground('#e8edf5');
		summary.getRange('A1:A2').merge();
		summary.getRange('B1:B2').merge();
		variants.forEach((_, index) => summary.getRange(1, 3 + index * 2, 1, 2).merge());
		summary.setFrozenRows(2);
		summary.setFrozenColumns(2);
		summary.setColumnWidth(2, 260);
		summary.getRange('A3:A').setNumberFormat('"Работа "0');
		summary.getRange('C3:P').setNumberFormat('#,##0');
	}
	const durationColumns = variants.map((_, index) => String.fromCharCode(68 + index * 2));
	summary.getRangeList(durationColumns.map((column) => `${column}2`)).setValue('Время');
	summary.getRangeList(durationColumns.map((column) => `${column}3:${column}`)).setNumberFormat('[hh]:mm:ss');
	summary.getRange('A3').setFormula(localFormula(`
=IF(COUNTA('Варианты'!E2:E)=0, "", LET(
  source, FILTER('Варианты'!C2:H, 'Варианты'!E2:E<>""),
  ids, CHOOSECOLS(source, 1),
  people, CHOOSECOLS(source, 2),
  works, ARRAYFORMULA(IFERROR(VALUE(CHOOSECOLS(source, 3)), 0)),
  variants, MAP(CHOOSECOLS(source, 4), LAMBDA(variant, IF(REGEXMATCH(TO_TEXT(variant), "^[1-6]$"), TO_TEXT(variant), "custom"))),
  seconds, ARRAYFORMULA(IFERROR(VALUE(CHOOSECOLS(source, 6)), 0)),
  keys, SEQUENCE(7),
  zeroes, SEQUENCE(7, 1, 0, 0),
  seed, ARRAYFORMULA(HSTACK(zeroes, IF(keys, "-"), IF(keys, "-"), IF(keys=7, "custom", TO_TEXT(keys)), zeroes)),
  totals, QUERY(VSTACK(HSTACK(works, people, ids, variants, seconds), seed),
    "select Col1, Col2, Col3, count(Col5), sum(Col5) group by Col1, Col2, Col3 pivot Col4 order by Col1, Col2, Col3", 0),
  data, FILTER(totals, ISNUMBER(CHOOSECOLS(totals, 1)), CHOOSECOLS(totals, 1)>0),
  metrics, CHOOSECOLS(data, 4, 11, 5, 12, 6, 13, 7, 14, 8, 15, 9, 16, 10, 17),
  converted, ARRAYFORMULA(IF(metrics="", "", metrics/IF(MOD(SEQUENCE(1, COLUMNS(metrics)), 2)=0, 86400, 1))),
  HSTACK(CHOOSECOLS(data, 1, 2), converted)
))
	`.trim(), separator));
}

/* В локалях с десятичной запятой аргументы разделяются точкой с запятой. */
function formulaSeparator(book)
{
	const locale = book.getSpreadsheetLocale().replace(/_/g, '-');
	const number = new Intl.NumberFormat(locale);
	return number.formatToParts(1.1).find((part) => part.type === 'decimal').value === ',' ? ';' : ',';
}

function localFormula(formula, separator)
{
	return formula.split('"').map((part, i) => i % 2 ? part : part.replace(/,/g, separator)).join('"');
}

function sheetFor(book, spec)
{
	let sheet = book.getSheetByName(spec.name);
	if (!sheet)
	{
		sheet = book.insertSheet(spec.name);
		sheet.appendRow([...spec.header, ...spec.rawHeaders]);
		sheet.setFrozenRows(1);
		sheet.hideColumns(spec.header.length + 1, spec.rawHeaders.length);
	}
	return sheet;
}

/* Исходный ID переносится первым. Повторный запуск сохраняет уже перенесённые ID. */
function migrateLog(book, spec, separator)
{
	const sheet = sheetFor(book, spec);
	const firstRawColumn = spec.header.length + 1;
	const count = spec.idColumns.length;
	const rowCount = sheet.getLastRow() - 1;
	sheet.getRange(1, firstRawColumn, 1, count).setValues([spec.rawHeaders]);
	if (rowCount > 0)
	{
		const rows = sheet.getRange(2, 1, rowCount, spec.header.length + count).getValues();
		const rawIds = rows.map((row) => spec.idColumns.map(
			(column, index) => clean(row[spec.header.length + index] || row[column]),
		));
		sheet.getRange(2, firstRawColumn, rowCount, count).setValues(rawIds);
		spec.idColumns.forEach((column, index) =>
		{
			const formulas = rows.map((row, offset) => row[0]
				? identityFormulas(column, firstRawColumn - 1 + index, offset + 2, separator)
				: [ '', '' ]);
			sheet.getRange(2, column + 1, rowCount, 2).setFormulas(formulas);
		});
	}
	sheet.hideColumns(firstRawColumn, count);
}

function identityFormulas(idColumn, rawColumn, row, separator)
{
	const id = String.fromCharCode(65 + idColumn) + row;
	const raw = String.fromCharCode(65 + rawColumn) + row;
	const groupIds = `'${GROUP}'!B$2:B`;
	const primary = `XLOOKUP(${raw}, '${ALIASES}'!C$2:C, '${ALIASES}'!B$2:B, "")`;
	return [
		localFormula(`=IF(${raw}="", "", LET(primary, ${primary}, IF(OR(primary="", COUNTIF(${groupIds}, ${raw})), ${raw}, primary)))`, separator),
		localFormula(`=IF(${id}="", "без ID", XLOOKUP(${id}, ${groupIds}, '${GROUP}'!A$2:A, ${id}))`, separator),
	];
}

/* Экранируем ввод с сайта, который Таблица может интерпретировать как формулу. */
function clean(value)
{
	if (typeof value === 'number') return value;
	const text = String(value === undefined || value === null ? '' : value).slice(0, 200);
	return /^[=+\-@]/.test(text)
		? `'${text}`
		: text;
}

function doPost(e)
{
	let data;
	try
	{
		data = JSON.parse(e.postData.contents);
	}
	catch (error)
	{
		return ContentService.createTextOutput('bad json');
	}

	if (!data || !Object.prototype.hasOwnProperty.call(SHEETS, data.type))
	{
		return ContentService.createTextOutput('unknown type');
	}
	const spec = SHEETS[data.type];
	const now = new Date();
	const rows = {
		id: () => [ now, data.browser, data.name, data.oldId, '', data.newId, '' ],
		name: () => [ now, data.browser, data.id, '', data.oldName, data.newName ],
		view: () => [ now, data.browser, data.id, '', data.work, data.variant, data.task, Number(data.seconds) || 0 ],
	};

	const lock = LockService.getScriptLock();
	lock.waitLock(30000);
	try
	{
		const book = SpreadsheetApp.getActiveSpreadsheet();
		const sheet = sheetFor(book, spec);
		const separator = formulaSeparator(book);
		const rowNumber = sheet.getLastRow() + 1;
		const row = rows[data.type]().map(clean);
		const rawIds = spec.idColumns.map((column) => row[column]);
		spec.idColumns.forEach((column, index) =>
		{
			const [id, person] = identityFormulas(column, spec.header.length + index, rowNumber, separator);
			row[column] = id;
			row[column + 1] = person;
		});
		sheet.appendRow([...row, ...rawIds]);
		SpreadsheetApp.flush();
	}
	finally
	{
		lock.releaseLock();
	}

	return ContentService.createTextOutput('ok');
}
