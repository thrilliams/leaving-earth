import type {
	AgencyID,
	DisassembleSpacecraftActionChoice,
	Model,
} from "../../model";
import type { Logger } from "../logging";
import { deleteSpacecraft } from "../spacecraft";

export function disassembleSpacecraft(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	choice: DisassembleSpacecraftActionChoice
) {
	// components aren't owned by spacecraft, so deleting one just means its components are no longer accounted for
	deleteSpacecraft(model, choice.spacecraftID);
	logger("before")`${["agency", agencyID]} disassembled ${[
		"spacecraft",
		choice.spacecraftID,
	]}`;
}
