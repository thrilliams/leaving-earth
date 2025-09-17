import {
	getComponent,
	getSpacecraft,
	isComponentOfType,
} from "../../model/getters";
import type { AgencyID, HealAstronautsActionChoice, Model } from "../../model";
import type { Logger } from "../logging";
import { consumeSupplies } from "../spacecraft";

export function healAstronauts(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	choice: HealAstronautsActionChoice
) {
	const { spacecraftID } = choice;
	const spacecraft = getSpacecraft(model, spacecraftID);

	// make all astronaut components undamaged
	for (const componentID of spacecraft.componentIDs) {
		const component = getComponent(model, componentID);
		if (!isComponentOfType(model, component, "astronaut")) continue;
		component.damaged = false;
	}

	// and consume a supply
	consumeSupplies(model, logger, spacecraftID);

	logger("after")`${[
		"agency",
		agencyID,
	]} spent a supply to heal all astronauts onboard ${[
		"spacecraft",
		spacecraftID,
	]}`;
}
