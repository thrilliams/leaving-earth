import type { AgencyID, Model } from "../../model";
import type { DiscardExplorerActionChoice } from "../../model/choice/choiceTypes/actionTypes/DiscardExplorerActionChoice";
import { getSpacecraft } from "../../model/getters";
import type { Logger } from "../logging";
import { completeMission } from "../mission";

export function discardExplorer(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	choice: DiscardExplorerActionChoice
) {
	const spacecraft = getSpacecraft(model, choice.spacecraftID);

	logger("after")`${["agency", agencyID]} discard ${[
		"spacecraft",
		choice.spacecraftID,
	]}`;

	for (const mission of model.missions) {
		if (mission.type !== "discard_explorer") continue;
		if (mission.locationID !== spacecraft.locationID) continue;
		completeMission(model, logger, agencyID, mission.id);
	}
}
