import {
	getManeuver,
	getSpacecraft,
	modifyManeuverDifficultyAndDuration,
} from "../../model/getters";
import type { ManeuverID, Model, SpacecraftID } from "../../model";
import type { Logger } from "../logging";

export function resolveDuration(
	model: Model,
	logger: Logger,
	spacecraftID: SpacecraftID,
	maneuverID: ManeuverID,
	profileIndex: number,
	durationModifier: number,
	hazardIndex: number
) {
	const maneuver = getManeuver(model, maneuverID);
	const profile = maneuver.profiles[profileIndex];
	const hazard = profile.hazards[hazardIndex];
	if (hazard.type !== "duration")
		throw new Error("expected duration hazard effect");

	const { duration } = modifyManeuverDifficultyAndDuration(
		hazard.years,
		profile.difficulty,
		durationModifier
	);

	const spacecraft = getSpacecraft(model, spacecraftID);
	spacecraft.years += duration;

	logger("before")`${["spacecraft", spacecraftID]} will complete ${[
		"maneuver",
		maneuverID,
		profileIndex,
	]} in ${["number", spacecraft.years]} ${[
		"string",
		duration !== 1 ? "years" : "year",
	]}`;

	spacecraft.maneuverID = maneuverID;
	spacecraft.profileIndex = profileIndex;
}
