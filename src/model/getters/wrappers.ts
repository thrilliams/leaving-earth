import type { Model } from "../../model";
import type { MatchReadonly, MaybeDraft } from "./types";

/**
 * wraps a function that returns values from the model in type assertions such that it can be used by both model and controller code
 * @param f function that returns values from the model
 * @returns type-safe wrapper around the function
 */
export const selector =
	<Args extends unknown[], Return>(
		f: (model: MaybeDraft<Model>, ...args: Args) => Return
	) =>
	<M extends MaybeDraft<Model>>(model: M, ...args: Args) =>
		f(model, ...args) as MatchReadonly<M, Return>;

/**
 * wraps a function that generates values from the model in type assertions such that it can be used by both model and controller code
 * @param f function that generates values from the model; functions that return types from the model should be wrapped with `selector` instead
 * @returns type-safe wrapper around the function
 */
export const predicate =
	<Args extends unknown[], Return>(
		f: (model: MaybeDraft<Model>, ...args: Args) => Return
	) =>
	<M extends MaybeDraft<Model>>(model: M, ...args: Args) =>
		f(model, ...args);
