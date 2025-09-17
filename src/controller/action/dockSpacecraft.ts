import { getAgency, getComponent, getSpacecraft } from "../../model/getters";
import type { AgencyID, DockSpacecraftActionChoice, Model } from "../../model";
import { getChoice } from "../choice";
import { getNextID } from "../id";
import type { Logger } from "../logging";
import type { Coroutine } from "../coroutine";
import { drawOutcome } from "../outcome";
import {
	checkForScientistSampleCompletion,
	deleteSpacecraft,
} from "../spacecraft";

export function* dockSpacecraft(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	choice: DockSpacecraftActionChoice
): Coroutine {
	const { firstSpacecraftID, secondSpacecraftID } = choice;

	const outcome = yield* drawOutcome(
		model,
		logger,
		agencyID,
		"rendezvous",
		false,
		firstSpacecraftID,
		secondSpacecraftID
	);

	if (outcome === "major_failure" || outcome === "minor_failure") {
		// on any failure, damage a component
		const { componentID } = yield* getChoice(model, {
			type: "damage_component",
			agencyID,
			spacecraftID: firstSpacecraftID,
			secondSpacecraftID,
		});

		if (componentID !== undefined) {
			const component = getComponent(model, componentID);
			component.damaged = true;

			logger("after")`${["agency", agencyID]} failed to dock ${[
				"spacecraft",
				firstSpacecraftID,
			]} with ${["spacecraft", secondSpacecraftID]} and ${[
				"component",
				componentID,
			]} was damaged`;
		}
	} else {
		const agency = getAgency(model, agencyID);

		logger("before")`${["agency", agencyID]} docked ${[
			"spacecraft",
			firstSpacecraftID,
		]} with ${["spacecraft", secondSpacecraftID]}`;

		const firstSpacecraft = getSpacecraft(model, firstSpacecraftID);
		const secondSpacecraft = getSpacecraft(model, secondSpacecraftID);

		// create a new spacecraft with the components of each that was docked
		const spacecraftID = getNextID(model);
		agency.spacecraft.push({
			id: spacecraftID,
			locationID: firstSpacecraft.locationID,
			componentIDs: [
				...firstSpacecraft.componentIDs,
				...secondSpacecraft.componentIDs,
			],
			years: 0,
		});

		// delete docking spacecraft
		deleteSpacecraft(model, firstSpacecraftID);
		deleteSpacecraft(model, secondSpacecraftID);

		// check to see if samples have been collected
		checkForScientistSampleCompletion(model, logger, spacecraftID);

		logger("after")`the resultant spacecraft is ${[
			"spacecraft",
			spacecraftID,
		]}`;
	}
}
