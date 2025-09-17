import { getAgencyScore } from "../model/getters";
import type { AgencyID, Model } from "../model";
import { getRandomNumber } from "./rng/number";

export const getAgencyIDWithLowestScore = (
	model: Model,
	agencyIDs: AgencyID[]
): AgencyID => {
	const lowestScore = Math.min(
		...model.agencies.map((agency) =>
			getAgencyScore(model, agency.id, false)
		)
	);

	const lowestScoreIndices = model.agencies
		.map((agency) => agency.id)
		.filter(
			(agencyID) => getAgencyScore(model, agencyID, false) === lowestScore
		);

	let chosenIndex = lowestScoreIndices[0];
	if (lowestScoreIndices.length > 1) {
		const randomIndex = getRandomNumber(model, lowestScoreIndices.length);
		chosenIndex = lowestScoreIndices[randomIndex];
	}

	return agencyIDs[chosenIndex];
};
