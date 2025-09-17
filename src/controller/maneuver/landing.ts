import {
	doesAgencyHaveAdvancement,
	getComponent,
	getManeuver,
} from "../../model/getters";
import type { AgencyID, ManeuverID, Model, SpacecraftID } from "../../model";
import type { Logger } from "../logging";
import type { Coroutine } from "../coroutine";
import { getChoice } from "../choice";
import { drawOutcome } from "../outcome";
import { destroySpacecraft } from "../spacecraft";

export function* resolveLanding(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	spacecraftID: SpacecraftID,
	maneuverID: ManeuverID,
	profileIndex: number,
	hazardIndex: number
): Coroutine {
	const maneuver = getManeuver(model, maneuverID);
	const profile = maneuver.profiles[profileIndex];
	const hazard = profile.hazards[hazardIndex];
	if (hazard.type !== "landing")
		throw new Error("expected landing hazard effect");

	// if landing hazard optional, prompt agency to choose whether or not to encounter it
	if (hazard.optional) {
		const { encounter } = yield* getChoice(model, {
			type: "encounter_landing",
			agencyID,
			spacecraftID,
		});

		// if they choose not to, return now
		if (!encounter) return;
	}

	// otherwise, encounter landing

	// if landing isn't researched, destroy spacecraft
	if (!doesAgencyHaveAdvancement(model, agencyID, "landing")) {
		destroySpacecraft(model, logger, spacecraftID);
		logger("before")`${[
			"agency",
			agencyID,
		]} did not have landing researched; ${[
			"spacecraft",
			spacecraftID,
		]} was destroyed`;
	}

	// draw from landing
	const outcome = yield* drawOutcome(
		model,
		logger,
		agencyID,
		"landing",
		false,
		spacecraftID
	);

	if (outcome === "major_failure") {
		// on a major failure, destroy the spacecraft
		destroySpacecraft(model, logger, spacecraftID);
		logger("before")`${[
			"spacecraft",
			spacecraftID,
		]} was destroyed during landing`;
	} else if (outcome === "minor_failure") {
		// on a minor failure, damage a component of the agency's choice
		const { componentID } = yield* getChoice(model, {
			type: "damage_component",
			agencyID: agencyID,
			spacecraftID: spacecraftID,
		});

		if (componentID !== undefined) {
			const component = getComponent(model, componentID);
			component.damaged = true;
		}
	}
}
