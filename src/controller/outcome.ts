import type { Draft } from "immer";
import type {
	AdvancementID,
	AgencyID,
	ComponentID,
	Model,
	SpacecraftID,
} from "../model";
import {
	doesAgencyHaveAdvancement,
	getAdvancement,
	getAdvancementDefinition,
	getAgency,
	getComponent,
	getComponentDefinition,
	getSpacecraft,
} from "../model/getters";
import { giveAdvancement } from "./advancement";
import { getChoice } from "./choice";
import type { Logger } from "./logging";
import { shuffleArray } from "./rng/array";

export function* drawOutcome(
	model: Draft<Model>,
	logger: Logger,
	agencyID: AgencyID,
	advancementID: AdvancementID,
	giveOutcomeIfNotResearched: boolean,
	spacecraftID?: SpacecraftID,
	secondSpacecraftID?: SpacecraftID,
	componentID?: ComponentID
) {
	if (
		giveOutcomeIfNotResearched &&
		!doesAgencyHaveAdvancement(model, agencyID, advancementID)
	)
		giveAdvancement(model, agencyID, advancementID);

	const advancement = getAdvancement(model, agencyID, advancementID);
	let outcome = advancement.outcomes.shift() || null;

	if (outcome === null) {
		logger("before")`${["agency", agencyID]} defaulted to ${[
			"outcome",
			"success",
		]} from ${["advancement", advancementID]}`;
	} else if (outcome === "success" && advancement.outcomes.length === 0) {
		outcome = null;
		logger("before")`${["agency", agencyID]} drew ${[
			"outcome",
			"success",
		]} from ${[
			"advancement",
			advancementID,
		]} and removed it for free since it was the last outcome`;
	} else {
		const { discard } = yield* getChoice(model, {
			type: "discard_outcome",
			agencyID,
			outcome,
			advancementID,
			componentID,
			spacecraftID,
		});

		if (discard) {
			// if discarding,
			const requiredFunds = outcome === "success" ? 10 : 5;
			// subtract funds
			const agency = getAgency(model, agencyID);
			agency.funds -= requiredFunds;

			logger("after")`${["agency", agencyID]} drew ${[
				"outcome",
				outcome,
			]} from ${["advancement", advancementID]} and spent $${[
				"number",
				requiredFunds,
			]} to discard it`;
		} else {
			// otherwise, put the outcome back
			const advancement = getAdvancement(model, agencyID, advancementID);
			advancement.outcomes.push(outcome);
			// and shuffle
			advancement.outcomes = shuffleArray(model, advancement.outcomes);

			logger("after")`${["agency", agencyID]} drew an outcome from ${[
				"advancement",
				advancementID,
			]} and did not discard it`;
		}
	}

	let effectiveOutcome = outcome || "success";
	const definition = getAdvancementDefinition(model, advancement.id);
	if (spacecraftID !== undefined && definition.speciality !== undefined) {
		const spacecraft = getSpacecraft(model, spacecraftID);
		const componentIDs = spacecraft.componentIDs.slice();
		if (secondSpacecraftID !== undefined) {
			const secondSpacecraft = getSpacecraft(model, secondSpacecraftID);
			componentIDs.push(...secondSpacecraft.componentIDs);
		}

		for (const componentID of componentIDs) {
			const component = getComponent(model, componentID);
			if (component.damaged) continue;

			const componentDefinition = getComponentDefinition(
				model,
				component.type
			);

			if (componentDefinition.type !== "astronaut") continue;
			if (componentDefinition.speciality !== definition.speciality)
				continue;

			if (effectiveOutcome === "minor_failure") {
				effectiveOutcome = "success";
				logger("before")`${["component", componentID]} improved ${[
					"outcome",
					"minor_failure",
				]} to ${["outcome", "success"]}`;
			}

			if (
				effectiveOutcome === "major_failure" &&
				definition.improveMajorFailures
			) {
				effectiveOutcome = "minor_failure";
				logger("before")`${["component", componentID]} improved ${[
					"outcome",
					"major_failure",
				]} to ${["outcome", "minor_failure"]}`;
			}

			break;
		}
	}

	return effectiveOutcome;
}
