import type { LocationID, Model, SpacecraftID } from "../model";
import {
	doesSpacecraftHaveAstronaut,
	getAvailableMissions,
	getComponent,
	getComponentDefinition,
	getSampleEffectOfType,
	getSpacecraft,
	getSpacecraftOwner,
	isComponentOfType,
} from "../model/getters";
import { destroyComponent } from "./component";
import { completeMission } from "./mission";
import type { Draft } from "immer";
import type { Logger } from "./logging";

export function destroySpacecraft(
	model: Draft<Model>,
	logger: Logger,
	spacecraftID: SpacecraftID
) {
	const spacecraft = getSpacecraft(model, spacecraftID);
	for (const componentID of spacecraft.componentIDs) {
		destroyComponent(model, logger, componentID);
	}
}

export function deleteSpacecraft(
	model: Draft<Model>,
	spacecraftID: SpacecraftID
) {
	for (const agency of model.agencies) {
		agency.spacecraft = agency.spacecraft.filter(
			({ id }) => id !== spacecraftID
		);
	}
}

export function moveSpacecraft(
	model: Draft<Model>,
	spacecraftID: SpacecraftID,
	locationID: LocationID
) {
	// first, actually move spacecraft
	const spacecraft = getSpacecraft(model, spacecraftID);
	spacecraft.locationID = locationID;

	// mark each astronaut that they visited the new location
	for (const astronautID of spacecraft.componentIDs) {
		const astronaut = getComponent(model, astronautID);
		if (!isComponentOfType(model, astronaut, "astronaut")) continue;

		if (astronaut.visitedLocations === undefined)
			astronaut.visitedLocations = [];
		astronaut.visitedLocations.push(locationID);
	}
}

export function moveSpacecraftToManeuverDestination(
	model: Draft<Model>,
	logger: Logger,
	spacecraftID: SpacecraftID,
	destinationID: LocationID | "lost"
) {
	if (destinationID === "lost") {
		destroySpacecraft(model, logger, spacecraftID);
		logger("before")`${["spacecraft", spacecraftID]} was lost`;
	} else {
		moveSpacecraft(model, spacecraftID, destinationID);
	}
}

export function consumeSupplies(
	model: Draft<Model>,
	logger: Logger,
	spacecraftID: SpacecraftID,
	numberOfSupplies: number = 1
) {
	const spacecraft = getSpacecraft(model, spacecraftID);
	for (const componentID of spacecraft.componentIDs) {
		if (numberOfSupplies <= 0) break;

		const component = getComponent(model, componentID);
		const definition = getComponentDefinition(model, component.type);
		if (definition.type === "supplies") {
			numberOfSupplies--;
			destroyComponent(model, logger, componentID);
		}
	}

	if (numberOfSupplies > 0)
		throw new Error("failed to consume enough supplies");
}

export function checkForScientistSampleCompletion(
	model: Draft<Model>,
	logger: Logger,
	spacecraftID: SpacecraftID
) {
	const hasScientist = doesSpacecraftHaveAstronaut(
		model,
		spacecraftID,
		true,
		"scientist"
	);

	if (!hasScientist) return;

	const spacecraft = getSpacecraft(model, spacecraftID);
	const owner = getSpacecraftOwner(model, spacecraftID);
	for (const componentID of spacecraft.componentIDs) {
		const component = getComponent(model, componentID);
		const definition = getComponentDefinition(model, component.type);
		if (definition.type !== "sample") continue;

		const lifeEffect = getSampleEffectOfType(model, componentID, "life");
		for (const mission of getAvailableMissions(model)) {
			if (
				mission.type === "sample_return" &&
				mission.locationID === definition.locationID
			)
				completeMission(model, logger, owner.id, mission.id);

			if (
				mission.type === "extraterrestrial_life" &&
				lifeEffect !== undefined
			)
				completeMission(model, logger, owner.id, mission.id);
		}
	}
}
