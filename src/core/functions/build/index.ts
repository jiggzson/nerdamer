import { Expression } from '../../classes/expression/Expression';
import { CHI, CI, EI, LI, SHI, SI } from '../../constants/functionNames';
import { E, PI_NAME } from '../../constants/symbolNames';
import { message, UnsupportedOperationError } from '../../errors';
import { connectedNumericalFunctions } from '../connectFunctions';
import { EULER_GAMMA } from '../numeric';

import { definitions } from './definitions';

import type { JsFunction } from '../../classes/parser/types';
import type { ExpressionInput } from '../../types';

/**
 * Compiles an expression into a native JavaScript-number function for repeated evaluation.
 *
 * @remarks
 * Function calls use the JavaScript-number implementations in build/definitions.ts;
 * runtime-connected numerical functions take precedence. This is separate from
 * mathFunctionRegistry.decimalFn, which is used only by the Decimal compiler. The compiler supports scalar JavaScript-number
 * semantics rather than Nerdamer's full symbolic or structured object model. Symbolic-only
 * operations such as indexed sums/products, solvers, and matrix operations are rejected if they
 * remain in the expression at compilation time.
 *
 * `buildFunction` is the only Nerdamer runtime path that performs dynamic JavaScript code
 * generation. Normal parsing, simplification, solving, evaluation, and symbolic manipulation do
 * not use `eval()` or `new Function`. This compiler uses `new Function`, so it may be unavailable
 * under a Content Security Policy that forbids dynamic JavaScript evaluation.
 *
 * Numerical functions are supplied to the generated function as callable values instead of being
 * serialized into source text. This preserves closures and allows functions connected from external
 * numerical libraries to be used without making that library a Nerdamer dependency.
 *
 * When `argsArray` is omitted, free variables are sorted alphabetically.
 *
 * @param x - The expression being converted to a function.
 * @param argsArray - Variable names in the positional order expected by the compiled function.
 * @returns The compiled JavaScript-number function.
 * @throws {@link core!UnsupportedOperationError} If the expression contains the imaginary unit or a
 * function for which no faithful JavaScript-number implementation is registered; if `argsArray`
 * is not an array of distinct strings; or if the expression has a free variable that is not
 * listed in `argsArray`.
 *
 * @example
 * ```ts
 * build('x-y')(9, 7);                 // 2
 * build('x-y', ['y', 'x'])(9, 7);    // -2
 * build('erf(x)+2')(9)                // 3
 * ```
 */
export function build(x: ExpressionInput, argsArray?: string[]): (...args: number[]) => number {
	x = Expression.create(x);
	if (x.hasVariable(Expression.imaginary)) {
		throw new UnsupportedOperationError(message('buildFunctionComplexUnsupported'));
	}
	const imports: [string[], JsFunction[]] = [[], []];
	x.functions().forEach((name: string) => {
		importFunction(name, imports);
	});

	const variables = x.variables();
	const functionArgs = argsArray === undefined ? variables.sort() : validateArgNames(argsArray);
	// Every free variable must be a parameter. Checked up front for a precise error message; the
	// tokenizer below independently refuses any identifier it cannot map.
	const argIndex = new Map(functionArgs.map((name, i) => [name, i]));
	for (const v of variables) {
		if (!argIndex.has(v)) {
			throw new UnsupportedOperationError(message('buildFunctionUnboundVariable', { variable: v }));
		}
	}

	const body = compileBody(x.text({ wrapPow: true }), argIndex, imports[0], collectConstants(x));
	const params = functionArgs.map((_, i) => `$${i}`).join(',');
	const importParams = imports[0].map((_, i) => `$f${i}`);
	// Imports are bound once through a closure, so call-time arguments can never reach them.
	const factory = new Function(
		...importParams,
		`'use strict'; return function (${params}) { return ${body}; };`
	) as (...fns: JsFunction[]) => (...args: number[]) => number;
	const compiled = factory(...imports[1]);
	const arity = functionArgs.length;

	return (...args: number[]) => compiled(...args.slice(0, arity));
}

/** Numeric literal as emitted by `Expression.text` (including exponent forms such as `1e-30`). */
const NUMBER_TOKEN = /\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?/uy;
/** ECMAScript identifier (no escapes). */
const IDENTIFIER_TOKEN = /[\p{ID_Start}$_][\p{ID_Continue}$\u200C\u200D]*/uy;
/** Operator and grouping characters that may pass through to the generated source unchanged. */
const PASSTHROUGH = new Set(['+', '-', '*', '/', '(', ')', ',', ' ']);

/**
 * Rewrites the text of an expression into JavaScript source in which every identifier is generated
 * by the compiler: variables become positional parameters (`$0`, `$1`, ...), functions become
 * imported values (`$f0`, ...), and constants become numeric literals.
 *
 * @remarks
 * No name taken from the expression or from the caller is ever written into the generated source,
 * so JavaScript keywords, Unicode names and name collisions need no special handling, and an
 * identifier that cannot be mapped is rejected instead of resolving to a JavaScript global.
 * Characters outside a fixed operator set are rejected as well.
 */
function compileBody(
	text: string,
	argIndex: Map<string, number>,
	importNames: string[],
	constants: Map<string, number>
): string {
	let out = '';
	let pos = 0;
	while (pos < text.length) {
		NUMBER_TOKEN.lastIndex = pos;
		IDENTIFIER_TOKEN.lastIndex = pos;
		const number = NUMBER_TOKEN.exec(text);
		if (number) {
			out += number[0];
			pos = NUMBER_TOKEN.lastIndex;
			continue;
		}
		const identifier = IDENTIFIER_TOKEN.exec(text);
		if (identifier) {
			const name = identifier[0];
			pos = IDENTIFIER_TOKEN.lastIndex;
			const isCall = text[pos] === '(';
			const importSlot = isCall ? importNames.indexOf(name) : -1;
			if (importSlot !== -1) {
				out += `$f${importSlot}`;
			} else if (!isCall && argIndex.has(name)) {
				out += `$${argIndex.get(name)}`;
			} else if (!isCall && constants.has(name)) {
				out += `(${constants.get(name)})`;
			} else {
				throw new UnsupportedOperationError(
					message('buildFunctionUnboundVariable', { variable: name })
				);
			}
			continue;
		}
		const char = text[pos];
		if (char === '^') {
			out += '**';
		} else if (PASSTHROUGH.has(char)) {
			out += char;
		} else {
			throw new UnsupportedOperationError(message('unsupportedOperation'));
		}
		pos++;
	}
	return out;
}

/**
 * Validates the caller-supplied parameter order for {@link build}. Names are only compared with
 * the expression's variables and never written into generated source, so they need only be
 * distinct strings.
 *
 * @throws {@link core!UnsupportedOperationError} If `argsArray` is not an array of distinct strings.
 */
function validateArgNames(argsArray: string[]): string[] {
	if (!Array.isArray(argsArray)) {
		throw new UnsupportedOperationError(
			message('buildFunctionInvalidArgName', { name: String(argsArray) })
		);
	}
	const seen = new Set<string>();
	for (const name of argsArray as unknown[]) {
		if (typeof name !== 'string' || seen.has(name)) {
			throw new UnsupportedOperationError(
				message('buildFunctionInvalidArgName', { name: typeof name === 'string' ? name : typeof name })
			);
		}
		seen.add(name);
	}
	return argsArray;
}

/**
 * Adds one numerical function required by a compiled expression.
 *
 * Runtime connections take precedence over Nerdamer's built-in numerical definitions. Function
 * objects are passed directly to the compiled function, so their lexical dependencies remain
 * intact and do not need to be copied into generated source.
 */
function importFunction(
	name: string,
	imports: [string[], JsFunction[]]
): [string[], JsFunction[]] {
	if (name === '' || imports[0].includes(name)) {
		return imports;
	}

	const fn = connectedNumericalFunctions[name] ?? definitions[name]?.[0];
	if (fn === undefined) {
		throw new UnsupportedOperationError(
			message('buildFunctionUnsupportedFunction', { function: name })
		);
	}

	imports[0].push(name);
	imports[1].push(fn);
	return imports;
}

/** Named constants that may appear in expression text, with their JavaScript-number values. */
function collectConstants(x: Expression): Map<string, number> {
	const constants = new Map<string, number>();
	if (x.hasVariable(PI_NAME)) {
		constants.set(PI_NAME, Math.PI);
	}
	if (x.hasVariable(E)) {
		constants.set(E, Math.E);
	}
	if ([CI, CHI, SI, SHI, LI, EI].some(f => x.hasFunction(f, true))) {
		constants.set('EULER_GAMMA', EULER_GAMMA);
	}
	return constants;
}
