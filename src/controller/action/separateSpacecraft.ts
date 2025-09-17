import { getAgency, getComponent, getSpacecraft } from "../../model/getters";
import type {
	AgencyID,
	Model,
	SeparateSpacecraftActionChoice,
} from "../../model";
import { getChoice } from "../choice";
import type { Logger } from "../logging";
import type { Coroutine } from "../coroutine";
import { getNextID } from "../id";
import { drawOutcome } from "../outcome";
import { deleteSpacecraft } from "../spacecraft";

export function* separateSpacecraft(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	choice: SeparateSpacecraftActionChoice
): Coroutine {
	const { spacecraftID, firstComponentIDs, secondComponentIDs } = choice;

	const outcome = yield* drawOutcome(
		model,
		logger,
		agencyID,
		"rendezvous",
		false,
		spacecraftID
	);

	if (outcome === "major_failure" || outcome === "minor_failure") {
		// on any failure, damage a component
		const { componentID } = yield* getChoice(model, {
			type: "damage_component",
			agencyID,
			spacecraftID,
		});

		if (componentID !== undefined) {
			const component = getComponent(model, componentID);
			component.damaged = true;

			logger("after")`${["agency", agencyID]} failed to separate ${[
				"spacecraft",
				choice.spacecraftID,
			]} and ${["component", componentID]} was damaged`;
		}
	} else {
		const agency = getAgency(model, agencyID);
		const spacecraft = getSpacecraft(model, spacecraftID);

		logger("before")`${["agency", agencyID]} separated ${[
			"spacecraft",
			spacecraftID,
		]}`;

		// create two spacecraft with the components specified for each
		const firstSpacecraftID = getNextID(model);
		agency.spacecraft.push({
			id: firstSpacecraftID,
			locationID: spacecraft.locationID,
			componentIDs: firstComponentIDs,
			years: 0,
		});

		const secondSpacecraftID = getNextID(model);
		agency.spacecraft.push({
			id: secondSpacecraftID,
			locationID: spacecraft.locationID,
			componentIDs: secondComponentIDs,
			years: 0,
		});

		// delete the original
		deleteSpacecraft(model, spacecraftID);

		logger("after")`the resultant spacecraft are ${[
			"spacecraft",
			firstSpacecraftID,
		]} and ${["spacecraft", secondSpacecraftID]}`;
	}
}
