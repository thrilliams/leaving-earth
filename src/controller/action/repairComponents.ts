import {
	getComponent,
	getSpacecraft,
	isComponentOfType,
} from "../../model/getters";
import type {
	AgencyID,
	Model,
	RepairComponentsActionChoice,
} from "../../model";
import type { Logger } from "../logging";
import { consumeSupplies } from "../spacecraft";

export function repairComponents(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	choice: RepairComponentsActionChoice
) {
	const { spacecraftID } = choice;
	const spacecraft = getSpacecraft(model, spacecraftID);

	// make all non-astronaut components undamaged
	for (const componentID of spacecraft.componentIDs) {
		const component = getComponent(model, componentID);
		if (isComponentOfType(model, component, "astronaut")) continue;
		component.damaged = false;
	}

	// and consume a supply
	consumeSupplies(model, logger, spacecraftID);

	logger("after")`${[
		"agency",
		agencyID,
	]} spent a supply to repair all components onboard ${[
		"spacecraft",
		spacecraftID,
	]}`;
}
