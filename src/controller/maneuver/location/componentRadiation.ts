import {
	getComponent,
	getComponentDefinition,
	getSpacecraft,
} from "../../../model/getters";
import type { AgencyID, Model, SpacecraftID } from "../../../model";
import type { Logger } from "../../logging";
import { getD8 } from "../../rng/number";

export function encounterComponentRadiation(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	spacecraftID: SpacecraftID,
	severity: number
) {
	const spacecraft = getSpacecraft(model, spacecraftID);

	// roll for each component
	for (const componentID of spacecraft.componentIDs) {
		const component = getComponent(model, componentID);
		if (component.damaged) continue;

		const definition = getComponentDefinition(model, component.type);
		if (definition.type !== "probe" && definition.type !== "capsule")
			continue;

		const radiationShielding = definition.radiationShielding || 0;
		const effectiveSeverity = severity - radiationShielding;
		if (effectiveSeverity <= 0) continue;

		const damageRoll = getD8(model);

		// if roll is below severity,
		if (damageRoll <= effectiveSeverity) {
			// damage component
			const component = getComponent(model, componentID);
			component.damaged = true;

			logger("before")`${["agency", agencyID]} rolled a ${[
				"number",
				damageRoll,
			]} for ${["component", componentID]} against a minimum of ${[
				"number",
				severity,
			]} and it was damaged by radiation`;
		} else {
			logger("before")`${["agency", agencyID]} rolled a ${[
				"number",
				damageRoll,
			]} for ${["component", componentID]} against a minimum of ${[
				"number",
				severity,
			]} and it was not affected by radiation`;
		}
	}
}
