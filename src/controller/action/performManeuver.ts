import type { Model, AgencyID, PerformManeuverActionChoice } from "../../model";
import type { Logger } from "../logging";
import type { Coroutine } from "../coroutine";
import { resolveManeuver } from "../maneuver/resolve";

export function* performManeuver(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	choice: PerformManeuverActionChoice
): Coroutine {
	logger("before")`${["agency", agencyID]} began ${[
		"maneuver",
		choice.maneuverID,
		choice.profileIndex,
	]} with ${["spacecraft", choice.spacecraftID]}`;

	const { spacecraftID, maneuverID, profileIndex, durationModifier } = choice;
	yield* resolveManeuver(
		model,
		logger,
		agencyID,
		spacecraftID,
		maneuverID,
		profileIndex,
		durationModifier
	);
}
