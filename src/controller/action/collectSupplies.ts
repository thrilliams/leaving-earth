import type { AgencyID, CollectSuppliesActionChoice, Model } from "../../model";
import { getAgency, getSpacecraft } from "../../model/getters";
import { getNextID } from "../id";
import type { Logger } from "../logging";

export function collectSupplies(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	choice: CollectSuppliesActionChoice
) {
	const spacecraft = getSpacecraft(model, choice.spacecraftID);

	const agency = getAgency(model, agencyID);
	const componentID = getNextID(model);
	agency.components.push({
		id: componentID,
		type: "supplies",
		damaged: false,
	});

	spacecraft.componentIDs.push(componentID);

	logger("after")`${["agency", agencyID]} collected supplies from ${[
		"location",
		spacecraft.locationID,
	]} with ${["spacecraft", choice.spacecraftID]}`;
}
