import {
	getAgency,
	getSampleDefinitionOfLocation,
	getSpacecraft,
} from "../../model/getters";
import type { AgencyID, CollectSampleActionChoice, Model } from "../../model";
import type { Logger } from "../logging";
import { getNextID } from "../id";
import { checkForScientistSampleCompletion } from "../spacecraft";

export function collectSample(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	choice: CollectSampleActionChoice
) {
	const { spacecraftID } = choice;
	const spacecraft = getSpacecraft(model, spacecraftID);

	// use either specified location or spacecraft location
	const locationID = choice.locationID || spacecraft.locationID;
	const sampleDefinition = getSampleDefinitionOfLocation(model, locationID);

	// give agency a sample of that location
	const agency = getAgency(model, agencyID);
	const componentID = getNextID(model);
	agency.components.push({
		id: componentID,
		type: sampleDefinition.id,
		damaged: false,
	});

	// attach to that spacecraft
	spacecraft.componentIDs.push(componentID);

	logger("after")`${["agency", agencyID]} collected a sample from ${[
		"location",
		locationID,
	]} with ${["spacecraft", spacecraftID]}`;

	// also check for sample return missions
	checkForScientistSampleCompletion(model, logger, spacecraftID);
}
