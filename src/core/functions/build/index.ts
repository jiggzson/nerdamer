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
 * function for which no faithful JavaScript-number implementation is registered.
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
	const constants = collectConstants(x);
	const body = `${x.text({ wrapPow: true })};`.replace(/\^/g, '**');
	const imports: [string[], JsFunction[]] = [[], []];
	x.functions().forEach((name: string) => {
		importFunction(name, imports);
	});

	const variables = x.variables();
	const functionArgs = argsArray ? validateArgNames(argsArray) : variables.sort();
	// Every free variable must be a parameter; the body references variables by name, so one that
	// is not a parameter would read the JavaScript global of that name (e.g. `process`).
	const argSet = new Set(functionArgs);
	for (const v of variables) {
		if (!argSet.has(v)) {
			throw new UnsupportedOperationError(message('buildFunctionUnboundVariable', { variable: v }));
		}
	}
	const functionDef = `${constants} return ${body}`;
	const compiled = new Function(
		...functionArgs,
		...imports[0],
		functionDef
	) as (...args: Array<number | JsFunction>) => number;

	return (...args: number[]) => compiled(...args, ...imports[1]);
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

/** Valid JavaScript identifier for a compiled-function parameter: letters, digits, underscore. */
const VALID_ARG_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/u;

/** Reserved words that must not be used as compiled-function parameter names. */
const RESERVED_ARG_NAMES = new Set(
	(
		'arguments await break case catch class const continue debugger default delete do else enum ' +
		'eval export extends false finally for function if implements import in instanceof interface ' +
		'let new null package private protected public return static super switch this throw true try ' +
		'typeof var void while with yield'
	).split(' ')
);

/**
 * Validates the caller-supplied parameter names for {@link build}. They are written verbatim into
 * the generated `new Function` parameter list, so each must be a plain identifier that is not a
 * reserved word; otherwise the compiled source could be altered.
 *
 * @throws {@link core!UnsupportedOperationError} If any name is not a valid parameter name.
 */
function validateArgNames(argsArray: string[]): string[] {
	if (!Array.isArray(argsArray)) {
		throw new UnsupportedOperationError(message('buildFunctionInvalidArgName', { name: String(argsArray) }));
	}
	for (const name of argsArray) {
		if (typeof name !== 'string' || !VALID_ARG_NAME.test(name) || RESERVED_ARG_NAMES.has(name)) {
			throw new UnsupportedOperationError(
				message('buildFunctionInvalidArgName', { name: typeof name === 'string' ? name : typeof name })
			);
		}
	}
	return argsArray;
}

function collectConstants(x: Expression) {
	const EULER_GAMMA_IDENTIFIER = 'EULER_GAMMA';
	const constants: string[] = [];
	const nativeConstants: Record<string, number> = { [PI_NAME]: Math.PI, [E]: Math.E };
	function setConstant(name: string, value: number) {
		constants.push(`var ${name} = ${value};\n`);
	}
	[PI_NAME, E].forEach(e => {
		if (x.hasVariable(e)) {
			setConstant(e, nativeConstants[e]);
		}
	});
	if ([CI, CHI, SI, SHI, LI, EI].some(f => x.hasFunction(f, true))) {
		setConstant(EULER_GAMMA_IDENTIFIER, EULER_GAMMA);
	}
	return constants.join(' ');
}
