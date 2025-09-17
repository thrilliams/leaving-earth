import { getComponent } from "../../../model/getters";
import type { AgencyID, Model, SpacecraftID } from "../../../model";
import { getChoice } from "../../choice";
import type { Logger } from "../../logging";
import { getD8 } from "../../rng/number";
import type { Coroutine } from "../../coroutine";

export function* encounterDamageComponent(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	spacecraftID: SpacecraftID,
	severity: number
): Coroutine {
	const damageRoll = getD8(model);
	if (damageRoll <= severity) {
		const { componentID } = yield* getChoice(model, {
			type: "damage_component",
			agencyID,
			spacecraftID,
		});

		if (componentID === undefined) return;
		const component = getComponent(model, componentID);
		component.damaged = true;

		logger("before")`${["agency", agencyID]} rolled a ${[
			"number",
			damageRoll,
		]} and chose to damage ${["component", componentID]}`;
	} else {
		logger("before")`${["agency", agencyID]} rolled a ${[
			"number",
			damageRoll,
		]} and does not need to damage a component`;
	}
}
