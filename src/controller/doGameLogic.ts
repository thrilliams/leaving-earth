import {
	getAgency,
	isAgencyUnbeatable,
	getAgencyScore,
} from "../model/getters";
import type { Model, AgencyID } from "../model";
import { takeActionsForTurn } from "./action/resolve";
import type { Logger } from "./logging";
import { resolveEndOfTurn } from "./timing/endOfTurn";
import { resolveEndOfYear } from "./timing/endOfYear";
import {
	resolveStartOfYear,
	getAndAnnounceTurnOrder,
} from "./timing/startOfYear";
import type { Coroutine } from "./types";

export function* doGameLogic(
	model: Model,
	logger: Logger,
	turnOrder?: AgencyID[]
): Coroutine<AgencyID | null> {
	// loop years until game ends
	for (model.year; model.year <= model.endYear; model.year++) {
		// for picking up a saved game
		if (turnOrder === undefined) {
			// perform start-of-year actions
			yield* resolveStartOfYear(model, logger);
			// resolve agency turns in order
			turnOrder = getAndAnnounceTurnOrder(model, logger);
		}

		// allow agencies to take turns until each has taken as many as they want
		while (true) {
			for (const agencyID of turnOrder) {
				// skip agencies which have already passed
				const agency = getAgency(model, agencyID);
				if (agency.passedThisYear) continue;

				// allow agency to take one or more actions
				const { pass } = yield* takeActionsForTurn(
					model,
					logger,
					agencyID
				);

				if (pass) {
					agency.passedThisYear = true;
					logger("before")`${[
						"agency",
						agencyID,
					]} passed their turn for the round`;
				} else {
					logger("before")`${["agency", agencyID]} ended their turn`;
				}

				// resolve end-of-turn actions
				yield* resolveEndOfTurn(model, logger, agencyID);
			}

			// if each agency has passed for the year, go to end of year
			if (model.agencies.every(({ passedThisYear }) => passedThisYear))
				break;
		}

		// perform end-of-year actions
		yield* resolveEndOfYear(model, logger);

		// check if game should end: either if past the end year,
		if (model.year > model.endYear) break;
		// or if an agency is unbeatable
		if (model.agencies.length > 1) {
			for (const agency of model.agencies) {
				if (isAgencyUnbeatable(model, agency.id)) {
					logger("after")`${[
						"agency",
						agency.id,
					]} has enough victory points to be unbeatable`;
					break;
				}
			}
		}

		// reset turn order
		turnOrder = undefined;
	}

	// determine winning player
	if (model.agencies.length > 1) {
		const agenciesOrderedByScore = model.agencies.toSorted(
			(a, b) =>
				getAgencyScore(model, b.id, true) -
				getAgencyScore(model, a.id, true)
		);
		return agenciesOrderedByScore[0].id;
	} else {
		const unclaimedPoints = model.missions
			.map((mission) => mission.points)
			.reduce((prev, curr) => prev + curr, 0);

		const agencyID = model.agencies[0].id;
		if (getAgencyScore(model, agencyID, true) > unclaimedPoints)
			return agencyID;
		return null;
	}
}
