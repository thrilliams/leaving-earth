import type { Logger } from "../logging";
import type { Coroutine } from "../coroutine";
import {
	getAgency,
	getLocation,
	getSpacecraft,
	isComponentOfType,
} from "../../model/getters";
import type { AgencyID, Model, SpacecraftID } from "../../model";
import { resolveManeuver } from "../maneuver/resolve";

function* resolveEndOfTurnManeuvers(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	spacecraftID: SpacecraftID
): Coroutine {
	const spacecraft = getSpacecraft(model, spacecraftID);

	// check each maneuver profile in spacecraft location
	const location = getLocation(model, spacecraft.locationID);
	for (const maneuver of location.maneuvers) {
		for (
			let profileIndex = 0;
			profileIndex < maneuver.profiles.length;
			profileIndex++
		) {
			const profile = maneuver.profiles[profileIndex];
			// ignore non-automatic maneuver profiles
			if (profile.difficulty !== null) continue;

			// resolve maneuver and finish checks
			return yield* resolveManeuver(
				model,
				logger,
				agencyID,
				spacecraft.id,
				`${location.id}_to_${maneuver.destinationID}`,
				profileIndex,
				0
			);
		}
	}
}

export function* resolveEndOfTurn(
	model: Model,
	logger: Logger,
	agencyID: AgencyID
): Coroutine {
	const agency = getAgency(model, agencyID);

	// allow components to survey again next turn
	for (const component of agency.components) {
		if (
			!isComponentOfType(model, component, "probe") &&
			!isComponentOfType(model, component, "capsule")
		)
			continue;
		component.surveyedThisTurn = false;
	}

	// resolve end-of-turn maneuvers for each spacecraft owned by current agency
	for (const spacecraft of agency.spacecraft) {
		// spacecraft in multi-year maneuvers do not face end-of-turn maneuvers
		if (spacecraft.years !== 0) continue;
		// otherwise, resolve any possible automatic maneuvers
		yield* resolveEndOfTurnManeuvers(
			model,
			logger,
			agencyID,
			spacecraft.id
		);
	}
}
