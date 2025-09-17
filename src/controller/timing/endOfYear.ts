import {
	doesSpacecraftHaveAstronaut,
	getAllComponents,
	getAllSpacecraftIDs,
	getComponent,
	getComponentDefinition,
	getLocation,
	getManeuver,
	getNumberOfSuppliesOnSpacecraft,
	getSpacecraft,
	getSpacecraftOfComponent,
	getSpacecraftOwner,
	isComponentOfType,
	isComponentOnSpacecraft,
} from "../../model/getters";
import type { AgencyID, Model, SpacecraftID } from "../../model";
import { getChoice } from "../choice";
import { destroyComponent } from "../component";
import type { Logger } from "../logging";
import { resolveManeuverHazards } from "../maneuver/hazards";
import { resolveLocation } from "../maneuver/location";
import { drawOutcome } from "../outcome";
import { consumeSupplies } from "../spacecraft";
import type { Coroutine } from "../coroutine";

function* resolveLifeSupport(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	spacecraftID: SpacecraftID
): Coroutine {
	const spacecraft = getSpacecraft(model, spacecraftID);

	// only spacecraft with astronauts make life support checks
	if (!doesSpacecraftHaveAstronaut(model, spacecraftID)) return;

	// earth skips life support checks
	const location = getLocation(model, spacecraft.locationID);
	if (location.freeRepairAndHeal) return;

	// any astronaut still incapacitated at end of the year dies
	let numberOfAstronauts = 0;
	for (const componentID of spacecraft.componentIDs) {
		const astronaut = getComponent(model, componentID);
		if (!isComponentOfType(model, astronaut, "astronaut")) continue;

		if (astronaut.damaged) {
			destroyComponent(model, logger, componentID);
			logger("before")`${[
				"component",
				componentID,
			]} is incapacitated and was killed during life support checks`;
			continue;
		}

		numberOfAstronauts++;
	}

	// agencies draw outcomes from life support
	let capsuleCapacity = 0;
	for (const componentID of spacecraft.componentIDs) {
		const component = getComponent(model, componentID);
		if (component.damaged) continue;
		const definition = getComponentDefinition(model, component.type);
		if (definition.type !== "capsule") continue;

		const outcome = yield* drawOutcome(
			model,
			logger,
			agencyID,
			"life_support",
			false,
			spacecraftID
		);

		if (outcome === "success") capsuleCapacity += definition.capacity;
	}

	// each supply feeds up to five astronauts
	const suppliesCapacity =
		getNumberOfSuppliesOnSpacecraft(model, spacecraftID) * 5;
	const actualCapacity = Math.min(capsuleCapacity, suppliesCapacity);
	// if capsules and supplies can support each astronaut, no decision is needed
	if (numberOfAstronauts <= actualCapacity) {
		consumeSupplies(model, logger, spacecraftID, numberOfAstronauts / 5);

		return logger("after")`${[
			"spacecraft",
			spacecraftID,
		]} provided life support for all astronauts onboard`;
	}

	// choose astronauts to provide life support for
	const { astronautIDs } = yield* getChoice(model, {
		type: "life_support",
		agencyID,
		spacecraftID,
		capacity: actualCapacity,
	});

	// kill the rest
	for (const componentID of spacecraft.componentIDs) {
		const component = getComponent(model, componentID);
		if (!isComponentOfType(model, component, "astronaut")) continue;
		if (!astronautIDs.includes(componentID))
			destroyComponent(model, logger, componentID);
	}

	// consume supplies
	const supplyCount = Math.ceil(astronautIDs.length / 5);
	consumeSupplies(model, logger, spacecraftID, supplyCount);

	logger("before")`${["agency", agencyID]} spent ${[
		"number",
		supplyCount,
	]} ${[
		"string",
		supplyCount !== 1 ? "supplies" : "supply",
	]} to provide life support for ${["number", astronautIDs.length]} ${[
		"string",
		astronautIDs.length !== 1 ? "astronauts" : "astronaut",
	]} onboard ${["spacecraft", spacecraftID]}`;
}

export function* resolveEndOfYear(model: Model, logger: Logger): Coroutine {
	// repair damaged components
	for (const component of getAllComponents(model)) {
		if (
			!isComponentOnSpacecraft(model, component.id) &&
			component.damaged
		) {
			component.damaged = false;
			logger("after")`${[
				"component",
				component.id,
			]} was repaired for free`;
			continue;
		}

		if (!isComponentOnSpacecraft(model, component.id)) continue;

		const spacecraft = getSpacecraftOfComponent(model, component.id);
		const location = getLocation(model, spacecraft.locationID);
		if (location.freeRepairAndHeal && component.damaged) {
			component.damaged = false;
			logger("after")`${[
				"component",
				component.id,
			]} was repaired for free`;
		}
	}

	// life support
	for (const spacecraftID of getAllSpacecraftIDs(model)) {
		const owner = getSpacecraftOwner(model, spacecraftID);
		yield* resolveLifeSupport(model, logger, owner.id, spacecraftID);
	}

	// advance year and finish if past last year
	model.year++;
	if (model.year > model.endYear) return;

	// advance multi-year maneuvers
	for (const spacecraftID of getAllSpacecraftIDs(model)) {
		const spacecraft = getSpacecraft(model, spacecraftID);

		// ignore spacecraft not in multi-year maneuvers
		if (spacecraft.years === 0) continue;

		// complain if spacecraft has years and no assigned maneuver
		const { maneuverID, profileIndex } = spacecraft;
		if (maneuverID === undefined || profileIndex === undefined)
			throw new Error(
				"expected spacecraft to have well-formed maneuver information"
			);

		// decrement spacecraft years
		spacecraft.years--;
		if (spacecraft.years !== 0) {
			// proceed if spacecraft hasn't completed maneuver
			logger("after")`${["spacecraft", spacecraftID]} will complete ${[
				"maneuver",
				maneuverID,
				profileIndex,
			]} in ${["number", spacecraft.years]}`;
			continue;
		} else {
			// otherwise, finish maneuver
			logger("after")`the last year counter has been removed from ${[
				"spacecraft",
				spacecraftID,
			]} and it will now complete ${[
				"maneuver",
				maneuverID,
				profileIndex,
			]}`;
		}

		const maneuver = getManeuver(model, maneuverID);
		const profile = maneuver.profiles[profileIndex];
		const hazardIndex =
			profile.hazards.findIndex(({ type }) => type === "duration") + 1;
		if (hazardIndex === 0)
			throw new Error("maneuver profile missing duration hazard");

		const owner = getSpacecraftOwner(model, spacecraftID);
		yield* resolveManeuverHazards(
			model,
			logger,
			owner.id,
			spacecraftID,
			maneuverID,
			profileIndex,
			0,
			hazardIndex
		);
	}

	// face end-of-year hazards
	for (const spacecraftID of getAllSpacecraftIDs(model)) {
		const spacecraft = getSpacecraft(model, spacecraftID);

		// ignore locations without end-of-year hazards
		const location = getLocation(model, spacecraft.locationID);
		if (!location.endOfYearHazards) continue;

		const agencyID = getSpacecraftOwner(model, spacecraftID).id;
		yield* resolveLocation(
			model,
			logger,
			agencyID,
			spacecraftID,
			location.endOfYearHazards,
			spacecraft.years
		);
	}
}
