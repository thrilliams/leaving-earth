import { getLocation } from "../../model/getters";
import type { AgencyID, Model, SurveyLocationActionChoice } from "../../model";
import { getChoice } from "../choice";
import type { Logger } from "../logging";
import type { Coroutine } from "../coroutine";
import { revealLocation } from "../location";
import { drawOutcome } from "../outcome";

export function* surveyLocation(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	choice: SurveyLocationActionChoice
): Coroutine {
	const { spacecraftID, locationID, componentID } = choice;

	const outcome = yield* drawOutcome(
		model,
		logger,
		agencyID,
		"surveying",
		false,
		spacecraftID
	);

	if (outcome === "success") {
		// on success, reveal specified location
		const location = getLocation(model, locationID);
		if (!location.explorable)
			throw new Error("expected explorable location");

		if (!location.revealed) {
			const { reveal } = yield* getChoice(model, {
				type: "reveal_location",
				agencyID,
				spacecraftID,
				locationID,
				componentID,
				locationHazard: location.hazard,
			});

			if (reveal) {
				revealLocation(
					model,
					logger,
					locationID,
					agencyID,
					componentID
				);
			}
		}

		logger("before")`${["agency", agencyID]} surveyed ${[
			"location",
			locationID,
		]} with ${["spacecraft", spacecraftID]}`;
	} else {
		// on failure, do nothing
		logger("before")`${["agency", agencyID]} failed to survey ${[
			"location",
			choice.locationID,
		]} with ${["spacecraft", choice.spacecraftID]}`;
	}
}
