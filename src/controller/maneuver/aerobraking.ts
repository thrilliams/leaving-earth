import { doesAgencyHaveAdvancement, getComponent } from "../../model/getters";
import type { AgencyID, Model, SpacecraftID } from "../../model";
import type { Logger } from "../logging";
import type { Coroutine } from "../coroutine";
import { getChoice } from "../choice";
import { drawOutcome } from "../outcome";
import { destroySpacecraft } from "../spacecraft";
import { resolveReEntry } from "./reEntry";

export function* resolveAerobraking(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	spacecraftID: SpacecraftID
): Coroutine {
	if (!doesAgencyHaveAdvancement(model, agencyID, "aerobraking")) {
		destroySpacecraft(model, logger, spacecraftID);
		return logger("before")`${[
			"agency",
			agencyID,
		]} did not have aerobraking researched; ${[
			"spacecraft",
			spacecraftID,
		]} was destroyed`;
	}

	const outcome = yield* drawOutcome(
		model,
		logger,
		agencyID,
		"aerobraking",
		false,
		spacecraftID
	);

	if (outcome === "major_failure") {
		destroySpacecraft(model, logger, spacecraftID);
		return logger("before")`${[
			"spacecraft",
			spacecraftID,
		]} was destroyed while aerobraking`;
	} else if (outcome === "minor_failure") {
		logger("before")`${[
			"spacecraft",
			spacecraftID,
		]} will damage a component and encounter reentry`;

		const { componentID } = yield* getChoice(model, {
			type: "damage_component",
			agencyID,
			spacecraftID,
		});

		if (componentID !== undefined) {
			const component = getComponent(model, componentID);
			component.damaged = true;
		}

		yield* resolveReEntry(model, logger, agencyID, spacecraftID);
	}
}
