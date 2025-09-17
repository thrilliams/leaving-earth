import type { Logger } from "../logging";
import type { Coroutine } from "../coroutine";
import {
	doesSpacecraftExist,
	getManeuver,
	getManeuverDuration,
	getSpacecraft,
	modifyManeuverDifficultyAndDuration,
} from "../../model/getters";
import type { AgencyID, ManeuverID, Model, SpacecraftID } from "../../model";
import { completeLocationMissions } from "../mission";
import { moveSpacecraftToManeuverDestination } from "../spacecraft";
import { resolveAerobraking } from "./aerobraking";
import { resolveDuration } from "./duration";
import { resolveLanding } from "./landing";
import { resolveLocation } from "./location";
import { resolveReEntry } from "./reEntry";

export function* resolveManeuverHazards(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	spacecraftID: SpacecraftID,
	maneuverID: ManeuverID,
	profileIndex: number,
	durationModifier: number,
	hazardIndex: number
): Coroutine {
	const spacecraft = getSpacecraft(model, spacecraftID);
	const maneuver = getManeuver(model, maneuverID);
	const profile = maneuver.profiles[profileIndex];

	for (hazardIndex; hazardIndex < profile.hazards.length; hazardIndex++) {
		const hazard = profile.hazards[hazardIndex];
		logger("before")`${["spacecraft", spacecraftID]} encountering ${[
			"string",
			hazard.type,
		]} for ${["maneuver", maneuverID, profileIndex]}`;

		// resolve hazards
		if (hazard.type === "duration") {
			resolveDuration(
				model,
				logger,
				spacecraftID,
				maneuverID,
				profileIndex,
				durationModifier,
				hazardIndex
			);
		} else if (hazard.type === "re_entry") {
			yield* resolveReEntry(model, logger, agencyID, spacecraftID);
		} else if (hazard.type === "landing") {
			yield* resolveLanding(
				model,
				logger,
				agencyID,
				spacecraftID,
				maneuverID,
				profileIndex,
				hazardIndex
			);
		} else if (hazard.type === "location") {
			const { duration } = modifyManeuverDifficultyAndDuration(
				getManeuverDuration(model, maneuverID, profileIndex),
				profile.difficulty,
				durationModifier
			);

			yield* resolveLocation(
				model,
				logger,
				agencyID,
				spacecraftID,
				hazard.locationID,
				duration
			);
		}
		// outer planets
		else if (hazard.type === "aerobraking") {
			yield* resolveAerobraking(model, logger, agencyID, spacecraftID);
		}

		// abort maneuver if spacecraft destroyed while facing hazards
		if (!doesSpacecraftExist(model, spacecraftID))
			return logger("before")`${[
				"spacecraft",
				spacecraftID,
			]} failed to complete ${["maneuver", maneuverID, profileIndex]}`;

		// if spacecraft began multi-year maneuver, stop encountering hazards
		if (spacecraft.years > 0) break;
	}

	// move spacecraft to destination
	moveSpacecraftToManeuverDestination(
		model,
		logger,
		spacecraftID,
		maneuver.destinationID
	);

	// announce if maneuver wholly completed
	if (spacecraft.years === 0) {
		logger("before")`${["spacecraft", spacecraftID]} completed ${[
			"maneuver",
			maneuverID,
			profileIndex,
		]}`;

		// also complete missions
		completeLocationMissions(model, logger, spacecraftID);
	}
}
