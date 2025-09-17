import { getAgency } from "../../model/getters";
import type {
	AgencyID,
	AssembleSpacecraftActionChoice,
	Model,
} from "../../model";
import type { Logger } from "../logging";
import { getNextID } from "../id";

export function assembleSpacecraft(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	choice: AssembleSpacecraftActionChoice
) {
	const agency = getAgency(model, agencyID);

	const spacecraftID = getNextID(model);
	agency.spacecraft.push({
		id: spacecraftID,
		locationID: "earth",
		componentIDs: [...choice.componentIDs],
		years: 0,
	});

	logger("after")`${["agency", agencyID]} assembled ${[
		"spacecraft",
		spacecraftID,
	]}`;
}
