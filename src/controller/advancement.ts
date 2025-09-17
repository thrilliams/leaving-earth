import type { Draft } from "immer";
import {
	doesAgencyHaveAdvancement,
	getAdvancementDefinition,
	getAgency,
} from "../model/getters";
import type { AdvancementID, AgencyID, Model, Outcome } from "../model";
import { getRandomNumber } from "./rng/number";

export const giveAdvancement = (
	model: Draft<Model>,
	agencyID: AgencyID,
	advancementID: AdvancementID,
	withOutcomes = true
) => {
	if (doesAgencyHaveAdvancement(model, agencyID, advancementID)) return;

	const definition = getAdvancementDefinition(model, advancementID);
	const outcomes: Outcome[] = [];
	if (withOutcomes) {
		for (let i = 0; i < definition.startingOutcomes; i++) {
			const randomNumber = getRandomNumber(model, 1, 6);
			if (randomNumber <= 4) {
				outcomes.push("success");
			} else if (randomNumber <= 5) {
				outcomes.push("minor_failure");
			} else {
				outcomes.push("major_failure");
			}
		}
	}

	const agency = getAgency(model, agencyID);
	agency.advancements[advancementID] = {
		id: advancementID,
		outcomes,
	};
};
