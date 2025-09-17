import {
	getComponent,
	getSpacecraft,
	isComponentOfType,
} from "../../../model/getters";
import type { Model, SpacecraftID } from "../../../model";
import type { Logger } from "../../logging";
import { getD8 } from "../../rng/number";

export function encounterSickness(
	model: Model,
	logger: Logger,
	spacecraftID: SpacecraftID,
	severity: number
) {
	const spacecraft = getSpacecraft(model, spacecraftID);

	// roll for each astronaut
	for (const componentID of spacecraft.componentIDs) {
		const component = getComponent(model, componentID);
		if (!isComponentOfType(model, component, "astronaut")) continue;

		const sicknessRoll = getD8(model);

		// if roll is below severity,
		if (sicknessRoll <= severity) {
			// incapacitate astronaut
			const component = getComponent(model, componentID);
			component.damaged = true;

			logger("before")`${["component", componentID]} rolled a ${[
				"number",
				sicknessRoll,
			]} against a minimum of ${[
				"number",
				severity,
			]} and was incapacitated by sickness`;
		} else {
			logger("before")`${["component", componentID]} rolled a ${[
				"number",
				sicknessRoll,
			]} against a minimum of ${[
				"number",
				severity,
			]} and was not affected by sickness`;
		}
	}
}
