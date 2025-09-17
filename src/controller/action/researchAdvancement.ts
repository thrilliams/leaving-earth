import { getAgency } from "../../model/getters";
import type {
	AgencyID,
	Model,
	ResearchAdvancementActionChoice,
} from "../../model";
import { giveAdvancement } from "../advancement";
import type { Logger } from "../logging";

export function researchAdvancement(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	choice: ResearchAdvancementActionChoice
) {
	giveAdvancement(model, agencyID, choice.advancementID);

	const agency = getAgency(model, agencyID);
	agency.funds -= 10;

	logger("after")`${["agency", agencyID]} researched ${[
		"advancement",
		choice.advancementID,
	]}`;
}
