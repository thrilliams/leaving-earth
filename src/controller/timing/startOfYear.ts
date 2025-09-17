import type { Logger } from "../logging";
import type { Coroutine } from "../coroutine";
import {
	doesAgencyHaveAdvancement,
	doesSpacecraftHaveAstronaut,
	getAdvancement,
	getAllComponents,
	getAvailableMissions,
	getComponentOwner,
	getSampleEffectOfType,
	isComponentOnEarth,
	isSpacecraftInLocation,
} from "../../model/getters";
import type {
	AgencyID,
	Model,
	ValuableSampleLocationHazardEffect,
} from "../../model";
import { giveAdvancement } from "../advancement";
import { getAgencyIDWithLowestScore } from "../agency";
import { getChoice } from "../choice";
import { destroyComponent } from "../component";
import { completeMission } from "../mission";

function* turnInSamples(
	model: Model,
	logger: Logger,
	kind: "valuable" | "alien"
): Coroutine {
	for (const component of getAllComponents(model)) {
		// only samples on earth can be turned in
		if (!isComponentOnEarth(model, component.id)) continue;

		// ignore if component not sample with desired effect
		const sampleEffect = getSampleEffectOfType(
			model,
			component.id,
			kind === "valuable" ? "valuable_sample" : "alien_sample"
		);
		if (sampleEffect === undefined) continue;

		// allow sample owner to turn in if desired
		const owner = getComponentOwner(model, component.id);
		const choice = yield* getChoice(model, {
			type:
				kind === "valuable"
					? "turn_in_valuable_sample"
					: "turn_in_alien_sample",
			agencyID: owner.id,
			sampleID: component.id,
		});

		// if component isn't being turned in, move on
		if (!choice.turnIn) continue;

		if (choice.type === "turn_in_valuable_sample") {
			// remove component and compensate agency
			destroyComponent(model, logger, component.id);
			const valuableSampleEffect =
				sampleEffect as ValuableSampleLocationHazardEffect;
			owner.funds += valuableSampleEffect.value;

			logger("before")`${["agency", owner.id]} turned in ${[
				"component",
				component.id,
			]} to receive a $${["number", valuableSampleEffect.value]}`;
		} else {
			// remove component
			destroyComponent(model, logger, component.id);

			if (
				doesAgencyHaveAdvancement(model, owner.id, choice.advancementID)
			) {
				// if agency has component, remove all outcomes
				const advancement = getAdvancement(
					model,
					owner.id,
					choice.advancementID
				);
				advancement.outcomes = [];

				logger("before")`${["agency", owner.id]} turned in ${[
					"component",
					component.id,
				]} to remove all outcomes from ${[
					"advancement",
					choice.advancementID,
				]}`;
			} else {
				// otherwise, give that agency a copy of that advancement without outcomes
				giveAdvancement(model, owner.id, choice.advancementID, false);

				logger("before")`${["agency", owner.id]} turned in ${[
					"component",
					component.id,
				]} to receive a copy of ${[
					"advancement",
					choice.advancementID,
				]} without any outcomes`;
			}
		}
	}
}

export function* resolveStartOfYear(model: Model, logger: Logger): Coroutine {
	// reset each agency's pass state
	for (const agency of model.agencies) agency.passedThisYear = false;

	// award each agency annual funds
	for (const agency of model.agencies) agency.funds = 25;

	// allow agencies to turn in valuable and alien samples
	yield* turnInSamples(model, logger, "valuable");
	yield* turnInSamples(model, logger, "alien");

	// complete start-of-year missions
	for (const mission of getAvailableMissions(model)) {
		const qualifyingAgencyIDs = new Set<AgencyID>();

		// for each mission, check whether each agency has a qualifying spacecraft
		for (const agency of model.agencies) {
			for (const spacecraft of agency.spacecraft) {
				// start-of-year missions all necessitate astronauts in some location
				if (!doesSpacecraftHaveAstronaut(model, spacecraft.id, true))
					continue;

				// station missions require a specific location
				if (
					mission.type === "station" &&
					!isSpacecraftInLocation(
						model,
						spacecraft.id,
						mission.locationID
					)
				)
					continue;

				// some station missions require one of multiple locations
				if (
					mission.type === "station_multiple_locations" &&
					!mission.locationIDs.some((locationID) =>
						isSpacecraftInLocation(model, spacecraft.id, locationID)
					)
				)
					continue;

				// if the queried agency meets the mission criteria, considering awarding it to them
				qualifyingAgencyIDs.add(agency.id);
				break;
			}
		}

		// don't award mission if no agencies qualify
		if (qualifyingAgencyIDs.size === 0) continue;

		// award to a random qualifying agency from among those with the lowest score
		const recepientAgencyID = getAgencyIDWithLowestScore(
			model,
			Array.from(qualifyingAgencyIDs)
		);

		completeMission(model, logger, recepientAgencyID, mission.id);
	}
}

export const getAndAnnounceTurnOrder = (model: Model, logger: Logger) => {
	const allAgencyIDs = model.agencies.map(({ id }) => id);

	const agencyID = getAgencyIDWithLowestScore(model, allAgencyIDs);

	if (model.agencies.length > 1)
		logger("after")`${["agency", agencyID]} will go first this year`;

	const startingIndex = allAgencyIDs.indexOf(agencyID);
	return [
		...allAgencyIDs.slice(startingIndex),
		...allAgencyIDs.slice(0, startingIndex),
	];
};
