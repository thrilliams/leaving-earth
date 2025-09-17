import { getAgency, getComponentDefinition } from "../../model/getters";
import type { AgencyID, BuyComponentActionChoice, Model } from "../../model";
import type { Logger } from "../logging";
import { getNextID } from "../id";

export function buyComponent(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	choice: BuyComponentActionChoice
) {
	const agency = getAgency(model, agencyID);
	const definition = getComponentDefinition(
		model,
		choice.componentDefinitionID
	);

	if ("cost" in definition) agency.funds -= definition.cost;

	const componentID = getNextID(model);
	agency.components.push({
		id: componentID,
		type: choice.componentDefinitionID,
		damaged: false,
	});

	logger("after")`${["agency", agencyID]} purchased ${[
		"component",
		componentID,
	]}`;
}
