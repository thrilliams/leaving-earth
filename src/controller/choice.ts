import type { ZodType } from "zod";
import {
	validateAssignAstronauts,
	validateCooperate,
	validateDamageComponent,
	validateDiscardOutcome,
	validateEncounterLanding,
	validateFireRocket,
	validateLifeSupport,
	validateRevealLocation,
	validateTakeAction,
	validateTurnInAlienSample,
	validateTurnInValuableSample,
	type Choice,
	type Decision,
	type DecisionType,
	type Model,
} from "../model";
import type { Coroutine } from "./coroutine";

export type ChoiceValidator<T extends DecisionType> = (
	model: Model,
	decision: Decision & { type: T }
) => ZodType<Choice & { type: T }>;

const choiceValidators: {
	[T in DecisionType]: ChoiceValidator<T>;
} = {
	take_action: validateTakeAction,
	discard_outcome: validateDiscardOutcome,
	fire_rocket: validateFireRocket,
	reveal_location: validateRevealLocation,
	encounter_landing: validateEncounterLanding,
	damage_component: validateDamageComponent,
	assign_astronauts: validateAssignAstronauts,
	cooperate: validateCooperate,
	life_support: validateLifeSupport,
	turn_in_valuable_sample: validateTurnInValuableSample,
	turn_in_alien_sample: validateTurnInAlienSample,
};

export function* getChoice<T extends DecisionType>(
	model: Model,
	decision: Decision & { type: T }
): Coroutine<Choice & { type: T }> {
	const validator = choiceValidators[decision.type](model, decision);
	// loop until a valid input is given
	while (true) {
		const { success, data, error } = validator.safeParse(yield decision);
		if (success) return data;
		// complain if things are going wrong
		console.warn(error);
	}
}
