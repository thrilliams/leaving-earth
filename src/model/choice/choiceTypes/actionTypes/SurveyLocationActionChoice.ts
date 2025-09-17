import type { Immutable } from "immer";
import { z } from "zod";
import {
	doesAgencyHaveAdvancement,
	doesAgencyOwnSpacecraft,
	doesSpacecraftExist,
	doesSpacecraftHaveWorkingProbeOrCapsule,
	getComponent,
	getLocation,
	getSpacecraft,
	getSurveyableLocations,
	isComponentOfType,
} from "../../../getters";
import {
	ComponentID,
	LocationID,
	SpacecraftID,
	type Model,
} from "../../../../model";
import type { TakeActionDecision } from "../../../decision/decisionTypes/TakeActionDecision";
import { BaseTakeActionChoice } from "./ActionType";

export type SurveyLocationActionChoice = z.infer<
	ReturnType<typeof validateSurveyLocationAction>
>;

export const validateSurveyLocationAction = (
	model: Immutable<Model>,
	decision: Immutable<TakeActionDecision>
) =>
	BaseTakeActionChoice.extend({
		action: z.literal("survey_location"),
		spacecraftID: SpacecraftID,
		locationID: LocationID(model.expansions),
		componentID: ComponentID,
	}).superRefine((choice, ctx) => {
		if (!doesAgencyHaveAdvancement(model, decision.agencyID, "surveying"))
			ctx.addIssue({
				message: "surveying not researched",
				code: "custom",
			});

		if (!doesSpacecraftExist(model, choice.spacecraftID))
			return ctx.addIssue({
				message: "selected spacecraft does not exist",
				path: ["spacecraftID"],
				code: "custom",
			});

		if (
			!doesAgencyOwnSpacecraft(
				model,
				decision.agencyID,
				choice.spacecraftID
			)
		)
			ctx.addIssue({
				message: "selected spacecraft owned by another agency",
				path: ["spacecraftID"],
				code: "custom",
			});

		if (
			!doesSpacecraftHaveWorkingProbeOrCapsule(model, choice.spacecraftID)
		)
			ctx.addIssue({
				message: "spacecraft missing working probe or capsule",
				path: ["spacecraftID"],
				code: "custom",
			});

		const spacecraft = getSpacecraft(model, choice.spacecraftID);
		if (spacecraft.years > 0)
			ctx.addIssue({
				message: "surveying not possible during multi-year maneuver",
				path: ["spacecraftID"],
				code: "custom",
			});

		if (
			!getSurveyableLocations(model, spacecraft.locationID).includes(
				choice.locationID
			)
		)
			ctx.addIssue({
				message: "selected location not accessible by spacecraft",
				path: ["locationID"],
				code: "custom",
			});

		const target = getLocation(model, choice.locationID);
		if (!target.explorable)
			return ctx.addIssue({
				message: "location cannot be explored or surveyed",
				path: ["locationID"],
				code: "custom",
			});

		if (target.astronautOnly)
			ctx.addIssue({
				message: "location can only be explored by astronauts",
				path: ["locationID"],
				code: "custom",
			});

		if (!spacecraft.componentIDs.includes(choice.componentID))
			ctx.addIssue({
				message: "selected probe or capsule not present on spacecraft",
				path: ["componentID"],
				code: "custom",
			});

		const component = getComponent(model, choice.componentID);
		if (
			!isComponentOfType(model, component, "probe") &&
			!isComponentOfType(model, component, "capsule")
		)
			return ctx.addIssue({
				message: "selected component not probe or capsule",
				path: ["componentID"],
				code: "custom",
			});

		// technically the once-per-turn survey restriction is outer planets specific
		if (
			model.expansions.includes("outer_planets") &&
			component.surveyedThisTurn
		)
			return ctx.addIssue({
				message: "selected probe or capsule already surveyed this turn",
				path: ["componentID"],
				code: "custom",
			});
	});
