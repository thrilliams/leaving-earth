import {
	doesSpacecraftHaveAstronaut,
	getCapsuleDefinitionOfAstronaut,
	getComponent,
	getComponentDefinition,
	getSpacecraft,
} from "../../../model/getters";
import type { AgencyID, Model, SpacecraftID } from "../../../model";
import { getChoice } from "../../choice";
import type { Logger } from "../../logging";
import { getD8 } from "../../rng/number";
import type { Coroutine } from "../../coroutine";

export function* encounterAstronautRadiation(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	spacecraftID: SpacecraftID,
	severity: number
): Coroutine {
	// solar radiation only affects astronauts
	if (!doesSpacecraftHaveAstronaut(model, spacecraftID)) return;

	// allow agency to assignments astronauts each capsules
	const { capsuleAssignments } = yield* getChoice(model, {
		type: "assign_astronauts",
		agencyID,
		spacecraftID,
	});

	const spacecraft = getSpacecraft(model, spacecraftID);
	for (const componentID of spacecraft.componentIDs) {
		const component = getComponent(model, componentID);
		const definition = getComponentDefinition(model, component.type);
		if (definition.type !== "astronaut") continue;

		// get radiation protection of assigned capsule
		const radiationProtection =
			getCapsuleDefinitionOfAstronaut(
				model,
				componentID,
				capsuleAssignments,
				true
			)?.radiationShielding || 0;

		// radiation protection subtracted from severity
		const effectiveMinimum = Math.max(0, severity - radiationProtection);
		if (effectiveMinimum <= 0) continue;

		const radiationRoll = getD8(model);

		if (radiationRoll <= effectiveMinimum) {
			// on an N or less, astronauts are incapacitated
			const component = getComponent(model, componentID);
			component.damaged = true;
			logger("after")`${["component", componentID]} rolled a ${[
				"number",
				radiationRoll,
			]} against an effective minimum of ${[
				"number",
				radiationRoll,
			]} and was incapacitated by radiation`;
		} else {
			// otherwise they're fine
			logger("after")`${["component", componentID]} rolled a ${[
				"number",
				radiationRoll,
			]} against an effective minimum of ${[
				"number",
				radiationRoll,
			]} and was not affected by radiation`;
		}
	}
}
