import type { Immutable } from "immer";
import { z } from "zod";
import {
	doesAgencyHaveAdvancement,
	getAdvancementDefinition,
	getAgency,
} from "../../../getters";
import { AdvancementID, type Model } from "../../../../model";
import type { TakeActionDecision } from "../../../decision/decisionTypes/TakeActionDecision";
import { BaseTakeActionChoice } from "./ActionType";

export type ResearchAdvancementActionChoice = z.infer<
	ReturnType<typeof validateResearchAdvancementAction>
>;

export const validateResearchAdvancementAction = (
	model: Immutable<Model>,
	decision: Immutable<TakeActionDecision>
) =>
	BaseTakeActionChoice.extend({
		action: z.literal("research_advancement"),
		advancementID: AdvancementID(model.expansions).superRefine(
			(advancementID, ctx) => {
				const agency = getAgency(model, decision.agencyID);
				if (agency.funds < 10)
					ctx.addIssue({
						message: "insufficient funds",
						code: "custom",
					});

				if (
					doesAgencyHaveAdvancement(
						model,
						decision.agencyID,
						advancementID
					)
				)
					ctx.addIssue({
						message: "advancement already researched",
						code: "custom",
					});

				const advancementDefinition = getAdvancementDefinition(
					model,
					advancementID
				);

				if (
					advancementDefinition.prerequisite !== undefined &&
					!doesAgencyHaveAdvancement(
						model,
						decision.agencyID,
						advancementDefinition.prerequisite
					)
				)
					ctx.addIssue({
						message: "prerequisite not researched",
						code: "custom",
					});
			}
		),
	});
